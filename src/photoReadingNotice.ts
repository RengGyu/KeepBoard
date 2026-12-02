import type {Assertion,Evidence,GamePack} from '../shared/types';
import type {ObservationBox} from '../shared/lightweightRecognition';
import {observationPropertyApplicable} from '../shared/observationGaps';
import {componentDefinition} from '../shared/readouts/registry';
import {photoDrawingReference} from '../shared/drawingProjection';
import {validCropTransform} from '../shared/photoGeometry';
import {fixedTemplateProperties} from '../shared/ruleValues';

export interface PhotoReadingNotice {key:string;evidenceId:string;unread:number;total:number;failed:boolean}
export interface PhotoReadingNoticeInput {pack:GamePack;assertions:readonly Assertion[];evidence:readonly Evidence[];ownerId?:string;failedEvidenceIds?:readonly string[]}
const hash=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const validBox=(b:ObservationBox|null|undefined)=>!!b&&[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.x>=0&&b.y>=0&&b.width>0&&b.height>0&&b.x+b.width<=1&&b.y+b.height<=1;
const pieces=(a:Assertion):Record<string,any>[]=>{const v=a.value as any;return v?.pieces??v?.components??[...(v?.groups??[]).flatMap((g:any)=>g.tiles??[]),...(v?.loose??[])];};
/** Optional, per-photo advice only. Counts never change a value or control whether saving is allowed. */
export function photoReadingNotices({pack,assertions,evidence,ownerId,failedEvidenceIds=[]}:PhotoReadingNoticeInput):PhotoReadingNotice[]{
 const photos=new Map(evidence.filter(e=>e.kind==='photo'&&(e.ownerId??null)===(ownerId??null)&&e.scope===(ownerId?'player':'public')&&!!e.captureEpoch).map(e=>[e.id,e]));
 const latest=new Map<string,Assertion>();for(const a of assertions)if(a.status==='accepted'&&(a.ownerId??null)===(ownerId??null))latest.set(a.field,a);
 const claims=new Map<string,{evidenceId:string;unread:boolean}>(),sourceHashes=new Map<string,Set<string>>();
 for(const a of latest.values())for(const r of a.observationReceipts??[]){const q=r?.request,s=pack.runtime?.source;if(!q||!s||q.packId!==pack.id||q.gameId!==s.gameId||q.editionId!==s.editionId||q.sourceSHA!==s.sha256||!hash(q.definitionSHA)||(q.scope?.ownerId??null)!==(ownerId??null)||!q.scope?.captureEpoch||!Array.isArray(q.images)||!Array.isArray(q.allowedComponents)||!q.allowedPropertyIds||!r.componentRefs||!Array.isArray(r.transforms)||!Array.isArray(r.result?.observations))continue;
  const rows=pieces(a);if(!Array.isArray(rows))continue;let references:ReturnType<typeof photoDrawingReference>;try{references=photoDrawingReference({...a,observationReceipts:[r]},evidence,{componentIds:q.allowedComponents});}catch{continue;}
  for(const o of r.result.observations){
   if(o.face!=='front'||!validBox(o.bbox)||!o.componentId||!q.allowedComponents.includes(o.componentId))continue;
   const pieceId=r.componentRefs?.[o.ref],live=rows.filter(p=>p.id===pieceId),image=q.images[o.imageIndex],photo=image&&photos.get(image.evidenceId),geometry=references.find(p=>p.pieceId===pieceId&&p.position.evidenceId===photo?.id);
   if(live.length!==1||!photo||!geometry||!a.evidenceIds.includes(photo.id)||photo.captureEpoch!==q.scope.captureEpoch||!hash(image.sha256)||!hash(geometry.position.sourceSHA))continue;
   const transform=image.transformId?r.transforms.find(t=>t.transformId===image.transformId&&t.inputSHA===image.sha256):undefined;if(image.transformId&&(!transform||transform.kind==='crop'&&!validCropTransform(transform))||!image.transformId&&r.sourceImageSHA&&r.sourceImageSHA!==image.sha256)continue;
   const hashes=sourceHashes.get(photo.id)??new Set<string>();hashes.add(geometry.position.sourceSHA);sourceHashes.set(photo.id,hashes);
   const p=live[0];if(p.componentId!==undefined&&p.componentId!==o.componentId||p.evidenceId!==undefined&&p.evidenceId!==photo.id||p.evidenceIds&&!p.evidenceIds.includes(photo.id))continue;
   const fields=componentDefinition(pack,o.componentId)?.fields;if(!fields)continue;
   const fixed=fixedTemplateProperties(q,r.result,o.ref);
   for(const id of new Set(q.allowedPropertyIds[o.componentId]??[])){
    const field=fields.find(f=>f.id===id);if(!field||field.acquisition!=='visible'||!observationPropertyApplicable(q,o,id))continue;
    const key=JSON.stringify([ownerId??null,photo.captureEpoch,photo.id,geometry.position.sourceSHA,pieceId,id]),readout=p.readout,hasLive=!!readout?.values&&Object.hasOwn(readout.values,id),manual=hasLive&&(readout.sources?.[id]==='user'||a.basis==='user');
    // A manually edited native/legacy record without typed property identity cannot be compared safely.
    if(a.basis==='user'&&!readout)continue;
    const raw=o.properties[id],value=manual?readout.values[id]:hasLive&&readout.values[id]!==null?readout.values[id]:Object.hasOwn(fixed,id)?fixed[id]:raw?.state==='observed'?raw.value:null;
    claims.set(key,{evidenceId:photo.id,unread:value===null||value===undefined});
   }
  }
 }
 const totals=new Map<string,{unread:number;total:number}>();for(const claim of claims.values()){if(sourceHashes.get(claim.evidenceId)?.size!==1)continue;const n=totals.get(claim.evidenceId)??{unread:0,total:0};n.total++;if(claim.unread)n.unread++;totals.set(claim.evidenceId,n);}
 const failed=new Set(failedEvidenceIds);return [...photos.values()].flatMap(photo=>{const count=totals.get(photo.id)??{unread:0,total:0},failure=failed.has(photo.id);return failure||count.total>0&&count.unread*2>count.total?[{key:JSON.stringify([ownerId??null,photo.captureEpoch,photo.id]),evidenceId:photo.id,...count,failed:failure}]:[];});
}

export interface PhotoMapUnreadInput {assertions:readonly Assertion[];evidence:readonly Evidence[];ownerId?:string;attemptedEvidenceIds?:readonly string[];failedEvidenceIds?:readonly string[]}
/**
 * 사진 맵 게임(TI4)의 "N장 못 읽음": 읽기가 실패했거나, 읽었는데 기록에 남은 실물이 하나도 없는 사진만 센다.
 * 빈 속성(행성 이름 등)은 세지 않는다. 부분 사진(원사진에서 자른 것)은 원사진 쪽으로 센다.
 */
export function photoMapUnreadPhotos({assertions,evidence,ownerId,attemptedEvidenceIds=[],failedEvidenceIds=[]}:PhotoMapUnreadInput):Evidence[]{
 const latest=new Map<string,Assertion>();for(const a of assertions)if(a.status==='accepted'&&(a.ownerId??null)===(ownerId??null))latest.set(a.field,a);
 const withPieces=new Set<string>(),read=new Set(attemptedEvidenceIds),failed=new Set(failedEvidenceIds);
 for(const a of latest.values()){
  for(const p of pieces(a)){if(typeof p?.evidenceId==='string')withPieces.add(p.evidenceId);for(const id of Array.isArray(p?.evidenceIds)?p.evidenceIds:[])withPieces.add(id);}
  for(const r of a.observationReceipts??[])for(const image of r?.request?.images??[])if(typeof image?.evidenceId==='string')read.add(image.evidenceId);
 }
 return evidence.filter(e=>e.kind==='photo'&&!e.sourceEvidenceId&&(e.ownerId??null)===(ownerId??null)&&(failed.has(e.id)||read.has(e.id)&&!withPieces.has(e.id)));
}
