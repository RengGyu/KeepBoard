import {finalPhotoStage} from '../shared/saveIntent';
import type {AnalysisJob} from '../shared/analysisJobs';
import type {AnalysisResult} from '../shared/types';
import {digest,taskTarget,type AnalysisTask} from './analysisTask';
import {cachedScanImages,runHostedScan,type ScanExecutionJobs} from './scanExecution';
import {prepareScanObservation} from './scanObservation';
import type {HostedObservationReader} from './ai/hostedReader';

type Source='high'|'low'|'failed';
type Commit=(task:AnalysisTask,results:AnalysisResult[],stage:{phase:'provisional'|'final';sources:Source[]})=>Promise<Partial<AnalysisJob>>;
const completed=(r:AnalysisResult|undefined)=>r?.scanBundle?.units[0]?.state==='completed';

/** Keep raw low and high deliveries in independent durable claims. Only the chosen result is projected. */
function laneStorage(jobs:ScanExecutionJobs,low:boolean):ScanExecutionJobs {
 const lane=low?'low':undefined;
 return {
  savePrepared:jobs.savePrepared.bind(jobs),
  claimBatch:(id,i)=>jobs.claimBatch(id,i,lane),
  batchResult:(id,i)=>jobs.batchResult(id,i,lane),
  finishBatch:(id,i,claim,result,timings)=>jobs.finishBatch(id,i,claim,result,timings,lane),
  // A slower lane cannot reopen a terminal job. Unit stages are private until published.
  update:async()=>{},
  updateUnitProgress:low?undefined:jobs.updateUnitProgress?.bind(jobs),
 };
}
export function quickStageTask(task:AnalysisTask,reader:HostedObservationReader['identity']):AnalysisTask {
 const quick=structuredClone(task),scan=quick.prepared.scanObservation!;
 scan.plan.id+='-low';
 quick.prepared.scanIntent!.reader=reader;
 for(const unit of scan.units)unit.hosted!.reader=reader;
 return quick;
}
export function selectStageResults(task:AnalysisTask,quick:AnalysisTask,high:AnalysisResult[],low:AnalysisResult[]){
 const selected=structuredClone(task),scan=selected.prepared.scanObservation!,sources:Source[]=[];
 const results=high.map((h,i)=>{
  const useLow=!completed(h)&&completed(low[i]);
  const chosen=useLow?low[i]:h,source=useLow?quick:task;
  const pinned=source.prepared.scanObservation!;
  if(!chosen.scanBundle||digest(chosen.scanBundle.plan)!==digest(pinned.plan)||chosen.scanBundle.units[0]?.unitId!==pinned.units[i].id)throw Error('다른 단계의 사진입니다.');
  sources.push(useLow?'low':completed(h)?'high':'failed');
  if(useLow)scan.units[i]=pinned.units[i];
  // Stage-specific raw plans remain in storage. The final projection owns its own combined plan.
  return {...chosen,scanBundle:{...chosen.scanBundle,plan:scan.plan}};
 });
 return {task:selected,results,sources};
}
export async function runStagedHostedScan(input:Parameters<typeof runHostedScan>[0]&{quickReader:HostedObservationReader;commit:Commit}):Promise<Partial<AnalysisJob>> {
 const {id,jobs,quickReader}=input;
 let task=structuredClone(input.task);
 const intent=task.prepared.scanIntent!;
 if(!intent.quickReader||digest(quickReader.identity)!==digest(intent.quickReader)||digest(input.reader.identity)!==digest(intent.reader))throw Error('고정한 두 판독 설정이 다릅니다.');
 const images=cachedScanImages(e=>input.store.readEvidence(e));
 const prepareStarted=performance.now();
 try{
  await taskTarget(input.store,input.pins,task);
  if(!task.prepared.scanObservation){
   const evidence=intent.evidenceIds.map(id=>task.prepared.evidence.find(e=>e.id===id)!);
   task.prepared.scanObservation=await prepareScanObservation({session:task.prepared.session,pack:task.prepared.pack,evidence,selection:intent.selection,taskId:intent.taskId,reader:input.reader,cloud:false,readImage:images.read});
   task=await jobs.savePrepared(id,task);
  }
  const quick=quickStageTask(task,quickReader.identity);
  const scanPrepareMs=performance.now()-prepareStarted;
  let accurateReady=false;
  let publishing:Promise<Partial<AnalysisJob>>|undefined;
  const run=(t:AnalysisTask,reader:HostedObservationReader,low:boolean)=>runHostedScan({...input,task:t,reader,readImage:images.read,jobs:laneStorage(jobs,low)});
  const fast=run(quick,quickReader,true);
  const accurate=run(task,input.reader,false);
  const publish=fast.then(async result=>{
   if(accurateReady||!result.results?.some(completed))return;
   const provisionalCommitStartedAt=Date.now();
   publishing=input.commit(quick,result.results,{phase:'provisional',sources:result.results.map(r=>completed(r)?'low':'failed')});
   const applied=await publishing;
   if(!accurateReady&&applied.state!=='completed')await jobs.update(id,{photoStage:'provisional',timings:{provisionalCommitStartedAt,provisionalAt:Date.now()}});
  });
  // Attach rejection handlers immediately, even when the other lane finishes first.
  const preview=Promise.allSettled([publish]),both=Promise.allSettled([fast,accurate]);
  const finalRun=await accurate;
  if(!finalRun.results){await both;await preview;return {};}
  const h=finalRun.results;
  accurateReady=h.every(completed);
  let chosen:{task:AnalysisTask;results:AnalysisResult[];sources:Source[]};
  if(accurateReady)chosen={task,results:h,sources:h.map(()=>'high')};
  else {
   const l=await fast;
   if(!l.results){await preview;return {};}
   chosen=selectStageResults(task,quick,h,l.results);accurateReady=true;
  }
  // When low has already started publishing, the final commit follows its scoped write.
  // Otherwise high is shown immediately while the lower-priority raw response finishes archiving.
  if(publishing)await publishing;
  const finalCommitStartedAt=Date.now();
  const done=await input.commit(chosen.task,chosen.results,{phase:'final',sources:chosen.sources});
  const final={...done,photoStage:done.photoStage??finalPhotoStage(chosen.sources),timings:{...images.metrics(),scanPrepareMs,finalCommitStartedAt,finalAt:Date.now()}};
  await jobs.update(id,final);
  await both;await preview;
  return final;
 }finally{images.clear();}
}

