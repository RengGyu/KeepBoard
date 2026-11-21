import {normalizeAngleDegrees} from './angle';
import type {GenericPiece} from './genericRecord';
import type {SpatialAddress} from './spatialDefinition';
import {spatialOverlapZone,hasSpatialOverlapDeclaration} from './spatialOverlapZones';
export interface SpatialBoardView {variant?:string;placementFrame?:string;assetSHA?:string;viewBox:[number,number,number,number];areas:{id:string;field:string;accepts?:string[];slots:{id:string;x:number;y:number;w:number;h:number}[]}[]}
export const spatialRotation=(p:GenericPiece)=>{const angle=p.spatial?(Object.hasOwn(p.spatial,'manualRotationDegrees')?p.spatial.manualRotationDegrees:p.spatial.placement?.boardRotationDegrees)??null:p.placement?.rotation??null;return angle===null?null:normalizeAngleDegrees(angle)??null;};
export const spatialReflection=(p:GenericPiece)=>p.spatial?(Object.hasOwn(p.spatial,'manualReflected')?p.spatial.manualReflected:p.spatial.placement?.reflected)??null:null;
/** A legacy saved observation is never reinterpreted under a changed board file or other person's template. */
function view(p:GenericPiece,board:SpatialBoardView|null|undefined,field:string,instanceRef?:string,publicDisplay=false){
 const s=p.spatial,q=s?.resolved;if(!s||!q||!board||s.manualOverride||q.fieldKey!==field||q.requiresOwner&&!s.boundOwnerId&&!publicDisplay||q.frameId!==(board.variant??'base')||q.placementFrame!==(board.placementFrame??'base')||!board.assetSHA||q.frameSHA!==board.assetSHA||JSON.stringify(q.viewBox)!==JSON.stringify(board.viewBox)||instanceRef&&s.board?.ref!==instanceRef)return;
 const area=board.areas.find(a=>a.id===q.templateAreaId&&a.field===field&&(!a.accepts?.length||!!p.componentId&&a.accepts.includes(p.componentId)));if(!area)return;
 const overlap=spatialOverlapZone(p);
 if(overlap){
  const [x,y,w,h]=overlap.bounds,[vx,vy,vw,vh]=q.viewBox;
  return {areaId:q.sourceAreaId,templateAreaId:q.templateAreaId,anchorSlotId:overlap.id,
   covered:[{address:overlap.id,slotId:overlap.id,x,y,w,h}],x:(x+w/2-vx)/vw,y:(y+h/2-vy)/vh,
   rotation:overlap.rotationDegrees,reflected:spatialReflection(p),boardInstanceRef:s.board?.ref??null,overlapZone:overlap};
 }
 // Explicit corrected cells take precedence over the original immutable P1 rejection.
 if(s.slotValidation?.issues.length&&!(hasSpatialOverlapDeclaration(p)&&(Object.hasOwn(s,'manualAnchor')||Object.hasOwn(s,'manualCovered'))))return;
 const anchor=Object.hasOwn(s,'manualAnchor')?s.manualAnchor:q.anchor,covered=Object.hasOwn(s,'manualCovered')?s.manualCovered:q.covered;
 const same=(s:SpatialAddress)=>area.slots.some(t=>t.id===s.slotId&&t.x===s.x&&t.y===s.y&&t.w===s.w&&t.h===s.h);
 if(anchor&&!same(anchor)||covered?.some(s=>!same(s)))return;
 const [vx,vy,vw,vh]=q.viewBox;
 return {areaId:q.sourceAreaId,templateAreaId:q.templateAreaId,anchorSlotId:anchor?.slotId??null,covered:covered??[],x:anchor?(anchor.x+anchor.w/2-vx)/vw:null,y:anchor?(anchor.y+anchor.h/2-vy)/vh:null,rotation:spatialRotation(p),reflected:spatialReflection(p),boardInstanceRef:s.board?.ref??null};
}

/** Storage/ownership destination contract remains strict. */
export function spatialView(p:GenericPiece,board:SpatialBoardView|null|undefined,field:string,instanceRef?:string){return view(p,board,field,instanceRef);}
/** Display-only instance context; never a player assignment or authorization to write a player field. */
export function publicSpatialView(p:GenericPiece,board:SpatialBoardView|null|undefined,field:string){
 const s=p.spatial;if(!s||s.source.partition!=='player_public'||s.source.ownerId!==null||s.boundOwnerId!==null||!s.board?.ref||!s.source.taskId)return;
 return view(p,board,s.resolved?.fieldKey??field,s.board.ref,true);
}
