// 큰 보드 응답 시험용 가짜 보드(실제 사진 없음): 판독 영수증마다 같은 내용의 큰 묶음이 되풀이되고, 저장 기록이 같은 판독을 또 싣는다.
import {randomUUID} from 'node:crypto';
import type {Server} from 'node:http';
import type {Session} from '../../shared/types';
import type {Store} from '../../server/store';
export interface LargeBoardOptions {assertions?:number;receipts?:number;bundleBytes?:number;answerBytes?:number;snapshots?:number;privateOwner?:boolean}
const filler=(seed:string,bytes:number)=>{let out='';for(let i=0;out.length<bytes;i++)out+=`${seed}-${i.toString(36)} `;return out.slice(0,bytes);};
/** 같은 내용의 판독 묶음(약 bundleBytes). 부를 때마다 새 객체다. */
export function syntheticBundle(bytes=1_500_000){
 // 실제 묶음처럼 작은 객체가 많다(관측 하나가 약 150바이트).
 const units=24,rows=Math.max(1,Math.floor(bytes/units/150));
 return {plan:{id:'synthetic-plan',units:Array.from({length:units},(_,i)=>({id:'unit-'+i,observations:Array.from({length:rows},(_,r)=>({ref:`u${i}-o${r}`,kind:'piece',label:filler('seen'+r,60),box:{x:r%97/97,y:r%89/89,width:.05,height:.05},confidence:.5+(r%50)/100}))}))},units:[],links:[]};
}
export function syntheticReceipt(photo:number,o:Required<Pick<LargeBoardOptions,'bundleBytes'|'answerBytes'>>):any{
 return {version:'synthetic-receipt',request:{images:[{evidenceId:'photo-'+photo}]},result:{observations:[{ref:'seen-'+photo}]},reader:{kind:'synthetic'},frame:null,transforms:[],geometryCandidates:[],componentRefs:{},scanBundle:syntheticBundle(o.bundleBytes),hostedWire:{providerResponse:{id:'answer-'+photo,text:filler('answer'+photo,o.answerBytes)}}};
}
/** 이미 만든 보드에 큰 판독 기록을 붙여 실제 저장소에 저장한다. */
export async function storeLargeBoard(store:Store,id:string,options:LargeBoardOptions={}):Promise<Session>{
 const o={assertions:3,receipts:6,bundleBytes:1_500_000,answerBytes:80_000,snapshots:2,privateOwner:false,...options};
 const session=(await store.getSession(id))!,at=new Date().toISOString(),owner=session.players[0]?.id;
 session.evidence=Array.from({length:o.receipts},(_,i)=>({id:'photo-'+i,url:`/uploads/synthetic-${i}.jpg`,name:`synthetic-${i}.jpg`,mimeType:'image/jpeg',scope:'table',createdAt:at})) as any;
 session.assertions=Array.from({length:o.assertions},(_,a)=>({id:'reading-'+a,field:'synthetic.reading.'+a,value:'value-'+a,basis:'observation',status:'accepted',evidenceIds:['photo-0'],updatedAt:at,turnInstanceId:session.turnInstanceId,...(o.privateOwner&&a===0?{ownerId:owner}:{}),observationReceipts:Array.from({length:o.receipts},(_,i)=>syntheticReceipt(i,o))})) as any;
 session.snapshots=Array.from({length:o.snapshots},(_,n)=>({id:'save-'+n,createdAt:at,captureEpoch:randomUUID(),turnInstanceId:session.turnInstanceId,gamePackVersion:session.gamePackVersion,assertions:structuredClone(session.assertions),evidence:structuredClone(session.evidence),preservations:[],notes:{}})) as any;
 await store.saveSession(session);return session;
}
export async function listen(app:{listen:(port:number,host:string)=>Server}){const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const a=server.address();if(!a||typeof a==='string')throw Error('no port');return {server,base:`http://127.0.0.1:${a.port}`};}
