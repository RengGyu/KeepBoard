import {useState} from 'react';
import type {Evidence,GamePack,Player} from '../shared/types';
import type {GenericPiece,GenericRecord} from '../shared/genericRecord';
import {readoutReferrers} from '../shared/readouts/relations';
import {GameDetailFields} from './readouts/GameDetailFields';
import {Stepper} from './QuickPick';
import {PhotoCrop} from './PhotoMapBoard';
import {Modal} from './ui';

/**
 * 맵에서 탭한 실물 하나를 고치는 시트(18회차). 원사진 주변, 이름(읽은 값), 개수, 삭제, 원사진이 한 화면에 있다.
 * 닫거나 "완료"를 누르면 바뀐 내용만 기존 저장 경로(onSave → editVisibleBoard)로 저장한다. 삭제는 바로 저장한다.
 */
export function PieceSheet({pack,record,piece,photo,players,title,busy,onSave,onOriginal,onClose}:{
 pack:GamePack;record:GenericRecord;piece:GenericPiece;photo?:Evidence;players:readonly Player[];title:string;busy:boolean;
 onSave:(next:GenericRecord)=>Promise<void>;onOriginal?:()=>void;onClose:()=>void;
}){
 const [draft,setDraft]=useState<GenericPiece>(piece),[error,setError]=useState('');
 const changed=JSON.stringify(draft)!==JSON.stringify(piece);
 const blocked=readoutReferrers(record.pieces.filter(p=>p.id!==piece.id),piece.id).length>0;
 const patch=(change:Partial<GenericPiece>)=>setDraft(old=>({...old,...change}));
 async function save(next:GenericRecord){try{await onSave(next);setError('');return true;}catch(e){setError(e instanceof Error?e.message:'저장하지 못했어요.');return false;}}
 async function finish(){if(!changed||await save(withPieceEdit(record,draft)))onClose();}
 async function remove(){if(await save(withoutPiece(record,piece.id)))onClose();}
 const box=piece.region??null;
 return <Modal title={title} onClose={()=>void finish()}>
  <div className="modal-body piece-sheet">
   {photo&&box&&<PhotoCrop photo={photo} box={box} label={title}/>}
   <GameDetailFields plain pack={pack} piece={draft} record={withPieceEdit(record,draft)} players={players} disabled={busy} onPatch={patch}/>
   <Stepper label="개수" unknownLabel="?" value={draft.quantity} min={1} disabled={busy} onChange={quantity=>patch({quantity})}/>
   {error&&<p role="alert">{error}</p>}
   <div className="piece-sheet-actions">
    {photo&&onOriginal&&<button type="button" className="button secondary" onClick={onOriginal}>원사진</button>}
    <button type="button" className="button secondary" disabled={busy||blocked} onClick={()=>void remove()}>삭제</button>
    <button type="button" className="button primary" disabled={busy} onClick={()=>void finish()}>완료</button>
   </div>
  </div>
 </Modal>;
}

/** 시트에서 고친 조각 하나만 바꾼 새 기록. 다른 조각·순서는 그대로다. */
export const withPieceEdit=(record:GenericRecord,piece:GenericPiece):GenericRecord=>({...record,pieces:record.pieces.map(p=>p.id===piece.id?piece:p)});
/** 조각 하나를 지운 새 기록. */
export const withoutPiece=(record:GenericRecord,id:string):GenericRecord=>({...record,pieces:record.pieces.filter(p=>p.id!==id)});
