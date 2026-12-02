import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {catalogPacks} from '../gamepacks/catalog';import {photoDefinition} from '../server/photoDefinitions';import {createApp} from './fixtures/drawingTestApp';import {Store} from '../server/store';import {GeminiGameReader,decodeGeminiGameObservation} from '../server/ai/geminiGameReader';
import {ScanUploadBatches} from '../server/scanUploadBatch';import {AnalysisJobs} from '../server/analysisJobs';import {SCAN_PHOTO_LIMIT} from '../shared/saveIntent';import {SCAN_LIMIT} from '../src/scanQuality';
const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=','base64');
const item=(i:number)=>({clientPhotoId:'p'+i,scope:'public',contentType:'image/png'});
class Reader extends GeminiGameReader{
 calls=0;
 async status(){return {kind:'gemini-game-observation-v1' as const,available:true,cloudSupported:true as const,identity:this.identity};}
 async read(request:any,definition:any,_image:Buffer,_mime:string,transforms:any[]=[]){
  this.calls++;const items=[{kind:'dice',box_1000:[200,200,300,300],quantity:1,face:'front',attributes:[{id:'dieValue',valueJson:'6',unknownReason:null}]}];
  const raw=decodeGeminiGameObservation({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({items})}]}}]},request,definition,undefined,transforms);
  return {raw,hostedWire:{id:'gemini-game-wire-v1' as const,items,deferred:[]},timings:{readerMs:1}};
 }
}

test('one hosted save takes ten photos on client and server; the eleventh is refused',()=>{
 assert.equal(SCAN_PHOTO_LIMIT,10);assert.equal(SCAN_LIMIT,SCAN_PHOTO_LIMIT);
});

test('upload batch manifest accepts ten photos per call and per run, refuses eleven',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'kb-photo-limit-batch-'));try{const batches=new ScanUploadBatches(root);
  assert.equal((await batches.mint('s','epoch','ten',Array.from({length:10},(_,i)=>item(i)))).items.length,10);
  await assert.rejects(()=>batches.mint('s','epoch','eleven',Array.from({length:11},(_,i)=>item(i))),/10장/);
  assert.equal((await batches.mint('s','epoch','run',Array.from({length:6},(_,i)=>item(i)))).items.length,6);
  assert.equal((await batches.mint('s','epoch','run',Array.from({length:4},(_,i)=>item(6+i)))).items.length,10,'a later call in the same run may fill up to ten');
  await assert.rejects(()=>batches.mint('s','epoch','run',[item(10)]),/10장/);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('analysis job unit index accepts 0..9 and refuses 10',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'kb-photo-limit-units-'));try{const jobs=new AnalysisJobs(root),id='0123abcd';
  assert.equal(await jobs.batchResult(id,9),undefined);await assert.rejects(()=>jobs.batchResult(id,10),/Invalid unit/);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('HTTP: ten photos upload, register, save and read as one job with ten units; eleven are refused at upload, save and job',{timeout:120_000},async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'kb-photo-limit-http-')),reader=new Reader(),store=new Store(root),app=await createApp({store,geminiReader:reader}),server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 const base=`http://127.0.0.1:${(server.address() as any).port}/api`;let revision:string|undefined;
 const send=async(route:string,body?:any,method=body?'POST':'GET')=>{const r=await fetch(base+route,{method,headers:{'Content-Type':'application/json',...(revision?{'X-KeepBoard-Revision':revision}:{})},body:body?JSON.stringify(body):undefined});const v=await r.json();if(v.session?.storageRevision)revision=v.session.storageRevision;return {status:r.status,body:v};};
 const call=async(route:string,body?:any,method?:string)=>{const r=await send(route,body,method);assert(r.status<300,route+': '+r.status+' '+JSON.stringify(r.body));return r.body;};
 try{
  const view=await call('/sessions',{gamePackId:'sagrada'}),route='/sessions/'+view.session.id,epoch=view.session.captureEpoch;
  const pack=catalogPacks.find(p=>p.id==='sagrada')!,definition=photoDefinition(pack),selection={kind:'gemini-game-observation-v1',definitionSHA:definition.definitionSHA,areaId:'window'};
  const eleven=Array.from({length:11},(_,i)=>item(i));
  const refusedUpload=await send(route+'/upload-batch',{runId:'too-many',expectedCaptureEpoch:epoch,items:eleven});assert.equal(refusedUpload.status,400);assert.match(refusedUpload.body.error??JSON.stringify(refusedUpload.body),/10장/);
  const ten=eleven.slice(0,10),manifest=await call(route+'/upload-batch',{runId:'run',expectedCaptureEpoch:epoch,items:ten});assert.equal(manifest.items.length,10);
  for(const [i,p] of ten.entries())await call(route+'/upload-batch/run/files/'+p.clientPhotoId,{dataUrl:'data:image/png;base64,'+Buffer.concat([bytes,Buffer.from('photo'+i)]).toString('base64')});
  const registered=await call(route+'/evidence-batch',{runId:'run',expectedCaptureEpoch:epoch,clientPhotoIds:ten.map(p=>p.clientPhotoId)}),ids:string[]=registered.createdEvidenceIds;assert.equal(ids.length,10);
  const extra=await call(route+'/evidence',{dataUrl:'data:image/png;base64,'+Buffer.concat([bytes,Buffer.from('eleventh')]).toString('base64'),scope:'public'});
  const refusedSave=await send(route+'/commit',{allowIncomplete:true,reading:{reader:selection,evidenceIds:[...ids,extra.createdEvidenceId]}});assert.equal(refusedSave.status,400,'eleven photos cannot form one save intent');assert.match(JSON.stringify(refusedSave.body),/저장할 판독 대상과 사진을 확인하세요/);
  const saved=await call(route+'/commit',{allowIncomplete:true,reading:{reader:selection,evidenceIds:ids}});assert(saved.saveIntentId);
  const job=(body:any)=>({requestId:saved.saveIntentId,saveIntentId:saved.saveIntentId,reader:selection,scope:'public',sameStaticState:true,expectedCaptureEpoch:epoch,...body});
  const refusedJob=await send(route+'/analysis-jobs',job({evidenceIds:[...ids,extra.createdEvidenceId]}));assert.equal(refusedJob.status,400);assert.match(JSON.stringify(refusedJob.body),/사진 읽기 작업과 원본을 확인하세요/);
  const started=(await call(route+'/analysis-jobs',job({evidenceIds:ids}))).job;let state:any;
  for(let i=0;i<300;i++){state=(await call(route+'/analysis-jobs')).jobs.find((j:any)=>j.id===started.id);if(!['queued','running'].includes(state.state))break;await new Promise(r=>setTimeout(r,10));}
  assert.equal(state.state,'completed');assert.equal(reader.calls,10,'every photo is one unit of the same job');
  const progress=await call(route+'/analysis-jobs/'+started.id+'/progress');assert.equal(progress.total,10);
  assert.equal((await call(route+'/analysis-jobs')).jobs.length,1,'one save, one job');
 }finally{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(root,{recursive:true,force:true});}
});
