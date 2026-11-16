import test from 'node:test';
import assert from 'node:assert/strict';
import type {ObservedStateStructure,ObservedStateStructureView,ObservedStructureKind} from '../shared/observedStructure';
import type {ObservationBox} from '../shared/lightweightRecognition';
import {applyObservedInputOrder,nestObservedViews,observedStructureSourceKey} from '../shared/observedStructureRelations';
import {projectStateTemplate,stateTemplateActions} from '../shared/stateTemplateProjection';
import {sceneDigest} from '../shared/restorationIdentity';
import {observationFixture} from './observation-first.test';

const refs=['item-1','item-2','item-3'];
const box=(x:number,y=.1):ObservationBox=>({x,y,width:.04,height:.04});
function structure(id:string,kind:ObservedStructureKind,memberRefs=refs,order:'observed'|'unknown'='unknown'):ObservedStateStructure{return {id,kind,imageIndex:0,inputRegion:null,sourceRegion:null,memberRefs:[...memberRefs],order,grid:null,instanceId:null,labelSlotId:null,ref:{templateSHA:'template',taskId:'task',imageIndex:0,evidenceId:'evidence',inputId:'crop-input',inputSHA:'inputSHA',sourceSHA:'sourceSHA',captureEpoch:'epoch',partition:'common_public',ownerId:null,structureId:id}};}
function view(s:ObservedStateStructure):ObservedStateStructureView{const members=s.memberRefs.map((ref,i)=>({assertionId:'assertion',pieceId:'piece-'+ref,componentId:'cards',taskId:s.ref.taskId,observationRef:ref}));return {structure:s,members,displayMembers:[...members],issues:[],ruleGroups:[]};}
function run(structures:ObservedStateStructure[],entries:readonly (readonly [string,ObservationBox|null])[]){const views=structures.map(view),boxes=new Map([[observedStructureSourceKey(structures[0]),new Map(entries)]]);return applyObservedInputOrder(nestObservedViews(views,structures),boxes);}
const permutations=[refs,[refs[0],refs[2],refs[1]],[refs[1],refs[0],refs[2]],[refs[1],refs[2],refs[0]],[refs[2],refs[0],refs[1]],[refs[2],refs[1],refs[0]]];

test('all row/column unknown permutations derive input axis order, not raw/value order, without touching raw/source boxes',()=>{
 for(const kind of ['row','column']as const)for(const perm of permutations){const s=structure('linear',kind,perm),before=sceneDigest(s),entries=refs.map((ref,i)=>[ref,kind==='row'?box(.1+i*.2,.8-i*.02):box(.8-i*.02,.1+i*.2)]as const),original=sceneDigest(entries),v=run([s],entries)[0];assert.deepEqual(v.displayMembers.map(m=>m.observationRef),refs);assert.deepEqual(v.parts!.map(p=>p.kind==='member'?p.member.observationRef:p.structureId),refs);assert.equal(v.displayOrder!.status,'derived');assert.equal(v.displayOrder!.basis,'input-geometry');assert.equal(v.displayOrder!.axis,kind==='row'?'x':'y');assert.deepEqual(v.members.map(m=>m.observationRef),perm);assert.equal(sceneDigest(s),before);assert.equal(sceneDigest(entries),original);}
});

test('missing/invalid/tied input boxes, missing source/live members and foreign owner/source refuse an unknown order',()=>{
 const entries=refs.map((r,i)=>[r,box(.1+i*.2)]as const),bad:(ObservationBox|null)[]=[null,{...box(.2),x:NaN},{...box(.2),width:0},{...box(.2),x:-.1},{...box(.2),width:Infinity},{...box(.2),x:.99}];
 for(const b of bad){const v=run([structure('row','row',[...refs].reverse())],[entries[0],[refs[1],b],entries[2]])[0];assert.equal(v.displayOrder!.status,'unknown');assert.deepEqual(v.displayMembers.map(m=>m.observationRef),[...refs].reverse());}
 for(const e of [entries.slice(1),refs.map(r=>[r,box(.2)]as const)])assert.equal(run([structure('row','row')],e)[0].displayOrder!.status,'unknown');
 for(const change of ['member','task','owner','source']as const){const s=structure('row','row'),v=view(s),source=structuredClone(s);if(change==='member')v.members.pop();if(change==='task')v.members[0].taskId='other';if(change==='owner')source.ref.ownerId='other';if(change==='source')source.ref.inputSHA='other';applyObservedInputOrder(nestObservedViews([v],[s]),new Map([[observedStructureSourceKey(source),new Map(entries)]]));assert.equal(v.displayOrder!.status,'unknown',change);}
});

