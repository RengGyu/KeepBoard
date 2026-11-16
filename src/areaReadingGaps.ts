import {observationGapInteractions,observationPropertyApplicable} from '../shared/observationGaps';
import {fixedTemplateProperties} from '../shared/ruleValues';
import {componentDefinition} from '../shared/readouts/registry';
import {projectStateTemplate} from '../shared/stateTemplateProjection';
import {captureAreas} from '../shared/photoCapture';
import type {PhotoDefinition} from '../shared/lightweightRecognition';
import type {Assertion,Evidence,GamePack} from '../shared/types';
import type {ScanTarget} from '../shared/scanObservation';

export interface ReadingCorrectionTarget extends ScanTarget {request:string}
export interface AreaReadingGap {key:string;areaId:string|null;label:string;evidenceId:string;unread:number;total:number;target:ScanTarget}

/** Route the shared policy's existing targets only; unread totals do not create a request to the user. */
export function userFacingReadingGaps(gaps:readonly AreaReadingGap[],assertions:readonly Assertion[],definition?:PhotoDefinition){
 const interactions=new Map(assertions.map(a=>[a.id,observationGapInteractions(a,definition)]));
 return gaps.filter(g=>interactions.get(g.target.assertionId??'')?.userQuestions.some(q=>q.source?.evidenceId===g.evidenceId&&q.bindings.some(b=>b.assertionId===g.target.assertionId&&(!g.target.pieceId||b.pieceId===g.target.pieceId))));
}
const RETAKE_REASONS=new Set(['unreadable','occluded','ambiguous']);
// Identity/placement and descriptive metadata have existing correction flows, not a promise of better pixels.
const NON_VALUES=new Set(['face','quantity','observedColor','cell','row','column','orientation','rotationDegrees','selectedSide']);
const pieces=(a:Assertion):any[]=>{const v=a.value as any;return v?.pieces??v?.components??[...(v?.groups??[]).flatMap((g:any)=>g.tiles??[]),...(v?.loose??[])];};

/** A strict majority of requested, applicable live values in one explicit photo area. Never reads pixels. */
export function areaReadingGaps({pack,assertions,evidence,ownerId,definition}:{pack:GamePack;assertions:readonly Assertion[];evidence:readonly Evidence[];ownerId?:string;definition?:PhotoDefinition}):AreaReadingGap[]{
 const latest=new Map<string,Assertion>();for(const a of assertions)if(a.status==='accepted'&&(a.ownerId??null)===(ownerId??null))latest.set(a.field,a);
 const fixedNow=new Set(projectStateTemplate({pack,assertions,evidence,scopeKey:ownerId??'public'}).slots.flatMap(s=>s.members.flatMap(m=>Object.entries(m.effectiveValues??{}).filter(([,v])=>v.basis==='rule'&&v.status==='known').map(([id])=>JSON.stringify([m.assertionId,m.pieceId,id])))));
 const claims=new Map<string,{key:string;areaId:string|null;label:string;evidenceId:string;unread:boolean;target:ScanTarget}>(),areas=captureAreas(pack,ownerId);
 for(const a of latest.values())for(const r of a.observationReceipts??[]){const q=r.request;if(q.packId!==pack.id||q.sourceSHA!==pack.runtime?.source.sha256||(q.scope.ownerId??null)!==(ownerId??null))continue;
  for(const o of r.result.observations){const pieceId=r.componentRefs[o.ref],p=pieces(a).find(p=>p.id===pieceId),image=q.images[o.imageIndex],photo=image&&evidence.find(e=>e.id===image.evidenceId&&e.kind==='photo'&&e.captureEpoch===q.scope.captureEpoch&&(e.ownerId??null)===(ownerId??null)&&e.scope===(ownerId?'player':'public'));if(!p||!photo||!o.componentId)continue;
   const sourceArea=o.sourceAreaId&&q.readingTarget?.mode==='public-scene'&&q.readingTarget.areaIds.includes(o.sourceAreaId)?o.sourceAreaId:null,areaId=sourceArea??(q.readingTarget?.mode==='public-scene'&&q.readingTarget.areaIds.length>1?null:q.areaId),area=areas.find(a=>a.id===areaId);if(area?.partition==='owner_private'&&!ownerId)continue;
   const key=JSON.stringify([q.scope.partition,ownerId??null,q.scope.captureEpoch,photo.id,areaId]),target={assertionId:a.id,pieceId:p.id},fixed=fixedTemplateProperties(q,r.result,o.ref),fields=componentDefinition(pack,o.componentId)?.fields;
   for(const id of q.allowedPropertyIds[o.componentId]??[]){const claimKey=JSON.stringify([a.id,p.id,id]);claims.delete(claimKey);const field=fields?.find(f=>f.id===id),value=o.properties[id],live=p.readout?.values?.[id],manual=p.readout?.sources?.[id]==='user',liveKnown=live!==null&&live!==undefined,known=manual?liveKnown:liveKnown||value?.state==='observed';
    if(NON_VALUES.has(id)||field&&(field.acquisition!=='visible'||field.type==='reference'||field.type==='player')||!observationPropertyApplicable(q,o,id,definition)||Object.hasOwn(fixed,id)||fixedNow.has(claimKey)||!p.readout&&a.basis==='user'||!known&&value?.state==='unknown'&&!RETAKE_REASONS.has(value.reason))continue;
    claims.set(claimKey,{key,areaId,label:area?.name??'읽은 사진 영역',evidenceId:photo.id,unread:!known,target});
   }
  }
 }
 const groups=new Map<string,AreaReadingGap>();for(const c of claims.values()){const g=groups.get(c.key)??{key:c.key,areaId:c.areaId,label:c.label,evidenceId:c.evidenceId,unread:0,total:0,target:c.target};g.total++;if(c.unread){g.unread++;if(g.unread===1)g.target=c.target;}groups.set(c.key,g);}
 return [...groups.values()].filter(g=>g.unread*2>g.total);
}
