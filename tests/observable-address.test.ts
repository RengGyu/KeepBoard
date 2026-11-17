import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogPacks} from '../gamepacks/catalog';
import {photoDefinition} from '../server/photoDefinitions';
import {prepareHostedObservation} from '../server/hostedObservation';
import {publicSceneTarget} from '../shared/restoration';
import {effectiveRecognitionPack} from '../shared/recognition';
import {stateTemplateSHA,validateStoredStateTemplateFilling} from '../shared/stateTemplate';
import {stateTemplateInstructions,stateTemplateWireSchema} from '../server/ai/stateTemplateWire';
import {compactTerraKinds,LEAN_TERRA_PROFILE} from '../server/ai/terraCompact';
import {buildTerraGameBody,decodeTerraGameObservation,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {assembleObservations} from '../server/ai/observationAssembly';
import {manualStateTemplateRelative,projectStateTemplate} from '../shared/stateTemplateProjection';
import {validateGenericRecord} from '../shared/genericRecord';
import {sceneDigest} from '../shared/restorationIdentity';
import {observationPropertyValueEnum} from '../shared/lightweightRecognition';
import {compileObservableAddresses} from '../shared/observableAddress';
import {createRummikubTile,emptyRummikub,projectRummikubRules} from '../shared/rummikub';

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=','base64');
export async function observableFixture(game='kingdomino'){
 const pack=effectiveRecognitionPack(catalogPacks.find(p=>p.id===game)!),definition=photoDefinition(pack),target=publicSceneTarget(pack)!,e:any={id:'observable-photo',scope:'public',kind:'photo',captureEpoch:'observable-epoch',capturedAt:'now',url:'/mock',label:''};
 const plan=await prepareHostedObservation({pack,selection:{kind:TERRA_HIGH_IDENTITY.kind,definitionSHA:definition.definitionSHA,areaId:target.mode==='public-scene'?target.areaIds[0]:'',readingTarget:target,stateTemplate:true},taskId:'observable-task',captureEpoch:e.captureEpoch,evidence:[e],reader:{identity:TERRA_HIGH_IDENTITY,status:async()=>({available:true})} as any,readImage:async()=>({data:png,mimeType:'image/png'})});
 const request=plan.request,t=request.stateTemplate!.template,type=t.boardTypes!.find(t=>t.addressing?.kind==='relative-map')!,k=compactTerraKinds(request,definition,LEAN_TERRA_PROFILE).find(k=>type.slots[0].allowedComponentIds.includes(k.id))!;
 // Fresh opted-in requests give category unknowns an explicit reason row; other properties retain lean x.
 const enumProperties=k.properties.filter(p=>observationPropertyValueEnum(request,k.id,p.id));
 const item={k:k.k,b:[100,100,200,200],f:'f',q:1,u:'s',a:enumProperties.map(p=>({p:p.p,v:null,r:'u'})),x:k.properties.filter(p=>!enumProperties.includes(p)).map(p=>p.p),ar:null};
 const wire:any={v:3,items:[item,{...item,b:[200,200,300,300]}],stateTemplate:{version:'state-template-filling-v2',templateSHA:t.templateSHA,instances:[{instanceId:'map-A',typeId:type.id,imageIndex:0,box_1000:{xmin:50,ymin:50,xmax:900,ymax:900},literalObservationRef:null}],slots:[],relativePlacements:[{instanceId:'map-A',observationRef:'item-1',anchorObservationRef:null,x:-1,y:0,occupiedCells:[{x:-1,y:0},{x:0,y:0}],rotationDegrees:60},{instanceId:'map-A',observationRef:'item-2',anchorObservationRef:null,x:1,y:0,occupiedCells:null,rotationDegrees:null}]}};
 const decode=(w=wire,r=request)=>decodeTerraGameObservation({status:'completed',output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(w)}]}]},r,definition,[],LEAN_TERRA_PROFILE);
 const decoded=decode(),assembled=assembleObservations({request,result:decoded.raw,definition,pack,reader:TERRA_HIGH_IDENTITY,turnInstanceId:'observable-turn',hostedWire:decoded.hostedWire}),session:any={id:'observable-session',turnInstanceId:'observable-turn',captureEpoch:e.captureEpoch,stage:'record',players:[],notes:{public:'preserved'},snapshots:[],preservations:[],evidence:[e],assertions:assembled.assertions.map(a=>({...a,status:'accepted'}))};
 return {pack,definition,e,request,t,type,wire,decode,decoded,assembled,session};
}

