import {jobProgress,patchProgress,unitProgress,updateUnitProgress,completedUnitState,resizeProgress,type JobProgressDocument} from './jobProgress';
import {analysisBatches} from './analysisTask';
import {isHostedReader} from '../shared/lightweightRecognition';
import {SCAN_PHOTO_LIMIT} from '../shared/saveIntent';
import {mkdir,readFile,readdir,rename,writeFile,unlink,open} from 'node:fs/promises';
import type {AnalysisTask} from './analysisTask';import type {AnalysisResult} from '../shared/types';
import path from 'node:path';import {randomUUID} from 'node:crypto';
import {activeAnalysisJob,type AnalysisJob} from '../shared/analysisJobs.ts';
type StoredJob=AnalysisJob&{requestId:string;signature:string;revision?:string};
export class AnalysisJobError extends Error{constructor(message:string,readonly status=400){super(message);}}
/** Single-process bounded scheduler. Recovery never repeats a potentially billed upstream call. */
export class AnalysisJobs {
 private jobs=new Map<string,StoredJob>();private queue:{id:string;run:(job:AnalysisJob)=>Promise<Partial<AnalysisJob>>}[]=[];private active=0;private hostedActive=0;private serial=Promise.resolve();private ready:Promise<void>;
 constructor(private root:string,private recovered?:(job:AnalysisJob)=>Promise<Partial<AnalysisJob>|undefined>){this.ready=this.recover();}
 private progressSerial=Promise.resolve();
 private progressPath(id:string){if(!/^[a-f0-9-]+$/.test(id))throw Error('Invalid job');return path.join(this.folder(),'progress',id+'.json');}
 private async saveProgress(id:string,update:(old:JobProgressDocument|undefined)=>JobProgressDocument){const work=this.progressSerial.catch(()=>undefined).then(async()=>{const f=this.progressPath(id);let old:JobProgressDocument|undefined;try{old=JSON.parse(await readFile(f,'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}const next=update(old);await mkdir(path.dirname(f),{recursive:true});const tmp=f+'.'+randomUUID()+'.tmp';await writeFile(tmp,JSON.stringify(next),{mode:0o600});await rename(tmp,f);});this.progressSerial=work;await work;}
 async progress(id:string){
  await this.ready;try{const existing=JSON.parse(await readFile(this.progressPath(id),'utf8')) as JobProgressDocument;if(!existing.job.saveIntentId&&Date.now()-Date.parse(existing.job.updatedAt)>=86400000)return;if(!existing.needsHydration)return existing;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
  const j=this.jobs.get(id);if(!j)return;const {task}=await this.load(id),count=analysisBatches(task).length,next=jobProgress(this.public(j),count);
  for(let i=0;i<count;i++){const b=await this.batchResult(id,i);if(b)unitProgress(next,i,b.result?completedUnitState(b.result):'running');}
  patchProgress(next,this.public(j));await this.saveProgress(id,d=>d&&!d.needsHydration?d:next);
  return JSON.parse(await readFile(this.progressPath(id),'utf8')) as JobProgressDocument;
 }

 private folder(){return path.join(this.root,'analysis-jobs');}
 private async save(j:StoredJob){await mkdir(this.folder(),{recursive:true});const f=path.join(this.folder(),j.id+'.json'),tmp=f+'.'+randomUUID()+'.tmp';await writeFile(tmp,JSON.stringify(j),{mode:0o600});await rename(tmp,f);await this.saveProgress(j.id,d=>{const next=d??{...jobProgress(this.public(j),j.evidenceIds.length),needsHydration:true};patchProgress(next,this.public(j));return next;});}
 private async recover(){let files:string[];try{files=await readdir(this.folder());}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return;throw e;}
  for(const file of files.filter(f=>/^[a-f0-9-]+\.json$/.test(f))){const j=JSON.parse(await readFile(path.join(this.folder(),file),'utf8')) as StoredJob;if(!j.saveIntentId&&!activeAnalysisJob(j)&&Date.now()-Date.parse(j.updatedAt)>86400000){await unlink(path.join(this.folder(),file));continue;}if(activeAnalysisJob(j)){const receipt=await this.recovered?.(j);if(receipt)Object.assign(j,receipt);else{j.state='interrupted';j.error='interrupted';} j.updatedAt=new Date().toISOString();await this.save(j);}this.jobs.set(j.id,j);}
 }
 private public(j:StoredJob):AnalysisJob{const {requestId,signature,revision,...out}=j;return structuredClone(out);}
 async list(sessionId:string,ownerId?:string){await this.ready;return [...this.jobs.values()].filter(j=>j.sessionId===sessionId&&j.ownerId===ownerId&&(!!j.saveIntentId||Date.now()-Date.parse(j.updatedAt)<86400000)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(j=>this.public(j));}
 async start(input:Omit<StoredJob,'id'|'state'|'createdAt'|'updatedAt'>,run:(job:AnalysisJob)=>Promise<Partial<AnalysisJob>>,task?:AnalysisTask){await this.ready;let out!:AnalysisJob;const work=this.serial.catch(()=>{}).then(async()=>{
   for(const [id,j] of this.jobs)if(!j.saveIntentId&&!activeAnalysisJob(j)&&Date.now()-Date.parse(j.updatedAt)>86400000){await unlink(path.join(this.folder(),id+'.json')).catch(()=>{});this.jobs.delete(id);}
   const same=[...this.jobs.values()].filter(j=>j.sessionId===input.sessionId&&j.ownerId===input.ownerId);const prior=same.find(j=>j.requestId===input.requestId);if(prior){if(prior.signature!==input.signature)throw new AnalysisJobError('같은 작업 식별자로 다른 사진을 보낼 수 없어요.',409);out=this.public(prior);return;}
   const running=same.find(j=>activeAnalysisJob(j));if(running){if(running.signature!==input.signature||running.revision!==input.revision)throw new AnalysisJobError('이 영역의 사진을 읽고 있어요. 완료 후 새 사진을 읽어 주세요.',409);out=this.public(running);return;}
   if(this.queue.length+this.active+this.hostedActive>=16)throw new AnalysisJobError('사진 읽기 작업이 많아요. 원본은 보관돼요. 잠시 후 시작해 주세요.',503);
   const now=new Date().toISOString(),j:StoredJob={...input,id:randomUUID(),state:'queued',createdAt:now,updatedAt:now};await this.save(j);this.jobs.set(j.id,j);if(task){await mkdir(path.join(this.folder(),'tasks'),{recursive:true});await writeFile(path.join(this.folder(),'tasks',j.id+'.json'),JSON.stringify({job:j,task}),{mode:0o600,flag:'wx'});}await this.saveProgress(j.id,d=>{const next=jobProgress(this.public(j),task?.prepared?analysisBatches(task).length:j.evidenceIds.length);return next;});out=this.public(j);if(isHostedReader(task?.prepared.scanIntent?.selection)||task?.prepared.scanObservation?.units.every(u=>!!u.hosted)){this.hostedActive++;setImmediate(()=>void this.execute(j,run,true));}else{this.queue.push({id:j.id,run});setImmediate(()=>void this.drain());}
  });this.serial=work.then(()=>{},()=>{});await work;return out;}
 async load(id:string){return JSON.parse(await readFile(path.join(this.folder(),'tasks',id+'.json'),'utf8')) as {job:StoredJob;task:AnalysisTask};}
 async savePrepared(id:string,task:AnalysisTask){const f=path.join(this.folder(),'tasks',id+'.json'),current=await this.load(id);if(current.task.prepared.scanObservation)return current.task;const next={...current,task};await writeFile(f,JSON.stringify(next),{mode:0o600});await this.saveProgress(id,d=>{resizeProgress(d!,analysisBatches(task).length);return d!;});return task;}
 async update(id:string,changes:Partial<AnalysisJob>){const j=this.jobs.get(id);if(!j)throw Error('Missing job');Object.assign(j,changes,{timings:{...j.timings,...changes.timings},updatedAt:new Date().toISOString()});await this.save(j);}
 private batchPath(id:string,index:number,stage?:'low'){if(!/^[a-f0-9-]+$/.test(id)||!Number.isInteger(index)||index<0||index>=SCAN_PHOTO_LIMIT)throw Error('Invalid unit');return path.join(this.folder(),'units',id,index+(stage?'.low':'')+'.json');}
 async batchResult(id:string,index:number,stage?:'low'){try{return JSON.parse(await readFile(this.batchPath(id,index,stage),'utf8')) as {state:string;startedAt?:string;claim?:string;result?:AnalysisResult;timings?:Record<string,number>};}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return undefined;throw e;}}
 async claimBatch(id:string,index:number,stage?:'low'){const f=this.batchPath(id,index,stage);await mkdir(path.dirname(f),{recursive:true});const claim=randomUUID();try{const file=await open(f,'wx',0o600);try{await file.writeFile(JSON.stringify({state:'started',claim,startedAt:new Date().toISOString()}));}finally{await file.close();}if(!stage)await this.saveProgress(id,d=>{unitProgress(d!,index,'running');return d!;});return claim;}catch(e){if((e as NodeJS.ErrnoException).code==='EEXIST')return null;throw e;}}
 async updateUnitProgress(id:string,index:number,update:import('../shared/analysisJobs').ScanUnitProgressUpdate){await this.saveProgress(id,d=>{if(!d)throw Error('Missing job progress');updateUnitProgress(d,index,update);return d;});}
 async finishBatch(id:string,index:number,claim:string,result:AnalysisResult,timings?:Record<string,number>,stage?:'low'){const old=await this.batchResult(id,index,stage);if(old?.state!=='started'||old.claim!==claim)throw Error('Unit claim changed');const f=this.batchPath(id,index,stage),tmp=f+'.'+randomUUID()+'.tmp';await writeFile(tmp,JSON.stringify({state:'completed',result,timings}),{mode:0o600});await rename(tmp,f);if(!stage)await this.saveProgress(id,d=>{unitProgress(d!,index,completedUnitState(result));return d!;});}
 private async execute(j:StoredJob,run:(job:AnalysisJob)=>Promise<Partial<AnalysisJob>>,hosted=false){try{j.state='running';j.timings={...j.timings,queueMs:Date.now()-Date.parse(j.createdAt),jobStartedAt:Date.now()};j.updatedAt=new Date().toISOString();await this.save(j);const done=await run(this.public(j));Object.assign(j,done,{timings:{...j.timings,...done.timings}});}catch(error){j.state=(error as {status?:number})?.status===409?'stale':'failed';j.error=j.state==='stale'?'stale':'analysis-failed';}finally{j.timings={...j.timings,jobDoneAt:Date.now()};j.updatedAt=new Date().toISOString();try{await this.save(j);}finally{if(hosted)this.hostedActive--;else this.active--;void this.drain();}}}
 private async drain(){while(this.active<2&&this.queue.length){const task=this.queue.shift()!,j=this.jobs.get(task.id)!;this.active++;void this.execute(j,task.run).catch(()=>{j.state='failed';j.error='analysis-failed';});}}
}
