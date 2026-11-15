import type {Assertion,GamePack} from '../shared/types';
import type {GenericRecord} from '../shared/genericRecord';
import type {projectStateTemplate} from '../shared/stateTemplateProjection';
import type {BoardTemplateDisplay} from './GameBoardRecord';
import type {RealAssets} from './realBoards';
import {compatibleStateTemplate,validateStoredStateTemplateFilling,type StateTemplateSlot} from '../shared/stateTemplate';
import {expandStateTemplateInstances,type StateTemplateInstanceView} from '../shared/stateTemplateInstances';
import {sceneCanonical} from '../shared/restorationIdentity';
import {requestedFaceProperties} from './pieceFaceValues';

export function hasStateTemplateReading(assertions:readonly Assertion[]){return assertions.some(a=>a.observationReceipts?.some(r=>!!r.request?.stateTemplate||!!r.result?.stateTemplate)||(a.value as unknown as GenericRecord)?.pieces?.some(p=>!!p.stateTemplatePlacement));}
/** Exact asset identity and declared addresses only. This adapter never uses photo boxes to find a slot. */
export function stateTemplateDisplay(projection:ReturnType<typeof projectStateTemplate>,pack:GamePack,assets:RealAssets|null,assertions:readonly Assertion[],scopeKey:string):BoardTemplateDisplay[]{
 const template=projection.template,board=assets?.board;if(!template||!board||template.packId!==pack.id||template.packVersion!==pack.version||template.sourceSHA!==pack.runtime?.source.sha256||template.editionId!==(pack.runtime?.source.editionId??null)||board.gameId!==pack.runtime?.source.gameId||board.assetSHA!==template.asset.sha256||(board.variant??'base')!==template.asset.variant||board.svg!==template.asset.svg||board.viewBox.some((v,i)=>v!==template.asset.viewBox[i]))return [];
 // Resolve each instance against its immutable receipt, not the latest profile's type catalogue.
 const instanceSlots=new Map<string,{slot:StateTemplateSlot;metadata:{localSlotId:string;instance:StateTemplateInstanceView}}|null>();
 for(const a of assertions.filter(a=>a.status==='accepted'&&(a.ownerId??'public')===scopeKey))for(const r of a.observationReceipts??[]){const original=r.request.stateTemplate?.template;if(!compatibleStateTemplate(pack,original)||sceneCanonical(original.asset)!==sceneCanonical(template.asset)||!r.result.stateTemplate)continue;try{const filling=validateStoredStateTemplateFilling(r.result.stateTemplate,r.request,r.result,r.transforms),expanded=expandStateTemplateInstances(original,filling);for(const slot of expanded.template.slots){const metadata=expanded.metadata.get(slot.id);if(!metadata)continue;const entry={slot,metadata},prior=instanceSlots.get(slot.id);instanceSlots.set(slot.id,prior===null||prior&&sceneCanonical(prior)!==sceneCanonical(entry)?null:entry);}}catch{continue;}}
 const groups=new Map<string,{label:string;visible:boolean;bounds?:[number,number,number,number];cells:BoardTemplateDisplay['cells'][number][]}>();
 for(const view of projection.slots){const s=view.slot,area=board.areas.find(a=>a.id===s.areaId);if(!area)continue;const rect=s.container?area.slots.length===0?area.bounds:undefined:area.slots.find(slot=>slot.id===s.assetSlotId);const box=Array.isArray(rect)?rect:rect?[rect.x,rect.y,rect.w,rect.h]:undefined;if(!box||box.some((v,i)=>v!==[s.box.x,s.box.y,s.box.width,s.box.height][i]))continue;
  const ordered=[...(view.displayMembers??view.members),...view.members],members=ordered.filter((m,i)=>ordered.findIndex(other=>other.assertionId===m.assertionId&&other.pieceId===m.pieceId)===i),pieces=members.flatMap(member=>{const a=assertions.find(a=>a.id===member.assertionId&&a.status==='accepted'&&(a.ownerId??'public')===scopeKey),record=a?.value as unknown as GenericRecord|undefined,piece=record?.version==='game-component-record-v1'?record.pieces.find(p=>p.id===member.pieceId):undefined;return a&&piece?[{ref:{assertionId:a.id,pieceId:piece.id,field:a.field,ownerId:a.ownerId??null},piece,effectiveValues:member.effectiveValues,requestedPropertyIds:requestedFaceProperties(a,piece.id)}]:[];});
  const instance=view.instance,pinned=instance&&instanceSlots.get(s.id);if(instance&&(!pinned||pinned.metadata.localSlotId!==view.localSlotId||sceneCanonical(pinned.metadata.instance)!==sceneCanonical(instance)||sceneCanonical(pinned.slot)!==sceneCanonical(s)))continue;const key=instance?sceneCanonical(instance.ref):s.boardGroup??'shared',bounds: [number,number,number,number]|undefined=instance?[instance.assetBounds.x,instance.assetBounds.y,instance.assetBounds.width,instance.assetBounds.height]:undefined,group=groups.get(key)??{label:key==='shared'?'공용 판':'판',visible:!!instance,bounds,cells:[]};groups.set(key,group);
  group.cells.push({id:s.id,areaId:s.areaId,slotId:s.assetSlotId,state:view.state,requested:view.requested,reason:view.reason,...(view.layout==='single-color-column'?{layout:'overlapping-column' as const,columns:(view.ruleGroups??[]).map(g=>({id:g.id,refs:g.members.map(m=>({assertionId:m.assertionId,pieceId:m.pieceId}))}))}:{}),pieces});
 }
 let boardIndex=0;return [...groups].filter(([,group])=>group.visible||group.cells.some(c=>c.state!=='unanswered'||c.pieces.length)).map(([key,group])=>({board,id:key,bounds:group.bounds,label:key==='shared'?'공용 판':'판 '+String.fromCharCode(65+boardIndex++)+(scopeKey==='public'?' · 소유자 미지정':''),areaIds:[...new Set(group.cells.map(c=>c.areaId))],cells:group.cells}));
}

/** Existing explicit move dialog only receives live members of this authorized view. */
export function stateTemplateLinkSources(display:BoardTemplateDisplay,assertions:readonly Assertion[],scopeKey:string){
 const sources=new Map<string,{source:Assertion;ids:string[]}>();
 for(const cell of display.cells)for(const {ref}of cell.pieces){const source=assertions.find(a=>a.id===ref.assertionId&&a.status==='accepted'&&(a.ownerId??'public')===scopeKey),record=source?.value as unknown as GenericRecord|undefined;if(!source||record?.version!=='game-component-record-v1'||!record.pieces.some(p=>p.id===ref.pieceId))continue;const entry=sources.get(source.id)??{source,ids:[]};if(!entry.ids.includes(ref.pieceId))entry.ids.push(ref.pieceId);sources.set(source.id,entry);}
 return [...sources.values()];
}
