import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {catalogPacks} from '../gamepacks/catalog';
import {prepareHostedObservation} from '../server/hostedObservation';
import {selectRegisteredStructureTemplate} from '../server/registeredStructures';
import {buildTerraGameBody,decodeTerraGameObservation,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {compactTerraKinds,LEAN_TERRA_PROFILE} from '../server/ai/terraCompact';
import {assembleObservations} from '../server/ai/observationAssembly';
import {intentForCommit} from '../server/saveIntent';
import {publicSceneTarget} from '../shared/restoration';
import {effectiveRecognitionPack} from '../shared/recognition';
import {sceneCanonical} from '../shared/restorationIdentity';
import {projectStateTemplate,manualStateTemplateSlot,manualStateTemplateRelative} from '../shared/stateTemplateProjection';
import {registeredStructureBindings} from '../shared/registeredStructureProjection';
import {validateObservationResult,observationPropertyValueEnum} from '../shared/lightweightRecognition';
import {stateTemplateInstanceKey} from '../shared/stateTemplateInstances';
import type {Evidence,Session} from '../shared/types';
import type {GenericRecord} from '../shared/genericRecord';

const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=','base64');
async function prepared(id:string,mode:true|'observation-first'|'registered-structures'|null='registered-structures'){
 const pack=effectiveRecognitionPack(catalogPacks.find(p=>p.id===id)!),readingTarget=publicSceneTarget(pack)!;
 assert.equal(readingTarget.mode,'public-scene');
 const evidence:Evidence={id:'photo',kind:'photo',url:'/synthetic.png',label:'synthetic',scope:'public',capturedAt:'now',captureEpoch:'epoch'};
 const plan=await prepareHostedObservation({pack,evidence:[evidence],captureEpoch:'epoch',taskId:'registered-task',selection:{kind:TERRA_HIGH_IDENTITY.kind,definitionSHA:pack.restorationPolicy!.definitionSHA,areaId:readingTarget.mode==='public-scene'?readingTarget.areaIds[0]:'',readingTarget,...(mode?{stateTemplate:mode}:{})},reader:{identity:TERRA_HIGH_IDENTITY,status:async()=>({kind:TERRA_HIGH_IDENTITY.kind,available:true,cloudSupported:true,identity:TERRA_HIGH_IDENTITY}),read:async()=>{throw Error('provider forbidden');},readCatanScene:async()=>{throw Error('provider forbidden');}},readImage:async()=>({data:image,mimeType:'image/png'})});
 return {pack,plan,evidence};
}
type Fixture=Awaited<ReturnType<typeof prepared>>;
function item(f:Fixture,componentId:string,values:Record<string,unknown>,areaId:string,index=0){
 const kind=compactTerraKinds(f.plan.request,f.plan.definition,LEAN_TERRA_PROFILE).find(k=>k.id===componentId)!;assert(kind);
 const a:any[]=[],x:number[]=[];
 for(const p of kind.properties){const opted=observationPropertyValueEnum(f.plan.request,componentId,p.id);if(Object.hasOwn(values,p.id))a.push({p:p.p,v:JSON.stringify(values[p.id]),...(opted?{r:null}:{})});else if(opted)a.push({p:p.p,v:null,r:'u'});else x.push(p.p);}
 return {k:kind.k,b:[100+index*100,100,170+index*100,170],f:'f',q:null,u:'s',a,x,ar:areaId};
}
const instance=(typeId:string,instanceId:string)=>({instanceId,typeId,imageIndex:0,box_1000:{ymin:50,xmin:50,ymax:950,xmax:950},literalObservationRef:null});
const occupied=(instanceId:string,slotId:string,...observationRefs:string[])=>({instanceId,slotId,state:'occupied',observationRefs,reason:null});
function decode(f:Fixture,items:unknown[],instances:unknown[],slots:unknown[]=[],relativePlacements:unknown[]=[],extra:Record<string,unknown>={}){
 const request=f.plan.request,payload={v:3,items,stateTemplate:{version:'state-template-filling-v2',templateSHA:request.stateTemplate!.template.templateSHA,instances,slots,...extra,...(request.stateTemplate!.template.boardTypes?.some(t=>t.addressing?.kind==='relative-map')?{relativePlacements}:{})},...(request.spatial?{spatial:{version:'spatial-observation-v1',boardInstances:[],placements:[],relations:[],cellStates:[]}}:{})},native={model:TERRA_HIGH_IDENTITY.model,status:'completed',output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(payload)}]}]},before=JSON.stringify(native);
 const decoded=decodeTerraGameObservation(native,request,f.plan.definition,[],LEAN_TERRA_PROFILE);assert.equal(JSON.stringify(native),before);assert.deepEqual(decoded.hostedWire.providerResponse,native);assert.deepEqual(validateObservationResult(decoded.raw,request,f.plan.definition),decoded.raw);
 const assembled=assembleObservations({request,result:decoded.raw,definition:f.plan.definition,pack:f.pack,turnInstanceId:'turn',reader:TERRA_HIGH_IDENTITY,transforms:[],sourceImageSHA:f.plan.sourceImageSHA,hostedWire:decoded.hostedWire}),assertions=assembled.assertions.map(a=>({...a,status:'accepted' as const}));
 const projection=()=>projectStateTemplate({pack:f.pack,assertions,evidence:[f.evidence]});
 return {decoded,assertions,projection,native};
}

