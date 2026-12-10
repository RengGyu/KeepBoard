import type {Assertion,Evidence,GamePack} from '../shared/types';
import type {PinItem} from '../shared/pinLayer';
import type {PhotoMapPieceInfo} from '../shared/photoMapProjection';
import {componentDefinition} from '../shared/readouts/registry';
import {valueLabel,colourLabel} from '../shared/valueLabels';
import {readoutColor} from './pieceReadoutArt';
/**
 * 간단 화면(출시 준비 1단계, 사용자 결정 2026-12-10): 모든 게임이 같은 화면을 쓴다. 사진과, 그 사진에서 읽은 것의 목록만 보인다.
 * 읽은 것은 판독 영수증의 관측에서 그대로 가져온다(게임별 그림·칸·복원 구조를 거치지 않는다). 그래서 어느 게임이든 같은 방식으로 나온다.
 * 같은 관측이 여러 기록에 되풀이돼 실려 있으면 한 번만 센다. 고친 값은 여기 반영되지 않는다(고치기는 전체 기록 화면).
 */
export interface SimpleRead {items:PinItem[];info:(ref:{assertionId:string;pieceId:string})=>PhotoMapPieceInfo;labelFor:(ref:{assertionId:string;pieceId:string})=>string;kindLabel:(componentId:string|null)=>string;boxFor:(ref:{assertionId:string;pieceId:string})=>PinItem|undefined}
export function simpleRead(pack:GamePack,assertions:readonly Assertion[],ownerId?:string):SimpleRead{
 const gameId=pack.runtime?.source.gameId??pack.id,items:PinItem[]=[],infos=new Map<string,PhotoMapPieceInfo>(),labels=new Map<string,string>(),seen=new Set<string>();
 const kindLabel=(id:string|null)=>pack.runtime?.components.find(c=>c.id===id)?.name??'종류 미확인';
 for(const a of assertions){
  if(a.status!=='accepted'||(a.ownerId??null)!==(ownerId??null))continue;
  for(const r of a.observationReceipts??[]){
   const evidenceId=r?.request?.images?.[0]?.evidenceId;if(typeof evidenceId!=='string')continue;
   for(const o of r.result?.observations??[]){
    const key=evidenceId+'\u0000'+o.ref+'\u0000'+JSON.stringify(o.bbox??null);if(seen.has(key))continue;seen.add(key);
    const pieceId=evidenceId+':'+o.ref+':'+seen.size,values:Record<string,unknown>={},definition=o.componentId?componentDefinition(pack,o.componentId):undefined,parts:string[]=[];
    for(const [id,property] of Object.entries(o.properties??{})){
     if(property.state!=='observed'||property.value===null||property.value===undefined||property.value==='')continue;values[id]=property.value;
     const field=definition?.fields.find(f=>f.id===id),value=property.value;
     if(id==='face'){if(value==='back')parts.push('뒷면');continue;}
     if(typeof value==='boolean'||Array.isArray(value)||typeof value==='object')continue;
     const colour=/(?:colou?r|suit)/i.test(id)||/색/.test(field?.label??''),option=field?.options?.find(x=>x.value===value);
     parts.push(option?.label??(colour?readoutColor(value)?.label??colourLabel(value):undefined)??(typeof value==='string'?valueLabel(gameId,o.componentId,id,value):undefined)??String(value));
    }
    const ref=a.id+'\u0000'+pieceId;
    items.push({assertionId:a.id,pieceId,evidenceId,box:o.bbox??null});
    infos.set(ref,{componentId:o.componentId??null,quantity:o.quantity??null,values});
    labels.set(ref,[...new Set(parts)].join(' · ')||kindLabel(o.componentId??null));
   }
  }
 }
 const k=(ref:{assertionId:string;pieceId:string})=>ref.assertionId+'\u0000'+ref.pieceId;
 return {items,kindLabel,info:ref=>infos.get(k(ref))??{componentId:null,quantity:null,values:{}},labelFor:ref=>labels.get(k(ref))??'?',boxFor:ref=>items.find(i=>i.assertionId===ref.assertionId&&i.pieceId===ref.pieceId)};
}
/** 이 보드에서 판독을 한 번이라도 시작했는가: 읽었거나 읽기를 시도한 사진이 있으면 그렇다. 간단 화면은 그 뒤로 사진 추가와 저장을 막는다(한 보드 = 한 번 저장). */
export function boardReadStarted(photos:readonly Evidence[],pending:readonly Evidence[]):boolean{const waiting=new Set(pending.map(p=>p.id));return photos.some(p=>p.kind==='photo'&&!p.sourceEvidenceId&&!waiting.has(p.id));}
