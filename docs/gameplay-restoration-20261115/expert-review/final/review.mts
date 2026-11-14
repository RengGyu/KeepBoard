/** Free, read-only semantic replay of the expert's frozen bounded cases. No server/provider/store. */
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {withRestoration} from '../../../../gamepacks/catalog';
import {projectRestorationScene} from '../../../../shared/sceneProjection';
import {resolveSceneDisplay} from '../../../../shared/sceneDisplay';
import {selectedClaim} from '../../../../shared/restorationScene';
import {sceneDigest} from '../../../../shared/restorationIdentity';
import {applySceneCommands} from '../../../../server/restorationState';

const base=path.resolve('docs/gameplay-restoration-20261115'),out=path.join(base,'expert-review/final');
const bounded=JSON.parse(await fs.readFile(path.join(base,'expert-review/bounded-cases.json'),'utf8'));
const snapshots:any={},results:any[]=[];
const summarize=(scene:any,pack:any,session:any)=>{
 const display=resolveSceneDisplay({scene,pack,assertions:session.assertions,evidence:session.evidence});
 return {semanticRevision:scene.semanticRevision,profileSHA:scene.profile.pin.profileSHA,groups:scene.groups.map((g:any)=>({id:g.id,members:g.entityIds,role:selectedClaim(g.role)??null,roleBasis:g.role.status==='selected'?g.role.chosen.basis:null,structure:g.structure?selectedClaim(g.structure)??null:null})),displayParts:display.parts.map(p=>({kind:p.kind,memberIds:p.members.map(m=>m.entityId)})),gaps:scene.structureGaps??[],frames:scene.frames.map((f:any)=>f.id),tileNeighbors:scene.tileNeighbors??[],selected:bounded.cases.filter((c:any)=>c.gameId===pack.runtime.source.gameId).map((c:any)=>({caseId:c.id,members:c.observations.map((o:any)=>{const e=scene.entities.find((e:any)=>e.bindings.some((b:any)=>b.assertionId===o.assertionId&&b.pieceId===o.pieceId));assert(e,o.alias);const group=scene.groups.find((g:any)=>g.entityIds.includes(e.id));return {alias:o.alias,entityId:e.id,pieceId:o.pieceId,role:group?selectedClaim(group.role)??null:null,groupId:group?.id,partKind:display.parts.find(p=>p.members.some(m=>m.entityId===e.id))?.kind??null,owner:e.bindings[0]?.ownerId??null};})}))};
};
for(const [gameId,input] of Object.entries(bounded.inputs) as any){
 const d=JSON.parse(await fs.readFile(input.viewPath,'utf8')),pack=withRestoration(d.pack),session=d.session,rawBefore=sceneDigest(session.assertions),before=projectRestorationScene({session,pack});
 const exported=JSON.parse(await fs.readFile(path.join(base,`supervisor/review-structures/${gameId}.json`),'utf8'));
 const reopened=structuredClone(session);reopened.restoration={version:'restoration-state-v1',partitions:{public:structuredClone(exported)}};
 const after=projectRestorationScene({session:reopened,pack});
 snapshots[gameId]={before:summarize(before,pack,session),after:summarize(after,pack,reopened)};
 assert.equal(sceneDigest(session.assertions),rawBefore);assert.equal(sceneDigest(reopened.assertions),rawBefore);
 const roleAt=(alias:string)=>snapshots[gameId].after.selected.flatMap((c:any)=>c.members).find((m:any)=>m.alias===alias)?.role;
 if(gameId==='hanabi'){
  assert.equal(roleAt('hanabi-p3'),'fireworks');assert.equal(roleAt('hanabi-p4'),'fireworks');assert.equal(roleAt('hanabi-p19'),'discard');
  const lanes=after.groups.flatMap(g=>g.structure&&selectedClaim(g.structure)?.kind==='semantic-lanes'?[selectedClaim(g.structure) as any]:[]).flatMap(v=>v.lanes);
  assert.deepEqual(lanes.map(l=>l.key).sort(),['green','red']);assert.equal(after.entities.length,before.entities.length);
  const selected=new Set(after.groups.filter(g=>selectedClaim(g.role)).flatMap(g=>g.entityIds));assert.equal(selected.size,3);
  results.push({caseId:'HAN-1',codeAndSnapshot:'VERIFIED',screen:'pending',evidence:'exact selected refs reopen in separate display-only red/green lanes; no physical-pile claim'});
  results.push({caseId:'HAN-2',codeAndSnapshot:'VERIFIED',screen:'pending',evidence:'red1 discard isolated from red4 fireworks; remaining role unknown'});
 }else if(gameId==='azul'){
  assert(['azul-p16','azul-p17','azul-p18','azul-p21'].every(a=>roleAt(a)==='wall'));
  assert(!after.frames.some(f=>selectedClaim(f.geometry)?.shape.kind==='quad'&&selectedClaim(f.localUp)));assert(!after.groups.some(g=>g.structure&&selectedClaim(g.structure)?.kind==='template-positions'));
  assert(after.structureGaps?.some(g=>g.dimension==='cell'));
  results.push({caseId:'AZU-1',codeAndSnapshot:'UNCLEAR',screen:'pending',evidence:'wall subset role verified; no frame/cell correction in actual demonstration, so r1c1..3 display is untested'});
  results.push({caseId:'AZU-2',codeAndSnapshot:'UNCLEAR',screen:'pending',evidence:'two blue IDs retained; r2c2/gap demonstration absent, no cell invented'});
 }else if(gameId==='carcassonne'){
  assert.equal(roleAt('carcassonne-p30'),'map');assert.equal(roleAt('carcassonne-p33'),'track');assert.equal(roleAt('carcassonne-p4'),null);
  assert(!after.groups.some(g=>g.structure&&selectedClaim(g.structure)?.kind==='tile-network'&&(selectedClaim(g.structure) as any).components.length));
  assert.equal((after.tileNeighbors??[]).length,0);
  results.push({caseId:'CAR-1',codeAndSnapshot:'VERIFIED',screen:'pending',evidence:'map role only; zero cardinal edges and no feature attachment added'});
  results.push({caseId:'CAR-2',codeAndSnapshot:'VERIFIED',screen:'pending',evidence:'single existing follower track role; score and person remain unknown'});
 }else{
  const piles=after.groups.filter(g=>g.structure&&selectedClaim(g.structure)?.kind==='visible-pile');assert.equal(piles.length,2);assert(piles.every(g=>(selectedClaim(g.structure) as any).memberIds.length===1));
  assert.equal(roleAt('dominion-p32'),null);assert.equal(roleAt('dominion-p39'),null);
  const estate=snapshots[gameId].after.selected.find((c:any)=>c.caseId==='DOM-2').members;assert.notEqual(estate[0].entityId,estate[1].entityId);
  assert(piles.every(g=>!estate.some((e:any)=>g.entityIds.includes(e.entityId))));
  results.push({caseId:'DOM-1',codeAndSnapshot:'VERIFIED',screen:'pending',evidence:'two distinct explicit singleton visible piles, no lower-layer membership or depth generated'});
  results.push({caseId:'DOM-2',codeAndSnapshot:'VERIFIED',screen:'pending',evidence:'distinct same-name refs remain outside explicit piles; isolated role not promoted from source field'});
 }
 // The last supervisor command can be undone on a memory clone; this is not an HTTP/physical-device claim.
 if(reopened.restoration.partitions.public.lastCommand){const clone=structuredClone(reopened),p=projectRestorationScene({session:clone,pack}),last=p.lastCommand!;applySceneCommands(clone,pack,[{kind:'undo',targetCommandId:last.id,commandId:'expert-review-undo-'+gameId,scopeKey:'public',expectedSceneRevision:p.semanticRevision}]);assert.equal(sceneDigest(clone.assertions),rawBefore);snapshots[gameId].lastCommandUndo={status:'VERIFIED-memory-only',targetCommandId:last.id,rawAssertionsUnchanged:true};}
}
await fs.writeFile(path.join(out,'bounded-replay.json'),JSON.stringify({status:'PASS-source-qualified-replay',basis:'existing raw inputs plus supervisor explicit-correction structures; no independent human confirmation, no model call',snapshots,results},null,2)+'\n');
console.log(JSON.stringify({status:'PASS-source-qualified-replay',cases:results.length,verified:results.filter(r=>r.codeAndSnapshot==='VERIFIED').length,unclear:results.filter(r=>r.codeAndSnapshot==='UNCLEAR').length,failed:results.filter(r=>r.codeAndSnapshot==='FAILED').length}));
