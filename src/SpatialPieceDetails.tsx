import {componentRecord} from '../shared/componentLinking';
import type {Assertion,Evidence,GamePack} from '../shared/types';
import type {GenericPiece} from '../shared/genericRecord';
import type {StoredSpatialPiece} from '../shared/spatialObservation';
import {spatialRotation,spatialReflection} from '../shared/spatialPlacement';
import {useEffect,useState} from 'react';
import {normalizeAngleDegrees} from '../shared/angle';
import type {SpatialAddress} from '../shared/spatialDefinition';
import {loadSpatialEditAddresses} from './spatialAddressCatalog';
import {spatialOverlapZone} from '../shared/spatialOverlapZones';
const slotReasonLabels = new Map([
 ['capacity-exceeded', '칸에 놓을 수 있는 수보다 많은 실물이 겹쳐 있어 위치를 비워 두었어요.'],
 ['slot-direction-incompatible', '실물 방향이 이 자리에 표시된 방향과 달라 위치를 비워 두었어요.'],
 ['slot-component-incompatible', '이 자리에 놓을 수 있는 종류와 달라 위치를 비워 두었어요.'],
]);
function slotReason(claim: StoredSpatialPiece) {
 const reason = claim.slotValidation?.issues.map(issue => slotReasonLabels.get(issue.reason)).find(Boolean);
 return reason ? <><br/>{reason}</> : null;
}
export function UnplacedSlotReview({assertions,pack,evidence,onEvidence,ownerId}:{
 assertions: Assertion[]; pack: GamePack; evidence: Evidence[]; ownerId?: string;
 onEvidence: (photo: Evidence, region?: Assertion['region']) => void;
}) {
 const pieces = new Map<string, GenericPiece>();
 for (const assertion of assertions) {
  if (assertion.status !== 'accepted' || assertion.ownerId !== ownerId) continue;
  for (const piece of componentRecord(assertion)?.pieces ?? []) {
   const spatial = piece.spatial;
   if (!spatial?.slotValidation || spatial.manualOverride || spatial.manualAnchor || piece.placement || spatialOverlapZone(piece)) continue;
   pieces.set(JSON.stringify([spatial.source.taskId, spatial.observationRef]), piece);
  }
 }
 if (pieces.size === 0) return null;
 return <details aria-label="칸 배치를 보류한 실물">
  <summary>칸에 놓지 않은 실물 {pieces.size}개</summary>
  <ul>{[...pieces].map(([key, piece]) => {
   const photo = evidence.find(image => image.id === piece.evidenceId);
   const label = piece.label || pack.runtime?.components.find(component => component.id === piece.componentId)?.name || '실물';
   return <li key={key}>{label}{slotReason(piece.spatial!)}{' '}
    {photo && <button type="button" className="button text small-button" onClick={() => onEvidence(photo, piece.region ?? undefined)}>사진에서 보기</button>}
   </li>;
  })}</ul>
 </details>;
}
export function SpatialPieceDetails({piece,busy,readonly,onChange}:{piece:GenericPiece;busy:boolean;readonly:boolean;onChange:(spatial:StoredSpatialPiece)=>void}){
 const s=piece.spatial,claims=[s,...(piece.spatialAlternatives??[])].filter((s):s is StoredSpatialPiece=>!!s);
 const overlap=spatialOverlapZone(piece);
 const key=s?.resolved?[s.source.runtimeDefinitionSHA,s.source.spatialDefinitionSHA,s.source.sourceSHA,s.resolved.frameId,s.resolved.frameSHA,s.resolved.templateAreaId].join(':'):null;
 const [angleDraft,setAngleDraft]=useState<{pieceId:string;text:string}>();
 const [loaded,setLoaded]=useState<{key:string;addresses:SpatialAddress[]|undefined}>();
 useEffect(()=>{let alive=true;if(s&&key&&!readonly)void loadSpatialEditAddresses(s).then(addresses=>{if(alive)setLoaded({key,addresses});},()=>{});return()=>{alive=false;};},[key,readonly]);
 if(!claims.length)return null;
 const addresses=key===loaded?.key?loaded?.addresses:undefined,anchor=s?(Object.hasOwn(s,'manualAnchor')?s.manualAnchor:s.resolved?.anchor):null,covered=s?(Object.hasOwn(s,'manualCovered')?s.manualCovered:s.resolved?.covered):null;
 return <div className="small" aria-label="사진 속 위치 상세" style={{overflowWrap:'anywhere'}}>
  {overlap&&<p data-current-overlap-zone={overlap.id}>현재 겹침 자리 · {overlap.label} · {overlap.id} · 보이는 실물만 연결 · 겹침 순서 미확인</p>}
  {claims.map((claim,i)=>{const original=<p key={claim.source.taskId+claim.observationRef}>{i===0&&s?(overlap?'원래 고정 칸 기록':'현재 공간 기록'):'별도 위치 기록'} · {claim.board?.visibleIdentifier??'판 식별 미확인'} · {claim.board?.ref??'판 인스턴스 미확인'} · {claim.placement?.areaId??'영역 미확인'} · {claim.placement?.anchorAddress??'위치 미확인'} · 사진 점유 {claim.placement?.coveredAddresses?.join(', ')??'미확인'} · {claim.placement?.coverageComplete===true?'점유 전체 확인':'점유 부분/미확인'}{claim.source.partition==='player_public'&&!claim.boundOwnerId?' · 공개 개인판, 사람 미배정':''}{slotReason(claim)}</p>;return overlap&&i===0?<details key={claim.source.taskId+claim.observationRef}><summary>원래 고정 칸 판정</summary>{original}</details>:original;})}
  {s&&<><p>현재 방향 {spatialRotation(piece)===null?'미확인':spatialRotation(piece)+'°'} · 반사 {spatialReflection(piece)===null?'미확인':spatialReflection(piece)?'있음':'없음'}</p>
   {!readonly&&<><label>방향 직접 수정<input aria-label="공간 방향 직접 수정" type="number" step="any" disabled={busy}
    value={angleDraft?.pieceId===piece.id?angleDraft.text:spatialRotation(piece)??''} placeholder="방향 미확인"
    onBlur={()=>setAngleDraft(undefined)} onChange={event=>{
      const {value,validity}=event.target;
      setAngleDraft({pieceId:piece.id,text:value});
      if(validity?.badInput)return;
      const degrees=value===''?null:normalizeAngleDegrees(Number(value));
      if(degrees!==undefined)onChange({...s,manualRotationDegrees:degrees});
    }}/></label>
   <label>반사 직접 수정<select aria-label="공간 반사 직접 수정" disabled={busy} value={spatialReflection(piece)===null?'unknown':String(spatialReflection(piece))} onChange={e=>onChange({...s,manualReflected:e.target.value==='unknown'?null:e.target.value==='true'})}><option value="unknown">반사 미확인</option><option value="false">없음</option><option value="true">있음</option></select></label>
   {addresses&&<><label>기준 칸 직접 수정<select aria-label="공간 기준 칸 직접 수정" value={anchor?.address??''} disabled={busy} onChange={e=>onChange({...s,manualOverride:false,manualAnchor:addresses.find(a=>a.address===e.target.value)??null})}><option value="">위치 미확인</option>{addresses.map(a=><option key={a.address} value={a.address}>{a.address}</option>)}</select></label>
   <label>보이는 점유 칸 직접 수정<select multiple size={4} aria-label="공간 점유 칸 직접 수정" disabled={busy} value={covered?.map(a=>a.address)??[]} onChange={e=>{const selected=new Set(Array.from(e.target.selectedOptions).map(o=>o.value));onChange({...s,manualOverride:false,manualCovered:addresses.filter(a=>selected.has(a.address)),manualCoverageComplete:false});}}>{addresses.map(a=><option key={a.address} value={a.address}>{a.address}</option>)}</select></label><button className="button text small-button" disabled={busy} onClick={()=>onChange({...s,manualCovered:null,manualCoverageComplete:null})}>점유 미확인</button>
   <label>점유 범위<select aria-label="공간 점유 범위" disabled={busy} value={Object.hasOwn(s,'manualCoverageComplete')?String(s.manualCoverageComplete):String(s.placement?.coverageComplete??null)} onChange={e=>onChange({...s,manualCoverageComplete:e.target.value==='null'?null:e.target.value==='true'})}><option value="null">점유 범위 미확인</option><option value="false">일부만 확인</option><option value="true">전체 직접 확인</option></select></label></>}
   </>}
   {s.relations.length>0&&<ul>{s.relations.map((r,i)=><li key={i}>{r.fromId} {r.kind} {r.toId}{r.partial?' · 부분 순서/관계':''}</li>)}</ul>}
  </>}
 </div>;
}
