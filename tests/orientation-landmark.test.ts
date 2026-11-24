import test from 'node:test';import assert from 'node:assert/strict';
import data from '../game-photo-definitions/spatial/index.json';
import {catalogPacks} from '../gamepacks/catalog';import {effectiveRecognitionPack} from '../shared/recognition';import {photoDefinition} from '../server/photoDefinitions';
import {spatialFixture} from './fixtures/spatial/builders';
import {spatialInstructions,LANDMARK_RULE,FREE_ORIENTATION_RULE,orientationLandmarks} from '../server/ai/spatialWire';
import policy from '../gamepacks/policies/area-orientation-landmarks.json';
import {buildTerraGameBody,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {templatesForRequest} from '../shared/userBoardTemplates';

const spatialGames=[...new Set(((data as any).definitions??[]).map((d:any)=>d.gameId))] as string[];

test('the model receives the user-tap view for templates and the reviewed policy sentence elsewhere, and nothing for unreviewed areas',()=>{
 let covered=0,uncovered=0;
 for(const gameId of spatialGames){
  const pack=catalogPacks.find(p=>p.id===gameId);if(!pack)continue;
  for(const area of photoDefinition(effectiveRecognitionPack(pack)).areas){
   let f;try{f=spatialFixture(gameId,area.id);}catch{continue;}
   if(!f.request.spatial)continue;
   const templates=templatesForRequest(f.request),prompt=spatialInstructions(f.request);
   const declared=new Set(templates.flatMap(t=>t.areaIds.map(a=>t.frameId+'/'+a)));
   const reviewed=new Map(policy.entries.filter(e=>e.gameId===gameId).map(e=>[e.frameId+'/'+e.areaId,e]));
   for(const frame of f.request.spatial.frames)for(const a of frame.areas){
    const key=frame.id+'/'+a.id,marker='"id":"'+a.id+'"',at=prompt.indexOf(marker);
    assert.ok(at>=0,key);
    if(declared.has(key)){covered++;const t=templates.find(t=>t.frameId===frame.id&&t.areaIds.includes(a.id))!;assert.ok(prompt.includes('"orientationLandmark":'+JSON.stringify(t.template.reference)),key);}
    else if(reviewed.has(key)){covered++;const e=reviewed.get(key)!;assert.ok(prompt.includes('"orientationLandmark":'+JSON.stringify(e.landmark)+(e.class==='rotation-free'?',"orientationFree":true':'')),key);}
    else uncovered++;
   }
   const present=f.request.spatial.frames.flatMap(fr=>fr.areas.map(a=>fr.id+'/'+a.id)).filter(k=>declared.has(k)||reviewed.has(k)).length;
   assert.equal(prompt.includes(LANDMARK_RULE),present>0,gameId+'/'+area.id);
   assert.equal(prompt.includes(FREE_ORIENTATION_RULE),[...orientationLandmarks(f.request).values()].some(v=>v.free),gameId+'/'+area.id);
   assert.equal((prompt.match(/"orientationLandmark":/g)??[]).length,present,gameId+'/'+area.id);
  }
 }
 assert.ok(covered>0&&uncovered>0,`covered ${covered}, uncovered ${uncovered}`);
});

test('the landmark reaches the Terra body and leaves unreviewed requests without any landmark field',()=>{
 const f=spatialFixture('splendor-duel','board');
 const body=JSON.stringify(buildTerraGameBody(f.request,(f as any).definition,Buffer.from('synthetic'),'image/png','literal-compact-visible-instance-v7',{},TERRA_HIGH_IDENTITY));
 assert.ok(body.includes('orientationLandmark'));assert.ok(body.includes(JSON.stringify(LANDMARK_RULE).slice(1,-1)));
 const plain=spatialFixture('galaxy-trucker',photoDefinition(effectiveRecognitionPack(catalogPacks.find(p=>p.id==='galaxy-trucker')!)).areas.find(a=>{try{return !!spatialFixture('galaxy-trucker',a.id).request.spatial;}catch{return false;}})!.id);
 assert.equal(templatesForRequest(plain.request).length,0);
 assert.ok(!spatialInstructions(plain.request).includes('orientationLandmark'));
 const free=spatialFixture('blokus','board');
 assert.ok(spatialInstructions(free.request).includes('"orientationFree":true'));assert.ok(spatialInstructions(free.request).includes(FREE_ORIENTATION_RULE));
});

test('every reviewed policy entry names a real direction-sensitive area without a registration template',()=>{
 const defs=(data as any).definitions as any[];const templated=new Set<string>();
 for(const gameId of spatialGames){const pack=catalogPacks.find(p=>p.id===gameId);if(!pack)continue;for(const area of photoDefinition(effectiveRecognitionPack(pack)).areas){let f;try{f=spatialFixture(gameId,area.id);}catch{continue;}if(!f.request.spatial)continue;for(const t of templatesForRequest(f.request))for(const a of t.areaIds)templated.add(gameId+'/'+t.frameId+'/'+a);}}
 const seen=new Set<string>();
 for(const e of policy.entries){
  const key=e.gameId+'/'+e.frameId+'/'+e.areaId;assert.ok(!seen.has(key),key);seen.add(key);
  const area=defs.find(d=>d.gameId===e.gameId)?.frames.find((f:any)=>f.id===e.frameId)?.areas.find((a:any)=>a.id===e.areaId);
  assert.ok(area,key);assert.ok(['row-column','number-series'].includes(area.addressing?.kind),key);
  assert.ok(!templated.has(key),key+' already has a template');
  assert.ok(['landmark','sequence','rotation-free'].includes(e.class)&&e.landmark.length>10&&e.evidence.length>0,key);
 }
});
