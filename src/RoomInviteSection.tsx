import {useState} from 'react';
import qrcode from 'qrcode-generator';
import type {Player,SessionView} from '../shared/types';
import type {HandPrivacy} from '../shared/rooms';
import {Pawn} from './SimpleBoardSections';
import './room-invite.css';
/**
 * 저장한 보드의 초대(사용자 요청 2026-12-14). 설계: docs/release-step1/room-invite-hands.md
 * 저장 전에는 아무것도 없다. 저장 뒤 "초대하기" → (방이 없으면) 패를 누가 볼지와 내 자리를 고른다 → QR·링크·코드.
 */
export interface InviteInfo {code:string;token:string;joinUrl:string;handPrivacy:HandPrivacy|null}
export const PRIVACY_TEXT:Record<HandPrivacy,{title:string;detail:string}>={
 secret:{title:'패는 본인만 봐요',detail:'다른 사람은 장수만 봐요. 방장도 마찬가지예요.'},
 open:{title:'모두 함께 봐요',detail:'참가한 모두가 서로의 패를 봐요.'},
};
/** 초대할 수 있나: 저장한(저장본이 있는) 보드이고, 방이 없거나 이 기기가 그 초대 방의 방장. 예전 방은 예전 초대 버튼을 쓴다. */
export function inviteAllowed(view:Pick<SessionView,'session'|'roomAccess'>){
 const {session}=view;if(!session.snapshots.length)return false;
 return !session.room||!!session.room.handPrivacy&&view.roomAccess?.role==='host';
}
/** QR 행렬(조용한 여백 4칸 포함)을 한 개의 path로. 같은 글이면 같은 그림이다. */
export function qrPath(text:string){const qr=qrcode(0,'M');qr.addData(text);qr.make();const n=qr.getModuleCount();let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))d+=`M${c+4} ${r+4}h1v1h-1z`;return {size:n+8,d};}
export function QrCode({text,size=208}:{text:string;size?:number}){const {size:n,d}=qrPath(text);
 return <svg role="img" aria-label="초대 QR 코드" className="ri-qr" viewBox={`0 0 ${n} ${n}`} width={size} height={size} shapeRendering="crispEdges"><rect width={n} height={n} fill="#fff"/><path d={d} fill="#111827"/></svg>;}
export function InviteCard({invite}:{invite:InviteInfo}){const [copied,setCopied]=useState(false);
 return <div className="ri-card">
  <QrCode text={invite.joinUrl}/>
  <p className="ri-code" aria-label="초대 코드">{invite.code.slice(0,4)}-{invite.code.slice(4)}</p>
  <p className="ri-link">{invite.joinUrl}</p>
  <button type="button" className="button secondary ri-copy" onClick={()=>void navigator.clipboard?.writeText(invite.joinUrl).then(()=>setCopied(true),()=>undefined)}>{copied?'링크 복사했어요':'링크 복사'}</button>
  {invite.handPrivacy&&<p className="ri-privacy"><b>{PRIVACY_TEXT[invite.handPrivacy].title}</b> · {PRIVACY_TEXT[invite.handPrivacy].detail}</p>}
  <p className="sb-muted">카메라로 QR을 찍으면 이 보드에 들어와 자기 자리를 골라요.</p>
 </div>;
}
export function InviteForm({players,busy,onCreate}:{players:readonly Player[];busy:boolean;onCreate:(privacy:HandPrivacy,host:string)=>void}){
 const [privacy,setPrivacy]=useState<HandPrivacy>('secret'),[host,setHost]=useState(players[0]?.id??'');
 return <form className="ri-form" onSubmit={e=>{e.preventDefault();onCreate(privacy,host);}}>
  <fieldset className="ri-choices"><legend>패는 누가 보나요</legend>
   {(['secret','open'] as const).map(v=><label key={v} className={'ri-choice'+(privacy===v?' is-on':'')}><input type="radio" name="hand-privacy" value={v} checked={privacy===v} onChange={()=>setPrivacy(v)}/><span><b>{PRIVACY_TEXT[v].title}</b><small>{PRIVACY_TEXT[v].detail}</small></span></label>)}
  </fieldset>
  <fieldset className="ri-choices"><legend>내 자리</legend>
   <div className="ri-seats">{players.map((p,i)=><label key={p.id} className={'ri-seat'+(host===p.id?' is-on':'')}><input type="radio" name="host-seat" value={p.id} checked={host===p.id} onChange={()=>setHost(p.id)}/><Pawn color={p.color} text={String(i+1)} size={22}/><span>{p.name||i+1+'번'}</span></label>)}</div>
  </fieldset>
  <p className="sb-muted">한 번 정하면 바꿀 수 없어요.</p>
  <button className="button primary full" disabled={busy||!host}>초대 만들기</button>
 </form>;
}
/** 간단 화면의 초대 구역. saved·canInvite가 아니면 아무것도 그리지 않는다. 방이 이미 있으면 고르기 없이 바로 초대를 받아 온다. */
export function InviteSection({saved,canInvite,players,hasRoom=false,onCreate,initialOpen=false,initialInvite}:{saved:boolean;canInvite:boolean;players:readonly Player[];hasRoom?:boolean;
 /** privacy·host가 없으면 이미 있는 방의 초대를 받아 온다. */onCreate:(privacy?:HandPrivacy,host?:string)=>Promise<InviteInfo>;initialOpen?:boolean;initialInvite?:InviteInfo}){
 const [open,setOpen]=useState(initialOpen),[invite,setInvite]=useState<InviteInfo|undefined>(initialInvite),[busy,setBusy]=useState(false),[error,setError]=useState('');
 if(!saved||!canInvite)return null;
 const run=(privacy?:HandPrivacy,host?:string)=>{setBusy(true);setError('');onCreate(privacy,host).then(setInvite,e=>setError(e instanceof Error?e.message:'초대를 만들지 못했어요.')).finally(()=>setBusy(false));};
 return <section className="sb-section ri-section" aria-label="초대">
  {!open?<button type="button" className="button secondary ri-open" disabled={busy} onClick={()=>{setOpen(true);if(hasRoom&&!invite)run();}}>초대하기</button>:<>
   <div className="ri-head"><h2>초대</h2><button type="button" className="button text small-button" onClick={()=>setOpen(false)}>접기</button></div>
   {invite?<InviteCard invite={invite}/>:hasRoom?<p className="sb-muted">초대를 불러오는 중</p>:<InviteForm players={players} busy={busy} onCreate={run}/>}
  </>}
  {error&&<p role="alert" className="inline-error">{error}</p>}
 </section>;
}

export interface Seat {id:string;name:string;color:string;taken:boolean}
/** 초대로 들어온 사람의 자리 고르기. 찬 자리는 누를 수 없다. 누르면 바로 그 자리로 참가한다. */
export function SeatPicker({seats,busy,onPick}:{seats:readonly Seat[];busy:boolean;onPick:(id:string)=>void}){
 return <fieldset className="ri-choices"><legend>내 자리를 골라 주세요</legend>
  <div className="ri-seats">{seats.map((s,i)=><button type="button" key={s.id} className="ri-seat-button" disabled={busy||s.taken} onClick={()=>onPick(s.id)}><Pawn color={s.color} text={String(i+1)} size={22}/><span className="ri-seat-text"><span>{s.name||i+1+'번'}</span>{s.taken&&<small className="sb-muted">다른 사람이 골랐어요</small>}</span></button>)}</div>
 </fieldset>;
}
