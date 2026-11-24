import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileSpatialSlotDeclarations,spatialSlotIssues,type SlotClaim} from '../shared/spatialSlotPolicy';
import {capacityComponentsForArea,capacityComponentsForTemplate,countsTowardCapacity} from '../shared/slotCapacityLayers';
import layers from '../gamepacks/policies/slot-capacity-layers.json';
import corners from '../gamepacks/policies/photo-board-corners.json';

const provenance={assetPath:'public/game-art/real-boards/agricola/board.json',assetSHA:'a'.repeat(64),contentSHA:'b'.repeat(64)};
const asset=JSON.parse(readFileSync('public/game-art/real-boards/agricola/board.json','utf8'));
const farm=compileSpatialSlotDeclarations(asset,provenance).filter(d=>d.areaId==='farm-tiles');
const cell=farm.find(d=>d.slotId==='agricola-farm-tiles-r2-c1')!;
const claim=(key:string,componentId:string|null):SlotClaim=>({key,physicalKey:key,observationRef:key,boardKey:'board-1',quantity:1,componentId,rotation:null,targets:[{declaration:cell,address:'r2c1'}]});

test('only the floor layer uses an Agricola farm cell: a room with people and animals on it is saved, two floors are not',()=>{
 assert.equal(farm.length,15);assert.ok(farm.every(d=>d.capacity===1&&JSON.stringify(d.capacityComponentIds)==='["farm"]'));
 assert.equal(spatialSlotIssues([claim('room','farm'),claim('person','people'),claim('sheep','goods')]).size,0);
 const two=spatialSlotIssues([claim('room','farm'),claim('field','farm')]);
 assert.deepEqual([...two.keys()].sort(),['field','room']);assert.ok([...two.values()].flat().every(i=>i.reason==='capacity-exceeded'));
 // An unread component still counts, so it can never hide a second floor.
 assert.equal(spatialSlotIssues([claim('room','farm'),claim('unknown',null)]).size,2);
});

test('areas without a layer entry keep counting every accepted component',()=>{
 assert.equal(capacityComponentsForArea('azul','wall-p1'),null);assert.equal(capacityComponentsForTemplate('player-wall'),null);
 assert.ok(countsTowardCapacity(null,'tiles'));assert.ok(!countsTowardCapacity(['farm'],'people'));assert.ok(countsTowardCapacity(['farm'],null));
});

test('every layer entry names a real area, a real template over it and accepted components',()=>{
 for(const e of layers.entries){
  const board=JSON.parse(readFileSync(`public/game-art/real-boards/${e.gameId}/board.json`,'utf8')),area=board.areas.find((a:any)=>a.id===e.areaId);
  assert.ok(area,e.areaId);assert.ok(e.capacityComponentIds.every(id=>area.accepts.includes(id)),e.areaId);
  for(const t of e.templateIds){const tpl=(corners as any[]).find(c=>c.id===t);assert.ok(tpl,t);assert.ok(e.capacityComponentIds.every(id=>tpl.componentIds.includes(id)),t);}
 }
});

test('an Agricola action space keeps one person while accumulated goods pile up on it',()=>{
 const action=compileSpatialSlotDeclarations(asset,provenance).find(d=>d.areaId==='base-actions')!;
 const c=(key:string,componentId:string):SlotClaim=>({key,physicalKey:key,observationRef:key,boardKey:'board-1',quantity:1,componentId,rotation:null,targets:[{declaration:action,address:'r1c1'}]});
 assert.equal(spatialSlotIssues([c('worker','people'),c('wood','goods'),c('clay','goods')]).size,0);
 assert.equal(spatialSlotIssues([c('worker-a','people'),c('worker-b','people')]).size,2);
});
