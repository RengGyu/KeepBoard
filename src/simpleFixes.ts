import type {Session} from '../shared/types';
/**
 * 간단 화면에서 사람이 고친 것(사용자 결정 2026-12-14: 부품 칸을 누르면 값 고르기·빼기·더하기).
 * 판독 영수증은 그대로 두고, 고친 내용만 보드 메모 한 칸(JSON 글)에 따로 적는다. 간단 화면은 읽을 때 이것을 덮어 보여 준다.
 * - removed: 지운 부품(판독 관측 하나의 키)
 * - values: 부품별로 바꾼 값(속성 id → 값)
 * - added: 사람이 더한 부품(사진 위 자리는 없다)
 * 게임 이름을 모른다. 고를 수 있는 값은 촬영 정의(game-photo-definitions)의 값 목록에서 온다.
 */
export const FIX_NOTE_KEY='simple-board.fixes';
export type FixValue=string|number;
/** epoch: 이 부품을 더한 촬영 단계. 비어 있으면 지금 단계 것이다. 다음 단계로 이어 갈 때 지난 단계 값으로 채운다(stampAdded). */
export interface AddedPart {id:string;componentId:string;values:Record<string,FixValue>;count:number;epoch?:string}
export interface SimpleFixes {removed:string[];values:Record<string,Record<string,FixValue>>;added:AddedPart[]}
export const EMPTY_FIXES:SimpleFixes={removed:[],values:{},added:[]};
/** 사람이 더한 부품의 조각 키 머리말. 판독 관측의 키와 겹치지 않는다. */
export const ADDED_PREFIX='fix:';

const fixValue=(v:unknown):v is FixValue=>typeof v==='string'&&v.length<=200||typeof v==='number'&&Number.isFinite(v);
const valueMap=(v:unknown):Record<string,FixValue>=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([k,x])=>k.length<=100&&fixValue(x))) as Record<string,FixValue>:{};

/** 보드 메모의 고친 내용. 없거나 깨졌으면 빈 값(읽은 그대로 보인다). */
export function readFixes(session:Pick<Session,'notes'>):SimpleFixes{
 let raw:unknown;try{raw=JSON.parse(session.notes?.[FIX_NOTE_KEY]??'null');}catch{return EMPTY_FIXES;}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return EMPTY_FIXES;
 const r=raw as Record<string,unknown>;
 return {
  removed:Array.isArray(r.removed)?r.removed.filter((k):k is string=>typeof k==='string'):[],
  values:r.values&&typeof r.values==='object'&&!Array.isArray(r.values)?Object.fromEntries(Object.entries(r.values).map(([k,v])=>[k,valueMap(v)])):{},
  added:Array.isArray(r.added)?r.added.flatMap((a:any)=>a&&typeof a.id==='string'&&typeof a.componentId==='string'&&Number.isInteger(a.count)&&a.count>0?[{id:a.id,componentId:a.componentId,values:valueMap(a.values),count:a.count,...(typeof a.epoch==='string'?{epoch:a.epoch}:{})}]:[]):[],
 };
}
/** 저장 본문(api.update에 그대로 넘긴다). */
export function fixesUpdate(fixes:SimpleFixes){return {notes:{[FIX_NOTE_KEY]:JSON.stringify(fixes)}};}

const addedId=(key:string)=>key.startsWith(ADDED_PREFIX)?key.slice(ADDED_PREFIX.length):null;
const plain=(values:Record<string,unknown>)=>Object.fromEntries(Object.entries(values).filter(([,v])=>fixValue(v))) as Record<string,FixValue>;
const same=(a:Record<string,FixValue>,b:Record<string,FixValue>)=>{const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&a[k]===b[k]);};

/** 한 칸(같은 이름의 부품 묶음)에서 하나를 뺀다. 사람이 더한 것이 있으면 그것부터, 없으면 마지막 판독 부품을 지운다. */
export function removeOne(fixes:SimpleFixes,keys:readonly string[]):SimpleFixes{
 const added=[...keys].reverse().map(addedId).find((id):id is string=>!!id);
 if(added)return {...fixes,added:fixes.added.flatMap(a=>a.id!==added?[a]:a.count>1?[{...a,count:a.count-1}]:[])};
 const last=[...keys].reverse().find(k=>!fixes.removed.includes(k));
 return last?{...fixes,removed:[...fixes.removed,last]}:fixes;
}
/** 한 칸과 같은 부품을 하나 더한다(사진에서 놓친 같은 것). 값이 같은 더한 부품이 있으면 개수만 늘린다. */
export function addOne(fixes:SimpleFixes,componentId:string,values:Record<string,unknown>,newId:()=>string):SimpleFixes{
 const v=plain(values),found=fixes.added.find(a=>!a.epoch&&a.componentId===componentId&&same(a.values,v));
 if(found)return {...fixes,added:fixes.added.map(a=>a===found?{...a,count:a.count+1}:a)};
 return {...fixes,added:[...fixes.added,{id:newId(),componentId,values:v,count:1}]};
}
/** 한 칸의 모든 부품에서 속성 하나를 바꾼다. */
export function setValue(fixes:SimpleFixes,keys:readonly string[],property:string,value:FixValue):SimpleFixes{
 const ids=new Set(keys.map(addedId).filter((id):id is string=>!!id)),values={...fixes.values};
 for(const k of keys)if(!addedId(k))values[k]={...values[k],[property]:value};
 return {...fixes,values,added:fixes.added.map(a=>ids.has(a.id)?{...a,values:{...a.values,[property]:value}}:a)};
}
export const hasFixes=(f:SimpleFixes)=>f.removed.length>0||Object.keys(f.values).length>0||f.added.length>0;
/** 다음 단계로 이어 갈 때(사용자 결정 2026-12-16): 지금 단계에 더한 부품에 그 단계를 적어, 새 단계 목록에 섞이지 않게 한다. */
export function stampAdded(fixes:SimpleFixes,epoch:string):SimpleFixes{return {...fixes,added:fixes.added.map(a=>a.epoch?a:{...a,epoch})};}
