import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import type {ObservedStateStructure,ObservedStateStructureView,ObservedStructureKind} from '../shared/observedStructure';
import type {StateTemplateMember} from '../shared/stateTemplateProjection';
import {OBSERVED_AXIS_RANGE_RATIO,resolveObservedLineAxis,resolveObservedLineDirection,applyObservedInputOrder,nestObservedViews,observedStructureSourceKey} from '../shared/observedStructureRelations';
import {projectStateTemplate,resolveObservedOrderRule} from '../shared/stateTemplateProjection';
import {stateTemplateSHA} from '../shared/stateTemplate';
import {sceneDigest} from '../shared/restorationIdentity';
import {observationFixture} from './observation-first.test';
import {catalogPacks} from '../gamepacks/catalog';
import {effectiveRecognitionPack} from '../shared/recognition';
import {decodeTerraGameObservation} from '../server/ai/terraGameReader';
import {assembleObservations} from '../server/ai/observationAssembly';
const refs=['item-1','item-2','item-3'];
const members=(values:(number|null)[]):StateTemplateMember[]=>values.map((n,i)=>({assertionId:'a',pieceId:'p'+i,observationRef:refs[i],componentId:'cards',taskId:'task',effectiveValues:{value:{status:n===null?'unknown':'known',value:n,basis:n===null?'unknown':'observation',rawValue:n}}}));
const order={propertyId:'value',direction:'ascending' as const};

test('geometry axis ratio2 and numerical-span thresholds are fixed before any saved fixture replay',()=>{
 assert.equal(OBSERVED_AXIS_RANGE_RATIO,2);
 for(const [x,y,axis]of [[2,1,'x'],[1,2,'y'],[2-1e-6,1,null],[1,2-1e-6,null],[2+1e-6,1,'x'],[1,2+1e-6,'y'],[1,1,null],[0,0,null],[1e-9,0,null],[2e-9,0,'x']]as const){const r=resolveObservedLineAxis([{x:0,y:0},{x,y}]);assert.equal(r.axis,axis,JSON.stringify({x,y}));assert.equal(r.status,axis?'resolved':'ambiguous');assert.equal(r.rangeRatioThreshold,2);assert.equal(r.xRange,x);assert.equal(r.yRange,y);}
 assert.equal(resolveObservedLineAxis([{x:.5,y:.5}]).axis,null);assert.equal(resolveObservedLineAxis([]).axis,null);
});

test('line direction compares forward/reverse only; both/neither/unknown/no-rule keep ambiguity and values intact',()=>{
 for(const [values,status,orientation]of [[[1,2,3],'resolved','forward'],[[3,2,1],'resolved','reverse'],[[1,1,1],'both',null],[[1,3,2],'neither',null],[[1,null,3],'unknown',null]]as const){const m=members([...values]),before=JSON.stringify(m),r=resolveObservedLineDirection(m,order);assert.equal(r.status,status);assert.equal(r.orientation,orientation);assert.equal(r.basis,status==='resolved'?'rule-direction':null);assert.equal(JSON.stringify(m),before);assert.equal(r.candidates.length,2);}
 assert.equal(resolveObservedLineDirection(members([3,2,1]),{...order,direction:'descending'}).orientation,'forward');assert.equal(resolveObservedLineDirection(members([1,2,3]),undefined).status,'no-rule');assert.equal(resolveObservedLineDirection(members([]),order).status,'unknown');
});

