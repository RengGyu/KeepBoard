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
/**
 * 옵션 1(사용자 결정 2026-12-17)에서 더한 두 칸은 빠져도 된다(예전 메모는 그대로 읽힌다).
 * - kinds: 조각마다 바꾼 종류(판독 관측 키 → componentId). 없으면 읽은 종류다. 사람이 더한 부품은 그 부품의 componentId를 바로 바꾼다.
 * - counts: 묶음 줄(q≥2)을 나눌 때 남는 개수(판독 관측 키 → 개수). 떼어 낸 몫은 added에 들어간다.
 */
export interface SimpleFixes {removed:string[];values:Record<string,Record<string,FixValue>>;added:AddedPart[];kinds?:Record<string,string>;counts?:Record<string,number>;
 /** 2026-12-18: 판 위 자리를 옮긴 조각(판독 관측 키 → "hex:r3c3"·"edge:r1c1.NE"·"vertex:r2c2.N", src/boardPlaces.ts). 빠져도 된다. 정형 판 보기에 쓴다. */places?:Record<string,string>}
export const EMPTY_FIXES:SimpleFixes={removed:[],values:{},added:[]};
/** 사람이 더한 부품의 조각 키 머리말. 판독 관측의 키와 겹치지 않는다. */
export const ADDED_PREFIX='fix:';

const PLACE=/^(hex|edge|vertex):[A-Za-z0-9.]{1,20}$/;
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
  ...optional('kinds',r.kinds,(v):v is string=>typeof v==='string'&&v.length>0&&v.length<=100),
  ...optional('counts',r.counts,(v):v is number=>Number.isInteger(v)&&(v as number)>0),
  ...optional('places',r.places,(v):v is string=>typeof v==='string'&&PLACE.test(v)),
 };
}
/** 빠져도 되는 칸: 있으면 맞는 값만 남기고, 남은 것이 없으면 칸 자체를 두지 않는다(예전 모양과 같게). */
function optional<K extends string,T>(name:K,raw:unknown,ok:(v:unknown)=>v is T):Partial<Record<K,Record<string,T>>>{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 const kept=Object.fromEntries(Object.entries(raw).filter(([k,v])=>k.length<=400&&ok(v)));
 return Object.keys(kept).length?{[name]:kept} as Partial<Record<K,Record<string,T>>>:{};
}
/** 저장 본문(api.update에 그대로 넘긴다). */
export function fixesUpdate(fixes:SimpleFixes){return {notes:{[FIX_NOTE_KEY]:JSON.stringify(fixes)}};}

const addedId=(key:string)=>key.startsWith(ADDED_PREFIX)?key.slice(ADDED_PREFIX.length):null;
const plain=(values:Record<string,unknown>)=>Object.fromEntries(Object.entries(values).filter(([,v])=>fixValue(v))) as Record<string,FixValue>;
const same=(a:Record<string,FixValue>,b:Record<string,FixValue>)=>{const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&a[k]===b[k]);};

/**
 * 한 칸(같은 이름의 부품 묶음)에서 하나를 뺀다. 사람이 더한 것이 있으면 그것부터, 없으면 마지막 판독 부품에서 뺀다.
 * 2026-12-18 고침: 그 판독 부품이 묶음 줄(개수 2 이상, parts의 count 또는 counts)이면 줄 전체를 지우지 않고 개수만 하나 줄인다.
 */
