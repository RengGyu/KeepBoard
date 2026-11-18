import type {BoardTemplateCellDisplay} from './GameBoardRecord';
import type {RealBoard} from './realBoards';
import type {RegisteredSlotAddress} from '../shared/registeredStructures';
import {registeredParallelLane} from '../shared/registeredStructures';
import type {RegisteredPieceRelationView} from '../shared/registeredPieceRelationships';
import type {StateTemplateInstanceView} from '../shared/stateTemplateInstances';
import type {StateTemplateMember} from '../shared/stateTemplateProjection';
import {sceneCanonical} from '../shared/restorationIdentity';

export interface RegisteredAttachmentDisplay {
 relationId:string;kind:'on'|'attached-to';label:string;
 parentRef:{assertionId:string;pieceId:string};
 member:BoardTemplateCellDisplay['pieces'][number];
}
export interface RegisteredRouteLaneDisplay {
 routeId:string;relativeToRouteId:string;side:'left'|'right';fromLabel:string;toLabel:string;
}
/** Additive surface payload; no observation/readout/manual property is changed. */
export interface RegisteredCellRelationshipDisplay {
 attachments?:readonly RegisteredAttachmentDisplay[];
 routeLane?:RegisteredRouteLaneDisplay;
 observedFootprint?:true;
}
const same=(a:{assertionId:string;pieceId:string},b:{assertionId:string;pieceId:string})=>a.assertionId===b.assertionId&&a.pieceId===b.pieceId;

/** Name an already bound canonical lane. This never assigns an unbound observed train. */
export function registeredRouteLaneDisplay(address:RegisteredSlotAddress|undefined,board?:RealBoard|null):RegisteredRouteLaneDisplay|undefined{
 if(address?.kind!=='route-segment'||!address.parallelRouteIds.length||!board?.network)return;
 const route=board.network.routes.find(r=>String(r.id)===address.routeId);
 if(!route||route.from!==address.fromCityId||route.to!==address.toCityId||route.color!==address.printedColor||route.length!==address.routeLength)return;
 const lane=registeredParallelLane(route,board.network.routes,board.network.cities);
 if(!lane||!address.parallelRouteIds.includes(lane.relativeToRouteId)||address.parallelLane&&sceneCanonical(address.parallelLane)!==sceneCanonical(lane))return;
 const name=(id:string)=>board.network!.cities.find(c=>c.id===id)?.label??id;
 return {routeId:address.routeId,...lane,fromLabel:name(address.fromCityId),toLabel:name(address.toCityId)};
}

/** Only the qualified parent's current cell receives the original qualified child, once. */
export function registeredAttachmentsForCell(relations:readonly RegisteredPieceRelationView[],instance:StateTemplateInstanceView|undefined,parents:BoardTemplateCellDisplay['pieces'],resolve:(member:StateTemplateMember)=>BoardTemplateCellDisplay['pieces'][number]|undefined):RegisteredAttachmentDisplay[]{
 if(!instance?.registration)return [];
 const out:RegisteredAttachmentDisplay[]=[],seen=new Set<string>();
 for(const relation of relations){
  if(sceneCanonical(relation.instance.ref)!==sceneCanonical(instance.ref)||!parents.some(p=>same(p.ref,relation.to)))continue;
  const rule=instance.registration.pieceRelationships?.attachments?.find(r=>r.id===relation.relationId&&r.kind===relation.kind),member=resolve(relation.from),parent=parents.find(p=>same(p.ref,relation.to));
  if(!rule||!member||!parent||!rule.fromComponentIds.includes(member.piece.componentId??'')||!rule.toComponentIds.includes(parent.piece.componentId??'')||same(member.ref,parent.ref))continue;
  const key=sceneCanonical([member.ref.assertionId,member.ref.pieceId]);if(seen.has(key))continue;seen.add(key);
  out.push({relationId:relation.relationId,kind:relation.kind,label:relation.label,parentRef:{assertionId:parent.ref.assertionId,pieceId:parent.ref.pieceId},member});
 }
 return out;
}

export function occupiedCellBounds(cells:readonly {x:number;y:number}[]):[number,number,number,number]|undefined{
 if(!cells.length)return;
 const x=Math.min(...cells.map(p=>p.x)),y=Math.min(...cells.map(p=>p.y));
 return [x,y,Math.max(...cells.map(p=>p.x+1))-x,Math.max(...cells.map(p=>p.y+1))-y];
}

/** Rotate the visible mask about its box, keeping the anchor on its original physical square. */
export function rotatedObservedFootprint(
 view:Pick<import('../shared/observableAddress').RelativePosition,'x'|'y'|'rotationDegrees'|'occupiedCells'|'anchorObservationRef'>,
 shape:import('../shared/registeredPieceRelationships').RegisteredObservedFootprint|undefined,
){
 const cells=view.occupiedCells;
 if(!shape||!cells?.length||!shape.rotations.includes(90))return;
 const [left,top,width,height]=occupiedCellBounds(cells)!;
 const grid=shape.grid;
 if(grid&&(height>grid.columns||width>grid.rows))return;
 const x=grid?Math.min(left,grid.columns-height):left,y=grid?Math.min(top,grid.rows-width):top;
 const turn=(p:{x:number;y:number})=>({x:x+height-1-(p.y-top),y:y+p.x-left});
 const angle=view.rotationDegrees===null?null:(view.rotationDegrees+90)%360;
 if(angle!==null&&!shape.rotations.includes(angle))return;
 return {...turn(view),anchorObservationRef:view.anchorObservationRef,occupiedCells:cells.map(turn),rotationDegrees:angle};
}
