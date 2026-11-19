import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createApp} from '../server/index';import {Store} from '../server/store';import {catalogPacks} from '../gamepacks/catalog';import {photoDefinition} from '../server/photoDefinitions';import {publicSceneTarget} from '../shared/restoration';import {TERRA_HIGH_IDENTITY,TERRA_QUICK_IDENTITY,buildTerraGameBody,decodeTerraGameObservation} from '../server/ai/terraGameReader';import {LEAN_TERRA_PROFILE,compactTerraKinds} from '../server/ai/terraCompact';import {commitAnalysisTask} from '../server/analysisTask';import {PrivatePins} from '../server/privatePin';
import type {HostedObservationReader} from '../server/ai/hostedReader';import type {ObservationRequest,PhotoDefinition} from '../shared/lightweightRecognition';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=';
class Reader implements HostedObservationReader{
 identity=TERRA_HIGH_IDENTITY;value=0;fails=false;calls=0;started=()=>{};gate:Promise<void>=Promise.resolve();
 async status(){return {kind:this.identity.kind,available:true,cloudSupported:true as const,identity:this.identity};}
 async readCatanScene():Promise<any>{throw Error('not Catan');}
 async read(request:ObservationRequest,d:PhotoDefinition,bytes:Buffer,mime:string,transforms:any[]=[]){this.calls++;this.started();await this.gate;if(this.fails)throw Error('offline failure');const body=buildTerraGameBody(request,d,bytes,mime,LEAN_TERRA_PROFILE,{},this.identity);assert.equal(body.max_output_tokens,32768);assert.equal(request.readingTarget?.mode,'public-scene');const kind=compactTerraKinds(request,d,LEAN_TERRA_PROFILE).find(k=>k.id==='dice')!,p=kind.properties.find(p=>p.id==='dieValue')!;
 const payload={v:3,items:[{k:kind.k,b:[100,100,200,200],f:'f',q:null,u:'s',a:[{p:p.p,v:String(this.value)}],x:kind.properties.filter(f=>f.p!==p.p).map(f=>f.p),ar:'window'}],...(request.spatial?{spatial:{version:'spatial-observation-v1',boardInstances:[],placements:[],relations:[],cellStates:[]}}:{})};const native={status:'completed',model:this.identity.model,output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(payload)}]}]};return {...decodeTerraGameObservation(native,request,d,transforms,LEAN_TERRA_PROFILE),timings:{readerMs:1,firstTextDeltaAt:1000+this.value,decodeStartedAt:2000+this.value,readerDoneAt:2100+this.value}};
 }
}
async function setup(quick?:Reader){const root=await mkdtemp(path.join(os.tmpdir(),'kb-intent-')),store=new Store(root),reader=new Reader(),app=await createApp({store,terraHighReader:reader,terraQuickReader:quick}),server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const base=`http://127.0.0.1:${(server.address()as any).port}/api`;
 const call=async(p:string,body?:any,method=body?'POST':'GET')=>{const r=await fetch(base+p,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined}),v=await r.json();return {status:r.status,...v};};const v=await call('/sessions',{gamePackId:'sagrada',recordingMode:'simple'}),p='/sessions/'+v.session.id,pack=catalogPacks.find(p=>p.id==='sagrada')!,d=photoDefinition(pack),target=publicSceneTarget(pack)!;const photo=await call(p+'/evidence',{scope:'public',dataUrl:image}),readerSelection={kind:reader.identity.kind,definitionSHA:d.definitionSHA,areaId:target.mode==='public-scene'?target.areaIds[0]:'',readingTarget:target},reading={reader:readerSelection,evidenceIds:[photo.createdEvidenceId]},body={reader:readerSelection,evidenceIds:reading.evidenceIds,expectedCaptureEpoch:photo.session.captureEpoch};
 const wait=async(id:string)=>{for(let n=0;n<200;n++){const j=(await call(p+'/analysis-jobs')).jobs.find((j:any)=>j.id===id);if(j&&!['queued','running'].includes(j.state))return j;await new Promise(r=>setTimeout(r,5));}throw Error('offline job wait');};return {root,store,reader,call,p,photo,reading,body,wait,close:async()=>{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(root,{recursive:true,force:true});}};
}
test('one saved intent survives notes/turn edits, applies result to current + one completion snapshot, reopens/resumes and dedups new request IDs',async()=>{
 const f=await setup();let release=()=>{};try{const saved=await f.call(f.p+'/commit',{reading:f.reading});assert.equal(saved.status,200);assert(saved.saveIntentId);const initialSnapshot=saved.session.snapshots.at(-1),start=new Promise<void>(r=>f.reader.started=r);f.reader.gate=new Promise<void>(r=>release=r);
 const input={...f.body,saveIntentId:saved.saveIntentId,requestId:'click-one'},j=(await f.call(f.p+'/analysis-jobs',input)).job;await start;assert.equal((await f.call(f.p,{notes:{public:'latest note'},answers:[{field:'turn',value:'visible manual turn'}]},'PATCH')).status,200);
 await f.call(f.p,{notes:{public:'latest note'}},'PATCH');const repeat=await f.call(f.p+'/commit',{reading:f.reading});assert.equal(repeat.saveIntentId,saved.saveIntentId);release();const job=await f.wait(j.id);assert.equal(job.state,'completed',JSON.stringify(job));assert.equal(f.reader.calls,1);
 let v=await f.call(f.p),a=v.session.assertions.find((a:any)=>a.observationReceipts?.length);assert(a);assert.equal(a.value.pieces[0].readout.values.dieValue,0);assert.equal(v.session.notes.public,'latest note');assert(v.session.assertions.some((a:any)=>a.field==='turn'&&a.value==='visible manual turn'));const completions=v.session.snapshots.filter((s:any)=>s.analysisJobId===j.id);assert.equal(completions.length,1);assert.equal(completions[0].notes.public,'latest note');assert.deepEqual(v.session.snapshots.find((s:any)=>s.id===initialSnapshot.id),initialSnapshot);
 const retry=await f.call(f.p+'/analysis-jobs',{...input,requestId:'second-click'});assert.equal(retry.job.id,j.id);assert.equal(f.reader.calls,1);const loaded=JSON.parse(await (await import('node:fs/promises')).readFile(path.join(f.root,'analysis-jobs/tasks',j.id+'.json'),'utf8'));const batches=await (await import('node:fs/promises')).readdir(path.join(f.root,'analysis-jobs/units',j.id));const results=await Promise.all(batches.filter(s=>s.endsWith('.json')).map(async s=>JSON.parse(await (await import('node:fs/promises')).readFile(path.join(f.root,'analysis-jobs/units',j.id,s),'utf8')).result));await commitAnalysisTask(f.store,new PrivatePins(f.root),loaded.task,job,results);assert.equal((await f.call(f.p)).session.snapshots.filter((s:any)=>s.analysisJobId===j.id).length,1);
 const resumed=await f.call(f.p+'/resume',{scope:'public'});assert.equal(resumed.status,200);assert.equal(resumed.session.assertions.find((x:any)=>x.field===a.field).value.pieces[0].readout.values.dieValue,0);assert.equal(resumed.session.notes.public,'latest note');
 const old=await f.call(f.p+'/resume',{scope:'public',snapshotId:initialSnapshot.id});assert.equal(old.status,200);assert(!old.session.assertions.some((a:any)=>a.analysisJobId===j.id));
 }finally{release();await f.close();}
});
test('new save intent or manual record changes retain stale protection and never create completion snapshots for outdated work',async()=>{
 for(const conflict of ['new-photo','manual-record','epoch']as const){const f=await setup();let release=()=>{};try{const saved=await f.call(f.p+'/commit',{reading:f.reading}),started=new Promise<void>(r=>f.reader.started=r);f.reader.gate=new Promise<void>(r=>release=r);const j=(await f.call(f.p+'/analysis-jobs',{...f.body,saveIntentId:saved.saveIntentId,requestId:'one'})).job;await started;
 if(conflict==='new-photo'){const e=await f.call(f.p+'/evidence',{scope:'public',dataUrl:image});await f.call(f.p+'/commit',{reading:{...f.reading,evidenceIds:[e.createdEvidenceId]}});}else if(conflict==='epoch')await f.call(f.p+'/resume',{scope:'public'});else {const current=await f.call(f.p);const field=current.pack.runtime.fieldBindings.find((b:any)=>b.editor==='component-catalog'&&b.scope==='public').key;assert.equal((await f.call(f.p,{answers:[{field,value:{version:'game-component-record-v1',pieces:[]}}]},'PATCH')).status,200);}
 release();assert.equal((await f.wait(j.id)).state,'stale');assert.equal(f.reader.calls,1);assert(!(await f.call(f.p)).session.snapshots.some((s:any)=>s.analysisJobId===j.id));
 }finally{release();await f.close();}}
});
test('completed scope snapshots and private intent metadata survive cloud CAS without mixing public and owner records',async()=>{
 const {BlobStore}=await import('../server/blobStore'),{MemoryObjects}=await import('../server/objects'),{snapshotForIntent,latestScopeSnapshot}=await import('../server/saveIntent'),{redactSession}=await import('../shared/privacy'),{resumeSnapshot}=await import('../server/runtimeResume');const f=await setup();try{
 const made=await f.call(f.p+'/commit',{reading:f.reading}),s=await f.store.getSession(made.session.id);assert(s);const pack=made.pack,owner=s.players[0].id,publicIntent=s.saveIntents![0],privateIntent={...structuredClone(publicIntent),id:'private-save',scopeKey:owner,reader:{...publicIntent.reader,areaId:'private'},evidenceIds:['private-photo']};s.saveIntents!.push(privateIntent);s.notes.public='PUBLIC';s.notes[owner]='PRIVATE';s.evidence.push({id:'private-photo',url:'/uploads/private.png',capturedAt:'now',captureEpoch:s.captureEpoch,scope:'player',ownerId:owner,kind:'photo',label:''});
 const a=snapshotForIntent(s,pack,publicIntent,'public-job'),b=snapshotForIntent(s,pack,privateIntent,'private-job');s.snapshots.push(a,b);assert.equal(latestScopeSnapshot(s,'public')!.id,a.id);assert.equal(latestScopeSnapshot(s,owner)!.id,b.id);assert.deepEqual(Object.keys(a.notes),['public']);assert.deepEqual(Object.keys(b.notes),[owner]);
 const objects=new MemoryObjects(),left=new BlobStore(objects),right=new BlobStore(objects);await left.saveSession(s);const reopened=(await right.getSession(s.id))!;assert.equal(reopened.saveIntents!.length,2);resumeSnapshot(reopened,pack,'public');assert.equal(reopened.notes.public,'PUBLIC');assert.equal(reopened.notes[owner],'PRIVATE');const visible=redactSession(reopened,pack,new Set([owner]),new Set());assert.deepEqual(visible.saveIntents!.map(i=>i.id),[publicIntent.id]);assert(!JSON.stringify(visible).includes('private-photo'));assert.equal(visible.snapshots.filter(s=>s.analysisJobId==='public-job').length,1);const legacy={...structuredClone(b),id:'legacy-owner'};delete legacy.savedScope;reopened.snapshots.push(legacy);resumeSnapshot(reopened,pack,'owner',owner,'legacy-owner');assert.equal(reopened.notes[owner],'PRIVATE');assert.equal(reopened.notes.public,'PUBLIC');
 }finally{await f.close();}
});

