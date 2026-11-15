import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {withRestoration} from '../gamepacks/catalog';import {projectStateTemplate} from '../shared/stateTemplateProjection';
const load=async(p:string)=>JSON.parse(await fs.readFile(p,'utf8'));
const original=()=>load('docs/state-template-instances-20261115/supervisor/live-three/final-pool-10.reopened.json');
const reread=()=>load('docs/rule-values-20261115/supervisor/live-one/final-pool-10.reopened.json');
const project=(v:any)=>projectStateTemplate({pack:withRestoration(v.pack),assertions:v.session.assertions,evidence:v.session.evidence});
const shared=(v:ReturnType<typeof project>)=>v.slots.filter(s=>!s.instance).map(s=>({id:s.slot.id,state:s.state,reason:s.reason,members:s.members.map(m=>m.pieceId).sort()}));
test('same-photo ROI unknowns preserve confirmed shared slots and raw receipts without accepting unlinked instances',async()=>{
 const before=await original(),after=await reread(),raw=JSON.stringify(after),p=project(after);assert.deepEqual(shared(p),shared(project(before)));assert.equal(p.slots.filter(s=>!s.instance).flatMap(s=>s.members).length,5);
 const crop=after.session.evidence.find((e:any)=>e.sourceEvidenceId),slots=p.slots.filter(s=>s.instance?.ref.inputId===crop.id);assert.equal(slots.length,5);assert(slots.every(s=>s.state==='unknown'&&s.members.length===0));assert.equal(JSON.stringify(after),raw);
});
test('a different evidence identity cannot inherit an earlier shared-slot claim',async()=>{
 const v=await reread(),crop=v.session.evidence.find((e:any)=>e.sourceEvidenceId),root=v.session.evidence.find((e:any)=>e.id===crop.sourceEvidenceId);v.session.evidence.push({...root,id:'different-photo'});crop.sourceEvidenceId='different-photo';
 for(const a of v.session.assertions)for(const r of a.observationReceipts??[])if(r.request.images[0]?.inputId===crop.id){r.request.images[0].evidenceId='different-photo';for(const i of r.result.stateTemplate.instances??[])i.ref.evidenceId='different-photo';a.evidenceIds.push('different-photo');}
 const slots=project(v).slots.filter(s=>!s.instance);assert.equal(slots.length,5);assert(slots.every(s=>s.state==='unknown'&&s.members.length===0));
});
test('the preservation rule is restricted to crop rereads, not a later whole-photo unknown claim',async()=>{
 const v=await original();for(const a of v.session.assertions){const receipt=a.observationReceipts?.[0];if(!receipt?.result.stateTemplate)continue;const r=structuredClone(receipt);r.request.taskId='whole-photo-unreadable';for(const i of r.result.stateTemplate.instances??[])i.ref.taskId=r.request.taskId;for(const s of r.result.stateTemplate.slots)if(!s.instanceId){s.state='unknown';s.reason='unreadable';s.observationRefs=[];}a.observationReceipts.push(r);}
 const slots=project(v).slots.filter(s=>!s.instance);assert.equal(slots.length,5);assert(slots.every(s=>s.state==='unknown'&&s.members.length===0));
});