test('model observed reverse monotonic order is retained; nonmonotonic order only adds a question and never reorders',()=>{
 for(const xs of [[.1,.3,.6],[.6,.3,.1],[.2,.6,.1]]){const s=structure('row','row',refs,'observed'),v=run([s],refs.map((r,i)=>[r,box(xs[i])]as const))[0];assert.deepEqual(v.displayMembers.map(m=>m.observationRef),refs);assert.equal(v.displayOrder!.basis,'model-observed');const conflict=xs[1]===.6;assert.equal(v.displayOrder!.status,conflict?'conflict':'observed');assert.equal(v.issues.some(i=>i.reason==='observed-order-geometry-conflict'),conflict);assert.equal(s.order,'observed');}
});

test('nested row sorts immediate source-qualified pile parts; each unknown pile keeps its internal order',()=>{
 const all=[...refs,'item-4','item-5'],parent=structure('parent','row',all),right=structure('right','pile',all.slice(0,2)),left=structure('left','pile',all.slice(2,4)),raw=sceneDigest([parent,right,left]),v=run([parent,right,left],all.map((r,i)=>[r,box([.8,.7,.15,.1,.45][i],[.2,.1,.3,.1,.1][i])]as const)),p=v[0];assert.deepEqual(p.parts!.map(p=>p.kind==='structure'?p.structureId:p.member.observationRef),['left','item-5','right']);assert.equal(p.displayOrder!.basis,'input-geometry');assert.deepEqual(p.allMembers!.map(m=>m.observationRef),all);assert.deepEqual(p.displayMembers.map(m=>m.observationRef),['item-5']);for(const pile of v.slice(1)){assert.equal(pile.structure.order,'unknown');assert.equal(pile.displayOrder,undefined);assert.deepEqual(pile.displayMembers.map(m=>m.observationRef),pile.structure.memberRefs);}assert.equal(sceneDigest([parent,right,left]),raw);
 const foreign=structuredClone(left);foreign.ref.ownerId='foreign';const separate=run([parent,right,foreign],all.map((r,i)=>[r,box(.1+i*.1)]as const));assert.equal(separate[2].parentStructureId,null);assert(!separate[0].parts!.some(p=>p.kind==='structure'&&p.structureId==='left'));
});

test('unknown pile/grid/cluster never derive an input axis or internal order',()=>{
 for(const kind of ['pile','grid','cluster','row','column']as const){const s=structure('other',kind,[...refs].reverse());if(kind==='row'||kind==='column')s.grid={rows:2,columns:2,cells:[]};const v=run([s],refs.map((r,i)=>[r,box(.1+i*.1)]as const))[0];assert.equal(v.displayOrder,undefined);assert.deepEqual(v.displayMembers.map(m=>m.observationRef),s.memberRefs);assert.equal(s.order,'unknown');}
});

test('actual projection uses input order for display and rule checks, preserving IDs, known/manual-null values and receipt',async()=>{
 const f=await observationFixture(),w=structuredClone(f.wire);w.items=w.items.slice(0,3);w.stateTemplate.structures=w.stateTemplate.structures.slice(0,1);w.stateTemplate.structures[0].order='unknown';for(const [i,x]of [.5,.1,.3].entries())w.items[i].b=[100,x*1000,200,x*1000+50];let made=f.make(w),before=sceneDigest(made.session),v=projectStateTemplate({pack:f.pack,...made.session}).observedStructures![0];assert.deepEqual(v.displayMembers.map(m=>m.observationRef),['item-2','item-3','item-1']);assert.deepEqual(v.displayMembers.map(m=>m.effectiveValues![f.prop.id].value),[1,2,3]);assert.equal(v.displayOrder!.basis,'rule-direction');assert.equal(v.lineDirection!.orientation,'forward');assert(!v.issues.some(i=>i.reason==='observed-order-differs-declaration'));assert.equal(sceneDigest(made.session),before);
 for(const [i,value]of [1,2,3].entries())w.items[i].a=[{p:f.prop.p,v:String(value)}];made=f.make(w);v=projectStateTemplate({pack:f.pack,...made.session}).observedStructures![0];assert.deepEqual(v.displayMembers.map(m=>m.effectiveValues![f.prop.id].value),[2,3,1]);assert(v.issues.some(i=>i.reason==='observed-line-direction-neither'));assert.equal(stateTemplateActions(made.session,f.pack).length,0,'generic editing is not a one-tap answer');
 const member=v.members[1],a=made.session.assertions.find((a:any)=>a.id===member.assertionId),piece=a.value.pieces.find((p:any)=>p.id===member.pieceId);a.basis='user';piece.readout.values[f.prop.id]=null;piece.readout.sources[f.prop.id]=null;before=sceneDigest(made.session);v=projectStateTemplate({pack:f.pack,...made.session}).observedStructures![0];assert.deepEqual(v.displayMembers.map(m=>m.observationRef),['item-2','item-3','item-1']);assert.equal(v.displayMembers[0].effectiveValues![f.prop.id].value,null);assert.equal(v.displayMembers[0].effectiveValues![f.prop.id].basis,'manual');assert(v.issues.some(i=>i.reason==='observed-line-direction-unknown'));assert.equal(sceneDigest(made.session),before);
});
