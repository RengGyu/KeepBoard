import test from 'node:test';
import assert from 'node:assert/strict';
import {compileObservationTask,validateObservationResult,type ObservationRequest,type PhotoDefinition,type TerraReaderIdentity} from '../shared/lightweightRecognition';
import {buildTerraGameBody,decodeTerraGameObservation,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {compactTerraKinds,COMPACT_TERRA_PROFILE,LEAN_TERRA_PROFILE} from '../server/ai/terraCompact';
import {fixture} from './fixtures/spatial/builders';
import {componentPresentation} from '../shared/readouts/componentPresentation';

const definition:PhotoDefinition={version:'game-photo-definition-v1',gameId:'synthetic',packId:'synthetic',packVersion:'1',editionId:'base',sourceSHA:'b'.repeat(64),definitionSHA:'c'.repeat(64),nativeBridge:null,readoutSchema:null,areas:[{id:'table',partition:'common_public',fields:[],componentIds:['alpha','beta','gamma']}],components:['alpha','beta','gamma'].map(id=>({id,manualPropertyIds:[],properties:['note','terrain'].map(id=>({id,label:id,type:'text' as const,acquisition:'visible' as const,sourceText:'synthetic'}))}))};
const request:ObservationRequest={version:'lightweight-observation-v1',taskId:'enum-test',gameId:'synthetic',packId:'synthetic',editionId:'base',sourceSHA:definition.sourceSHA,definitionSHA:definition.definitionSHA,areaId:'table',scope:{partition:'common_public',ownerId:null,captureEpoch:'epoch'},images:[{evidenceId:'photo',inputId:'photo',sha256:'a'.repeat(64),width:1000,height:800,transformId:null}],allowedComponents:['alpha','beta','gamma'],allowedPropertyIds:{alpha:['note','terrain'],beta:['note','terrain'],gamma:['note','terrain']},propertyValueEnums:{alpha:{terrain:['forest','lake']},beta:{terrain:['mine']}},referenceSetId:null,geometryFrameId:null};
const profiles:TerraReaderIdentity['adapterVersion'][]=['literal-named-fill-original-v1','literal-named-fill-unit-original-v2',COMPACT_TERRA_PROFILE,'literal-named-detail-unit-original-v4','literal-named-fill-unit-marks-v5',LEAN_TERRA_PROFILE];
const compact=(profile:string)=>profile===COMPACT_TERRA_PROFILE||profile===LEAN_TERRA_PROFILE;
const envelope=(payload:unknown)=>({model:'gpt-6.1-terra',status:'completed',output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(payload)}]}]});
function wire(profile:TerraReaderIdentity['adapterVersion'],kind='alpha',value:string|null='forest',reason:string|null=null,req=request){
 if(compact(profile)){
  const mapping=compactTerraKinds(req,definition,profile as typeof COMPACT_TERRA_PROFILE),k=mapping.find(k=>k.id===kind)!;
  return {k:k.k,b:[100,100,200,200],f:'f',q:null,u:'s',a:[{p:k.properties.find(p=>p.id==='note')!.p,v:JSON.stringify('free text'),...(profile===LEAN_TERRA_PROFILE?{}:{r:null})},{p:k.properties.find(p=>p.id==='terrain')!.p,v:value,...(profile===LEAN_TERRA_PROFILE&&!req.propertyValueEnums?.[kind]?.terrain?{}:{r:reason})}],...(profile===LEAN_TERRA_PROFILE?{x:[]}:{})};
 }
 return {kind,box_1000:{ymin:100,xmin:100,ymax:200,xmax:200},face:'front',quantity:null,...(profile==='literal-named-fill-original-v1'?{}:{physicalUnit:'single'}),attributes:[{id:'note',valueJson:JSON.stringify('free text'),unknownReason:null},{id:'terrain',valueJson:value,unknownReason:reason}]};
}
const payload=(profile:string,items:unknown[])=>({...compact(profile)?{v:3}:{},items});
const schema=(profile:TerraReaderIdentity['adapterVersion'],req=request)=>buildTerraGameBody(req,definition,Buffer.from('synthetic'),'image/png',profile,{},TERRA_HIGH_IDENTITY).text.format.schema as any;

