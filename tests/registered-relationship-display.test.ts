import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {prepared,item,instance,occupied,decode} from './fixtures/registered-ui';
import {stateTemplateDisplay,registeredSlotLabel} from '../src/stateTemplateView';
import {registeredAttachmentsForCell,registeredRouteLaneDisplay,occupiedCellBounds,rotatedObservedFootprint,type RegisteredCellRelationshipDisplay} from '../src/registeredRelationshipDisplay';
import {manualStateTemplateSlot} from '../shared/stateTemplateProjection';
import type {BoardTemplateCellDisplay} from '../src/GameBoardRecord';
import type {RealAssets} from '../src/realBoards';
import type {GenericRecord} from '../shared/genericRecord';

async function assets(id:string):Promise<RealAssets>{const bytes=await readFile(`public/game-art/real-boards/${id}/board.json`);return{board:{...JSON.parse(bytes.toString()),assetSHA:createHash('sha256').update(bytes).digest('hex')},symbols:[],variants:[],selectedVariant:'base'};}
const details=(cell:BoardTemplateCellDisplay)=>cell as BoardTemplateCellDisplay&RegisteredCellRelationshipDisplay;
const identity=(member:BoardTemplateCellDisplay['pieces'][number])=>[member.ref.assertionId,member.ref.pieceId];

test('connected masks use full union bounds for every quarter turn without filling concavity or duplicating the original',async()=>{
 const f=await prepared('patchwork'),items=[item(f,'patches',{shape:'visible L',buttonIncome:2},'quilt')];
 for(const angle of [0,90,180,270]){const cells=[{x:0,y:0},{x:1,y:0},{x:0,y:1}].map(p=>angle===0?p:angle===90?{x:-p.y,y:p.x}:angle===180?{x:-p.x,y:-p.y}:{x:p.y,y:-p.x}).map(p=>({x:p.x+3,y:p.y+3})),x=decode(f,items,[instance('registered-relative-grid','quilt')],[],[{instanceId:'quilt',observationRef:'item-1',anchorObservationRef:null,x:3,y:3,occupiedCells:cells,rotationDegrees:angle}]),raw=JSON.stringify(x.assertions),shown=stateTemplateDisplay(x.projection(),f.pack,null,x.assertions,'public');
  assert.equal(shown.length,1);assert.equal(shown[0].cells.length,1);const cell=details(shown[0].cells[0]);assert.equal(cell.observedFootprint,true);assert.deepEqual(cell.bounds,occupiedCellBounds(cells));assert.deepEqual(cell.footprint,cells.map(p=>[p.x,p.y,1,1]));assert.equal(cell.footprint!.length,3);assert.equal(cell.rotationDegrees,angle);assert.equal(cell.pieces.length,1);assert.equal(cell.pieces[0].ref.pieceId,x.assertions.flatMap(a=>(a.value as unknown as GenericRecord).pieces).find(p=>p.componentId==='patches')!.id);assert.equal(JSON.stringify(x.assertions),raw);
  const display=stateTemplateDisplay(x.projection(),f.pack,null,x.assertions,'public')[0];assert.deepEqual(display.bounds,[0,0,9,9]);assert.equal(display.printedGrid?.columns,9);assert.equal(display.cells.length,1);
  const [bx,by,bw,bh]=cell.bounds!;assert(cells.every(p=>p.x>=bx&&p.y>=by&&p.x+1<=bx+bw&&p.y+1<=by+bh));
 }
});

test('qualified egg source appears exactly once beside its exact bird on the same anonymous mat; manual target clearing wins',async()=>{
 const f=await prepared('wingspan'),a=await assets('wingspan'),x=decode(f,[item(f,'birds',{printedName:'Bird A'},'habitats'),item(f,'eggs',{eggColor:'blue'},'habitats',1),item(f,'birds',{printedName:'Bird B'},'habitats',2),item(f,'eggs',{eggColor:'blue'},'habitats',3),item(f,'eggs',{eggColor:'blue'},'habitats',4)],[instance('registered-habitat-mat','A'),instance('registered-habitat-mat','B')],[occupied('A','forest-1','item-1'),occupied('B','forest-1','item-3')],[],{pieceRelations:[{instanceId:'A',relationId:'egg-on-bird',fromObservationRef:'item-2',toObservationRef:'item-1'},{instanceId:'B',relationId:'egg-on-bird',fromObservationRef:'item-4',toObservationRef:'item-3'}]});
 const raw=JSON.stringify(x.assertions.flatMap(a=>a.observationReceipts??[])),projection=x.projection(),shown=stateTemplateDisplay(projection,f.pack,a,x.assertions,'public');assert.equal(shown.length,2);
 for(const display of shown){const cell=details(display.cells.find(c=>c.pieces.length)!);assert.equal(cell.attachments?.length,1);const attachment=cell.attachments![0],parent=cell.pieces.find(p=>p.piece.componentId==='birds')!;assert.deepEqual(attachment.parentRef,{assertionId:parent.ref.assertionId,pieceId:parent.ref.pieceId});assert(cell.pieces.some(p=>p===attachment.member));assert.equal(cell.pieces.length,2);assert.equal(attachment.member.piece.componentId,'eggs');assert.equal(attachment.kind,'on');}
 const all=shown.flatMap(d=>d.cells.flatMap(c=>c.pieces));assert.equal(new Set(all.map(m=>JSON.stringify(identity(m)))).size,4);assert.equal(all.filter(m=>m.piece.componentId==='eggs').length,2,'unrelated third blue egg is not attached by matching value');
 assert.deepEqual(registeredAttachmentsForCell(projection.pieceRelations!,undefined,all,()=>all[0]),[]);assert.equal(stateTemplateDisplay(projection,f.pack,a,x.assertions,'foreign-owner').flatMap(d=>d.cells.flatMap(c=>c.pieces)).length,0);
 const link=projection.pieceRelations![0],record=x.assertions.find(a=>a.id===link.from.assertionId)!,egg=(record.value as unknown as GenericRecord).pieces.find(p=>p.id===link.from.pieceId)!;(egg.readout as any).values.targetBird=null;(egg.readout as any).sources.targetBird='user';const manual=stateTemplateDisplay(x.projection(),f.pack,a,x.assertions,'public');assert.equal(manual.flatMap(d=>d.cells.flatMap(c=>details(c).attachments??[])).length,1);assert(!manual.flatMap(d=>d.cells.flatMap(c=>c.pieces)).some(p=>p.ref.pieceId===egg.id));assert.equal(JSON.stringify(x.assertions.flatMap(a=>a.observationReceipts??[])),raw);
});

