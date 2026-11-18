import type {projectStateTemplate,StateTemplateMember} from './stateTemplateProjection';
import {stateTemplateInstanceKey,type StateTemplateInstanceView} from './stateTemplateInstances';
import type {RegisteredSlotAddress} from './registeredStructures';

export interface RegisteredStructureView {
 key:string;instance:StateTemplateInstanceView;attachments?:import('./registeredPieceRelationships').RegisteredPieceRelationView[];
 slots:{slotId:string;address:RegisteredSlotAddress;state:'occupied'|'empty'|'unknown'|'unanswered';basis:'observation'|'manual'|null;members:StateTemplateMember[]}[];
 footprints:{kind?:'observed-connected';member:StateTemplateMember;basis:'observation'|'manual';anchor:StateTemplateMember|null;rotationDegrees:number|null;parts:{index:number;cell:{x:number;y:number};propertyIds:string[]}[]}[];
}
/** A view over existing qualified IDs and manual precedence; never writes a receipt or manufactures members. */
export function registeredStructureBindings(view:ReturnType<typeof projectStateTemplate>):RegisteredStructureView[]{
 const groups=new Map<string,RegisteredStructureView>(),group=(instance:StateTemplateInstanceView)=>{const key=stateTemplateInstanceKey(instance.ref);if(!groups.has(key))groups.set(key,{key,instance,slots:[],footprints:[],...(instance.registration?.pieceRelationships?.attachments?.length?{attachments:[]}: {})});return groups.get(key)!;};
 for(const slot of view.slots)if(slot.instance?.registration){const g=group(slot.instance);if(slot.slot.registeredAddress)g.slots.push({slotId:slot.slot.id,address:slot.slot.registeredAddress,state:slot.state,basis:slot.basis,members:slot.members});}
 for(const position of view.relativePlacements??[])if(position.instance.registration){const parts=position.instance.addressing?.objectFootprints?.[position.member.componentId??'']?.parts,cells=position.occupiedCells;const observed=position.instance.addressing?.observedFootprints?.[position.member.componentId??''];if(observed&&cells?.length)group(position.instance).footprints.push({kind:'observed-connected',member:position.member,basis:position.basis,anchor:position.anchor,rotationDegrees:position.rotationDegrees,parts:cells.map((cell,index)=>({index,cell:{...cell},propertyIds:[]}))});else if(parts&&cells?.length===parts.length)group(position.instance).footprints.push({member:position.member,basis:position.basis,anchor:position.anchor,rotationDegrees:position.rotationDegrees,parts:parts.map((part,index)=>({index,cell:{...cells[index]},propertyIds:[...part.propertyIds]}))});}
 for(const relation of view.pieceRelations??[])(group(relation.instance).attachments??=[]).push(relation);
 return [...groups.values()];
}