test('original and new registered declarations reproduce solely from pinned assets with explicit reading choices',async()=>{
 const source=JSON.parse(await readFile('gamepacks/structure-registrations/source.json','utf8'));
 assert.deepEqual(source.entries.map((r:any)=>r.packId).sort(),['azul','codenames','kingdomino','pandemic','patchwork','sagrada','seven-wonders','ticket-to-ride','wingspan']);
 for(const row of source.entries){const bytes=await readFile(row.assetPath);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),row.assetSHA);assert.equal(createHash('sha256').update(sceneCanonical(JSON.parse(bytes.toString()))).digest('hex'),row.assetContentSHA);
  const off=await prepared(row.packId,null);assert.equal(off.plan.request.stateTemplate,undefined);
  const on=await prepared(row.packId);assert.equal(on.plan.request.stateTemplate!.observationFirst,undefined);assert.match(on.plan.request.stateTemplate!.template.registration!.declarationSHA,/^[a-f0-9]{64}$/);const repeated=await prepared(row.packId);assert.deepEqual(on.plan.request.stateTemplate,repeated.plan.request.stateTemplate);assert.notEqual(on.plan.request.stateTemplate!.template,repeated.plan.request.stateTemplate!.template);
  const body=buildTerraGameBody(on.plan.request,on.plan.definition,image,'image/png',LEAN_TERRA_PROFILE,{},TERRA_HIGH_IDENTITY);assert.match(body.input[0].content[0].text!,/Registered structure addressing is explicitly selected/);assert.equal(body.reasoning.effort,'high');assert.equal(body.model,TERRA_HIGH_IDENTITY.model);
  const changed=structuredClone(on.pack);changed.runtime!.source.sha256='f'.repeat(64);await assert.rejects(selectRegisteredStructureTemplate(changed,{...on.plan.request,sourceSHA:'f'.repeat(64)},on.plan.definition));
 }
});

