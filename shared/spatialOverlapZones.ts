import declarations from '../gamepacks/spatial-overlap-zones.json';
import {normalizeAngleDegrees} from './angle';
import type {GenericPiece} from './genericRecord';

export interface SpatialOverlapZone {
 id:string;label:string;shortLabel:string;displayPropertyIds:string[];bounds:[number,number,number,number];
 cardinality:'zero-to-unbounded';layout:'overlap-collection';order:'unknown-unless-observed';
 sourceAnchorAddress:string;rotationDegrees:number;
 provenance:{assetPath:string;assetSHA256:string;stationPointer:string;overlapPointer:string;sourceURL:string;printedPage:number;visibleCriterion:string};
 source:{taskId:string;observationRef:string;evidenceId:string;imageSHA:string};
 basis:'declared-same-sector-and-observed-inversion';
}
const manualKeys=['manualAnchor','manualCovered','manualCoverageComplete','manualRotationDegrees','manualReflected'] as const;
export function hasSpatialOverlapDeclaration(piece:GenericPiece):boolean {
 const q=piece.spatial?.resolved;
 return !!q&&declarations.declarations.some(d=>d.frameSHA===q.frameSHA&&d.frameId===q.frameId
  &&d.placementFrame===q.placementFrame&&d.areaId===q.templateAreaId&&d.fieldKey===q.fieldKey
  &&d.sourceAreaId===q.sourceAreaId&&JSON.stringify(d.viewBox)===JSON.stringify(q.viewBox));
}
/** Product display projection only: immutable original claim and P1 rejection remain intact.
 * A source-qualified inverted single card can use its declared overlap region; no owner,
 * unseen member, physical order or new model-provided address is invented.
 */
export function spatialOverlapZone(piece:GenericPiece):SpatialOverlapZone|undefined {
 const s=piece.spatial,q=s?.resolved,b=s?.board;
 if(!s||!q||!b||piece.placement||piece.stateTemplatePlacement||s.manualOverride
  ||manualKeys.some(key=>Object.hasOwn(s,key))
  ||piece.structureOverride&&(piece.structureOverride as {active?:boolean}).active!==false
  ||piece.spatialAlternatives?.length||piece.quantity!==1
  ||piece.evidenceId!==s.source.evidenceId||!s.source.taskId||!s.observationRef
  ||!/^[a-f0-9]{64}$/.test(s.source.imageSHA)||!piece.region
  ||![piece.region.x,piece.region.y,piece.region.width,piece.region.height].every(Number.isFinite)
  ||piece.region.x<0||piece.region.y<0||piece.region.width<=0||piece.region.height<=0
  ||piece.region.x+piece.region.width>1.00000001||piece.region.y+piece.region.height>1.00000001
  ||b.bindingBasis!=='visible-landmarks'||b.templateFrameId!==q.frameId
  ||!b.templateAreaIds.includes(q.templateAreaId))return;
 const claim=s.slotValidation?.originalPlacement??s.placement;
 if(!claim||claim.observationRef!==s.observationRef||claim.boardInstanceRef!==b.ref
  ||claim.namespace!=='area-slots'||claim.areaId!==q.templateAreaId
  ||claim.boardRotationDegrees===null||claim.reflected===true)return;
 const addresses=[...new Set([claim.anchorAddress,...(claim.coveredAddresses??[])].filter((a):a is string=>a!==null))];
 if(addresses.length!==1)return;
 const matches=declarations.declarations.filter(d=>d.frameSHA===q.frameSHA&&d.frameId===q.frameId
  &&d.placementFrame===q.placementFrame&&d.areaId===q.templateAreaId&&d.fieldKey===q.fieldKey
  &&d.sourceAreaId===q.sourceAreaId&&JSON.stringify(d.viewBox)===JSON.stringify(q.viewBox)
  &&d.acceptedComponentIds.includes(piece.componentId??'')&&d.station.address===addresses[0]
  &&normalizeAngleDegrees(claim.boardRotationDegrees)===d.overlap.rotationDegrees);
 if(matches.length!==1)return;
 const d=matches[0],anchor=s.slotValidation?.originalAnchor??q.anchor;
 if(!anchor||anchor.address!==d.station.address||anchor.slotId!==d.station.id
  ||JSON.stringify([anchor.x,anchor.y,anchor.w,anchor.h])!==JSON.stringify(d.station.bounds))return;
 if(s.slotValidation?.issues.some(issue=>issue.reason==='slot-component-incompatible'))return;
 return {id:d.overlap.id,label:d.overlap.label,shortLabel:d.overlap.shortLabel,displayPropertyIds:[...d.overlap.displayPropertyIds],bounds:[...d.overlap.bounds] as [number,number,number,number],
  cardinality:'zero-to-unbounded',layout:'overlap-collection',order:'unknown-unless-observed',
  rotationDegrees:d.overlap.rotationDegrees,sourceAnchorAddress:d.station.address,
  provenance:{...d.provenance},source:{taskId:s.source.taskId,observationRef:s.observationRef,evidenceId:s.source.evidenceId,imageSHA:s.source.imageSHA},
  basis:'declared-same-sector-and-observed-inversion'};
}

export const spatialOverlapDeclarations=()=>structuredClone(declarations);
