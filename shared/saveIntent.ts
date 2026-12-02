import type {Assertion,Session} from './types';
import type {HostedReaderSelection} from './lightweightRecognition';
/** Optional persistence extension. No queue, provider retry, quality approval or hidden owner assignment. */
/** Photos in one hosted save: one save intent, one analysis job, at most this many units. */
export const SCAN_PHOTO_LIMIT = 10;
export type ReadingStages = 'terra-low-high-v1';
export interface StagedPhotoSave {
 strategy: ReadingStages;
 provisional?: {jobId:string; shownAt:string; fields:Pick<Assertion,'field'|'ownerId'|'value'>[]};
 final?: {jobId:string; sources:('high'|'low'|'failed')[]; completedAt:string};
}
export interface SaveIntent {staged?:StagedPhotoSave;version:'save-intent-v1';id:string;requestId:string;scopeKey:string;captureEpoch:string;packVersion:string;sourceSHA:string;definitionSHA:string;reader:HostedReaderSelection;evidenceIds:string[];signature:string;createdAt:string;jobId?:string;completionSnapshotId?:string}

export function finalPhotoStage(sources:NonNullable<StagedPhotoSave['final']>['sources']):'high'|'low'|'mixed'|'failed'{
 const high=sources.includes('high'), low=sources.includes('low');
 return high&&low?'mixed':high?'high':low?'low':'failed';
}

/** A public restore starts a new capture epoch. The accepted pieces retain the job that produced them. */
export function restoredReadingIntent(session:Session,scopeKey:string){
 if(session.stage!=='restore')return;
 const owner=scopeKey==='public'?undefined:scopeKey;
 const photos=session.evidence.filter(e=>e.ownerId===owner&&e.scope===(owner?'player':'public'));
 if(photos.some(e=>e.captureEpoch===session.captureEpoch))return;
 const accepted=new Set(session.assertions.filter(a=>a.status==='accepted'&&a.ownerId===owner).map(a=>a.analysisJobId));
 const matches=(session.saveIntents??[]).filter(intent=>{
  const final=intent.staged?.final;
  return intent.scopeKey===scopeKey&&final&&accepted.has(final.jobId)&&
   intent.evidenceIds.every(id=>photos.some(e=>e.id===id))&&
   session.snapshots.some(s=>s.id===intent.completionSnapshotId&&s.saveIntentId===intent.id&&s.analysisJobId===final.jobId);
 });
 return matches.length===1?matches[0]:undefined;
}
