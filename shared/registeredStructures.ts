import {registeredNodeMap} from './registeredNodeMap';
import {registeredFixedTracks} from './registeredFixedTrack';
import {registeredFixedGrid} from './registeredFixedGrid';
import {sceneDigest} from './restorationIdentity';
import {stateTemplateSHA,type StateTemplate,type StateTemplateSlot} from './stateTemplate';
import type {StateTemplateBoardType} from './stateTemplateInstances';
import type {ObservationBox} from './lightweightRecognition';

export type RegisteredSlotAddress=
 |{kind:'route-segment';routeId:string;fromCityId:string;toCityId:string;printedColor:string;routeLength:number;segmentIndex:number;parallelRouteIds:string[];parallelLane?:{relativeToRouteId:string;side:'left'|'right'}}
 |{kind:'habitat-position';habitatId:string;column:number}
 |{kind:'map-node';nodeId:string;label:string}
 |{kind:'track-stage';stageIndex:number;stageCount:number}
 |{kind:'grid-cell';row:number;column:number}
 |{kind:'container';containerId:string};
export interface RegisteredBoardStructure {pieceRelationships?:import('./registeredPieceRelationships').RegisteredPieceRelationshipDeclaration;kind:'route-map'|'relative-grid'|'habitat-mat'|'fixed-grid'|'fixed-track'|'node-map'|'container';label:string;outline?:ObservationBox;sourcePointers:string[];grid?:{rows:number;columns:number;anchorIsCenter?:false}}
export interface RegisteredStructureRecipe {pieceRelationships?:import('./registeredPieceRelationships').RegisteredPieceRelationshipDeclaration;observedFootprint?:import('./registeredPieceRelationships').RegisteredObservedFootprint;kind:'route-network'|'relative-grid'|'habitat-mats'|'fixed-grid'|'fixed-track'|'node-map';nodeMap?:{modelKey:string;orientation:string};track?:{modelKey:string;orientation:string};grid?:{rows:number;columns:number;orientation:string};label:string;areaId?:string;componentId?:string;referenceComponentIds?:string[];referencePropertyValues?:Record<string,Record<string,string[]>>;parts?:{propertyIds:string[]}[];matPointer?:string;feederAreaId?:string;feederComponentId?:string}
export interface RegisteredStructureData {version:'registered-structures-v1';packId:string;packVersion:string;sourceSHA:string;editionId:string;assetSHA:string;baseTemplateSHA:string;declarationSHA:string;evidence:{url:string;sha256:string;pages:string}[];boardTypes:StateTemplateBoardType[]}
export const registeredStructureDataSHA=(data:RegisteredStructureData)=>sceneDigest({...data,declarationSHA:''});
const bounds=(boxes:ObservationBox[]):ObservationBox=>{const x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y));return {x,y,width:Math.max(...boxes.map(b=>b.x+b.width))-x,height:Math.max(...boxes.map(b=>b.y+b.height))-y};};
const box=(v:number[]):ObservationBox=>({x:v[0],y:v[1],width:v[2],height:v[3]});
const fail=():never=>{throw Error('등록 구조와 공식 자산의 연결을 확인하세요.');};

