import type {ReactNode} from 'react';
import type {GamePack} from '../shared/types';
import type {LivePieceRef} from '../shared/restorationScene';
import type {BoardTemplateCellDisplay} from './GameBoardRecord';
import {GenericPieceArt} from './GenericPieceArt';

type Member=BoardTemplateCellDisplay['pieces'][number];
type Attachment=NonNullable<BoardTemplateCellDisplay['attachments']>[number];
const key=(ref:{assertionId:string;pieceId:string})=>JSON.stringify([ref.assertionId,ref.pieceId]);
/** A malformed attachment never removes a live original from the ordinary member list. */
export function registeredAttachmentLayout(cell:BoardTemplateCellDisplay){
 const candidates=(cell.attachments??[]).flatMap(a=>{
  const parent=cell.pieces.find(m=>key(m.ref)===key(a.parentRef)),child=cell.pieces.find(m=>key(m.ref)===key(a.member.ref));
  return parent&&child&&key(parent.ref)!==key(child.ref)?[{...a,member:child}]:[];
 });
 const attachments=new Map<string,Attachment>(),ambiguous=new Set(candidates.filter(a=>candidates.some(b=>key(a.member.ref)===key(b.member.ref)&&key(a.parentRef)!==key(b.parentRef))).map(a=>key(a.member.ref)));
 for(const a of candidates)if(!ambiguous.has(key(a.member.ref))&&!attachments.has(key(a.member.ref)))attachments.set(key(a.member.ref),a);
 const childrenByParent=new Map<string,Attachment[]>();
 for(const a of attachments.values())childrenByParent.set(key(a.parentRef),[...(childrenByParent.get(key(a.parentRef))??[]),a]);
 return {parents:cell.pieces.filter(m=>!attachments.has(key(m.ref))),childrenByParent};
}
export function RegisteredAttachmentGroup({parent,attachments,pack,selected,busy,onSelect,renderParent}:{parent:Member;attachments:readonly Attachment[];pack:GamePack;selected?:LivePieceRef;busy:boolean;onSelect:(ref:LivePieceRef)=>void;renderParent:()=>ReactNode}){
 return <div className="gb-member-with-attachments" data-attachment-parent-ref={key(parent.ref)}>
  {renderParent()}
  <div className="gb-attachment-members">
   {attachments.map(a=>{const m=a.member,label=pack.runtime?.components.find(c=>c.id===m.piece.componentId)?.name??'연결된 실물';return <button type="button" key={key(m.ref)} className="gb-attachment-chip" data-drawing-piece={m.ref.pieceId} data-assertion-id={m.ref.assertionId} data-attachment-kind={a.kind} data-attachment-parent={key(a.parentRef)} aria-label={label+' · '+a.label} aria-pressed={selected?.assertionId===m.ref.assertionId&&selected.pieceId===m.ref.pieceId} disabled={busy} onClick={()=>onSelect(m.ref)}>
    <GenericPieceArt pack={pack} piece={m.piece} size={12} requestedPropertyIds={m.requestedPropertyIds} effectiveValues={m.effectiveValues}/><span>{label}</span>
   </button>;})}
  </div>
 </div>;
}