test('route+segment addresses retain parallel identity and separate printed track paint from original train paint; manual edits win',async()=>{
 const f=await prepared('ticket-to-ride'),x=decode(f,[item(f,'trains',{trainColor:'red'},'map')],[instance('registered-route-map','map-A')],[],[],{routeRuns:[{instanceId:'map-A',routeId:'78',parallelSide:'left',segmentRefs:['item-1',null]}]});
 let view=x.projection(),binding=registeredStructureBindings(view)[0],filled=binding.slots.find(s=>s.members.length)!;
 assert.equal(filled.address.kind,'route-segment');if(filled.address.kind!=='route-segment')throw Error('route address');assert.equal(filled.address.routeId,'78');assert.equal(filled.address.printedColor,'orange');assert.deepEqual(filled.address.parallelRouteIds,['79']);assert.equal(filled.address.fromCityId,'new-york');assert.equal(filled.address.toCityId,'washington');
 assert.equal(x.decoded.raw.observations[0].properties.trainColor.state,'observed');assert.deepEqual(x.decoded.raw.observations[0].properties.trainColor,{state:'observed',value:'red'});
 const receiptBytes=JSON.stringify(x.assertions.flatMap(a=>a.observationReceipts??[])),a=x.assertions.find(a=>(a.value as unknown as GenericRecord).pieces?.length)!,p=(a.value as unknown as GenericRecord).pieces[0];
 p.stateTemplatePlacement=manualStateTemplateSlot(view.template!,'route-79-segment-2',binding.instance.ref);a.basis='user';view=x.projection();binding=registeredStructureBindings(view)[0];filled=binding.slots.find(s=>s.members.some(m=>m.pieceId===p.id))!;
 assert.equal(filled.basis,'manual');assert.equal(filled.address.kind==='route-segment'&&filled.address.routeId,'79');assert.equal(filled.address.kind==='route-segment'&&filled.address.segmentIndex,2);assert.equal(JSON.stringify(x.assertions.flatMap(a=>a.observationReceipts??[])),receiptBytes);
});

test('the formal route IDs retain the eight officially checked printed edges and the new selection is pinned by the actual save-intent path',async()=>{
 const f=await prepared('ticket-to-ride'),type=f.plan.request.stateTemplate!.template.boardTypes![0];
 for(const [id,from,to,color,length]of [['21','calgary','winnipeg','white',6],['48','winnipeg','sault-ste-marie','gray',6],['69','toronto','pittsburgh','gray',2],['78','new-york','washington','orange',2],['79','new-york','washington','black',2],['80','pittsburgh','washington','gray',2],['83','pittsburgh','chicago','orange',3],['84','pittsburgh','chicago','black',3]]as const){
  const slots=type.slots.filter(s=>s.registeredAddress?.kind==='route-segment'&&s.registeredAddress.routeId===id);assert.equal(slots.length,length);const address=slots[0].registeredAddress!;assert.equal(address.kind,'route-segment');if(address.kind==='route-segment'){assert.deepEqual([address.fromCityId,address.toCityId].sort(),[from,to].sort());assert.equal(address.printedColor,color);assert.equal(address.routeLength,length);}
 }
 const session:Session={id:'save-opt-in',name:'Synthetic',createdAt:'now',updatedAt:'now',gamePackId:f.pack.id,gamePackVersion:f.pack.version,gamePack:f.pack,captureEpoch:'epoch',turnInstanceId:'turn',stage:'capture',players:[],evidence:[f.evidence],assertions:[],preservations:[],snapshots:[],notes:{},activity:[],example:false},target=publicSceneTarget(f.pack)!;
 const reading={reader:{kind:TERRA_HIGH_IDENTITY.kind,definitionSHA:f.plan.definition.definitionSHA,areaId:target.mode==='public-scene'?target.areaIds[0]:'',readingTarget:target,stateTemplate:'registered-structures' as const},evidenceIds:['photo']},intent=intentForCommit(session,f.pack,reading);
 assert.equal(intent.reader.stateTemplate,'registered-structures');assert.deepEqual(intent.evidenceIds,['photo']);assert.equal(intentForCommit(session,f.pack,reading).id,intent.id);assert.equal(session.snapshots.length,0);
});

