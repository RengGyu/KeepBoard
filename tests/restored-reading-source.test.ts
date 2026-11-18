import assert from 'node:assert/strict';
import test from 'node:test';
import {restoredReadingIntent} from '../shared/saveIntent';
import type {Session} from '../shared/types';

function savedBoard(){
 const original={id:'old',scopeKey:'public',completionSnapshotId:'snapshot',evidenceIds:['photo'],staged:{final:{jobId:'job',sources:['low']}}};
 return {stage:'restore',captureEpoch:'new-epoch',assertions:[{status:'accepted',analysisJobId:'job'}],
  evidence:[{id:'photo',scope:'public',captureEpoch:'original-epoch'}],snapshots:[{id:'snapshot',saveIntentId:'old',analysisJobId:'job'}],
  saveIntents:[original,{...original,id:'later',completionSnapshotId:'other',staged:{final:{jobId:'other-job',sources:['high']}}}]} as unknown as Session;
}
test('restored board shows the completed source of the actual older pieces, including a low fallback',()=>{
 const session=savedBoard();
 assert.deepEqual(restoredReadingIntent(session,'public')?.staged?.final?.sources,['low']);
 assert.equal(restoredReadingIntent(session,'private-seat'),undefined);
 session.evidence[0].captureEpoch=session.captureEpoch;
 assert.equal(restoredReadingIntent(session,'public'),undefined);
});
test('unconfirmed, superseded, and missing snapshot sources cannot label a restored board',()=>{
 for(const change of [(s:Session)=>{s.assertions[0].analysisJobId='other-job';},(s:Session)=>{s.snapshots=[];},(s:Session)=>{s.evidence=[];},(s:Session)=>{s.stage='capture';}]){
  const session=savedBoard();change(session);assert.equal(restoredReadingIntent(session,'public'),undefined);
 }
});