async function lineFixture(values:(number|null)[],options:{stored?:boolean;kind?:string;modelOrder?:string;points?:number[][]}={}){
 const f=await observationFixture();if(options.stored===false){f.t.observation!.regions[0].checks=[];f.t.rules=f.t.rules.filter(r=>r.kind!=='order');f.t.templateSHA=stateTemplateSHA(f.t);}
 const w=structuredClone(f.wire);w.items=w.items.slice(0,3);w.stateTemplate.templateSHA=f.t.templateSHA;w.stateTemplate.structures=[{...w.stateTemplate.structures[0],kind:options.kind??'row',order:options.modelOrder??'unknown'}];for(const [i,v]of values.entries()){w.items[i].a=v===null?[]:[{p:f.prop.p,v:String(v)}];w.items[i].x=f.k.properties.filter(p=>v===null||p.p!==f.prop.p).map(p=>p.p);const [x,y]=options.points?.[i]??[.1+i*.2,.1];w.items[i].b=[y*1000,x*1000,y*1000+40,x*1000+40];}
 const made=f.make(w);return {...f,...made,w};
}
const repin=(pack:any)=>{const p=pack.restorationProfile;p.stateTemplate.templateSHA=stateTemplateSHA(p.stateTemplate);p.pin.profileSHA=sceneDigest({...p,pin:{...p.pin,profileSHA:''}});};
const currentRulePack=(f:Awaited<ReturnType<typeof lineFixture>>,direction:'ascending'|'descending'='ascending')=>{const pack=structuredClone(f.pack);pack.restorationProfile!.stateTemplate=structuredClone(f.t);pack.restorationProfile!.stateTemplate!.observation!.regions[0].checks=[{kind:'order',propertyId:f.prop.id,direction,effect:'question-only'}];repin(pack);return pack;};

test('model kind mismatch uses y-axis monotonicity, never x sorting; only unique declared direction may reverse it',async()=>{
 const points=[[.2,.6],[.2,.4],[.2,.1]],f=await lineFixture([3,2,1],{modelOrder:'observed',points}),before=sceneDigest(f.session),v=projectStateTemplate({pack:f.pack,...f.session}).observedStructures![0];assert.equal(v.displayOrder!.axis,'y');assert.equal(v.lineDirection!.orientation,'reverse');assert.equal(v.displayOrder!.basis,'rule-direction');assert.equal(v.displayOrder!.reason,'kind-axis-mismatch');assert(v.issues.some(i=>i.reason==='observed-kind-axis-mismatch'));assert(!v.issues.some(i=>i.reason==='observed-order-geometry-conflict'||i.reason==='observed-order-differs-declaration'));assert.deepEqual(v.displayMembers.map(m=>m.observationRef),[...refs].reverse());assert.deepEqual(v.structure.memberRefs,refs);assert.equal(v.structure.kind,'row');assert.equal(sceneDigest(f.session),before);
 const unknown=await lineFixture([3,2,1],{points});const u=projectStateTemplate({pack:unknown.pack,...unknown.session}).observedStructures![0];assert.equal(u.displayOrder!.axis,'y');assert.equal(u.lineDirection!.status,'unknown');assert.deepEqual(u.displayMembers.map(m=>m.observationRef),refs);
});

test('ambiguous/nonmonotonic geometry, both/neither/unknown and missing bbox remain questions without old numeric double judgment',async()=>{
 const cases=[{values:[3,2,1],points:[[.1,.1],[.3,.3],[.5,.5]],modelOrder:'observed',status:'unknown'}, {values:[3,2,1],points:[[.1,.1],[.5,.1],[.3,.1]],modelOrder:'observed',status:'unknown'}, {values:[1,1,1],status:'both'}, {values:[1,3,2],status:'neither'}, {values:[1,null,3],status:'unknown'}];
 for(const c of cases){const f=await lineFixture(c.values,c),before=sceneDigest(f.session),v=projectStateTemplate({pack:f.pack,...f.session}).observedStructures![0];assert.equal(v.lineDirection!.status,c.status);assert(v.issues.some(i=>i.reason==='observed-line-direction-'+c.status));assert(!v.issues.some(i=>i.reason==='observed-order-differs-declaration'));assert.deepEqual(v.displayMembers.map(m=>m.observationRef),refs);assert.equal(sceneDigest(f.session),before);}
 const f=await lineFixture([3,2,1]);f.w.items[1].b=null;const made=f.make(f.w),v=projectStateTemplate({pack:f.pack,...made.session}).observedStructures![0];assert.equal(v.lineDirection!.status,'unknown');assert.equal(v.displayOrder!.basis,null);assert.deepEqual(v.displayMembers.map(m=>m.observationRef),refs);
});