test('Kingdomino ordered halves occupy one same-piece instance, preserve all four rotations and off-center signed anchors',async()=>{
 const f=await prepared('kingdomino');
 for(const [angle,dx,dy]of [[0,1,0],[90,0,1],[180,-1,0],[270,0,-1]]){
  const cells=[{x:-2,y:1},{x:-2+dx,y:1+dy}],relative=[{instanceId:'kingdom-A',observationRef:'item-1',anchorObservationRef:'item-2',x:-2,y:1,occupiedCells:cells,rotationDegrees:angle},{instanceId:'kingdom-A',observationRef:'item-2',anchorObservationRef:'item-2',x:0,y:0,occupiedCells:[{x:0,y:0}],rotationDegrees:null}],x=decode(f,[item(f,'dominoes',{firstTerrain:'forest',firstCrowns:0,secondTerrain:'lake',secondCrowns:2},'kingdom'),item(f,'markers',{markerType:'castle'},'kingdom',1)],[instance('registered-relative-grid','kingdom-A')],[],relative),view=x.projection(),group=registeredStructureBindings(view)[0];
  assert.equal(x.decoded.raw.observations.length,2);assert.deepEqual(group.instance.registration!.grid,{rows:5,columns:5,anchorIsCenter:false});assert.equal(group.footprints.length,1);assert.equal(group.footprints[0].rotationDegrees,angle);assert.deepEqual(group.footprints[0].parts.map(p=>p.cell),cells);assert.deepEqual(group.footprints[0].parts.map(p=>p.propertyIds),[['firstTerrain','firstCrowns'],['secondTerrain','secondCrowns']]);assert.equal(group.footprints[0].anchor?.observationRef,'item-2');
  const a=x.assertions.find(a=>(a.value as unknown as GenericRecord).pieces?.some(p=>p.componentId==='dominoes'))!,p=(a.value as unknown as GenericRecord).pieces.find(p=>p.componentId==='dominoes')!,receipts=JSON.stringify(x.assertions.flatMap(a=>a.observationReceipts??[]));
  p.stateTemplatePlacement=manualStateTemplateRelative(view.template!,'map',group.instance.ref,{anchorObservationRef:'item-2',x:2,y:0,occupiedCells:[{x:2,y:0},{x:2,y:-1}],rotationDegrees:270});a.basis='user';const changed=registeredStructureBindings(x.projection())[0].footprints[0];assert.equal(changed.basis,'manual');assert.deepEqual(changed.parts.map(p=>p.cell),[{x:2,y:0},{x:2,y:-1}]);assert.equal(JSON.stringify(x.assertions.flatMap(a=>a.observationReceipts??[])),receipts);
 }
});

test('habitats belong to distinct anonymous mat instances while feeder members stay shared and source-qualified',async()=>{
 const f=await prepared('wingspan'),x=decode(f,[item(f,'birds',{printedName:'Bird A'},'habitats'),item(f,'birds',{printedName:'Bird B'},'habitats',1),item(f,'food',{foodSymbol:'seed',itemType:'die'},'shared',2)],[instance('registered-habitat-mat','mat-A'),instance('registered-habitat-mat','mat-B'),instance('registered-feeder','feeder')],[occupied('mat-A','forest-1','item-1'),occupied('mat-B','forest-1','item-2'),occupied('feeder','members','item-3')]),groups=registeredStructureBindings(x.projection());
 assert.equal(groups.length,3);assert.equal(new Set(groups.map(g=>g.key)).size,3);for(const g of groups){assert.equal(g.instance.ref.ownerId,null);assert.equal(g.instance.ref.evidenceId,'photo');assert.equal(g.key,stateTemplateInstanceKey(g.instance.ref));}
 const mats=groups.filter(g=>g.instance.registration?.kind==='habitat-mat');assert.deepEqual(mats.map(g=>g.slots.find(s=>s.members.length)!.members[0].observationRef),['item-1','item-2']);assert(mats.every(g=>g.slots.find(s=>s.members.length)!.address.kind==='habitat-position'));
 const feeder=groups.find(g=>g.instance.registration?.kind==='container')!;assert.deepEqual(feeder.slots[0].address,{kind:'container',containerId:'birdfeeder'});assert.deepEqual(feeder.slots[0].members.map(m=>m.observationRef),['item-3']);assert.equal(x.decoded.raw.observations.length,3);
});