// Small generic evaluator for the supported schema keywords exercised by these contract examples.
function matches(s:any,value:any):boolean{
 if(s.anyOf&&!s.anyOf.some((branch:any)=>matches(branch,value)))return false;
 const types=Array.isArray(s.type)?s.type:s.type?[s.type]:[];
 if(types.length&&!types.some((type:string)=>type==='null'?value===null:type==='array'?Array.isArray(value):type==='object'?value!==null&&typeof value==='object'&&!Array.isArray(value):type==='integer'?Number.isInteger(value):typeof value===type))return false;
 if(s.enum&&!s.enum.some((v:unknown)=>JSON.stringify(v)===JSON.stringify(value)))return false;
 if(typeof value==='number'&&(s.minimum!==undefined&&value<s.minimum||s.maximum!==undefined&&value>s.maximum))return false;
 if(Array.isArray(value))return !(s.minItems!==undefined&&value.length<s.minItems||s.maxItems!==undefined&&value.length>s.maxItems)&&value.every(v=>matches(s.items,v));
 if(value!==null&&typeof value==='object'&&s.properties){if(s.required?.some((key:string)=>!Object.hasOwn(value,key)))return false;return Object.keys(value).every(key=>Object.hasOwn(s.properties,key)?matches(s.properties[key],value[key]):s.additionalProperties!==false);}
 return true;
}
function strict(s:any):void{
 assert(!['if','then','else','oneOf','allOf','not'].some(key=>Object.hasOwn(s,key)));
 if(s.enum)assert(s.enum.every((value:unknown)=>typeof value!=='string'||!value.includes('"')),'strict provider enum literals cannot contain quote characters');
 if(s.properties){assert.equal(s.additionalProperties,false);assert.deepEqual(s.required,Object.keys(s.properties));Object.values(s.properties).forEach(strict);}
 if(s.items)strict(s.items);if(s.anyOf){assert(s.anyOf.length);s.anyOf.forEach(strict);}
}

test('only exact current declarations and selected category fields pin independent allowed strings',()=>{
 const f=fixture('kingdomino','kingdom'),canonical=['wheat field','forest','lake','grasslands','swamp','mine'];
 assert.deepEqual(f.request.propertyValueEnums,{dominoes:{firstTerrain:canonical,secondTerrain:canonical}});
 assert.notEqual(f.request.propertyValueEnums!.dominoes.firstTerrain,componentPresentation(f.pack,'dominoes')!.allowedValues!.firstTerrain);
 const pack=structuredClone(f.pack),d=structuredClone(f.definition);pack.runtime!.source!.sha256='e'.repeat(64);d.sourceSHA='e'.repeat(64);
 const compile=(pack_=pack,definition_=d)=>compileObservationTask({pack:pack_,definition:definition_,areaId:'kingdom',taskId:'enum-pin',scope:f.request.scope,images:f.request.images});
 assert.equal(compile().propertyValueEnums,undefined,'a different source pin cannot borrow current allowed values');
 const selected=structuredClone(f.pack);selected.photoReadingPolicy={definitionSHA:f.definition.definitionSHA,policySHA:'f'.repeat(64),areas:{kingdom:{dominoes:['firstCrowns'],markers:f.request.allowedPropertyIds.markers}}};
 assert.equal(compile(selected,f.definition).propertyValueEnums,undefined,'unrequested category values are not exposed');
 assert.equal(fixture('blokus','board').request.propertyValueEnums,undefined);
});

test('all Terra profiles scope plain enum alternatives by kind and preserve unlisted free text',()=>{
 for(const profile of profiles){
  const s=schema(profile);assert.equal(s.type,'object');assert.equal(s.anyOf,undefined);strict(s);
  for(const [kind,value,expected]of [['alpha','forest',true],['alpha','mine',false],['beta','mine',true],['beta','forest',false],['gamma','anything printed',true]]as const){
   assert.equal(matches(s,payload(profile,[wire(profile,kind,kind==='gamma'?JSON.stringify(value):value)])),expected,profile+' '+kind+' '+value);
  }
  for(const value of ['"forest"','Forest','forest ','"Forest"','"forest" ','0','null','"wheat"','{'])assert.equal(matches(s,payload(profile,[wire(profile,'alpha',value)])),false,profile+' disallows '+value);
  const body=buildTerraGameBody(request,definition,Buffer.from('synthetic'),'image/png',profile,{},TERRA_HIGH_IDENTITY),text=body.input[0].content[0].text!;
  assert.equal(text.split('\n').filter(line=>line.includes('never return an out-of-list value')).length,1);
  assert.equal(body.reasoning.effort,'high');assert.equal(body.model,TERRA_HIGH_IDENTITY.model);assert.equal(body.service_tier,'default');
 }
});

