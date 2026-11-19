import test from 'node:test';
import assert from 'node:assert/strict';
import {prepared, item, instance, occupied, decode} from './fixtures/registered-ui';
import {buildTerraGameBody, decodeTerraGameObservation, TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {COVERAGE_TERRA_PROFILE, LEAN_TERRA_PROFILE} from '../server/ai/terraCompact';
import {hostedReaderFor} from '../server/ai/hostedReader';

test('visible coverage changes only search instructions on general and registered requests', async () => {
 const bytes=Buffer.from('same image bytes');
 for(const mode of [null,'registered-structures'] as const){
  const {plan}=await prepared('kingdomino',mode);
  const build=(profile:typeof COVERAGE_TERRA_PROFILE|typeof LEAN_TERRA_PROFILE)=>
   buildTerraGameBody(plan.request,plan.definition,bytes,'image/png',profile,{},TERRA_HIGH_IDENTITY);
  const previous=build(LEAN_TERRA_PROFILE);
  const next=build(COVERAGE_TERRA_PROFILE);
  const oldText=previous.input[0].content[0].text!;
  const newText=next.input[0].content[0].text!;
  const added=newText.split('\n').filter(row=>row.startsWith('Before returning items, sweep'));
  assert.equal(added.length,1);
  assert.match(added[0],/detached pieces/);
  assert.match(added[0],/Count each piece once/);
  assert.equal(added[0].includes('checklist'),Boolean(plan.request.stateTemplate?.template.registration||plan.request.spatial));
  assert.equal(newText.replace('\n'+added[0],''),oldText);
  next.input[0].content[0].text=oldText;
  assert.deepEqual(next,previous);
 }
});

test('one registered response has the same original observations and bindings under both prompt versions', async () => {
 const f=await prepared('wingspan');
 const {native,decoded}=decode(f,[item(f,'birds',{printedName:'Visible bird'},'habitats')],[instance('registered-habitat-mat','mat-A')],[occupied('mat-A','forest-1','item-1')]);
 assert.ok(decoded.raw.observations.length);
 assert.ok(decoded.raw.stateTemplate?.slots.length);
 const reader=hostedReaderFor({...TERRA_HIGH_IDENTITY,adapterVersion:COVERAGE_TERRA_PROFILE});
 assert.equal(reader.identity.kind,'terra-high-game-observation-v1');
 assert.deepEqual(decodeTerraGameObservation(native,f.plan.request,f.plan.definition,[],COVERAGE_TERRA_PROFILE),decoded);
});