test('invalid optional source/footprints/members lose their binding while original physical values and provider bytes survive',async()=>{
 const f=await prepared('kingdomino'),base={instanceId:'K',observationRef:'item-1',anchorObservationRef:'item-2',x:1,y:1,occupiedCells:[{x:1,y:1},{x:2,y:1}],rotationDegrees:0};
 for(const change of [{occupiedCells:[{x:1,y:1}]},{occupiedCells:[{x:1,y:1},{x:2,y:2}]},{rotationDegrees:90},{anchorObservationRef:'missing'},{instanceId:'missing'}]){
  const x=decode(f,[item(f,'dominoes',{firstTerrain:'forest'},'kingdom'),item(f,'markers',{markerType:'castle'},'kingdom',1)],[instance('registered-relative-grid','K')],[],[{...base,...change}]);assert.equal(x.decoded.raw.observations.length,2);assert.equal(x.decoded.raw.stateTemplate!.relativePlacements!.length,0);assert(x.decoded.raw.stateTemplate!.deferred.length);assert.deepEqual(x.decoded.raw.observations[0].properties.firstTerrain,{state:'observed',value:'forest'});
 }
 const unconfirmed=decode(f,[item(f,'dominoes',{firstTerrain:'forest'},'kingdom'),item(f,'markers',{markerType:'king'},'kingdom',1)],[instance('registered-relative-grid','K')],[],[base]);assert.equal(unconfirmed.decoded.raw.stateTemplate!.relativePlacements!.length,0);assert(unconfirmed.decoded.raw.stateTemplate!.deferred.some(d=>d.reason==='unconfirmed-relative-origin'));assert.equal(unconfirmed.decoded.raw.observations.length,2);
 const w=await prepared('wingspan'),x=decode(w,[item(w,'birds',{printedName:'Original'},'habitats')],[instance('registered-habitat-mat','A'),instance('registered-habitat-mat','B'),instance('registered-feeder','F')],[occupied('A','forest-1','item-1'),occupied('B','forest-1','item-1'),occupied('F','members','item-1')]);assert.equal(x.decoded.raw.observations.length,1);assert.equal(x.decoded.raw.stateTemplate!.slots.length,0);assert(x.decoded.raw.stateTemplate!.deferred.some(d=>d.reason==='registered-component-not-allowed'));assert(x.decoded.raw.stateTemplate!.deferred.some(d=>d.reason==='registered-member-in-multiple-slots'));
});


test('registered fixed grids keep visible occupancy independent of printed paint and camera-local player identity',async()=>{
 for(const [id,rows,columns,component,property,value] of [
  ['azul',5,5,'tiles','tileColor','red'],
  ['sagrada',4,5,'dice','dieValue',5],
  ['codenames',5,5,'words','word','MODEL'],
 ] as const){
  const f=await prepared(id),type=f.plan.request.stateTemplate!.template.boardTypes![0];
  assert.deepEqual(type.registration?.grid,{rows,columns});assert.equal(type.slots.length,rows*columns);
  assert.equal(new Set(type.slots.map(s=>s.id)).size,rows*columns);
  assert(type.slots.every(s=>s.playerLabel===null&&!s.fixedValues));
  const last=type.slots.find(s=>s.id===`r${rows}c${columns}`)!;
  assert.deepEqual(last.registeredAddress,{kind:'grid-cell',row:rows,column:columns});
  const x=decode(f,[item(f,component,{[property]:value},last.captureAreaIds[0])],[instance(type.id,'visible')],[occupied('visible',last.id,'item-1')]);
  assert.deepEqual(x.decoded.raw.observations[0].properties[property],{state:'observed',value});
  const placed=registeredStructureBindings(x.projection())[0].slots.find(s=>s.members.length);
  assert.deepEqual(placed?.address,last.registeredAddress);
 }
});

test('a visible stage attachment has one address on its own track without revealing a hidden card face',async()=>{
 const f=await prepared('seven-wonders'),types=f.plan.request.stateTemplate!.template.boardTypes!;
 assert.deepEqual(types.map(t=>t.slots.length),[2,3,4]);
 for(const type of types){
  const count=type.slots.length,last=type.slots[count-1];
  assert.deepEqual(last.registeredAddress,{kind:'track-stage',stageIndex:count,stageCount:count});
  assert.equal(type.registration?.kind,'fixed-track');
  assert.deepEqual(last.allowedComponentIds,['age-cards']);
  assert.equal(last.playerLabel,null);
  assert.equal(last.fixedValues,undefined);
  const x=decode(f,[item(f,'age-cards',{},last.captureAreaIds[0])],[instance(type.id,'visible')],[occupied('visible',last.id,'item-1')]);
  const group=registeredStructureBindings(x.projection())[0];
  assert.equal(group.instance.ref.ownerId,null);
  assert.deepEqual(group.slots.filter(slot=>slot.members.length).map(slot=>[slot.address,slot.members[0].observationRef]),[[last.registeredAddress,'item-1']]);
  assert(group.slots.filter(slot=>!slot.members.length).every(slot=>slot.state==='unanswered'));
 }
});

