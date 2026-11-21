import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spatialOverlapZone,spatialOverlapDeclarations} from '../shared/spatialOverlapZones';
import {projectGenericDrawing} from '../shared/drawingProjection';
import {publicSpatialView} from '../shared/spatialPlacement';
import {normalizeSpatialSlotRecord} from '../shared/spatialSlotRecord';
import {spatialSlotDeclarations} from '../server/spatialSlotDeclarations';
import {compileObservationTask} from '../shared/lightweightRecognition';
import {publicSceneTarget} from '../shared/restoration';
import {attachSpatialReading} from '../server/spatialReading';
import {spatialFixture,assemble,board,placement,spatial,item,image} from './fixtures/spatial/builders';
import type {GenericRecord,GenericPiece} from '../shared/genericRecord';
import type {Evidence} from '../shared/types';

import {overlapFixture} from './fixtures/spatial/overlap';

test('all12 station/deployed declarations retain exact old asset geometry, distinct IDs, unbounded capacity and publisher provenance',()=>{
 const bytes=readFileSync('public/game-art/real-boards/space-base/board.json'),asset=JSON.parse(bytes.toString()),hash=createHash('sha256').update(bytes).digest('hex'),data=spatialOverlapDeclarations();
 assert.equal(hash,'2f76e26368576024bed22393d8ff64076439148d722a8ac708a6bb9a57d19a25');
 assert.equal(data.declarations.length,12);assert.equal(new Set(data.declarations.map(d=>d.overlap.id)).size,12);
 for(const d of data.declarations){const area=asset.areas.find((a:any)=>a.id===d.areaId),slot=area.slots[0];assert.equal(d.frameSHA,hash);assert.deepEqual(d.station.bounds,[slot.x,slot.y,slot.w,slot.h]);assert.deepEqual(d.overlap.bounds,area.zones.deployedShips.bounds);assert.equal(d.overlap.cardinality,'zero-to-unbounded');assert.equal(d.overlap.order,'unknown-unless-observed');assert.equal(d.overlap.rotationDegrees,180);assert.equal(d.provenance.printedPage,7);assert.match(d.provenance.sourceURL,/alderac\.com.*2023-04-21/);}
});

test('three inverted source claims use their distinct overlap zones while six healthy source positions remain unchanged and JSON reopen is pure',()=>{
 const f=overlapFixture(),before=JSON.stringify([f.assertion,f.record,f.request]),draw=projectGenericDrawing(f.assertion,f.record.pieces,[f.evidence],f.real);
 const inverted=f.record.pieces.filter(p=>['item-7','item-8','item-9'].includes(p.spatial!.observationRef));assert.equal(inverted.length,3);
 assert.deepEqual(inverted.map(p=>spatialOverlapZone(p)?.id),['space-base-sector-1-deployed-ships','space-base-sector-3-deployed-ships','space-base-sector-4-deployed-ships']);
 assert(draw.every(d=>d.position.space==='board'));assert.equal(draw.filter(d=>d.position.space==='board'&&d.position.overlapZone).length,3);
 for(const p of f.record.pieces.filter(p=>!inverted.includes(p))){assert.equal(spatialOverlapZone(p),undefined);const d=draw.find(d=>d.pieceId===p.id)!;assert.equal(d.position.space,'board');if(d.position.space==='board')assert.equal(d.position.anchorSlotId,p.spatial!.resolved!.anchor!.slotId);}
 const reopened=JSON.parse(JSON.stringify(f.record)) as GenericRecord;assert.deepEqual(projectGenericDrawing(f.assertion,reopened.pieces,[f.evidence],f.real).map(d=>d.position),draw.map(d=>d.position));assert.equal(JSON.stringify([f.assertion,f.record,f.request]),before);
 assert(inverted.every(p=>p.spatial!.placement!.anchorAddress===null&&p.spatial!.slotValidation?.issues.length));
});

test('manual coordinates/unknown edits, partial identity, competing source, absent inversion or asset mismatch cannot be replaced by automatic overlap',()=>{
 const f=overlapFixture(),original=f.record.pieces.find(p=>p.spatial!.observationRef==='item-7')!;
 const edits:((p:GenericPiece)=>void)[]=[p=>{p.quantity=null;},p=>{p.quantity=2;},p=>{p.region=null;},p=>{p.spatial!.slotValidation!.originalPlacement.boardRotationDegrees=null;},p=>{p.spatial!.slotValidation!.originalPlacement.boardRotationDegrees=90;},p=>{p.spatial!.manualRotationDegrees=null;},p=>{p.spatial!.manualReflected=null;},p=>{p.spatial!.manualCovered=null;},p=>{p.spatial!.manualAnchor=null;},p=>{p.spatial!.manualOverride=true;},p=>{p.spatialAlternatives=[structuredClone(p.spatial!)];},p=>{p.spatial!.board!.ref='foreign';},p=>{p.spatial!.source.imageSHA='foreign';},p=>{p.spatial!.slotValidation!.originalPlacement.coveredAddresses!.push('foreign');}];
 for(const edit of edits){const p=structuredClone(original);edit(p);assert.equal(spatialOverlapZone(p),undefined);}
 assert.equal(publicSpatialView(original,{...f.real,assetSHA:'f'.repeat(64)},f.assertion.field),undefined);
 const manual=structuredClone(original);manual.spatial!.manualAnchor=manual.spatial!.slotValidation!.originalAnchor;manual.spatial!.manualCovered=null;manual.spatial!.manualRotationDegrees=0;const d=projectGenericDrawing(f.assertion,[manual],[f.evidence],f.real)[0];assert.equal(d.position.space,'board');if(d.position.space==='board'){assert.equal(d.position.overlapZone,undefined);assert.equal(d.position.anchorSlotId,manual.spatial!.manualAnchor!.slotId);assert.equal(d.position.rotationDegrees,0);}
});

test('another game keeps its original spatial projection, with no inferred overlap role',()=>{
 const f=spatialFixture('blokus','board'),a=f.request.spatial!.frames[0].areas[0],out=assemble(f,{items:[item()],spatial:spatial([board(f.request)],[placement(a.id,a.addresses[0].address,{boardRotationDegrees:180})])}),p=out.pieces[0];
 assert.equal(spatialOverlapZone(p),undefined);const before=JSON.stringify(p),draw=projectGenericDrawing(out.assembled.assertions[0],[p],[],{variant:'base',assetSHA:f.request.spatial!.frames[0].sourceSHA,viewBox:[0,0,1000,1000],areas:[{id:a.id,field:a.fieldKey,slots:a.addresses.map(s=>({...s,id:s.slotId}))}]})[0];assert.equal(draw.position.space,'board');if(draw.position.space==='board')assert.equal(draw.position.overlapZone,undefined);assert.equal(JSON.stringify(p),before);
});
