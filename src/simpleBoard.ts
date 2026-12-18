import type {Assertion,Evidence,GamePack} from '../shared/types';
import type {PinItem} from '../shared/pinLayer';
import type {PhotoMapPieceInfo} from '../shared/photoMapProjection';
import {componentDefinition} from '../shared/readouts/registry';
import {valueLabel,colourLabel} from '../shared/valueLabels';
import {readoutColor} from './pieceReadoutArt';
import {ADDED_PREFIX,EMPTY_FIXES,type SimpleFixes} from './simpleFixes';
import {subtypeLabel} from './subtypeOptions';
import {artGameId} from './artResolver';
import {SCENE_VARIANTS,type SceneKind} from '../shared/scene';
/** 카탄 구성물 값의 공식 우리말 이름(shared/scene.ts 선택지 재사용). */
export const sceneVariantLabel=(kind:string,value:unknown):string|undefined=>typeof value==='string'?SCENE_VARIANTS[kind as SceneKind]?.find(o=>o.value===value)?.label:undefined;
const TI4_POOL_LABELS:Record<string,string>={tactic:'전술',fleet:'함대',strategy:'전략'};
/** TI4 지휘 토큰 풀(tactic/fleet/strategy)의 화면 우리말 이름. */
export function ti4PoolLabel(gameId:string,componentId:string|null,propertyId:string,value:unknown):string|undefined{
 if(gameId!=='twilight-imperium-4'||componentId!=='command'||propertyId!=='pool'||typeof value!=='string')return undefined;
 const key=value.trim().toLowerCase();
 return TI4_POOL_LABELS[key]??Object.entries(TI4_POOL_LABELS).find(([k])=>new RegExp(`\\b${k}\\b`).test(key))?.[1];
}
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
export interface SimpleRead {/** 조각마다 고친 것을 적는 키(판독 관측이면 사진·관측·상자, 사람이 더한 것이면 fix:id). */keyFor:(ref:{assertionId:string;pieceId:string})=>string;items:PinItem[];info:(ref:{assertionId:string;pieceId:string})=>PhotoMapPieceInfo;labelFor:(ref:{assertionId:string;pieceId:string})=>string;kindLabel:(componentId:string|null)=>string;boxFor:(ref:{assertionId:string;pieceId:string})=>PinItem|undefined;/** 옵션 1: 판독이 적은 종류(사람이 바꾸기 전). 사람이 더한 부품은 지금 종류. */readKindFor?:(ref:{assertionId:string;pieceId:string})=>string|null}
/** 촬영 단계 하나만 보기(이어서 저장, 2026-12-16): epoch 단계의 판독과 그 단계에 더한 부품만 낸다. 단계 표시가 없는 더한 부품은 current 단계 것이다. */
export interface ReadStep {epoch:string;current:string}
export function simpleRead(pack:GamePack,assertions:readonly Assertion[],ownerId?:string,fixes:SimpleFixes=EMPTY_FIXES,step?:ReadStep):SimpleRead{
 const gameId=pack.runtime?.source.gameId??pack.id,items:PinItem[]=[],infos=new Map<string,PhotoMapPieceInfo>(),labels=new Map<string,string>(),keys=new Map<string,string>(),readKinds=new Map<string,string|null>(),seen=new Set<string>(),removed=new Set(fixes.removed);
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
   (id==='observedColor'&&!field?colours:parts).push(option?.label??(colour?readoutColor(value)?.label??colourLabel(value):undefined)??subtypeLabel(gameId,componentId,id,value)??(typeof value==='string'?valueLabel(gameId,componentId,id,value):undefined)??ti4PoolLabel(gameId,componentId,id,value)??(artGameId(gameId)==='catan'&&componentId&&id==='variant'?sceneVariantLabel(componentId,value):undefined)??String(value));
  }
  return {values,label:partLabel(kindLabel(componentId),[...new Set(parts)],[...new Set(colours)])};
 };
 const put=(item:PinItem,key:string,componentId:string|null,quantity:number|null,props:Record<string,unknown>,readKind:string|null=componentId)=>{
  const ref=item.assertionId+'\u0000'+item.pieceId,{values,label}=named(componentId,props);
  readKinds.set(ref,readKind);items.push(item);infos.set(ref,{componentId,quantity,values});labels.set(ref,label);keys.set(ref,key);
 };
 for(const a of assertions){
  if(a.status!=='accepted'||(a.ownerId??null)!==(ownerId??null))continue;
  for(const r of a.observationReceipts??[]){
   // 단계 표시가 없는 예전 영수증은 어느 단계에서나 보인다(예전 보드는 단계가 하나뿐이다).
   if(step&&typeof r?.request?.scope?.captureEpoch==='string'&&r.request.scope.captureEpoch!==step.epoch)continue;
   const evidenceId=r?.request?.images?.[0]?.evidenceId;if(typeof evidenceId!=='string')continue;
   for(const o of r.result?.observations??[]){
    const key=evidenceId+'\u0000'+o.ref+'\u0000'+JSON.stringify(o.bbox??null);if(seen.has(key))continue;seen.add(key);
    if(removed.has(key))continue;
    const props:Record<string,unknown>={};
    for(const [id,property] of Object.entries(o.properties??{}))if(property.state==='observed')props[id]=property.value;
    // 옵션 1: 사람이 바꾼 종류·나눈 개수. 종류를 바꿨으면 새 종류에 없는 속성은 보이지 않는다(겉보기 색은 남긴다).
    const kind=fixes.kinds?.[key]??o.componentId??null,merged={...props,...fixes.values[key]},fields=kind!==(o.componentId??null)?componentDefinition(pack,kind)?.fields:undefined;
    const shown=fields?Object.fromEntries(Object.entries(merged).filter(([id])=>id==='observedColor'||fields.some(f=>f.id===id))):merged;
    put({assertionId:a.id,pieceId:evidenceId+':'+o.ref+':'+seen.size,evidenceId,box:o.bbox??null},key,kind,fixes.counts?.[key]??o.quantity??null,shown,o.componentId??null);
   }
  }
 }
 // 사람이 더한 부품: 사진 위 자리가 없어 판 그림에는 놓이지 않고 부품 목록에만 나온다.
 for(const added of fixes.added)if(!step||(added.epoch??step.current)===step.epoch)put({assertionId:'simple-fix',pieceId:ADDED_PREFIX+added.id,evidenceId:'',box:null},ADDED_PREFIX+added.id,added.componentId,added.count,added.values);
 const k=(ref:{assertionId:string;pieceId:string})=>ref.assertionId+'\u0000'+ref.pieceId;
 return {items,kindLabel,keyFor:ref=>keys.get(k(ref))??'',info:ref=>infos.get(k(ref))??{componentId:null,quantity:null,values:{}},labelFor:ref=>labels.get(k(ref))??'?',boxFor:ref=>items.find(i=>i.assertionId===ref.assertionId&&i.pieceId===ref.pieceId),readKindFor:ref=>readKinds.get(k(ref))??null};
}
/** 이 촬영 단계에서 판독을 시작했는가: 읽었거나 읽기를 시도한 사진이 있으면 그렇다. 간단 화면은 그 단계의 사진 추가·저장을 닫고, "이어서 저장"으로 새 단계를 연다(2026-12-16). */
export function boardReadStarted(photos:readonly Evidence[],pending:readonly Evidence[]):boolean{const waiting=new Set(pending.map(p=>p.id));return photos.some(p=>p.kind==='photo'&&!p.sourceEvidenceId&&!waiting.has(p.id));}
/** 이 단계(epoch)에 공용 판독 영수증이 있는가. */
export function epochHasRead(assertions:readonly Assertion[],epoch:string):boolean{return assertions.some(a=>!a.ownerId&&(a.observationReceipts??[]).some(r=>r?.request?.scope?.captureEpoch===epoch));}
/** 가장 최근에 읽은 촬영 단계: 판독 영수증에 실린 사진 중 가장 늦게 찍은 사진의 단계. 없으면 null. */
export function lastReadEpoch(photos:readonly Evidence[],assertions:readonly Assertion[]):string|null{
 const read=new Set<string>();
 for(const a of assertions)if(!a.ownerId&&a.status==='accepted')for(const r of a.observationReceipts??[])for(const i of r?.request?.images??[])if(typeof i?.evidenceId==='string')read.add(i.evidenceId);
 const last=photos.filter(p=>read.has(p.id)).sort((x,y)=>x.capturedAt.localeCompare(y.capturedAt)).at(-1);
 return last?.captureEpoch??null;
}