test('current exact-pinned area order is an overlay; stored rule wins, no declared rule means no direction selection',async()=>{
 const f=await lineFixture([3,2,1],{stored:false}),before=sceneDigest(f.session),pack=currentRulePack(f),v=projectStateTemplate({pack,...f.session}).observedStructures![0];assert.equal(v.lineDirection!.orientation,'reverse');assert.equal(v.orderRule!.source,'current-pack');assert.equal(v.orderRule!.sourceAreaId,'rows');assert.equal(v.orderRule!.profileSHA,pack.restorationProfile!.pin.profileSHA);assert.deepEqual(v.displayMembers.map(m=>m.observationRef),[...refs].reverse());assert.equal(sceneDigest(f.session),before);
 const without=currentRulePack(f);without.restorationProfile!.stateTemplate!.observation!.regions[0].checks=[];without.restorationProfile!.stateTemplate!.rules=[];repin(without);const noRule=projectStateTemplate({pack:without,...f.session}).observedStructures![0];assert.equal(noRule.orderRule,undefined);assert.equal(noRule.lineDirection,undefined);assert.equal(noRule.displayOrder!.basis,'input-geometry');
 const stored=await lineFixture([3,2,1]),opposite=currentRulePack(stored,'descending'),s=projectStateTemplate({pack:opposite,...stored.session}).observedStructures![0];assert.equal(s.orderRule!.source,'stored-request');assert.equal(s.orderRule!.direction,'ascending');assert.equal(s.lineDirection!.orientation,'reverse');
});

test('current order overlay rejects foreign pins/asset/area/component/property, mixed areas and conflicting declarations',async()=>{
 const f=await lineFixture([3,2,1],{stored:false}),original=f.session.assertions[0].observationReceipts[0],structure=f.decoded.raw.stateTemplate!.structures![0],valid=currentRulePack(f),mutations:{name:string;change:(p:any,r:any,s:any)=>void;repin?:boolean}[]=[
  {name:'pack',change:p=>p.id='foreign'}, {name:'version',change:p=>p.version='foreign'}, {name:'source',change:p=>p.runtime.source.sha256='foreign'}, {name:'edition',change:p=>p.runtime.source.editionId='foreign'},
  {name:'assetSHA',change:p=>p.restorationProfile.stateTemplate.asset.sha256='foreign',repin:true}, {name:'assetVariant',change:p=>p.restorationProfile.stateTemplate.asset.variant='foreign',repin:true}, {name:'templatePin',change:p=>p.restorationProfile.stateTemplate.templateSHA='foreign'}, {name:'profilePin',change:p=>p.restorationProfile.pin.profileSHA='foreign'},
  {name:'requestSource',change:(_p,r)=>r.request.sourceSHA='foreign'}, {name:'area',change:(_p,r)=>r.result.observations.forEach((o:any)=>o.sourceAreaId='reveal')}, {name:'mixedArea',change:(_p,r)=>r.result.observations[0].sourceAreaId='reveal'},
  {name:'component',change:(_p,r)=>r.result.observations[0].componentId='foreign'}, {name:'property',change:(_p,r)=>r.request.allowedPropertyIds.cards=[]}, {name:'partition',change:(_p,r)=>r.request.scope.partition='owner_private'}, {name:'image',change:(_p,_r,s)=>s.imageIndex=1}, {name:'qualifiedSource',change:(_p,_r,s)=>s.ref.inputSHA='foreign'}, {name:'qualifiedOwner',change:(_p,_r,s)=>s.ref.ownerId='foreign'},
  {name:'domain',change:p=>p.restorationProfile.stateTemplate.valueDomains.cards[f.prop.id].min=-999,repin:true}, {name:'conflict',change:p=>p.restorationProfile.stateTemplate.observation.regions[0].checks.push({kind:'order',propertyId:f.prop.id,direction:'descending',effect:'question-only'}),repin:true}
 ];
 assert(resolveObservedOrderRule(valid,original,structure));assert.equal(resolveObservedOrderRule(valid,original,structure,{propertyId:f.prop.id,direction:'descending'})!.source,'current-pack','an undeclared injected argument is not a stored rule');for(const test of mutations){const p=structuredClone(valid),r=structuredClone(original),s=structuredClone(structure);test.change(p,r,s);if(test.repin)repin(p);assert.equal(resolveObservedOrderRule(p,r,s),undefined,test.name);}
 const slots=structuredClone(valid);slots.restorationProfile!.stateTemplate!.observation!.regions[0].checks=[];const area='synthetic-declared-area',binding=slots.runtime!.fieldBindings.find(b=>b.areaIds.includes('rows'))!;slots.restorationProfile!.stateTemplate!.slots.push({id:'synthetic-slot',assetSlotId:null,name:'Synthetic rule scope',areaId:area,field:binding.key,scope:'public',partition:'common_public',boardGroup:null,playerLabel:null,captureAreaIds:['rows'],zoneIds:[],capacity:null,allowedComponentIds:['cards'],ordered:false,order:0,box:{x:0,y:0,width:1,height:1},container:true});slots.restorationProfile!.stateTemplate!.rules=[{kind:'order',areaIds:[area],propertyId:f.prop.id,direction:'ascending'}];repin(slots);assert.equal(resolveObservedOrderRule(slots,original,structure)!.source,'current-pack');
});

