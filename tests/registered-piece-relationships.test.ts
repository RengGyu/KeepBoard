import test from 'node:test';
import assert from 'node:assert/strict';
import {prepared,item,instance,occupied,decode} from './fixtures/registered-ui';
import {registeredStructureBindings} from '../shared/registeredStructureProjection';
import {manualStateTemplateRelative,manualStateTemplateSlot} from '../shared/stateTemplateProjection';
import {validateStoredStateTemplateFilling,stateTemplateSHA} from '../shared/stateTemplate';
import {registeredParallelLane} from '../shared/registeredStructures';
import {stateTemplateWireSchema} from '../server/ai/stateTemplateWire';
import {buildTerraGameBody,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {LEAN_TERRA_PROFILE} from '../server/ai/terraCompact';
import {createHash} from 'node:crypto';
import {sceneCanonical} from '../shared/restorationIdentity';
import offPins from './fixtures/registered-relationships-off-pins.json';
import type {GenericRecord} from '../shared/genericRecord';

const relation=(from='item-2',to='item-1',board='mat-A')=>({instanceId:board,relationId:'egg-on-bird',fromObservationRef:from,toObservationRef:to});
test('declared attachment binds two original literals to the same anonymous mat without manufacturing a count; manual target and placement win',async()=>{
 const f=await prepared('wingspan'),rows=[item(f,'birds',{printedName:'Observed bird'},'habitats'),item(f,'eggs',{eggColor:'blue'},'habitats',1)],extra={pieceRelations:[relation()]},x=decode(f,rows,[instance('registered-habitat-mat','mat-A')],[occupied('mat-A','forest-1','item-1')],[],extra);
 const group=registeredStructureBindings(x.projection())[0],link=group.attachments![0];assert(link);assert.equal(link.kind,'on');assert.equal(link.from.observationRef,'item-2');assert.equal(link.to.observationRef,'item-1');assert.equal(link.instance.ref.ownerId,null);assert.equal(x.decoded.raw.observations.length,2);assert.equal(x.decoded.raw.observations[1].quantity,null);
 const raw=JSON.stringify(x.assertions.flatMap(a=>a.observationReceipts??[])),a=x.assertions.find(a=>(a.value as unknown as GenericRecord).pieces?.some(p=>p.componentId==='eggs'))!,egg=(a.value as unknown as GenericRecord).pieces.find(p=>p.componentId==='eggs')!;
 assert.equal(link.from.pieceId,egg.id);assert.equal(link.from.assertionId,a.id);
 const readout=egg.readout as any;for(const value of ['Different explicitly chosen bird',null]){readout.values.targetBird=value;readout.sources.targetBird='user';assert.equal(registeredStructureBindings(x.projection()).flatMap(g=>g.attachments??[]).length,0);}
 delete readout.values.targetBird;delete readout.sources.targetBird;egg.placement={areaId:'habitats',x:.1,y:.1,rotation:0};assert.equal(registeredStructureBindings(x.projection()).flatMap(g=>g.attachments??[]).length,0);
 assert.equal(JSON.stringify(x.assertions.flatMap(a=>a.observationReceipts??[])),raw);
});

test('foreign, self, undeclared, missing-target, cross-board and conflicting attachments lose only the relation',async()=>{
 const f=await prepared('wingspan'),rows=[item(f,'birds',{printedName:'First'},'habitats'),item(f,'eggs',{eggColor:'blue'},'habitats',1),item(f,'birds',{printedName:'Second'},'habitats',2)],boards=[instance('registered-habitat-mat','mat-A'),instance('registered-habitat-mat','mat-B')],slots=[occupied('mat-A','forest-1','item-1'),occupied('mat-B','forest-1','item-3')];
 for(const pieceRelations of [[relation('foreign-piece')],[relation('item-2','item-2')],[{...relation(),relationId:'invented'}],[relation('item-2','item-3')],[relation(),relation('item-2','item-3','mat-B')]]){
  const x=decode(f,rows,boards,slots,[],{pieceRelations});assert.equal(x.decoded.raw.observations.length,3);assert.equal(x.decoded.raw.stateTemplate!.pieceRelations!.length,0);assert(x.decoded.raw.stateTemplate!.deferred.length);assert.equal(registeredStructureBindings(x.projection()).flatMap(g=>g.attachments??[]).length,0);
 }
 const missing=decode(f,rows,boards,[],[],{pieceRelations:[relation()]});assert.equal(missing.decoded.raw.stateTemplate!.pieceRelations!.length,0);
 const both=decode(f,[...rows,item(f,'eggs',{eggColor:'white'},'habitats',3)],boards,slots,[],{pieceRelations:[relation(),relation('item-4','item-3','mat-B')]});
 assert.deepEqual(registeredStructureBindings(both.projection()).map(g=>(g.attachments??[]).map(a=>[a.from.observationRef,a.to.observationRef])),[[['item-2','item-1']],[['item-4','item-3']]]);
});

test('explicit parallel side is required for the new declaration, keeps original train paint, and is pinned through stored replay',async()=>{
 const f=await prepared('ticket-to-ride'),rows=[item(f,'trains',{trainColor:'blue'},'map')],boards=[instance('registered-route-map','map-A')],run=(parallelSide:any)=>({routeRuns:[{instanceId:'map-A',routeId:'78',parallelSide,segmentRefs:['item-1',null]}]});
 for(const side of [null,'right','unknown']){const x=decode(f,rows,boards,[],[],run(side));assert.equal(x.decoded.raw.stateTemplate!.slots.length,0);assert.equal(x.decoded.raw.observations.length,1);assert(x.decoded.raw.stateTemplate!.deferred.some(d=>d.reason==='parallel-route-side-unconfirmed'));}
 const x=decode(f,rows,boards,[],[],run('left')),filling=x.decoded.raw.stateTemplate!,group=registeredStructureBindings(x.projection())[0];assert.equal(group.slots.find(s=>s.members.length)!.address.kind,'route-segment');assert.deepEqual(filling.parallelRouteEvidence,[{instanceId:'map-A',routeId:'78',relativeToRouteId:'79',side:'left'}]);assert.deepEqual(x.decoded.raw.observations[0].properties.trainColor,{state:'observed',value:'blue'});
 assert.deepEqual(validateStoredStateTemplateFilling(filling,f.plan.request,x.decoded.raw),filling);
 const forged=structuredClone(filling);forged.parallelRouteEvidence![0].side='right';assert.throws(()=>validateStoredStateTemplateFilling(forged,f.plan.request,x.decoded.raw));
 const bypass=decode(f,rows,boards,[occupied('map-A','route-78-segment-1','item-1')]);assert.equal(bypass.decoded.raw.stateTemplate!.slots.length,0);
 const a=x.assertions.find(a=>(a.value as unknown as GenericRecord).pieces?.length)!,p=(a.value as unknown as GenericRecord).pieces[0],proof=JSON.stringify(a.observationReceipts);p.stateTemplatePlacement=manualStateTemplateSlot(x.projection().template!,'route-79-segment-2',group.instance.ref);assert.equal(registeredStructureBindings(x.projection())[0].slots.find(s=>s.members.length)!.basis,'manual');assert.equal(JSON.stringify(a.observationReceipts),proof);
});

test('parallel left/right uses pinned city direction rather than route order or colors and refuses coincident lanes',()=>{
 const cities=[{id:'A',x:0,y:0},{id:'B',x:10,y:0}],left={id:1,from:'A',to:'B',segments:[{x:5,y:-1}]},right={id:2,from:'A',to:'B',segments:[{x:5,y:1}]};
 assert.deepEqual(registeredParallelLane(left,[right,left],cities),{relativeToRouteId:'2',side:'left'});assert.deepEqual(registeredParallelLane({...left,from:'B',to:'A'},[left,right],cities),{relativeToRouteId:'2',side:'right'});assert.equal(registeredParallelLane(left,[left,{...right,segments:left.segments}],cities),undefined);
});

test('observed connected masks keep one patch identity across quarter turns, concavity, two quilts and manual restoration',async()=>{
 const f=await prepared('patchwork'),rows=[item(f,'patches',{shape:'visible L mask',buttonIncome:2},'quilt',0),item(f,'patches',{shape:'second patch'},'quilt',1)],boards=[instance('registered-relative-grid','quilt-A'),instance('registered-relative-grid','quilt-B')];
 const rotated=(angle:number)=>[{x:0,y:0},{x:1,y:0},{x:0,y:1}].map(p=>angle===0?p:angle===90?{x:-p.y,y:p.x}:angle===180?{x:-p.x,y:-p.y}:{x:p.y,y:-p.x}).map(p=>({x:p.x+3,y:p.y+3}));
 for(const angle of [0,90,180,270]){const cells=rotated(angle),position={instanceId:'quilt-A',observationRef:'item-1',anchorObservationRef:null,x:3,y:3,occupiedCells:cells,rotationDegrees:angle},x=decode(f,rows,boards,[],[position,{...position,instanceId:'quilt-B',observationRef:'item-2',rotationDegrees:null}]),groups=registeredStructureBindings(x.projection());
  assert.equal(groups.length,2);assert.equal(x.decoded.raw.observations.length,2);const footprint=groups[0].footprints[0];assert.equal(footprint.kind,'observed-connected');assert.equal(footprint.parts.length,3,'never the four-cell bounding rectangle');assert.deepEqual(footprint.parts.map(p=>p.cell),cells);assert.equal(footprint.rotationDegrees,angle);assert.equal(groups[1].footprints[0].rotationDegrees,null);
  const a=x.assertions.find(a=>(a.value as unknown as GenericRecord).pieces?.some(p=>p.id===footprint.member.pieceId))!,p=(a.value as unknown as GenericRecord).pieces.find(p=>p.id===footprint.member.pieceId)!,proof=JSON.stringify(a.observationReceipts);p.stateTemplatePlacement=manualStateTemplateRelative(x.projection().template!,'map',groups[0].instance.ref,{anchorObservationRef:null,x:5,y:5,occupiedCells:[{x:5,y:5},{x:6,y:5},{x:6,y:6}],rotationDegrees:90});const changed=registeredStructureBindings(x.projection()).find(g=>g.key===groups[0].key)!.footprints[0];assert.equal(changed.basis,'manual');assert.equal(changed.member.pieceId,p.id);assert.deepEqual(changed.parts.map(p=>p.cell),[{x:5,y:5},{x:6,y:5},{x:6,y:6}]);assert.equal(JSON.stringify(a.observationReceipts),proof);
 }
});

test('unsupported refs, disconnected or incomplete masks, invalid angles and out-of-grid cells cannot create a patch footprint',async()=>{
 const f=await prepared('patchwork'),base={instanceId:'quilt-A',observationRef:'item-1',anchorObservationRef:null,x:0,y:0,occupiedCells:[{x:0,y:0},{x:1,y:0}],rotationDegrees:null};
 for(const change of [{observationRef:'foreign-id'},{occupiedCells:null},{occupiedCells:[{x:0,y:0},{x:2,y:0}]},{occupiedCells:[{x:0,y:0},{x:-1,y:0}]},{rotationDegrees:45}]){const x=decode(f,[item(f,'patches',{shape:'not inferred'},'quilt')],[instance('registered-relative-grid','quilt-A')],[],[{...base,...change}]);assert.equal(x.decoded.raw.observations.length,1);assert.equal(x.decoded.raw.stateTemplate!.relativePlacements!.length,0);assert(x.decoded.raw.stateTemplate!.deferred.length);}
});

test('new relation wire is restricted to explicit declarations; historical templates do not gain fields or new side requirements',async()=>{
 const f=await prepared('ticket-to-ride'),t=f.plan.request.stateTemplate!.template;
 // Remove only the new optional declaration from this synthetic pinned historical contract.
 const old=structuredClone(f);delete old.plan.request.stateTemplate!.template.boardTypes![0].registration!.pieceRelationships;for(const slot of old.plan.request.stateTemplate!.template.boardTypes![0].slots)if(slot.registeredAddress?.kind==='route-segment')delete slot.registeredAddress.parallelLane;
 old.plan.request.stateTemplate!.template.templateSHA=stateTemplateSHA(old.plan.request.stateTemplate!.template);
 const x=decode(old,[item(old,'trains',{trainColor:'red'},'map')],[instance('registered-route-map','old')],[occupied('old','route-78-segment-1','item-1')]);assert.equal(x.decoded.raw.stateTemplate!.slots.length,1);assert(!Object.hasOwn(x.decoded.raw.stateTemplate!,'parallelRouteEvidence'));
 const schema=stateTemplateWireSchema(old.plan.request) as any;assert(!Object.hasOwn(schema.properties,'pieceRelations'));assert(!Object.hasOwn(schema.properties.routeRuns.items.properties,'parallelSide'));assert.notEqual(t.templateSHA,old.plan.request.stateTemplate!.template.templateSHA);
 const king=await prepared('kingdomino'),kingSchema=stateTemplateWireSchema(king.plan.request) as any;assert(!Object.hasOwn(kingSchema.properties,'pieceRelations'));
});

test('all twelve original nonregistered request and provider-body byte pins remain unchanged',async()=>{
 const hash=(value:unknown)=>createHash('sha256').update(sceneCanonical(value)).digest('hex'),image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=','base64');
 assert.equal(offPins.baselineCommit,'cdb3028');assert.equal(offPins.normal.length,12);
 for(const pin of offPins.normal){const f=await prepared(pin.game,pin.mode as null|true|'observation-first'),body=buildTerraGameBody(f.plan.request,f.plan.definition,image,'image/png',LEAN_TERRA_PROFILE,{},TERRA_HIGH_IDENTITY);assert.equal(hash(f.plan.request),pin.requestSHA,pin.game+' '+pin.mode+' request');assert.equal(hash(body),pin.bodySHA,pin.game+' '+pin.mode+' provider body');}
});
