import {createHash} from 'node:crypto';
import type {Session} from '../shared/types';
import {decodeStoredSession} from '../shared/sessionWire';
type Link={path:(string|number)[];id:string};
interface Block{value:any;links:Link[]}
interface StoredSession{format:'keepboard/session-storage-v1';root:Block;objects:Record<string,Block>}
const internKeys=new Set(['observationReceipts','hostedWire','nativeWire','providerResponse','scanBundle','profile','restorationProfile']);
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
     const id=createHash('sha256').update(JSON.stringify(child)).digest('hex');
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