/** Authoring compiler only: every coordinate comes from the pinned asset, never a photograph. */
export function buildRegisteredStructureTypes(t:StateTemplate,asset:any,recipe:RegisteredStructureRecipe):StateTemplateBoardType[]{
 if(recipe.kind==='node-map')return [registeredNodeMap(t,asset,recipe)];
 if(recipe.kind==='fixed-track')return registeredFixedTracks(t,asset.tableModel?.[recipe.track?.modelKey??'']?.templates,recipe);
 if(recipe.kind==='fixed-grid')return [registeredFixedGrid(t,asset.areas,recipe)];
 const slots=t.slots,area=(id:string)=>asset.areas.find((a:any)=>a.id===id)??fail(),base=(id:string)=>slots.find(s=>s.areaId===id)??fail();
 const structure=(id:string,name:string,ss:StateTemplateSlot[],registration:RegisteredBoardStructure,addressing?:StateTemplateBoardType['addressing']):StateTemplateBoardType=>({id,name,slots:ss,assetBounds:bounds(ss.map(s=>s.box)),registration,...(addressing?{addressing}:{})});
 if(recipe.kind==='route-network'){
  const a=area(recipe.areaId!),sample=base(a.id),routes=asset.network?.routes;if(!Array.isArray(routes)||!routes.length||asset.network.areaId!==a.id||!recipe.componentId||!sample.allowedComponentIds.includes(recipe.componentId))return fail();
  const ss:StateTemplateSlot[]=routes.flatMap((route:any)=>{const parallel=routes.filter((other:any)=>String(other.id)!==String(route.id)&&[other.from,other.to].sort().join('|')===[route.from,route.to].sort().join('|')).map((r:any)=>String(r.id));
   if(!Number.isSafeInteger(route.length)||route.segments?.length!==route.length)return fail();
   return route.segments.map((segment:any)=>{const points=segment.polygon;if(!Array.isArray(points)||points.length<3||!Number.isSafeInteger(segment.index))return fail();const x=Math.min(...points.map((p:number[])=>p[0])),y=Math.min(...points.map((p:number[])=>p[1]));return {...structuredClone(sample),id:`route-${route.id}-segment-${segment.index}`,assetSlotId:null,name:`${route.from} – ${route.to} · ${route.id}/${segment.index}`,boardGroup:'registered-route-map',playerLabel:null,addressKind:'fixed' as const,allowedComponentIds:[recipe.componentId!],allowedPropertyIds:{[recipe.componentId!]:sample.allowedPropertyIds?.[recipe.componentId!]??[]},capacity:1,container:false,ordered:true,order:segment.index-1,box:{x,y,width:Math.max(...points.map((p:number[])=>p[0]))-x,height:Math.max(...points.map((p:number[])=>p[1]))-y},registeredAddress:{kind:'route-segment' as const,routeId:String(route.id),fromCityId:route.from,toCityId:route.to,printedColor:route.color,routeLength:route.length,segmentIndex:segment.index,parallelRouteIds:parallel}};});});
  const type=structure('registered-route-map',recipe.label,ss,{kind:'route-map',label:recipe.label,sourcePointers:['/network/routes']});type.assetBounds=box(a.bounds);return [type];
 }
 if(recipe.kind==='relative-grid'){
  const a=area(recipe.areaId!),sample=base(a.id);if(!recipe.componentId||!sample.allowedComponentIds.includes(recipe.componentId)||!recipe.parts?.length||recipe.parts.some(p=>!p.propertyIds.length||p.propertyIds.some(id=>!t.valueDomains[recipe.componentId!]?.[id])))return fail();
  for(const [component,properties]of Object.entries(recipe.referencePropertyValues??{}))if(!sample.allowedComponentIds.includes(component)||Object.keys(properties).some(id=>!t.valueDomains[component]?.[id]))return fail();
  const s:StateTemplateSlot={...structuredClone(sample),id:'map',assetSlotId:null,name:recipe.label,playerLabel:null,boardGroup:'registered-relative-grid',addressKind:'relative',box:box(a.bounds),capacity:null,container:true,ordered:false};
  const grid=asset.tableModel?.tableZones?.find((z:any)=>z.areaId===a.id)?.grid;
  return [structure('registered-relative-grid',recipe.label,[s],{kind:'relative-grid',label:recipe.label,sourcePointers:['/tableModel/coordinateSystem','/areas/'+asset.areas.indexOf(a)],...(Number.isSafeInteger(grid?.rows)&&Number.isSafeInteger(grid?.columns)?{grid:{rows:grid.rows,columns:grid.columns,anchorIsCenter:false as const}}:{})},{kind:'relative-map',unit:'square-cell',referenceCues:['A visibly identified starting tile or castle anchors (0,0). It is not a mandatory center cell. Without a confirmed anchor use an anonymous visible cluster origin.'],referenceComponentIds:recipe.referenceComponentIds??[],referencePropertyValues:recipe.referencePropertyValues,objectFootprints:{[recipe.componentId]:{parts:structuredClone(recipe.parts),orthogonal:true,rotationFromFirstToSecond:true}},sourcePointer:'/tableModel/coordinateSystem'})];
 }
 const mats=asset.tableModel?.[recipe.matPointer??'mats'];if(!Array.isArray(mats)||!mats.length)return fail();const mat=mats[0],ss:StateTemplateSlot[]=[];
 for(const row of mat.rows??[])for(const [index,id]of (row.cardSlotIds??[]).entries()){const original=slots.find(s=>s.assetSlotId===id)??fail();ss.push({...structuredClone(original),id:`${row.habitat}-${index+1}`,name:`${row.habitat} · ${index+1}`,boardGroup:'registered-habitat-mat',playerLabel:null,addressKind:'anonymous',registeredAddress:{kind:'habitat-position',habitatId:row.habitat,column:index+1}});}
 if(!ss.length)return fail();const matType=structure('registered-habitat-mat',recipe.label,ss,{kind:'habitat-mat',label:recipe.label,sourcePointers:['/tableModel/'+(recipe.matPointer??'mats')]},{kind:'anonymous-instance',unit:'ordered-position'});matType.assetBounds=box(mat.bounds);
 const a=area(recipe.feederAreaId!),sample=base(a.id),feeder:StateTemplateSlot={...structuredClone(sample),id:'members',assetSlotId:null,name:'보이는 먹이통 내용물',boardGroup:'registered-feeder',playerLabel:null,box:box(a.bounds),capacity:null,container:true,ordered:false,allowedComponentIds:[recipe.feederComponentId!],allowedPropertyIds:{[recipe.feederComponentId!]:sample.allowedPropertyIds?.[recipe.feederComponentId!]??[]},registeredAddress:{kind:'container',containerId:a.id}};
 return [matType,structure('registered-feeder','공용 먹이통',[feeder],{kind:'container',label:'공용 먹이통',sourcePointers:['/areas/'+asset.areas.indexOf(a)]})];
}

/** Exact registration augments only an explicitly selected request template. Historical packs are never upgraded. */
export function registeredStructureTemplate(current:StateTemplate,data:RegisteredStructureData):StateTemplate{
 if(current.templateSHA!==stateTemplateSHA(current)||data.version!=='registered-structures-v1'||data.declarationSHA!==registeredStructureDataSHA(data)||data.packId!==current.packId||data.packVersion!==current.packVersion||data.sourceSHA!==current.sourceSHA||data.editionId!==current.editionId||data.assetSHA!==current.asset.sha256||data.baseTemplateSHA!==current.templateSHA)return fail();
 const {legacyTemplates,...base}=structuredClone(current),template:StateTemplate={...base,templateSHA:'',registration:{version:data.version,declarationSHA:data.declarationSHA},slots:[],boardTypes:structuredClone(data.boardTypes),rules:[{kind:'capacity'},{kind:'allowed'},{kind:'uniqueness',maxSlotsPerObject:1}],coverage:'partial'};
 template.templateSHA=stateTemplateSHA(template);return template;
}
