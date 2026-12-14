import {useState} from 'react';
import type {Player} from '../shared/types';
import type {HandPrivacy} from '../shared/rooms';
import {parseRoomHand,roomHandKey,handCount,type RoomHandEntry} from '../shared/roomHands';
import type {HandKind} from './simpleHands';
import {HandPanel,Pawn,handEntryLabel} from './SimpleBoardSections';
import {PRIVACY_TEXT} from './RoomInviteSection';
import './room-invite.css';
/**
 * 초대 방의 개인 패(사용자 요청 2026-12-14). 설계: docs/release-step1/room-invite-hands.md
 * 서버가 이미 가려서 보낸다: 볼 수 없는 패는 장수만 온다. 이 화면은 받은 그대로 보여 줄 뿐이다.
 * 내 패는 펼쳐서 적는다. 공개 방이면 남의 패도 펼쳐 읽는다(적지는 못한다).
 */
/** 내 사진에서 읽은 것(간단 화면 읽기 결과)을 패 줄로: 개인 영역 종류만, 고를 수 있는 값만 남겨 같은 것끼리 센다. */
export function handFromRead(read:import('./simpleBoard').SimpleRead,kinds:readonly HandKind[]):RoomHandEntry[]{
 const out:RoomHandEntry[]=[];
 for(const item of read.items){const info=read.info(item),kind=kinds.find(k=>k.componentId===info.componentId);if(!kind)continue;
  const values=Object.fromEntries(kind.properties.flatMap(p=>{const v=info.values[p.id];return (typeof v==='string'||typeof v==='number')&&p.options.some(o=>o.value===v)?[[p.id,v]]:[];}));
  const n=typeof info.quantity==='number'&&info.quantity>0?info.quantity:1,same=out.find(e=>e.componentId===kind.componentId&&JSON.stringify(e.values)===JSON.stringify(values));
  if(same)same.count+=n;else out.push({componentId:kind.componentId,values,count:n});}
 return out;
}
export type HandRowState='mine'|'visible'|'hidden';
export interface HandRow {player:Player;state:HandRowState;count:number;entries:RoomHandEntry[];by?:string}
export function roomHandRows(players:readonly Player[],notes:Record<string,string>,me:string|undefined):HandRow[]{
 return players.map(player=>{const hand=parseRoomHand(notes[roomHandKey(player.id)]);
  if(hand&&'hidden' in hand)return {player,state:'hidden' as const,count:hand.count,entries:[]};
  const entries=hand?.entries??[];return {player,state:player.id===me?'mine' as const:'visible' as const,count:handCount(entries),entries,...(hand?{by:hand.by}:{})};});
}
export function RoomHandsSection({players,notes,me,role,privacy,kinds,kindLabel,disabled,onSave,initialOpen=null,photo}:{players:readonly Player[];notes:Record<string,string>;me?:string;role:'host'|'member';privacy?:HandPrivacy;kinds:readonly HandKind[];kindLabel:(id:string)=>string;disabled:boolean;
 /** 그 사람 패를 통째로 저장한다. */onSave:(playerId:string,entries:RoomHandEntry[])=>void;initialOpen?:string|null;
 /** 내 패를 사진으로 적기: 사진 찍는 화면을 열고, 내 사진에서 읽은 것이 있으면 패로 옮긴다. */photo?:{open:()=>void;read:RoomHandEntry[]}}){
 const [open,setOpen]=useState<string|null>(initialOpen);
 if(!players.length||!kinds.length)return null;
 const rows=roomHandRows(players,notes,me),row=rows.find(r=>r.player.id===open);
 const label=(e:RoomHandEntry)=>handEntryLabel(kinds.find(k=>k.componentId===e.componentId),kindLabel(e.componentId),e.values);
 return <section className="sb-section sb-hands" aria-label="개인 패">
  <h2>개인 패</h2>
  {privacy&&<p className="sb-muted">{PRIVACY_TEXT[privacy].title} · {PRIVACY_TEXT[privacy].detail}</p>}
  <ul className="sb-hand-list">{rows.map((r,i)=>{const can=r.state!=='hidden';return <li key={r.player.id}><button type="button" className={'sb-hand-who'+(open===r.player.id?' is-picked':'')} aria-expanded={open===r.player.id} disabled={!can} onClick={()=>setOpen(open===r.player.id?null:r.player.id)}>
   <Pawn color={r.player.color} text={String(i+1)} size={24}/><span className="sb-tally-name">{r.player.name||i+1+'번'}{r.state==='mine'&&' (나)'}</span>
   <span className="sb-hand-total">{r.state==='hidden'&&<span className="sb-muted">비밀 · </span>}{r.count}장</span></button></li>;})}</ul>
  {row?.state==='mine'&&<HandPanel key={row.player.id} player={row.player} kinds={kinds} entries={row.entries} kindLabel={kindLabel} disabled={disabled} onEntries={next=>onSave(row.player.id,next)} onClose={()=>setOpen(null)}
   title={<><b>내 패</b> · {privacy==='open'?'모두가 봐요':'나만 봐요'}</>}>
   {photo&&<div className="button-row"><button type="button" className="button secondary ri-photo" disabled={disabled} onClick={photo.open}>사진으로 찍기</button>
    {photo.read.length>0&&<button type="button" className="button secondary ri-photo" disabled={disabled} onClick={()=>onSave(row.player.id,photo.read)}>사진에서 읽은 {handCount(photo.read)}장으로 바꾸기</button>}</div>}
  </HandPanel>}
  {row?.state==='visible'&&<div className="sb-fixer" role="group" aria-label={`${row.player.name} 패 보기`}>
   <p className="sb-fixer-title"><b>{row.player.name}</b>의 패</p>
   {row.entries.length?<ul className="sb-hand-entries">{row.entries.map((e,i)=><li key={i} className="sb-stepper"><span className="sb-stepper-label">{label(e)}</span><output className="sb-step-value">×{e.count}</output></li>)}</ul>:<p className="sb-muted">아직 적은 패가 없어요</p>}
   <div className="button-row"><button type="button" className="button secondary" onClick={()=>setOpen(null)}>접기</button></div>
  </div>}
 </section>;
}