test('the actual opted-in request passes the provider quote restriction for every Terra profile',()=>{
 const f=fixture('kingdomino','kingdom');
 for(const profile of profiles){
  const body=buildTerraGameBody(f.request,f.definition,Buffer.from('synthetic'),'image/png',profile,{},TERRA_HIGH_IDENTITY);
  strict(body.text.format.schema);
  const oldSchema=structuredClone(body.text.format.schema)as any;
  let encoded=0;
  const restoreOldEncoding=(node:any):void=>{if(!node||typeof node!=='object')return;if(Array.isArray(node.enum)&&node.enum.includes('forest')){node.enum=node.enum.map((value:string)=>JSON.stringify(value));encoded++;}Object.values(node).forEach(restoreOldEncoding);};
  restoreOldEncoding(oldSchema);assert(encoded>0);
  assert.throws(()=>strict(oldSchema),/quote characters/,profile+' would reject the former encoded enum');
 }
});

test('enum unknown rows require actual null with a non-null reason; strict fields remain required',()=>{
 for(const profile of profiles){const s=schema(profile),reason=compact(profile)?'o':'occluded';
  assert(matches(s,payload(profile,[wire(profile,'alpha',null,reason)])),profile);
  for(const [value,why]of [[null,null],['forest',reason],[null,'not-a-reason']]as const)assert(!matches(s,payload(profile,[wire(profile,'alpha',value,why)])),profile);
  const row=wire(profile)as any;
  if(compact(profile))delete row.a[1].r;else delete row.attributes[1].unknownReason;
  assert(!matches(s,payload(profile,[row])),profile+' missing required reason');
  const extra=wire(profile)as any;extra.extra=true;assert(!matches(s,payload(profile,[extra])));
 }
 const row=wire(LEAN_TERRA_PROFILE)as any;row.a.pop();row.x=[1];assert(!matches(schema(LEAN_TERRA_PROFILE),payload(LEAN_TERRA_PROFILE,[row])),'opted-in code cannot use legacy reasonless x');
});

test('enum decoding preserves observed strings, explicit unknown reasons, other values and immutable wire',()=>{
 for(const profile of profiles){
  const native=envelope(payload(profile,[wire(profile),wire(profile,'beta',null,compact(profile)?'a':'ambiguous')])),before=structuredClone(native);
  const decoded=decodeTerraGameObservation(native,request,definition,[],profile),[a,b]=decoded.raw.observations;
  assert.equal(a.componentId,'alpha');assert.equal(b.componentId,'beta');assert.deepEqual(a.properties.terrain,{state:'observed',value:'forest'});assert.deepEqual(b.properties.terrain,{state:'unknown',value:null,reason:'ambiguous'});
  assert.deepEqual(a.properties.note,{state:'observed',value:'free text'});assert.deepEqual(decoded.hostedWire.providerResponse,before);assert.deepEqual(native,before);
  assert.deepEqual(validateObservationResult(decoded.raw,request,definition),decoded.raw);
 }
});

test('out-of-list and malformed plain or historical values lose only that enum claim, with raw provenance retained',()=>{
 for(const profile of profiles)for(const value of ['mine','"mine"','Forest','"Forest"','forest ','{','0','null','"forest" ']){
  const native=envelope(payload(profile,[wire(profile,'alpha',value)])),decoded=decodeTerraGameObservation(native,request,definition,[],profile);
  assert.equal(decoded.raw.observations.length,1,profile+' '+value);
  assert.deepEqual(decoded.raw.observations[0].properties.terrain,{state:'unknown',value:null,reason:'format-invalid'});
  assert.deepEqual(decoded.raw.observations[0].properties.note,{state:'observed',value:'free text'});
  assert(decoded.hostedWire.deferred.some(d=>d.property==='terrain'&&d.reason==='format-invalid'));assert.deepEqual(decoded.hostedWire.providerResponse,native);
 }
});