test('map nodes keep co-located pieces with their original properties and leave unobserved cities unanswered',async()=>{
 const f=await prepared('pandemic'),type=f.plan.request.stateTemplate!.template.boardTypes![0];
 assert.equal(type.registration?.kind,'node-map');assert.equal(type.slots.length,48);
 const atlanta=type.slots.find(s=>s.id==='atlanta')!;
 assert.deepEqual(atlanta.registeredAddress,{kind:'map-node',nodeId:'atlanta',label:'Atlanta'});
 assert.equal(atlanta.capacity,null);
 const x=decode(f,[item(f,'disease',{diseaseColor:'red'},'world'),item(f,'pieces',{pieceType:'pawn'},'world',1)],
  [instance(type.id,'map')],[occupied('map','atlanta','item-1','item-2')]);
 const group=registeredStructureBindings(x.projection())[0],city=group.slots.find(s=>s.members.length)!;
 assert.deepEqual(city.address,atlanta.registeredAddress);assert.deepEqual(city.members.map(m=>m.observationRef),['item-1','item-2']);
 assert(group.slots.filter(s=>s!==city).every(s=>s.state==='unanswered'));
 assert.deepEqual(x.decoded.raw.observations[0].properties.diseaseColor,{state:'observed',value:'red'});
 assert.equal(group.instance.ref.ownerId,null);
});

test('compact route runs contain only directly observed, individually addressed members and preserve native provider data',async()=>{
 const f=await prepared('ticket-to-ride'),request=f.plan.request,t=request.stateTemplate!.template;
 const body=buildTerraGameBody(request,f.plan.definition,image,'image/png',LEAN_TERRA_PROFILE,{},TERRA_HIGH_IDENTITY);
 assert.match(body.input[0].content[0].text!,/routeTable/);
 type Schema={properties:{stateTemplate:{required:string[];properties:Record<string,unknown>}}};
 assert((body.text.format.schema as Schema).properties.stateTemplate.required.includes('routeRuns'));
 const items=[item(f,'trains',{trainColor:'red'},'map'),item(f,'trains',{trainColor:'blue'},'map',1)];
 const original={version:'state-template-filling-v2',templateSHA:t.templateSHA,instances:[instance('registered-route-map','board')],slots:[],
  routeRuns:[{routeId:'78',instanceId:'board',parallelSide:'left',segmentRefs:[null,'item-1']},{routeId:'79',instanceId:'board',parallelSide:'right',segmentRefs:['item-2',null]},
   {routeId:'78',instanceId:'board',segmentRefs:['item-1']}]};
 const payload={v:3,items,stateTemplate:original,...(request.spatial?{spatial:{version:'spatial-observation-v1',boardInstances:[],placements:[],relations:[],cellStates:[]}}:{})};
 const native={model:TERRA_HIGH_IDENTITY.model,status:'completed',output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(payload)}]}]};
 const decoded=decodeTerraGameObservation(native,request,f.plan.definition,[],LEAN_TERRA_PROFILE);
 assert.deepEqual(decoded.hostedWire.providerResponse,native);
 assert.deepEqual(decoded.raw.stateTemplate!.slots.map(s=>[s.slotId,s.observationRefs]),[['route-78-segment-2',['item-1']],['route-79-segment-1',['item-2']]]);
 assert(decoded.raw.stateTemplate!.deferred.some(d=>d.reason==='invalid-registered-route-run'));
 const other=await prepared('kingdomino'),ordinary=buildTerraGameBody(other.plan.request,other.plan.definition,image,'image/png',LEAN_TERRA_PROFILE,{},TERRA_HIGH_IDENTITY);
 assert(!Object.hasOwn((ordinary.text.format.schema as Schema).properties.stateTemplate.properties,'routeRuns'));
});