test('saved Six Nimmt four mislabeled vertical lines have zero x-axis choices; current declared rule reverses four only, with20IDs/raw unchanged',async()=>{
 const path='tests/fixtures/observed-references/mechanism.json',bytes=await fs.readFile(path),sha=createHash('sha256').update(bytes).digest('hex'),f=JSON.parse(bytes.toString()),pack=effectiveRecognitionPack(catalogPacks.find(p=>p.id===f.request.packId)!),decoded=decodeTerraGameObservation(f.native,f.request,f.definition,f.transforms,f.identity.adapterVersion),assembled=assembleObservations({pack,request:f.request,result:decoded.raw,definition:f.definition,reader:f.identity,turnInstanceId:'saved-axis',transforms:f.transforms,hostedWire:decoded.hostedWire}),assertions=assembled.assertions.map(a=>({...a,status:'accepted' as const})),evidence=f.request.images.map((i:any)=>({id:i.evidenceId,kind:'photo',scope:'public',captureEpoch:f.request.scope.captureEpoch,capturedAt:'fixture',url:'/fixture'})),input={pack,assertions,evidence}as any,before=sceneDigest(input),v=projectStateTemplate(input),groups=v.observedStructures!;assert.equal(groups.length,4);assert.equal(groups.filter(g=>g.displayOrder?.axis==='x').length,0);assert(groups.every(g=>g.structure.kind==='row'&&g.displayOrder?.axis==='y'));assert.equal(groups.filter(g=>g.lineDirection?.orientation==='reverse'&&g.displayOrder?.basis==='rule-direction').length,4);assert.equal(new Set(groups.flatMap(g=>g.members).map(m=>m.pieceId)).size,20);for(const g of groups){assert.deepEqual(g.displayMembers.map(m=>m.observationRef),[...g.structure.memberRefs].reverse());assert(g.issues.some(i=>i.reason==='observed-kind-axis-mismatch'));assert(!g.issues.some(i=>i.reason.startsWith('observed-line-direction-')||i.reason==='observed-order-differs-declaration'));assert.equal(g.orderRule!.source,'current-pack');}assert.equal(sceneDigest(input),before);assert.equal(createHash('sha256').update(await fs.readFile(path)).digest('hex'),sha);
});
