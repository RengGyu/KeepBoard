import {useEffect,useRef} from 'react';
import type {SessionView} from '../shared/types';
import {latestSnapshot} from '../shared/rooms';
import {catanDiscardResumeStatus} from '../shared/catanSummary';
import {api} from './api';
import {fire,type Mutate} from './Fields';
import {PreservationItem,restoreOrder} from './Packing';

type Props={view:SessionView;ownerId?:string;busy:boolean;mutate:Mutate;beforeRestore:()=>Promise<void>;register:(id:string,save:(()=>Promise<void>)|null)=>void};
const locked=({view,ownerId}:Pick<Props,'view'|'ownerId'>)=>!!ownerId&&!!view.privacy?.protectedOwnerIds.includes(ownerId)&&!view.privacy?.unlockedOwnerIds.includes(ownerId);

/** Passive saved-turn guidance does not create questions, actions or a readiness requirement. */
export function resumeGuidance(view:SessionView){
 const status=view.session.stage==='restore'?catanDiscardResumeStatus(view.session):null;
 return status?<section className="resume-guidance" aria-label="이어갈 상태"><h3>이어갈 상태</h3><p>{status}</p></section>:null;
}

/** Pure shared controls let existing editor registries flush every draft before an explicit restore. */
export function preservationControls({view,ownerId,busy,mutate,beforeRestore,register}:Props){
 if(locked({view,ownerId}))return null;
 const {session}=view,items=session.preservations.filter(p=>p.ownerId===ownerId);
 return <>
  {items.length>0&&<details id={`scene-preservations-${ownerId??'public'}`} open={session.stage==='restore'}><summary>실물 보관·복원 {items.length}개</summary>{restoreOrder(items).map(item=><PreservationItem key={item.id} item={item} onReadyToSave={save=>register(item.id,save)} owner={ownerId?session.players.find(p=>p.id===ownerId)?.name??'개인':'공용'} busy={busy} restoring={session.stage==='restore'} onChange={body=>mutate(()=>api.preservation(session.id,item.id,body))}/>)}</details>}
  {latestSnapshot(session,ownerId??'public')&&<details><summary>저장 기록 복원</summary><p className="small muted">{ownerId?'내 기록만 복원해요. 공개 기록과 다른 사람 기록은 그대로예요.':'공개 기록만 복원해요. 개인 기록은 그대로예요.'}</p><button className="button secondary small-button" disabled={busy} onClick={()=>fire((async()=>{await beforeRestore();await mutate(()=>api.resume(session.id,ownerId?'owner':'public',ownerId),'선택한 범위의 저장 기록을 열었어요');})())}>{ownerId?'내 저장 기록 복원':'공개 저장 기록 복원'}</button></details>}
 </>;
}

/** Native boards share the packing controls without mounting generic board editors. */
export function PhysicalPreservation({view,ownerId,busy,mutate,beforeRestore,onReadyToSave}:{view:SessionView;ownerId?:string;busy:boolean;mutate:Mutate;beforeRestore:()=>Promise<void>;onReadyToSave:(save:(()=>Promise<void>)|null)=>void}){
 const saves=useRef(new Map<string,()=>Promise<void>>());
 useEffect(()=>{onReadyToSave(async()=>{for(const save of [...saves.current.values()])await save();});return()=>onReadyToSave(null);});
 if(locked({view,ownerId}))return null;
 return <section className="game-essentials" aria-label="실물 보관과 저장 기록">{!ownerId&&resumeGuidance(view)}{preservationControls({view,ownerId,busy,mutate,beforeRestore,register:(id,save)=>{if(save)saves.current.set(id,save);else saves.current.delete(id);}})}</section>;
}
