import type {ObservationRequest,ObservationResult} from './lightweightRecognition';
import type {StateTemplateFilling} from './stateTemplate';
import type {RegisteredPieceRelation,RegisteredParallelRouteEvidence} from './registeredPieceRelationships';

const exact=(v:any,keys:string[])=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export const hasRegisteredAttachments=(request:ObservationRequest)=>!!request.stateTemplate?.template.boardTypes?.some(t=>t.registration?.pieceRelationships?.attachments?.length);
export const hasRegisteredParallelEvidence=(request:ObservationRequest)=>!!request.stateTemplate?.template.boardTypes?.some(t=>t.registration?.pieceRelationships?.parallelRoutes);
/** Explicit literal endpoints only. Neither nesting boxes, values nor legal inventories create a relation. */
export function validateRegisteredPieceRelations(wire:unknown,request:ObservationRequest,result:ObservationResult,filling:StateTemplateFilling):RegisteredPieceRelation[]{
 const out:RegisteredPieceRelation[]=[],defer=(reason:string)=>filling.deferred.push({slotId:null,reason});
 if(!Array.isArray(wire)||wire.length>512){if(wire!==undefined)defer('invalid-piece-relation-list');return out;}
 const candidates:RegisteredPieceRelation[]=[],claims=new Map<string,number>();
 for(const row of wire){
  const instance=filling.instances?.find(i=>i.instanceId===row?.instanceId),type=request.stateTemplate!.template.boardTypes?.find(t=>t.id===instance?.typeId),rule=type?.registration?.pieceRelationships?.attachments?.find(r=>r.id===row?.relationId),from=result.observations.find(o=>o.ref===row?.fromObservationRef),to=result.observations.find(o=>o.ref===row?.toObservationRef);
  if(!exact(row,['instanceId','relationId','fromObservationRef','toObservationRef'])||!instance?.sourceRegion||!rule||!from||!to||from.ref===to.ref||from.imageIndex!==instance.imageIndex||to.imageIndex!==instance.imageIndex||from.panelRef!==to.panelRef||!rule.fromComponentIds.includes(from.componentId??'')||!rule.toComponentIds.includes(to.componentId??'')){
   defer('invalid-piece-relation');continue;
  }
  const targetClaims=filling.slots.filter(s=>s.observationRefs.includes(to.ref)),sourceClaims=filling.slots.filter(s=>s.observationRefs.includes(from.ref));
  // The target must already be explicitly bound to this instance. A source on another board is not moved.
  if(targetClaims.length!==1||targetClaims[0].instanceId!==instance.instanceId||sourceClaims.some(s=>s.instanceId!==instance.instanceId)){
   defer('piece-relation-instance-unconfirmed');continue;
  }
  claims.set(from.ref,(claims.get(from.ref)??0)+1);candidates.push(structuredClone(row));
 }
 for(const row of candidates)if(claims.get(row.fromObservationRef)===1)out.push(row);else defer('conflicting-piece-relations');
 return out;
}
/** Normalize the explicit parallel-side proof against the pinned printed geometry, never car paint. */
export function validateRegisteredParallelEvidence(wire:unknown,request:ObservationRequest,filling:StateTemplateFilling):RegisteredParallelRouteEvidence[]{
 if(!Array.isArray(wire)||wire.length>512)return [];
 const out:RegisteredParallelRouteEvidence[]=[];
 for(const row of wire){const instance=filling.instances?.find(i=>i.instanceId===row?.instanceId),type=request.stateTemplate!.template.boardTypes?.find(t=>t.id===instance?.typeId),address=type?.slots.map(s=>s.registeredAddress).find(a=>a?.kind==='route-segment'&&a.routeId===row?.routeId);
  if(exact(row,['instanceId','routeId','relativeToRouteId','side'])&&instance?.sourceRegion&&type?.registration?.pieceRelationships?.parallelRoutes==='from-to-left-right'&&address?.kind==='route-segment'&&!!address.parallelLane&&address.parallelLane.relativeToRouteId===row.relativeToRouteId&&address.parallelLane.side===row.side&&!out.some(r=>r.instanceId===row.instanceId&&r.routeId===row.routeId))out.push(structuredClone(row));
 }
 return out;
}
