import type {Assertion} from './types';
import type {HostedReaderSelection} from './lightweightRecognition';
/** Optional persistence extension. No queue, provider retry, quality approval or hidden owner assignment. */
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
