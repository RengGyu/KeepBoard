import test from 'node:test';import assert from 'node:assert/strict';
import data from '../game-photo-definitions/spatial/index.json';
import {catalogPacks} from '../gamepacks/catalog';import {effectiveRecognitionPack} from '../shared/recognition';import {photoDefinition} from '../server/photoDefinitions';
import {spatialFixture} from './fixtures/spatial/builders';
import {spatialInstructions,LANDMARK_RULE} from '../server/ai/spatialWire';
import {buildTerraGameBody,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {templatesForRequest} from '../shared/userBoardTemplates';

const spatialGames=[...new Set(((data as any).definitions??[]).map((d:any)=>d.gameId))] as string[];

test('the model receives the same physical view the user taps, only for declared registration templates',()=>{
 let covered=0,uncovered=0;
 for(const gameId of spatialGames){
  const pack=catalogPacks.find(p=>p.id===gameId);if(!pack)continue;
  for(const area of photoDefinition(effectiveRecognitionPack(pack)).areas){
   let f;try{f=spatialFixture(gameId,area.id);}catch{continue;}
   if(!f.request.spatial)continue;
   const templates=templatesForRequest(f.request),prompt=spatialInstructions(f.request);
   const declared=new Set(templates.flatMap(t=>t.areaIds.map(a=>t.frameId+'/'+a)));
   for(const frame of f.request.spatial.frames)for(const a of frame.areas){
    const key=frame.id+'/'+a.id,marker='"id":"'+a.id+'"',at=prompt.indexOf(marker);
    assert.ok(at>=0,key);
    if(declared.has(key)){covered++;const t=templates.find(t=>t.frameId===frame.id&&t.areaIds.includes(a.id))!;assert.ok(prompt.includes('"orientationLandmark":'+JSON.stringify(t.template.reference)),key);}
    else uncovered++;
   }
   assert.equal(prompt.includes(LANDMARK_RULE),templates.length>0,gameId+'/'+area.id);
   const present=f.request.spatial.frames.flatMap(fr=>fr.areas.map(a=>fr.id+'/'+a.id)).filter(k=>declared.has(k)).length;
   assert.equal((prompt.match(/"orientationLandmark":/g)??[]).length,present,gameId+'/'+area.id);
  }
 }
 assert.ok(covered>0&&uncovered>0,`covered ${covered}, uncovered ${uncovered}`);
});

test('the landmark reaches the Terra body and leaves requests without templates byte-identical in shape',()=>{
 const f=spatialFixture('splendor-duel','board');
 const body=JSON.stringify(buildTerraGameBody(f.request,(f as any).definition,Buffer.from('synthetic'),'image/png','literal-compact-visible-instance-v7',{},TERRA_HIGH_IDENTITY));
 assert.ok(body.includes('orientationLandmark'));assert.ok(body.includes(JSON.stringify(LANDMARK_RULE).slice(1,-1)));
 const plain=spatialFixture('blokus','board');
 assert.equal(templatesForRequest(plain.request).length,0);
 assert.ok(!spatialInstructions(plain.request).includes('orientationLandmark'));
});