test('source-only compiler separates anonymous rows, indexed repeat boards, growing map and fixed shared slots',()=>{
 const template=(id:string)=>catalogPacks.find(p=>p.id===id)!.restorationProfile!.stateTemplate!;
 const rows=template('six-nimmt').boardTypes!.find(t=>t.addressing?.kind==='anonymous-instance')!;
 assert.equal(rows.slots.length,5);assert.deepEqual(rows.slots.map(s=>s.id),['position-1','position-2','position-3','position-4','position-5']);assert(rows.slots.every(s=>s.playerLabel===null));
 const q=template('quacks');assert(q.boardTypes?.some(t=>t.slots.length===53&&t.addressing?.sourcePointer==='/tableModel/pots'));
 for(const [id,unit] of [['kingdomino','square-cell'],['cascadia','hex-axial']]){const t=template(id),b=t.boardTypes!.find(t=>t.addressing?.kind==='relative-map')!;assert.equal(b.slots.length,1);assert.equal(b.slots[0].capacity,null);assert.equal(b.addressing!.unit,unit);assert(!b.slots[0].fixedValues);assert(t.missing.some(s=>s.startsWith('relative-reference-component-unmapped:')));}
 for(const id of ['hanabi','codenames']){const t=template(id);assert(!t.boardTypes?.some(t=>t.addressing?.kind==='relative-map'));assert(t.slots.some(s=>s.addressKind==='fixed'));}
 const qAsset=JSON.parse(readFileSync('public/game-art/real-boards/quacks/board.json','utf8'));assert(qAsset.tableModel.pots);assert(q.legacyTemplates?.every(t=>t.templateSHA===stateTemplateSHA(t)));
});

test('relative map decoder→receipt→projection keeps source identity, signed coordinates, 60-degree rotation and one multi-cell object',async()=>{
 const f=await observableFixture(),raw=sceneDigest(f.session),v=projectStateTemplate({pack:f.pack,...f.session}),r=v.relativePlacements!;
 assert.equal(r.length,2);assert.equal(v.slots.flatMap(s=>s.members).length,2);assert.equal(f.decoded.raw.observations.length,2);assert.equal(r[0].origin,'anonymous-cluster');assert.equal(r[0].instance.ref.ownerId,null);assert.equal(r[0].x,-1);assert.equal(r[0].y,0);assert.equal(r[0].rotationDegrees,60);assert.equal(r[0].occupiedCells!.length,2);assert.notEqual(r[0].member.pieceId,r[1].member.pieceId);assert.equal(r[0].instance.ref.taskId,f.request.taskId);assert.equal(r[0].instance.ref.evidenceId,f.e.id);assert.deepEqual(f.decoded.hostedWire.stateTemplate,f.wire.stateTemplate);assert.deepEqual(validateStoredStateTemplateFilling(f.decoded.raw.stateTemplate!,f.request,f.decoded.raw),f.decoded.raw.stateTemplate);assert.equal(sceneDigest(f.session),raw);
 const schema:any=stateTemplateWireSchema(f.request);assert(schema.required.includes('relativePlacements'));assert.match(stateTemplateInstructions(f.request),/NOT image pixels/);
});

test('only invalid relative claims defer; foreign or mixed origins, contradictory zero, fractional cells and duplicate footprints never edit literal values',async()=>{
 const f=await observableFixture();
 const withAnchor=()=>{const r=structuredClone(f.request);r.stateTemplate!.template.boardTypes![0].addressing!.referenceComponentIds=[f.decoded.raw.observations[0].componentId!];r.stateTemplate!.template.templateSHA=stateTemplateSHA(r.stateTemplate!.template);const w=structuredClone(f.wire);w.stateTemplate.templateSHA=r.stateTemplate!.template.templateSHA;return {r,w};};
 let {r,w}=withAnchor();w.stateTemplate.relativePlacements.forEach((p:any)=>p.anchorObservationRef='item-1');w.stateTemplate.relativePlacements[0].x=0;let d=f.decode(w,r);assert.equal(d.raw.stateTemplate!.relativePlacements!.length,2);
 w.stateTemplate.relativePlacements[1].anchorObservationRef=null;d=f.decode(w,r);assert.equal(d.raw.stateTemplate!.relativePlacements!.length,0);assert(d.raw.stateTemplate!.deferred.some(d=>d.reason==='mixed-relative-origins'));
 ({r,w}=withAnchor());w.stateTemplate.relativePlacements.forEach((p:any)=>p.anchorObservationRef='item-1');d=f.decode(w,r);assert.equal(d.raw.stateTemplate!.relativePlacements!.length,1);assert(d.raw.stateTemplate!.deferred.some(d=>d.reason==='relative-anchor-not-at-origin'));
 for(const edit of [(w:any)=>w.stateTemplate.relativePlacements[0].x=.5,(w:any)=>w.stateTemplate.relativePlacements[0].anchorObservationRef='foreign',(w:any)=>w.stateTemplate.relativePlacements[0].occupiedCells=[{x:0,y:0},{x:0,y:0}],(w:any)=>w.stateTemplate.instances[0].imageIndex=1]){w=structuredClone(f.wire);edit(w);d=f.decode(w);assert(d.raw.stateTemplate!.relativePlacements!.length<2);assert.equal(d.raw.observations.length,2);assert.deepEqual(d.raw.observations,f.decoded.raw.observations);assert.deepEqual(d.hostedWire.stateTemplate,w.stateTemplate);}
 w=structuredClone(f.wire);w.stateTemplate.relativePlacements[0].x=.5;d=f.decode(w);const assembled=assembleObservations({request:f.request,result:d.raw,definition:f.definition,pack:f.pack,reader:TERRA_HIGH_IDENTITY,turnInstanceId:'relative-gap',hostedWire:d.hostedWire}),view=projectStateTemplate({pack:f.pack,assertions:assembled.assertions.map(a=>({...a,status:'accepted' as const})),evidence:[f.e]});assert(view.slots.some(s=>s.issues.some(i=>i.kind==='address'&&i.status==='unknown')),'a rejected optional address remains a reviewable gap, not a silently complete map');
});

