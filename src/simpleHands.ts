import type {Session} from '../shared/types';
import type {PhotoDefinition} from '../shared/lightweightRecognition';
/**
 * 간단 화면의 개인 패 기록(사용자 결정 2026-12-14: 개인 패는 각자 적거나 찍는다. 이번에는 적는 길).
 * 플레이어마다 손에 든 것(카탄 자원·개발 카드, 루미큐브 받침대 타일)을 종류와 값별 개수로 적는다.
 * 무엇을 적을 수 있는지는 촬영 정의의 개인 영역(owner_private)에서 온다. 게임 이름을 모른다.
 * 저장은 보드 메모 한 칸(JSON 글)이다. 화면에서는 펼쳐야 보이지만 암호로 잠그지는 않는다.
 */
export const HAND_NOTE_KEY='simple-board.hands';
export type HandValue=string|number;
export interface HandEntry {componentId:string;values:Record<string,HandValue>;count:number}
export type Hands=Record<string,HandEntry[]>;
export interface HandProperty {id:string;label:string;options:{value:HandValue;label:string}[]}
export interface HandKind {componentId:string;properties:HandProperty[]}

const handValue=(v:unknown):v is HandValue=>typeof v==='string'&&v.length<=200||typeof v==='number'&&Number.isFinite(v);
/** 개인 영역에서 값으로 적을 수 있는 종류(값 목록이 하나라도 있는 것). 보이는 면은 뺀다. */
export function handKinds(definition:PhotoDefinition|undefined):HandKind[]{
 if(!definition)return [];
 const ids=[...new Set(definition.areas.filter(a=>a.partition==='owner_private').flatMap(a=>a.componentIds))];
 return ids.flatMap(id=>{const c=definition.components.find(x=>x.id===id);
  const properties=(c?.properties??[]).flatMap(p=>(p as any).type==='enum'&&p.id!=='face'&&Array.isArray((p as any).options)?[{id:p.id,label:p.label,options:((p as any).options as {value:HandValue;label?:string}[]).map(o=>({value:o.value,label:o.label??String(o.value)}))}]:[]);
  return properties.length?[{componentId:id,properties}]:[];});
}
/** 보드 메모의 개인 패. 없거나 깨졌으면 빈 값. */
export function readHands(session:Pick<Session,'notes'>):Hands{
 let raw:unknown;try{raw=JSON.parse(session.notes?.[HAND_NOTE_KEY]??'null');}catch{return {};}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 return Object.fromEntries(Object.entries(raw as Record<string,unknown>).map(([player,list])=>[player,Array.isArray(list)?list.flatMap((e:any)=>e&&typeof e.componentId==='string'&&Number.isInteger(e.count)&&e.count>0&&e.values&&typeof e.values==='object'&&!Array.isArray(e.values)?[{componentId:e.componentId,count:e.count,values:Object.fromEntries(Object.entries(e.values).filter(([,v])=>handValue(v))) as Record<string,HandValue>}]:[]):[]]));
}
export function handsUpdate(hands:Hands){return {notes:{[HAND_NOTE_KEY]:JSON.stringify(hands)}};}
const same=(a:Record<string,HandValue>,b:Record<string,HandValue>)=>{const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&a[k]===b[k]);};
/** 한 플레이어 손에 하나를 더하거나(step 1) 뺀다(step −1). 0이 되면 줄을 지운다. */
export function stepHand(hands:Hands,playerId:string,componentId:string,values:Record<string,HandValue>,step:1|-1):Hands{
 const list=hands[playerId]??[],at=list.findIndex(e=>e.componentId===componentId&&same(e.values,values));
 const next=at<0?(step>0?[...list,{componentId,values,count:1}]:list):list.flatMap((e,i)=>i!==at?[e]:e.count+step>0?[{...e,count:e.count+step}]:[]);
 return {...hands,[playerId]:next};
}
export const handTotal=(hands:Hands,playerId:string)=>(hands[playerId]??[]).reduce((n,e)=>n+e.count,0);