export function removeOne(fixes:SimpleFixes,keys:readonly string[],parts?:readonly SplitPart[]):SimpleFixes{
 const added=[...keys].reverse().map(addedId).find((id):id is string=>!!id);
 if(added)return {...fixes,added:fixes.added.flatMap(a=>a.id!==added?[a]:a.count>1?[{...a,count:a.count-1}]:[])};
 const last=[...keys].reverse().find(k=>!fixes.removed.includes(k));if(!last)return fixes;
 const count=fixes.counts?.[last]??parts?.find(p=>p.key===last)?.count??1;
 return count>=2?{...fixes,counts:{...fixes.counts,[last]:count-1}}:{...fixes,removed:[...fixes.removed,last]};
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
export const hasFixes=(f:SimpleFixes)=>f.removed.length>0||Object.keys(f.values).length>0||f.added.length>0||Object.keys(f.kinds??{}).length>0||Object.keys(f.counts??{}).length>0||Object.keys(f.places??{}).length>0;
/** 조각 하나(키 하나)의 속성 하나를 바꾼다. 판 위에서 고른 조각, 칠하기에 쓴다. '' 는 "모름"(값 없음)이다. */
export const setPieceValue=(fixes:SimpleFixes,key:string,property:string,value:FixValue)=>setValue(fixes,[key],property,value);
/**
 * 조각 하나의 종류를 바꾼다(옵션 1). 판독 관측이면 kinds에 적고, 사람이 더한 부품이면 그 부품의 종류를 바꾼다.
 * original과 같은 종류로 되돌리면 적은 것을 지운다.
 * 2026-12-18 고침: 종류가 바뀌면 판 위 자리(places)를 지운다(slotOf가 새 종류도 같은 자리 종류라고 하면 남긴다: 마을↔도시).
 * accepts를 주면 새 종류가 받지 않는 값(예: 지형 "숲"이 항구로 넘어감)은 ''(모름)로 덮어 보이지 않게 하고, 읽은 종류로 되돌릴 때는 그 덮개와 맞지 않는 값을 지운다.
 * shown은 조각의 지금 값(판독 값 + 고친 값)이다. 겉보기 색(observedColor)은 늘 남긴다.
 */
export interface KindChange {accepts?:(componentId:string,property:string,value:unknown)=>boolean;shown?:Record<string,unknown>;slotOf?:(componentId:string)=>string|null}
export function setKind(fixes:SimpleFixes,key:string,componentId:string,original?:string|null,change:KindChange={}):SimpleFixes{
 const id=addedId(key),{accepts,shown,slotOf}=change,bad=(p:string,v:unknown)=>!!accepts&&p!=='observedColor'&&v!==''&&v!==undefined&&v!==null&&!accepts(componentId,p,v);
 if(id)return {...fixes,added:fixes.added.map(a=>a.id===id?{...a,componentId,values:Object.fromEntries(Object.entries(a.values).filter(([p,v])=>!bad(p,v)))}:a)};
 const {[key]:_old,...rest}=fixes.kinds??{},kinds=componentId===original?rest:{...rest,[key]:componentId};
 const {kinds:_k,places:_p,...base}=fixes;let next:SimpleFixes=Object.keys(kinds).length?{...base,kinds}:base;
 const place=fixes.places?.[key],keepPlace=!!place&&!!slotOf&&place.split(':')[0]===slotOf(componentId);
 const {[key]:_place,...places}=fixes.places??{},kept=keepPlace?{...places,[key]:place!}:places;if(Object.keys(kept).length)next={...next,places:kept};
 if(accepts){
  const own=fixes.values[key]??{},values:Record<string,FixValue>=componentId===original
   ?Object.fromEntries(Object.entries(own).filter(([p,v])=>v!==''&&!bad(p,v)))
   :{...own,...Object.fromEntries(Object.entries({...shown,...own}).filter(([p,v])=>bad(p,v)).map(([p])=>[p,'']))};
  const {[key]:_v,...others}=next.values;next={...next,values:Object.keys(values).length?{...others,[key]:values}:others};
 }
 return next;
}
/** 조각 하나의 판 위 자리를 정한다(2026-12-18). null이면 옮긴 것을 지우고 읽은 자리로 돌아간다. 자리 글이 맞는지는 boardPlaces가 본다. */
export function setPlace(fixes:SimpleFixes,key:string,place:string|null):SimpleFixes{
 const {[key]:_old,...rest}=fixes.places??{},places=place&&PLACE.test(place)?{...rest,[key]:place}:rest;
 const {places:_p,...base}=fixes;return Object.keys(places).length?{...base,places}:base;
}
/** 사람이 이 조각들의 속성을 "모름"('')으로 골랐는가(2026-12-18 사용자 승인: 모름을 고르면 묶음 제한이 풀린다). 모든 키가 ''여야 한다. */
export function pickedUnknown(fixes:SimpleFixes,keys:readonly string[],property:string):boolean{
 return keys.length>0&&keys.every(k=>{const id=addedId(k);return (id?fixes.added.find(a=>a.id===id)?.values:fixes.values[k])?.[property]==='';});
}
/** 나눌 수 있는 조각 하나: 키와 지금 개수(묶음 줄이면 2 이상). */
export interface SplitPart {key:string;count:number}
/**
 * 칸 나누기(옵션 1): 한 칸에서 take개를 떼어 속성 하나를 다른 값으로 한다. 칸의 뒤쪽 조각부터 뗀다(removeOne과 같은 쪽).
 * 조각 하나를 통째로 뗄 수 있으면 그 조각의 값만 바꾸고(자리는 그대로), 묶음 줄을 쪼개야 하면 그 줄의 개수를 줄이고
 * 떼어 낸 몫을 같은 종류·값의 더한 부품으로 만든다(사진 위 자리는 없다). take가 칸의 개수 이상이면 아무것도 하지 않는다(그때는 칸 전체 바꾸기).
 */
export function splitOff(fixes:SimpleFixes,parts:readonly SplitPart[],take:number,componentId:string,values:Record<string,unknown>,property:string,value:FixValue,newId:()=>string,
 /** 함께 바뀌는 값(linkedValues, 예: 카탄 항구 종류 → 교환 비율). 2026-12-18 고침. */linked:Record<string,FixValue>={}):SimpleFixes{
 const total=parts.reduce((n,p)=>n+p.count,0);if(!Number.isInteger(take)||take<1||take>=total)return fixes;
 let next=fixes,left=take;
 for(const part of [...parts].reverse()){
  if(left<=0)break;
  if(part.count<=left){next=setValue(next,[part.key],property,value);for(const [t,v] of Object.entries(linked))next=setValue(next,[part.key],t,v);left-=part.count;continue;}
  // 묶음 줄 쪼개기: 남는 개수를 적고, 떼어 낸 몫은 더한 부품으로.
  const keep=part.count-left,id=addedId(part.key);
  next=id?{...next,added:next.added.map(a=>a.id===id?{...a,count:keep}:a)}:{...next,counts:{...next.counts,[part.key]:keep}};
  next={...next,added:[...next.added,{id:newId(),componentId,values:{...plain(values),[property]:value,...linked},count:left}]};left=0;
 }
 return next;
}
/** 다음 단계로 이어 갈 때(사용자 결정 2026-12-16): 지금 단계에 더한 부품에 그 단계를 적어, 새 단계 목록에 섞이지 않게 한다. */
export function stampAdded(fixes:SimpleFixes,epoch:string):SimpleFixes{return {...fixes,added:fixes.added.map(a=>a.epoch?a:{...a,epoch})};}