test('same-color parallel printed tracks expose distinct canonical lanes and keep paint, original selection and manual relocation',async()=>{
 const f=await prepared('ticket-to-ride'),a=await assets('ticket-to-ride'),type=f.plan.request.stateTemplate!.template.boardTypes![0],first=type.slots.find(s=>s.registeredAddress?.kind==='route-segment'&&s.registeredAddress.printedColor==='gray'&&s.registeredAddress.parallelLane)!,address=first.registeredAddress!;assert.equal(address.kind,'route-segment');if(address.kind!=='route-segment')throw Error();
 const second=type.slots.find(s=>s.registeredAddress?.kind==='route-segment'&&s.registeredAddress.routeId===address.parallelLane!.relativeToRouteId)!,other=second.registeredAddress!;if(other.kind!=='route-segment')throw Error();assert.equal(other.printedColor,'gray');const runs=[address,other].map((edge,index)=>({instanceId:'map',routeId:edge.routeId,parallelSide:edge.parallelLane!.side,segmentRefs:Array.from({length:edge.routeLength},(_,n)=>n===0?'item-'+(index+1):null)})),x=decode(f,[item(f,'trains',{trainColor:'red'},'map'),item(f,'trains',{trainColor:'blue'},'map',1)],[instance('registered-route-map','map')],[],[],{routeRuns:runs}),before=JSON.stringify(x.assertions),shown=stateTemplateDisplay(x.projection(),f.pack,a,x.assertions,'public'),cells=shown[0].cells.map(details);
 assert.equal(cells.length,2);assert.deepEqual(new Set(cells.map(c=>c.routeLane!.side)),new Set(['left','right']));assert.equal(new Set(cells.map(c=>c.routeLane!.routeId)).size,2);assert(cells.every(c=>c.label!.includes(c.routeLane!.side==='left'?'왼쪽 차선':'오른쪽 차선')));assert.notDeepEqual(cells[0].polygons,cells[1].polygons);assert.deepEqual(cells.map(c=>(c.pieces[0].piece.readout as any).values.trainColor),['red','blue']);assert.equal(JSON.stringify(x.assertions),before);
 const target=cells[0].pieces[0],source=x.assertions.find(a=>a.id===target.ref.assertionId)!;target.piece.stateTemplatePlacement=manualStateTemplateSlot(x.projection().template!,second.id,x.projection().slots.find(s=>s.members.some(m=>m.pieceId===target.piece.id))!.instance!.ref);source.basis='user';const changed=stateTemplateDisplay(x.projection(),f.pack,a,x.assertions,'public').flatMap(d=>d.cells).find(c=>c.pieces.some(p=>p.ref.pieceId===target.piece.id))!;assert.equal(details(changed).routeLane!.routeId,other.routeId);assert(changed.pieces.some(p=>p.ref.assertionId===target.ref.assertionId&&p.ref.pieceId===target.ref.pieceId));
 assert.equal(registeredRouteLaneDisplay({...address,parallelLane:{...address.parallelLane!,side:address.parallelLane!.side==='left'?'right':'left'}},a.board),undefined);assert.equal(registeredRouteLaneDisplay(address,null),undefined);assert(registeredSlotLabel(first,a.board).includes('노선 '+address.routeId));
});

test('manual quarter turns keep a concave observed patch attached to its original anchor and inside the printed grid',()=>{
 const shape={connectivity:'orthogonal' as const,maxCells:64,rotations:[0,90,180,270],grid:{origin:'visible-top-left' as const,rows:9,columns:9}};
 const p={x:7,y:6,occupiedCells:[{x:7,y:6},{x:8,y:6},{x:7,y:7},{x:7,y:8}],rotationDegrees:null,anchorObservationRef:null};
 const original=structuredClone(p);
 const next=rotatedObservedFootprint(p,shape)!;
 assert.deepEqual(next.occupiedCells,[{x:8,y:6},{x:8,y:7},{x:7,y:6},{x:6,y:6}]);
 assert.deepEqual([next.x,next.y,next.rotationDegrees],[8,6,null]);
 assert.equal(rotatedObservedFootprint({...p,rotationDegrees:270},shape)!.rotationDegrees,0);
 assert.equal(rotatedObservedFootprint(p,undefined),undefined);
 assert.deepEqual(p,original);
});
