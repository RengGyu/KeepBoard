import type {Assertion,Evidence,GamePack} from '../shared/types';
import type {PinItem} from '../shared/pinLayer';
import type {PhotoMapPieceInfo} from '../shared/photoMapProjection';
import {componentDefinition} from '../shared/readouts/registry';
import {valueLabel,colourLabel} from '../shared/valueLabels';
import {readoutColor} from './pieceReadoutArt';
import {ADDED_PREFIX,EMPTY_FIXES,type SimpleFixes} from './simpleFixes';
/**
 * 간단 화면(출시 준비 1단계, 사용자 결정 2026-12-10): 모든 게임이 같은 화면을 쓴다. 사진과, 그 사진에서 읽은 것의 목록만 보인다.
 * 읽은 것은 판독 영수증의 관측에서 그대로 가져온다(게임별 그림·칸·복원 구조를 거치지 않는다). 그래서 어느 게임이든 같은 방식으로 나온다.
 * 같은 관측이 여러 기록에 되풀이돼 실려 있으면 한 번만 센다.
 * 사람이 간단 화면에서 고친 것(simpleFixes: 지움·바꾼 값·더한 부품)은 판독 위에 덮어 보인다. 판독 영수증은 바꾸지 않는다.
 */
/**
 * 부품 이름(사용자 요청 2026-12-11, 실제 카탄 판독 확인): 팩이 필드로 정하지 않은 겉보기 색(observedColor)은 다른 값이 없을 때만 넣는다(카탄 숫자 토큰의 "나무색"은 빼고, TI4처럼 팩이 색 필드를 둔 "파랑 · 함선"은 둔다).
 * 색·숫자·뒷면만 남으면 종류 이름을 앞에 붙인다: "도시 · 빨강", "숫자 토큰 · 6". 모양 이름(목초지 등)은 그대로.
 */
export function partLabel(kind:string,parts:readonly string[],colours:readonly string[]){
 const shown=parts.length?parts:colours;if(!shown.length)return kind;
 const label=shown.join(' · '),bare=shown.every(p=>/^\d+$/.test(p)||p==='뒷면'||colours.includes(p));
 return bare?`${kind} · ${label}`:label;
}
export interface SimpleRead {/** 조각마다 고친 것을 적는 키(판독 관측이면 사진·관측·상자, 사람이 더한 것이면 fix:id). */keyFor:(ref:{assertionId:string;pieceId:string})=>string;items:PinItem[];info:(ref:{assertionId:string;pieceId:string})=>PhotoMapPieceInfo;labelFor:(ref:{assertionId:string;pieceId:string})=>string;kindLabel:(componentId:string|null)=>string;boxFor:(ref:{assertionId:string;pieceId:string})=>PinItem|undefined}
export function simpleRead(pack:GamePack,assertions:readonly Assertion[],ownerId?:string,fixes:SimpleFixes=EMPTY_FIXES):SimpleRead{
 const gameId=pack.runtime?.source.gameId??pack.id,items:PinItem[]=[],infos=new Map<string,PhotoMapPieceInfo>(),labels=new Map<string,string>(),keys=new Map<string,string>(),seen=new Set<string>(),removed=new Set(fixes.removed);
 const kindLabel=(id:string|null)=>pack.runtime?.components.find(c=>c.id===id)?.name??'종류 미확인';
 /** 한 부품의 값과 이름. 판독 관측이든 사람이 더한 것이든 같은 규칙으로 이름을 짓는다. */
 const named=(componentId:string|null,props:Record<string,unknown>)=>{
  const values:Record<string,unknown>={},definition=componentId?componentDefinition(pack,componentId):undefined,parts:string[]=[],colours:string[]=[];
  for(const [id,value] of Object.entries(props)){
   // 개수(quantity)는 이름에도 그림 숫자에도 쓰지 않는다(o.quantity로 센다). 실제 카탄 판독에서 "빨강 · 1", 타일마다 "1" 표가 붙던 것.
   if(value===null||value===undefined||value===''||id==='quantity')continue;values[id]=value;
   const field=definition?.fields.find(f=>f.id===id);
   if(id==='face'){if(value==='back')parts.push('뒷면');continue;}
   if(typeof value==='boolean'||Array.isArray(value)||typeof value==='object')continue;
   const colour=/(?:colou?r|suit)/i.test(id)||/색/.test(field?.label??''),option=field?.options?.find(x=>x.value===value);
   (id==='observedColor'&&!field?colours:parts).push(option?.label??(colour?readoutColor(value)?.label??colourLabel(value):undefined)??(typeof value==='string'?valueLabel(gameId,componentId,id,value):undefined)??String(value));
  }
  return {values,label:partLabel(kindLabel(componentId),[...new Set(parts)],[...new Set(colours)])};
 };
 const put=(item:PinItem,key:string,componentId:string|null,quantity:number|null,props:Record<string,unknown>)=>{
  const ref=item.assertionId+'\u0000'+item.pieceId,{values,label}=named(componentId,props);
  items.push(item);infos.set(ref,{componentId,quantity,values});labels.set(ref,label);keys.set(ref,key);
 };
 for(const a of assertions){
  if(a.status!=='accepted'||(a.ownerId??null)!==(ownerId??null))continue;
  for(const r of a.observationReceipts??[]){
   const evidenceId=r?.request?.images?.[0]?.evidenceId;if(typeof evidenceId!=='string')continue;
   for(const o of r.result?.observations??[]){
    const key=evidenceId+'\u0000'+o.ref+'\u0000'+JSON.stringify(o.bbox??null);if(seen.has(key))continue;seen.add(key);
    if(removed.has(key))continue;
    const props:Record<string,unknown>={};
    for(const [id,property] of Object.entries(o.properties??{}))if(property.state==='observed')props[id]=property.value;
    put({assertionId:a.id,pieceId:evidenceId+':'+o.ref+':'+seen.size,evidenceId,box:o.bbox??null},key,o.componentId??null,o.quantity??null,{...props,...fixes.values[key]});
   }
  }
 }
 // 사람이 더한 부품: 사진 위 자리가 없어 판 그림에는 놓이지 않고 부품 목록에만 나온다.
 for(const added of fixes.added)put({assertionId:'simple-fix',pieceId:ADDED_PREFIX+added.id,evidenceId:'',box:null},ADDED_PREFIX+added.id,added.componentId,added.count,added.values);
 const k=(ref:{assertionId:string;pieceId:string})=>ref.assertionId+'\u0000'+ref.pieceId;
 return {items,kindLabel,keyFor:ref=>keys.get(k(ref))??'',info:ref=>infos.get(k(ref))??{componentId:null,quantity:null,values:{}},labelFor:ref=>labels.get(k(ref))??'?',boxFor:ref=>items.find(i=>i.assertionId===ref.assertionId&&i.pieceId===ref.pieceId)};
}
/** 이 보드에서 판독을 한 번이라도 시작했는가: 읽었거나 읽기를 시도한 사진이 있으면 그렇다. 간단 화면은 그 뒤로 사진 추가와 저장을 막는다(한 보드 = 한 번 저장). */
export function boardReadStarted(photos:readonly Evidence[],pending:readonly Evidence[]):boolean{const waiting=new Set(pending.map(p=>p.id));return photos.some(p=>p.kind==='photo'&&!p.sourceEvidenceId&&!waiting.has(p.id));}
