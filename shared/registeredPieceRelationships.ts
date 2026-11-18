import type {StateTemplateInstanceView} from './stateTemplateInstances';
import type {StateTemplateMember} from './stateTemplateProjection';

/** A declared relationship authorizes a claim, never supplies an observed member or count. */
export interface RegisteredAttachmentDeclaration {
 id:string;kind:'on'|'attached-to';label:string;fromComponentIds:string[];toComponentIds:string[];manualPropertyIds?:string[];
}
export interface RegisteredPieceRelationshipDeclaration {
 version:'registered-piece-relationships-v1';
 attachments?:RegisteredAttachmentDeclaration[];
 parallelRoutes?:'from-to-left-right';
}
/** Both endpoints are literal observation refs in the same task/image/visible board instance. */
export interface RegisteredPieceRelation {
 instanceId:string;relationId:string;fromObservationRef:string;toObservationRef:string;
}
export interface RegisteredPieceRelationView {
 instance:StateTemplateInstanceView;relationId:string;kind:RegisteredAttachmentDeclaration['kind'];label:string;
 from:StateTemplateMember;to:StateTemplateMember;basis:'observation';
}
/** Coordinates describe the already rotated visible mask, not a shape selected from an inventory. */
export interface RegisteredObservedFootprint {
 connectivity:'orthogonal';maxCells:number;rotations:number[];
 grid?:{rows:number;columns:number;origin:'visible-top-left'};
}

export interface RegisteredParallelRouteEvidence {
 instanceId:string;routeId:string;relativeToRouteId:string;side:'left'|'right';
}
