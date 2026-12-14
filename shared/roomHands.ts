import type {HandPrivacy} from './rooms';
/**
 * 초대 방의 개인 패(사용자 요청 2026-12-14). 설계: docs/release-step1/room-invite-hands.md
 * 플레이어마다 보드 메모 한 칸(`simple-board.hand:<playerId>`)에 적는다. 적은 사람(by)과 때(at)는 서버가 기기에서 정한다.
 * 보여 줄 수 없는 패는 서버가 장수만 남긴 칸({hidden:true,count})으로 바꿔 보낸다(roomInput). 화면에서 가리는 것이 아니다.
 * 방이 없는 보드는 예전 메모 `simple-board.hands`(src/simpleHands.ts)를 그대로 쓴다.
 */
export const ROOM_HAND_PREFIX='simple-board.hand:';
/** 방 없는 보드의 예전 한 칸 메모(src/simpleHands.ts HAND_NOTE_KEY와 같은 키). */
export const ONE_PHONE_HAND_KEY='simple-board.hands';
export type RoomHandValue=string|number;
export interface RoomHandEntry {componentId:string;values:Record<string,RoomHandValue>;count:number}
export interface RoomHand {entries:RoomHandEntry[];by:string;at:string}
export interface HiddenHand {hidden:true;count:number}
export const roomHandKey=(playerId:string)=>ROOM_HAND_PREFIX+playerId;
export const roomHandOwner=(key:string)=>key.startsWith(ROOM_HAND_PREFIX)?key.slice(ROOM_HAND_PREFIX.length):undefined;
const value=(v:unknown):v is RoomHandValue=>typeof v==='string'&&v.length<=200||typeof v==='number'&&Number.isFinite(v);
/** 받은 줄 목록을 검사한다. 맞지 않으면 null(서버는 400). 개수 0인 줄은 뺀다. */
export function handEntries(input:unknown):RoomHandEntry[]|null{
 if(!Array.isArray(input)||input.length>200)return null;const out:RoomHandEntry[]=[];
 for(const e of input as any[]){
  if(!e||typeof e.componentId!=='string'||!e.componentId||e.componentId.length>100||!Number.isInteger(e.count)||e.count<0||e.count>999||!e.values||typeof e.values!=='object'||Array.isArray(e.values))return null;
  const entries=Object.entries(e.values);if(entries.length>10||entries.some(([k,v])=>k.length>100||!value(v)))return null;
  if(e.count>0)out.push({componentId:e.componentId,values:Object.fromEntries(entries) as Record<string,RoomHandValue>,count:e.count});
 }
 return out;
}
export const handCount=(entries:readonly RoomHandEntry[])=>entries.reduce((n,e)=>n+e.count,0);
/** 메모 한 칸의 패. 깨졌으면 undefined. 숨긴 칸이면 hidden. */
export function parseRoomHand(text:string|undefined):RoomHand|HiddenHand|undefined{
 let raw:any;try{raw=JSON.parse(text??'null');}catch{return undefined;}
 if(!raw||typeof raw!=='object')return undefined;
 if(raw.hidden===true)return {hidden:true,count:Number.isInteger(raw.count)&&raw.count>=0?raw.count:0};
 const entries=handEntries(raw.entries);return entries&&typeof raw.by==='string'?{entries,by:raw.by,at:typeof raw.at==='string'?raw.at:''}:undefined;
}
export const writeRoomHand=(hand:RoomHand)=>JSON.stringify(hand);
/**
 * 이 사람이 그 패를 볼 수 있나. 공개 방이면 모두, 비밀 방이면 주인과 그 패를 적은 사람(대신 적은 방장)만.
 * locked: 비밀번호를 걸고 열지 않은 주인(그 주인 것은 아무도 못 본다).
 */
export function canSeeHand(privacy:HandPrivacy|undefined,viewer:string|undefined,owner:string,hand:RoomHand,locked:(owner:string)=>boolean){
 if(locked(owner))return false;if(privacy==='open')return true;
 return !!viewer&&(viewer===owner||hand.by===viewer);
}
/** 메모 묶음에서 볼 수 없는 패를 장수만 남긴 칸으로 바꾼다(새 묶음을 돌려준다). viewer가 없으면(보드 목록) 모두 숨긴다. */
export function redactRoomHands(notes:Record<string,string>,privacy:HandPrivacy|undefined,viewer:string|undefined,locked:(owner:string)=>boolean):Record<string,string>{
 let out=notes;
 for(const [key,text] of Object.entries(notes)){const owner=roomHandOwner(key);if(!owner)continue;
  const hand=parseRoomHand(text);if(hand&&!('hidden' in hand)&&viewer!==undefined&&canSeeHand(privacy,viewer,owner,hand,locked))continue;
  if(out===notes)out={...notes};out[key]=JSON.stringify({hidden:true,count:hand&&!('hidden' in hand)?handCount(hand.entries):hand?.count??0} satisfies HiddenHand);
 }
 return out;
}
/** 한 휴대폰에서 적던 메모(모두의 패)를 플레이어별 칸으로 옮긴다. 적은 사람은 방장이다. */
export function moveOnePhoneHands(notes:Record<string,string>,playerIds:readonly string[],host:string,at:string){
 const text=notes[ONE_PHONE_HAND_KEY];if(text===undefined)return;delete notes[ONE_PHONE_HAND_KEY];
 let raw:any;try{raw=JSON.parse(text);}catch{return;}if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 for(const id of playerIds){const entries=Array.isArray(raw[id])?handEntries(raw[id].filter((e:any)=>e&&Number.isInteger(e.count))):null;if(entries?.length)notes[roomHandKey(id)]=writeRoomHand({entries,by:host,at});}
}