test('qualified manual relative token preserves literals/raw/owner and JSON reopen; deleted or foreign anchor is not promoted',async()=>{
 const f=await observableFixture(),v=projectStateTemplate({pack:f.pack,...f.session}),r=v.relativePlacements![0],a=f.session.assertions.find((a:any)=>a.id===r.member.assertionId),p=a.value.pieces.find((p:any)=>p.id===r.member.pieceId),raw=sceneDigest(a.observationReceipts),old=sceneDigest(p.readout),position={anchorObservationRef:null,x:3,y:-2,occupiedCells:[{x:3,y:-2},{x:4,y:-2}],rotationDegrees:0};
 p.stateTemplatePlacement=manualStateTemplateRelative(v.template!,r.instance.typeId===f.type.id?f.type.slots[0].id:'',r.instance.ref,position);validateGenericRecord(a.value,f.pack,a.field,a.evidenceIds);
 const clone=JSON.parse(JSON.stringify(f.session)),after=projectStateTemplate({pack:f.pack,...clone}).relativePlacements!.find(r=>r.member.pieceId===p.id)!;assert.equal(after.basis,'manual');assert.equal(after.x,3);assert.equal(after.y,-2);assert.equal(after.rotationDegrees,0);assert.equal(sceneDigest(a.observationReceipts),raw);assert.equal(sceneDigest(p.readout),old);assert.equal(after.instance.ref.ownerId,null);
 p.stateTemplatePlacement.instance.taskId='foreign';assert(!projectStateTemplate({pack:f.pack,...f.session}).relativePlacements!.some(r=>r.member.pieceId===p.id));assert.throws(()=>validateGenericRecord(a.value,f.pack,a.field,a.evidenceIds,{mode:'ai'}));
});

test('without observable metadata legacy instructions/schema remain unchanged and old slots stay exact',async()=>{
 const f=await observableFixture(),legacy=structuredClone(f.request);delete legacy.stateTemplate!.template.addressingVersion;for(const b of legacy.stateTemplate!.template.boardTypes??[]){delete b.addressing;for(const s of b.slots)delete s.addressKind;}for(const s of legacy.stateTemplate!.template.slots)delete s.addressKind;
 assert(!JSON.stringify(stateTemplateWireSchema(legacy)).includes('relativePlacements'));assert(!stateTemplateInstructions(legacy).includes('Observable addresses:'));
 const off=structuredClone(f.request);delete off.stateTemplate;assert(!JSON.stringify(buildTerraGameBody(off,f.definition,png,'image/png',LEAN_TERRA_PROFILE)).includes('Observable addresses:'));
});

test('native legality separates unordered same-number membership from joker representation and keeps ambiguous run membership/question',()=>{
 const s=emptyRummikub(),tile=(id:string,color:any,number:number)=>createRummikubTile(id,{color,number,evidenceIds:['photo'],region:{x:.1,y:.1,width:.05,height:.08}});
 s.groups=[{id:'seen',label:'',tiles:[tile('a','red',9),tile('b','blue',9),createRummikubTile('joker',{kind:'joker',evidenceIds:['photo']})]}];let v=projectRummikubRules(s);assert.equal(v.groups[0].kind,'group');assert.equal(v.gaps[0].dimension,'joker-representation');assert.deepEqual(v.groups[0].representation,{});assert.equal(s.groups[0].tiles[2].representedColor,null);
 s.groups[0].tiles=s.groups[0].tiles.map(t=>({...t,kind:'joker',color:null,number:null}));v=projectRummikubRules(s);assert.equal(v.groups[0].kind,'unresolved');assert(v.gaps.length);
});