/** Reconcile only deliveries already durably archived. A process restart cannot issue another provider call. */
export async function recoverStagedPhotoScan(task:AnalysisTask,job:AnalysisJob,jobs:Pick<ScanExecutionJobs,'batchResult'>,commit:Commit):Promise<Partial<AnalysisJob>|undefined>{
 const intent=task.prepared.scanIntent,scan=task.prepared.scanObservation;
 if(!intent?.quickReader||!scan)return;
 const quick=quickStageTask(task,intent.quickReader);
 async function read(t:AnalysisTask,stage?:'low'){
  const pinned=t.prepared.scanObservation!;
  return Promise.all(pinned.units.map(async(unit,index):Promise<AnalysisResult>=>{
   const delivery=await jobs.batchResult(job.id,index,stage);
   if(delivery?.state==='completed'&&delivery.result)return delivery.result;
   return {mode:'live',summary:'중단된 판독',warnings:[],assertions:[],scanBundle:{plan:pinned.plan,units:[{unitId:unit.id,state:'interrupted',error:'interrupted',observationCount:0}],links:[]}};
  }));
 }
 const [high,low]=await Promise.all([read(task),read(quick,'low')]);
 const selected=selectStageResults(task,quick,high,low);
 if(!selected.sources.some(s=>s!=='failed'))return {state:'interrupted',error:'interrupted'};
 try{
  const done=await commit(selected.task,selected.results,{phase:'final',sources:selected.sources});
  return {...done,photoStage:done.photoStage??finalPhotoStage(selected.sources)};
 }catch(error){if((error as {status?:number}).status===409)return {state:'stale',error:'stale'};throw error;}
}