test('plain enum strings decode to the historical stored form without rewriting either provider response',()=>{
 for(const profile of profiles){
  const oldNative=envelope(payload(profile,[wire(profile,'alpha','"forest"')])),oldBefore=structuredClone(oldNative);
  const newNative=envelope(payload(profile,[wire(profile,'alpha','forest')])),newBefore=structuredClone(newNative);
  const oldDecoded=decodeTerraGameObservation(oldNative,request,definition,[],profile),newDecoded=decodeTerraGameObservation(newNative,request,definition,[],profile);
  assert.deepEqual(newDecoded.raw,oldDecoded.raw,profile+' old/new stored values');
  assert.deepEqual(newDecoded.raw.observations[0].properties.terrain,{state:'observed',value:'forest'});
  assert.deepEqual(oldDecoded.hostedWire.providerResponse,oldBefore);assert.deepEqual(newDecoded.hostedWire.providerResponse,newBefore);
  assert.deepEqual(oldNative,oldBefore);assert.deepEqual(newNative,newBefore);
  if(compact(profile))assert.deepEqual(newDecoded.hostedWire.items,oldDecoded.hostedWire.items);
  else {assert.deepEqual(newDecoded.hostedWire.items,[wire(profile,'alpha','forest')]);assert.deepEqual(oldDecoded.hostedWire.items,[wire(profile,'alpha','"forest"')]);}
 }
});

test('requests without pinned enums retain historical free-text decoding and exact request-body bytes',()=>{
 const {propertyValueEnums:_,...oldRequest}=request;
 for(const profile of profiles){
  const oldBody=buildTerraGameBody(oldRequest,definition,Buffer.from('synthetic'),'image/png',profile);
  assert.deepEqual(oldBody,buildTerraGameBody({...oldRequest,propertyValueEnums:{}},definition,Buffer.from('synthetic'),'image/png',profile));
  assert(!oldBody.input[0].content[0].text!.includes('never return an out-of-list value'));
  const native=envelope(payload(profile,[wire(profile,'alpha','"Forest"',null,oldRequest)])),decoded=decodeTerraGameObservation(native,oldRequest,definition,[],profile);
  assert.deepEqual(decoded.raw.observations[0].properties.terrain,{state:'observed',value:'Forest'});
  assert.deepEqual(validateObservationResult(decoded.raw,oldRequest,definition),decoded.raw);
  assert.throws(()=>validateObservationResult(decoded.raw,request,definition),/고정된 관측 허용 값/);
  const bare=envelope(payload(profile,[wire(profile,'alpha','forest',null,oldRequest)])),invalid=decodeTerraGameObservation(bare,oldRequest,definition,[],profile);
  assert.deepEqual(invalid.raw.observations[0].properties.terrain,compact(profile)?{state:'unknown',value:null,reason:'format-invalid'}:{state:'observed',value:'forest'},profile+' preserves the existing compact/named free-text distinction');
  assert.deepEqual(invalid.hostedWire.providerResponse,bare);
 }
});

test('invalid enum metadata fails before a provider call instead of borrowing another property or kind',()=>{
 const invalidEnums:NonNullable<ObservationRequest['propertyValueEnums']>[]=[{other:{terrain:['forest']}},{alpha:{missing:['forest']}},{alpha:{note:[]}},{alpha:{terrain:['forest','forest']}},{alpha:{terrain:['"forest"']}}];
 for(const enums of invalidEnums)assert.throws(()=>schema(LEAN_TERRA_PROFILE,{...request,propertyValueEnums:enums}));
 const invalid=wire(LEAN_TERRA_PROFILE,'alpha',null,null);assert.throws(()=>decodeTerraGameObservation(envelope(payload(LEAN_TERRA_PROFILE,[invalid])),request,definition,[],LEAN_TERRA_PROFILE));
 const reasonless=wire(LEAN_TERRA_PROFILE)as any;reasonless.a.pop();reasonless.x=[1];assert.throws(()=>decodeTerraGameObservation(envelope(payload(LEAN_TERRA_PROFILE,[reasonless])),request,definition,[],LEAN_TERRA_PROFILE));
});
