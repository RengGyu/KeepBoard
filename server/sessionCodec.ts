import {createHash} from 'node:crypto';
import type {Session} from '../shared/types';
import {decodeStoredSession,decodeStoredSessionShared,sharedBlockId} from '../shared/sessionWire';
type Link={path:(string|number)[];id:string};
interface Block{value:any;links:Link[]}
interface StoredSession{format:'keepboard/session-storage-v1';root:Block;objects:Record<string,Block>}
const internKeys=new Set(['observationReceipts','hostedWire','nativeWire','providerResponse','scanBundle','profile','restorationProfile']);
/** 묶을 때 내용을 읽어 해시한 덩어리 수와 글자 수(측정·시험용). 저장 때의 id를 아는 얼린 덩어리는 세지 않는다. */
export const codecStats={hashedBlocks:0,hashedChars:0};
/** Storage-only reference table. Paths live outside user JSON: literal $ref/format values never become references. */
export function encodeSession(session:Session):StoredSession{
 const objects:Record<string,Block>={};
 function block(value:any):Block{
  const links:Link[]=[];
  function visit(v:any,path:(string|number)[]):any{
   if(v===null||typeof v!=='object')return v;
   if(Array.isArray(v))return v.map((x,i)=>visit(x,[...path,i]));
   return Object.fromEntries(Object.entries(v).map(([key,child])=>{
    if(internKeys.has(key)&&child!==null&&child!==undefined){
     // 서버가 푼 얼린 덩어리는 저장 때의 id를 그대로 쓴다(내용이 바뀔 수 없다). 그 밖에는 예전처럼 내용으로 id를 만든다.
     let id=sharedBlockId(child);
     if(id===undefined){const text=JSON.stringify(child);codecStats.hashedBlocks++;codecStats.hashedChars+=text.length;id=createHash('sha256').update(text).digest('hex');}
     if(!objects[id])objects[id]=block(child);
     links.push({path:[...path,key],id});return [key,null];
    }
    return [key,visit(child,[...path,key])];
   }));
  }
  return {value:visit(value,[]),links};
 }
 const root=block(session);return {format:'keepboard/session-storage-v1',root,objects};
}
/** 푸는 쪽은 화면도 함께 쓴다(shared/sessionWire.ts). */
export const decodeSession=(value:unknown):Session=>decodeStoredSession<Session>(value);
/** 읽기만 하는 응답용: 같은 덩어리를 한 번만 풀어 함께 가리키고 얼린다(shared/sessionWire.ts). 받은 값을 그 자리에서 고쳐 쓴다. */
export const decodeSessionShared=(value:unknown):Session=>decodeStoredSessionShared<Session>(value);