for(const scenario of ['edit','late-edit','fallback','high-first','both-fail'] as const){
 test('paired Save preserves independent raw responses and authoritative resume: '+scenario,async()=>{
  const quick=new Reader();quick.identity=TERRA_QUICK_IDENTITY;quick.value=2;
  const f=await setup(quick);f.reader.value=5;
  let lateAnswer:any;
  let releaseQuick=()=>{},releaseHigh=()=>{};
  const started=Promise.all([new Promise<void>(r=>quick.started=r),new Promise<void>(r=>f.reader.started=r)]);
  quick.gate=new Promise(r=>releaseQuick=r);f.reader.gate=new Promise(r=>releaseHigh=r);
  try{
   const reading={...f.reading,stages:'terra-low-high-v1'},saved=await f.call(f.p+'/commit',{reading});
   const input={...f.body,saveIntentId:saved.saveIntentId,requestId:'paired-save'};
   const {job}=await f.call(f.p+'/analysis-jobs',input);assert(job);await started;
   assert.equal(quick.calls,1);assert.equal(f.reader.calls,1);
   const field=(view:any)=>view.session.assertions.find((a:any)=>a.status==='accepted'&&a.value?.pieces?.some((p:any)=>p.readout?.values?.dieValue!=null));
   const waitUntil=async<T>(fn:()=>Promise<T|undefined>)=>{for(let i=0;i<180;i++){const v=await fn();if(v)return v;await new Promise(r=>setTimeout(r,10));}throw Error('stage deadline '+scenario);};
   if(scenario==='both-fail'){quick.fails=true;f.reader.fails=true;}
   if(scenario==='high-first'){
    releaseHigh();const high=await f.wait(job.id);assert.equal(high.photoStage,'high');
    assert.equal(field(await f.call(f.p)).value.pieces[0].readout.values.dieValue,5);releaseQuick();
   }else{
    releaseQuick();
    if(scenario!=='both-fail'){
     const temporary=await waitUntil(async()=>{const v=await f.call(f.p);return v.session.saveIntents?.[0]?.staged?.provisional?v:undefined;});
     const a=field(temporary);assert.equal(a.value.pieces[0].readout.values.dieValue,2);
     assert.deepEqual(temporary.session.snapshots,saved.session.snapshots);
     if(scenario==='edit'){
      const copy=structuredClone(a.value);
      copy.pieces[0].readout.values.dieValue=6;copy.pieces[0].readout.sources.dieValue='user';
      const changed=await f.call(f.p,{answers:[{field:a.field,value:copy}]},'PATCH');assert.equal(changed.status,200,JSON.stringify(changed).slice(0,300));
      assert.equal((await f.call(f.p+'/commit',{reading})).session.snapshots.length,saved.session.snapshots.length);
     }else if(scenario==='late-edit'){
      assert.equal((await f.call(f.p+'/commit',{allowIncomplete:true})).session.snapshots.length,saved.session.snapshots.length);
      const copy=structuredClone(a.value);
      copy.pieces[0].readout.values.dieValue=6;copy.pieces[0].readout.sources.dieValue='user';
      lateAnswer={field:a.field,value:copy,provisionalJobId:job.id};
     }else f.reader.fails=true;
    }
    releaseHigh();
   }
   const terminal=await f.wait(job.id);
   assert.equal(terminal.state,scenario==='both-fail'?'failed':'completed');
   assert.equal(terminal.timings.requestPrepareMs,job.timings.prepareMs);
   assert.ok(terminal.timings.scanPrepareMs>=0);
   assert.ok(terminal.timings.finalCommitStartedAt<=terminal.timings.finalAt);
   if(terminal.timings.provisionalAt!==undefined)assert.ok(terminal.timings.provisionalCommitStartedAt<=terminal.timings.provisionalAt);

   if(scenario!=='both-fail'){
    assert.equal(terminal.photoStage,scenario==='fallback'?'low':'high');
    const v=await f.call(f.p),i=v.session.saveIntents.find((x:any)=>x.id===saved.saveIntentId);
    const finish=v.session.snapshots.find((x:any)=>x.id===i.completionSnapshotId);
    assert.equal(v.session.snapshots.filter((x:any)=>x.analysisJobId===job.id).length,1);
    const val=scenario==='edit'?6:scenario==='fallback'?2:5;
    assert.equal(field(v).value.pieces[0].readout.values.dieValue,val);
    assert.equal(field({session:finish}).value.pieces[0].readout.values.dieValue,val);
   }
   if(scenario==='late-edit'){
    const before=await f.call(f.p),response=await f.call(f.p,{answers:[lateAnswer]},'PATCH');
    assert.equal(response.status,200,JSON.stringify(response).slice(0,300));
    const after=await f.call(f.p);
    assert.deepEqual(after.session.snapshots.slice(0,-1),before.session.snapshots);
    assert.equal(field(after).value.pieces[0].readout.values.dieValue,6);
    assert.equal(field({session:after.session.snapshots.at(-1)}).value.pieces[0].readout.values.dieValue,6);
    const resumed=await f.call(f.p+'/resume',{scope:'public'});
    assert.equal(field(resumed).value.pieces[0].readout.values.dieValue,6);
   }
   const history=await waitUntil(async()=>{const h=await f.call(f.p+'/analysis-jobs/'+job.id+'/stages');return h.units?.[0]?.low?.state!=='started'&&h.units?.[0]?.low&&h.units?.[0]?.high?h.units[0]:undefined;});
   for(const [stage,value] of [['low',2],['high',5]] as const){
    if((stage==='high'&&scenario==='fallback')||scenario==='both-fail'){assert.equal(history[stage].state,'failed');continue;}
    const receipt=history[stage].receipts[0];assert.equal(receipt.reader.reasoningEffort,stage);
    assert.equal(history[stage].timings.firstTextDeltaAt,1000+value);
    assert.equal(history[stage].timings.decodeStartedAt,2000+value);
    assert.equal(history[stage].timings.readerDoneAt,2100+value);
    assert.equal(receipt.result.observations[0].properties.dieValue.value,value);assert(receipt.hostedWire);
   }
   if(scenario!=='late-edit')assert.equal((await f.call(f.p+'/analysis-jobs',input)).job.id,job.id);
   assert.deepEqual([quick.calls,f.reader.calls],[1,1]);
  }finally{releaseQuick();releaseHigh();await f.close();}
 });
}
