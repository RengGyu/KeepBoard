import {observationPropertyValueEnum,type ObservationRequest,type PhotoDefinition} from '../../shared/lightweightRecognition';

type WireKind={id:string;code:string|number;properties:{id:string;code:string|number}[]};
interface EnumWire {kind:string;attributes:string;property:string;value:string;reason:string;reasons:string[];kinds:WireKind[];lean?:boolean}
const object=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);

/** Exact plain wire values and historical JSON literals decode to the same stored representation. */
export function terraValueEnumLiteral(value:unknown,values:readonly string[]):string|null{
 if(typeof value!=='string')return null;
 const plain=values.find(v=>v===value);if(plain!==undefined)return JSON.stringify(plain);
 return values.some(v=>JSON.stringify(v)===value)?value:null;
}

/** Nested alternatives scope property codes to their own kind. The root stays an object. */
export function constrainTerraValueEnums(schema:any,request:ObservationRequest,definition:PhotoDefinition,wire:EnumWire):string{
 if(!request.propertyValueEnums||!Object.keys(request.propertyValueEnums).length)return '';
 for(const [kind,fields]of Object.entries(request.propertyValueEnums)){
  const component=definition.components.find(c=>c.id===kind),mapping=wire.kinds.find(k=>k.id===kind);
  if(!component||!mapping||!object(fields))throw Error('관측 허용 값의 구성물 범위를 확인하세요.');
  for(const property of Object.keys(fields)){
   const field=component.properties.find(p=>p.id===property);
   if(!request.allowedPropertyIds[kind]?.includes(property)||!mapping.properties.some(p=>p.id===property)||!field||field.acquisition!=='visible'||component.manualPropertyIds.includes(property)||!['text','enum'].includes(field.type))throw Error('관측 허용 값의 속성 범위를 확인하세요.');
   observationPropertyValueEnum(request,kind,property);
  }
 }
 const original=schema.properties.items.items,listed:unknown[]=[];
 schema.properties.items.items={anyOf:wire.kinds.map(kind=>{
  const item=structuredClone(original),attributes=item.properties[wire.attributes],base=attributes.items,alternatives:any[]=[];
  item.properties[wire.kind]={type:typeof kind.code==='number'?'integer':'string',enum:[kind.code]};
  const unlisted:(string|number)[]=[];
  for(const property of kind.properties){
   const values=observationPropertyValueEnum(request,kind.id,property.id),propertyCode={type:typeof property.code==='number'?'integer':'string',enum:[property.code]};
   if(!values){const row=structuredClone(base);row.properties[wire.property]=propertyCode;alternatives.push(row);unlisted.push(property.code);continue;}
   const row=(value:unknown,reason:unknown)=>({type:'object',properties:{[wire.property]:propertyCode,[wire.value]:value,[wire.reason]:reason},required:[wire.property,wire.value,wire.reason],additionalProperties:false});
   if(values.some(v=>v.includes('"')))throw Error('관측 허용 값에 전송할 수 없는 따옴표가 있습니다.');
   alternatives.push(row({type:'string',enum:[...values]},{type:'null'}),row({type:'null'},{type:'string',enum:wire.reasons}));
   listed.push({[wire.kind]:kind.code,[wire.property]:property.code,values});
  }
  attributes.maxItems=kind.properties.length;
  if(alternatives.length)attributes.items={anyOf:alternatives};
  // Empty arrays still need a supported item schema, not an empty anyOf/enum.
  if(wire.lean){item.properties.x={...item.properties.x,maxItems:unlisted.length,items:unlisted.length?{type:'integer',enum:unlisted}:{type:'integer',minimum:0}};}
  return item;
 })};
 return '\nOnly for these kind/property pairs '+JSON.stringify(listed)+': '+wire.value+' must be an exact plain listed string, without JSON-literal quote characters; never return an out-of-list value. If no listed value is readable, use actual null with a non-null '+wire.reason+' reason ('+wire.reasons.join('/')+'). Other properties retain JSON-literal string encoding.'+(wire.lean?' These pairs always use '+wire.attributes+' rows with '+wire.property+','+wire.value+','+wire.reason+', including unknowns; never put their codes in x. Other properties keep their existing a/x representation.':'');
}

/** Invalid opted-in values lose only that claim. The original provider/source rows remain intact. */
export function normalizeTerraValueEnumItems(items:unknown[],request:ObservationRequest):unknown[]{
 if(!request.propertyValueEnums)return items;
 return items.map(item=>{
  if(!object(item)||typeof item.kind!=='string'||!Array.isArray(item.attributes))return item;
  return {...item,attributes:item.attributes.map((attribute:unknown)=>{
   if(!object(attribute)||typeof attribute.id!=='string')return attribute;
   const values=observationPropertyValueEnum(request,item.kind,attribute.id);if(!values)return attribute;
   if(attribute.valueJson===null&&typeof attribute.unknownReason==='string'&&['unreadable','occluded','out-of-frame','not-present-unconfirmed','wrong-face','ambiguous','unsupported','format-invalid'].includes(attribute.unknownReason))return attribute;
   const literal=terraValueEnumLiteral(attribute.valueJson,values);
   if(attribute.unknownReason===null&&literal!==null)return literal===attribute.valueJson?attribute:{...attribute,valueJson:literal};
   return {...attribute,valueJson:null,unknownReason:'format-invalid'};
  })};
 });
}
