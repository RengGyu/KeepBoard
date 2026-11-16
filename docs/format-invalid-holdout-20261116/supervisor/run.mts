/** Authorized 2026-11-16: free decoder replay gate, default high holdout6; no automatic retry. No reference/answer key imported. */
/** Supervisor executes only. No reference/answer-key is imported into this runner. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import sharp from 'sharp';
import {sha,digest,quadrants,RequestGate,literalCounts} from '../../remaining-validation-20261112/sol2/support.mts';
const here=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(here,'../../..');
const json=async(p:string)=>JSON.parse(await fs.readFile(p,'utf8'));
const save=async(p:string,v:unknown)=>fs.writeFile(p,JSON.stringify(v,null,2)+'\n',{mode:0o600});
const option=(name:string,fallback?:string)=>{const i=process.argv.indexOf(name);return i<0?fallback:process.argv[i+1];};
const mode=process.argv[2],phase=option('--phase','holdout')!;assert.equal(phase,'holdout');const planDir=path.resolve(option('--plan',path.join(here,'prepared-'+phase))!),privateRoot='/Users/jeonggyuju/KeepBoard-private/format-invalid-holdout-20261116';
assert(['prepare','mock','execute'].includes(mode),'prepare | mock | execute');
assert(!path.relative(phase==='holdout'?privateRoot:here,planDir).startsWith('..'),'plan must remain in owned artifact directory or private holdout root');
const work=mode==='prepare'?planDir:path.resolve(option('--data-dir')??'');
assert(mode==='prepare'||option('--data-dir'),'fresh --data-dir required');
assert(mode==='prepare'||work.startsWith('/private/tmp/')||work.startsWith('/tmp/'),'private temporary Store required');
if(mode==='prepare')await fs.mkdir(planDir,{recursive:true,mode:0o700});
else await fs.mkdir(work,{mode:0o700}); // exclusive directory: never resume/reissue a paid batch
process.env.KEEPBOARD_DATA_DIR=path.join(work,'store');
process.chdir(work);
// Importing product code occurs only after storage isolation. No real .env/settings read.
const originalFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=async()=>{throw Error('Unexpected network: use the bounded explicit transport');};
const load=async(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const [{catalogPacks},{effectiveRecognitionPack},{photoDefinition},{publicSceneTarget},{prepareScanObservation,observationObjects},terra,{LEAN_TERRA_PROFILE,compactTerraKinds},geometry,pricing]=await Promise.all([
 'gamepacks/catalog.ts','shared/recognition.ts','server/photoDefinitions.ts','shared/restoration.ts','server/scanObservation.ts','server/ai/terraGameReader.ts','server/ai/terraCompact.ts','shared/photoGeometry.ts','docs/accuracy-improvement-20261106/implementation/pricing.mts'].map(load));
const identity:any={...terra.TERRA_HIGH_IDENTITY,automaticRetries:0};assert.equal(identity.model,'gpt-6.1-terra');assert.equal(identity.reasoningEffort,'high');
if(mode==='execute'){const credentialCheck=await json(path.join(here,'credential-check-'+phase+'.json'));assert.equal(credentialCheck.httpStatus,200);assert.equal(credentialCheck.authenticated,true);const ref=await fs.readFile('/private/tmp/kb-format-invalid-credential-reference','utf8');assert(ref&&path.isAbsolute(ref));process.env.KEEPBOARD_OPENAI_API_KEY_FILE=ref.trim();}
assert.equal(identity.adapterVersion,LEAN_TERRA_PROFILE);assert.equal(identity.timeoutMs,285000);assert.equal(identity.maxOutputTokens,32768);
const inputs=await json(phase==='holdout'?path.join(privateRoot,'reader-inputs.json'):path.join(here,'smoke-inputs.json'));
const originalInputs=inputs.photos.map((p:any)=>({...p,path:path.isAbsolute(p.path)?p.path:path.join(repo,p.path)}));
const count=6;assert.equal(originalInputs.length,count);
const players=[{id:'red',name:'시험 빨강',color:'#cf6656'},{id:'blue',name:'시험 파랑',color:'#5c83a8'},{id:'white',name:'시험 흰색',color:'#d1c7b7'}];
const keyless=new terra.LunaGameReader({identity,key:async()=>{throw Error('No credential access in preparation');},automaticRetries:0});
const inputBytes=new Map<string,Buffer>(),packs=new Map<string,any>(),defs=new Map<string,any>();
let jobs:any[]=[],units:any[]=[];
const wireBody=(request:any,definition:any,bytes:Buffer,mime:string)=>({...terra.buildTerraGameBody(request,definition,bytes,mime,LEAN_TERRA_PROFILE,{},identity),stream:true});
// Hash the product dependency closure, not research/GT files or arbitrary runtime data.
async function sourcePins(){
 const seen=new Set<string>();
 async function visit(rel:string){
  if(seen.has(rel))return;seen.add(rel);const source=await fs.readFile(path.join(repo,rel),'utf8');
  if(!/\.[cm]?tsx?$/.test(rel))return;
  for(const match of source.matchAll(/(?:from\s*|import\s*\(|import\s*)['"](\.[^'"]+)['"]/g)){
   const stem=path.resolve(repo,path.dirname(rel),match[1]);
   for(const f of [stem,stem+'.ts',stem+'.tsx',stem+'.json',path.join(stem,'index.ts')]){
    try{if(!(await fs.stat(f)).isFile())continue;const r=path.relative(repo,f);assert(!r.startsWith('..'));await visit(r);break;}catch(e:any){if(e.code!=='ENOENT'&&e.code!=='ENOTDIR')throw e;}
   }
  }
 }
 for(const f of ['server/index.ts','server/scanExecution.ts','server/ai/terraGameReader.ts','shared/restoration.ts','package.json','package-lock.json',
  'docs/accuracy-improvement-20261106/implementation/pricing.mts',path.relative(repo,fileURLToPath(import.meta.url)),'docs/remaining-validation-20261112/sol2/support.mts'])await visit(f);
 return Promise.all([...seen].sort().map(async p=>({path:p,sha256:sha(await fs.readFile(path.join(repo,p)))})));
}
for(const input of originalInputs){
 const bytes=await fs.readFile(input.path);assert.equal(sha(bytes),input.sourceSHA,'original photo drift');
 const m=await sharp(bytes).metadata();assert.equal(m.width,input.width);assert.equal(m.height,input.height);
 const pack=effectiveRecognitionPack(catalogPacks.find((p:any)=>p.id===input.gameId));input.packId=pack.id;input.packVersion=pack.version;
 const definition=photoDefinition(pack),target=publicSceneTarget(pack);assert.equal(target?.mode,'public-scene');
 assert(target.areaIds.every((id:string)=>definition.areas.some((a:any)=>a.id===id&&a.partition!=='owner_private')));
 packs.set(input.id,pack);defs.set(input.id,definition);inputBytes.set(input.id,bytes);
 jobs.push({...input,kind:'whole',id:input.id,unitIds:[input.id],readingTarget:target,selection:{kind:identity.kind,definitionSHA:definition.definitionSHA,areaId:target.areaIds[0],readingTarget:target,stateTemplate:'observation-first'},
  definitionSHA:definition.definitionSHA,packSHA:digest(pack),sourceDefinitionSHA:pack.runtime.source.sha256,coverage:pack.restorationProfile?.stateTemplate?.coverage??'none',edition:pack.edition??pack.runtime.source.edition??null});
}
assert.equal(jobs.length,count);
for(const job of jobs){
 const source={id:job.id+'-source',kind:'photo',scope:'public',captureEpoch:'prepare',url:job.path,width:job.width,height:job.height};
 const evidence:any[]=[],byId=new Map<string,{data:Buffer;mimeType:string}>();byId.set(source.id,{data:inputBytes.get(job.id)!,mimeType:job.mimeType});
 if(job.kind==='whole'){evidence.push(source);byId.set(source.id,{data:inputBytes.get(job.id)!,mimeType:job.mimeType});}
 const baseId=job.id,scan=await prepareScanObservation({session:{players,captureEpoch:'prepare',assertions:[],evidence:[source,...evidence.filter(e=>e.id!==source.id)]},pack:packs.get(baseId),evidence,selection:job.selection,taskId:'prepare-'+job.id,reader:keyless,cloud:false,readImage:async(e:any)=>{const b=byId.get(e.id);assert(b);return b;}});
 for(const [index,u]of scan.units.entries()){
  const pin=u.hosted,unitId=job.unitIds[index],bytes=inputBytes.get(job.id)!,mime=job.mimeType,wire=wireBody(pin.request,pin.definition,bytes,mime),image=pin.request.images[0];
  const q=undefined;
  units.push({id:unitId,jobId:job.id,path:evidence[index].url,inputSHA:sha(bytes),sourceSHA:job.sourceSHA,mimeType:mime,width:image.width,height:image.height,
   ...(q?{pixels:q.pixels,sourceRegion:q.sourceRegion}:{}),bodySHA:digest(wire),promptSHA:digest(wire.input[0].content[0]),schemaSHA:digest(wire.text),
   request:pin.request,transforms:pin.transforms,spatial:!!pin.request.spatial,estimate:{estimatedUSD:0,reason:'not estimated; authorized fixed call count only'}});
 }
}
assert.equal(units.length,count);assert.equal(new Set(units.map(u=>u.bodySHA)).size,count);
const pins=await sourcePins(),planningUSD=units.reduce((n,u)=>n+u.estimate.estimatedUSD,0);assert(Number.isFinite(planningUSD),'planning estimate finite');
const campaignEvidence:any[]=[{path:'/Users/jeonggyuju/KeepBoard-private/schema-reread-unknowns-20261116/live-smoke/ledger.json',historicalPaidCalls:1,readOnly:true}];
const plan={version:'format-invalid-holdout-20261116-v1',identity,players,spatialEnvironment:process.env.KEEPBOARD_SPATIAL_READING??null,selectionMode:'explicit observation-first selected; existing defaults unchanged; no GT in request',
 authorization:{kind:'user approved 2026-11-16 after free decoder acceptance, holdout6 once; prior smoke1 separate historical attempt',providerCap:6,phaseCap:count,phase,retries:0,budgetUSD:null,oldCampaignReadOnly:true},planningUSD,actualBilledUSD:null,
 campaignEvidence,sourcePins:pins,sourceSHA:digest(pins),jobs,units};
if(mode==='prepare'){
 await save(path.join(planDir,'plan.json'),plan);await save(path.join(phase==='holdout'?privateRoot:here,phase+'-manifest.json'),{version:1,originals:originalInputs,jobs:jobs.map(({selection,...j})=>j),crops:units.filter(u=>u.sourceRegion).map(({id,pixels,sourceRegion,inputSHA,path,width,height})=>({id,pixels,sourceRegion,inputSHA,path,width,height})),originalsUnchanged:true});
 console.log(JSON.stringify({preparedJobs:count,providerRequests:count,planningUSD,providerCalls:0,keyReads:0,sourceSHA:plan.sourceSHA,planSHA:sha(await fs.readFile(path.join(planDir,'plan.json'))),missingPriorLedgers:campaignEvidence.filter(p=>!p.available).length}));process.exit(0);
}
assert.equal(digest(await json(path.join(planDir,'plan.json'))),digest(plan),'stale preflight: prepare/freeze again before execution');
await save(path.join(work,'plan.json'),plan);
if(mode==='execute'&&phase==='holdout'){const free=await json(path.join(here,'free-gate.json'));assert.equal(free.passed,true,'free decoder regression gate must pass');const grade=await json(path.join(here,'grading-freeze.json'));for(const p of grade.pins){const target=path.isAbsolute(p.path)?p.path:path.join(repo,p.path);assert.equal(sha(await fs.readFile(target)),p.sha256,'grading drift');}const {execFileSync}=await import('node:child_process');assert.equal(execFileSync('git',['cat-file','-t',grade.commit],{cwd:repo,encoding:'utf8'}).trim(),'commit');for(const p of grade.pins.filter((p:any)=>!path.isAbsolute(p.path)))assert.equal(sha(execFileSync('git',['show',grade.commit+':'+p.path],{cwd:repo})),p.sha256,'grading script not committed');}
if(mode==='execute'){const paidClaim=await fs.open(path.join(privateRoot,'paid-'+phase+'.claim'),'wx',0o600);await paidClaim.writeFile(JSON.stringify({at:new Date().toISOString(),planSHA:digest(plan),cap:6,phaseCap:count,retry:0}));await paidClaim.close();}
const claim=await fs.open(path.join(work,'execute.claim'),'wx',0o600);await claim.writeFile(JSON.stringify({mode,planSHA:digest(plan),at:new Date().toISOString()}));await claim.close();
const gate=new RequestGate(units.map(u=>u.id),6),pending=new Map<string,any>(),captures:Promise<void>[]=[],events:any[]=[],rows:any[]=[];
let active=0,peak=0;
const ledger=async()=>save(path.join(work,'ledger.json'),{run:'format-invalid-holdout-20261116',mode,phase,cap:6,phaseCap:count,budgetUSD:null,reservedUSD:[...gate.issued].reduce((n,id)=>n+units.find(u=>u.id===id).estimate.estimatedUSD,0),issued:gate.issued.size,retries:0,halted:gate.halted,peak,attempts:events});
// Exclusive run + append-only event file; the summary can be rewritten, old campaign files cannot.
const event=async(v:any)=>{events.push(v);await fs.appendFile(path.join(work,'attempt-events.jsonl'),JSON.stringify(v)+'\n',{mode:0o600});await ledger();};
const redactError=(e:unknown)=>e instanceof Error?e.message.replace(/Bearer\s+\S+/gi,'Bearer [REDACTED]').replace(/sk-[\w.-]+/g,'[REDACTED]'):'unavailable';
const providerFetch:typeof fetch=async(url,init)=>{
 assert.equal(String(url),'https://api.openai.com/v1/responses');assert.equal(init?.method,'POST');
 const wire=String(init?.body),u=units.find(u=>u.bodySHA===sha(wire));assert(u,'unfrozen provider request');assert.equal(sha(await fs.readFile(u.path)),u.inputSHA);
 if(digest(await sourcePins())!==digest(pins)){gate.halted='source drift before dispatch';throw Error(gate.halted);}
 if(mode==='execute'){
  const authorization=new Headers(init?.headers).get('Authorization');assert(authorization,'missing authorized credential');
  let httpStatus:number|null=null;try{const check=await originalFetch('https://api.openai.com/v1/models',{headers:{Authorization:authorization},signal:AbortSignal.timeout(20000)});httpStatus=check.status;await check.body?.cancel();}catch{}
  await event({event:'preflight-auth',id:u.id,at:new Date().toISOString(),httpStatus,authenticated:httpStatus===200,photoCalls:gate.issued.size,retries:0});
  if(httpStatus!==200){gate.halted='credential validation failed; no photo dispatch or retry';await fs.mkdir(path.join(privateRoot,'paid-claims'),{recursive:true,mode:0o700});await fs.writeFile(path.join(privateRoot,'paid-claims','HALTED'),gate.halted,{mode:0o600});throw Error(gate.halted);}
 }
 if(mode==='execute'){const claimDir=path.join(privateRoot,'paid-claims');await fs.mkdir(claimDir,{recursive:true,mode:0o700});const allowed=['holdout-1','holdout-2','holdout-3','holdout-4','holdout-5','holdout-6'];assert(allowed.includes(u.id));assert(!(await fs.readdir(claimDir)).includes('HALTED'));const issued=await fs.readdir(claimDir);assert(issued.filter(n=>n.endsWith('.claim')).length<6,'new6 attempt cap');const prior=await json('/Users/jeonggyuju/KeepBoard-private/schema-reread-unknowns-20261116/live-smoke/ledger.json');assert.equal(prior.issued,1,'historical smoke ledger drift');assert(1+issued.filter(n=>n.endsWith('.claim')).length<7,'approved cumulative7 cap');const ticket=await fs.open(path.join(claimDir,u.id+'.claim'),'wx',0o600);await ticket.writeFile(JSON.stringify({at:new Date().toISOString(),id:u.id,phase,bodySHA:u.bodySHA,inputSHA:u.inputSHA}));await ticket.close();}
 gate.claim(u.id);active++;peak=Math.max(peak,active);const t=performance.now(),entry:any={event:'issued',id:u.id,at:new Date().toISOString(),bodySHA:u.bodySHA,inputSHA:u.inputSHA,sourceSHA:u.sourceSHA,reservedUSD:u.estimate.estimatedUSD};await event(entry);
 const slot=pending.get(u.id);assert(slot);
 try{
  let response:Response;
  if(mode==='mock'){
   await new Promise(r=>setTimeout(r,15));
   const kinds=compactTerraKinds(slot.request,slot.definition,LEAN_TERRA_PROFILE),t=slot.request.stateTemplate?.template,type=t?.boardTypes?.[0],local=type?.slots.find((s:any)=>kinds.some((k:any)=>s.allowedComponentIds.includes(k.id))),k=(local?kinds.find((k:any)=>local.allowedComponentIds.includes(k.id)):kinds[0]);
   const sharedRows=t?.slots.map((s:any)=>({...(type?{instanceId:null}:{}),slotId:s.id,state:'unknown',observationRefs:[],reason:'unreadable'}))??[];
   let filling:any=t?{version:type?'state-template-filling-v2':'state-template-filling-v1',templateSHA:t.templateSHA,...(type?{instances:[{instanceId:'board-A',typeId:type.id,imageIndex:0,box_1000:{ymin:80,xmin:80,ymax:900,xmax:900},literalObservationRef:null}]}:{}),slots:[...sharedRows,...(type?type.slots.map((s:any)=>({instanceId:'board-A',slotId:s.id,state:local&&s.id===local.id?'occupied':'unknown',observationRefs:local&&s.id===local.id?['item-1']:[],reason:local&&s.id===local.id?null:'unreadable'})):[])],...(t.addressingVersion&&t.boardTypes?.some((b:any)=>b.addressing?.kind==='relative-map')?{relativePlacements:type?.addressing?.kind==='relative-map'&&local?[{instanceId:'board-A',observationRef:'item-1',anchorObservationRef:null,x:0,y:0,occupiedCells:[{x:0,y:0}],rotationDegrees:null}]:[]}: {})}:undefined;
   if(t&&slot.request.stateTemplate?.observationFirst)filling={version:'state-template-filling-v3',templateSHA:t.templateSHA,instances:[],slots:[],relativePlacements:[],structures:k?[{id:'observed-A',kind:'row',imageIndex:0,box_1000:{ymin:80,xmin:80,ymax:900,xmax:900},memberRefs:['item-1'],order:'observed',grid:null,instanceId:null,labelSlotId:null}]:[]};
   const payload={v:3,...(filling?{stateTemplate:filling}:{}),items:k?[{k:k.k,b:[100,100,300,300],f:'u',q:1,u:'s',a:[],x:k.properties.map((p:any)=>p.p),ar:null}]:[],...(slot.request.spatial?{spatial:{version:'spatial-observation-v1',boardInstances:[],placements:[],relations:[],cellStates:[]}}:{})};
   response=new Response(JSON.stringify({status:'completed',model:identity.model,output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(payload)}]}],usage:{input_tokens:1,output_tokens:1,total_tokens:2}}),{headers:{'Content-Type':'application/json'}});
  }else response=await originalFetch(url,init);
  gate.response(response.status);if(!response.ok){gate.halted='HTTP '+response.status;if(mode==='execute')await fs.writeFile(path.join(privateRoot,'paid-claims','HALTED'),gate.halted,{mode:0o600});}
  const capture=(async()=>{
   let native:any=null;try{
    if(!response.ok){const errorBody=await response.clone().text();await fs.writeFile(path.join(work,u.id+'.error.txt'),errorBody,{mode:0o600});await save(path.join(work,u.id+'.transport-status.json'),{httpStatus:response.status,bodyRetained:true,errorSHA:sha(errorBody)});return;}
    const text=await response.clone().text();await fs.writeFile(path.join(work,u.id+'.transport.txt'),text,{mode:0o600});
    native=response.headers.get('content-type')?.includes('text/event-stream')?await terra.readResponseStream((async function*(){yield Buffer.from(text);})(),identity.model):JSON.parse(text);
    await save(path.join(work,u.id+'.native.json'),native);slot.native=native;slot.nativeSHA=digest(native);
   }catch{slot.captureError='native transport/envelope unavailable';}
   finally{slot.providerMs=performance.now()-t;slot.httpStatus=response.status;active--;await event({event:'settled',id:u.id,at:new Date().toISOString(),httpStatus:response.status,nativeStatus:native?.status??null,usage:native?.usage??null,estimatedUSD:(phase==='smoke'?null:pricing.usageCost(identity.model,native?.usage)),actualBilledUSD:null,providerMs:slot.providerMs});}
  })();captures.push(capture);slot.capture=capture;return response;
 }catch(e){active--;if(mode==='execute'){gate.halted??='transport failure; no retry';await fs.writeFile(path.join(privateRoot,'paid-claims','HALTED'),gate.halted,{mode:0o600});}await event({event:'transport-failure',id:u.id,at:new Date().toISOString(),providerMs:performance.now()-t,error:redactError(e),actualBilledUSD:null});throw Error('Provider transport unavailable; no retry');}
};
class Reader extends terra.LunaGameReader{
 async read(request:any,definition:any,bytes:Buffer,mime:string,transforms:any[]=[],onRows?:any){
  const wire=wireBody(request,definition,bytes,mime),unit=units.find(u=>u.bodySHA===digest(wire));
  if(!unit){gate.halted='current body differs from preflight';throw Error(gate.halted);}assert.equal(sha(bytes),unit.inputSHA);
  assert.equal(!!request.spatial,unit.spatial);assert.deepEqual(request.readingTarget,units.find(u=>u.id===unit.id).request.readingTarget);
  // Runtime-generated ids differ; affine geometry and source/input identities must not.
  assert.deepEqual(transforms.map(({transformId,...t}:any)=>t),unit.transforms.map(({transformId,...t}:any)=>t));
  const slot:any={request,definition,transforms};pending.set(unit.id,slot);await save(path.join(work,unit.id+'.request.json'),{request,definition,transforms,identity,requestSHA:digest(request),transformsSHA:digest(transforms),bodySHA:unit.bodySHA,inputSHA:unit.inputSHA,sourceSHA:unit.sourceSHA});
  // Exact request body is private, and contains image bytes. No auth header is retained.
  await fs.writeFile(path.join(work,unit.id+'.body.json'),JSON.stringify(wire),{mode:0o600});
  const result=await super.read(request,definition,bytes,mime,transforms,onRows);slot.decoded=true;await save(path.join(work,unit.id+'.decoded.json'),result);return result;
 }
}
const reader=new Reader({identity,automaticRetries:0,fetch:providerFetch,...(mode==='mock'?{key:async()=>'synthetic-mock-token'}:{})});
if(mode==='execute')assert(process.env.KEEPBOARD_OPENAI_API_KEY_FILE,'opaque KEEPBOARD_OPENAI_API_KEY_FILE reference required; existing runtime parser reads only during invoke');
const [{Store},{createApp}]=await Promise.all([load('server/store.ts'),load('server/index.ts')]),store=new Store(path.join(work,'store'),path.join(repo,'public'));
const app=await createApp({store,terraHighReader:reader}),server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const origin='http://127.0.0.1:'+(server.address()as any).port;
const call=async(p:string,body?:any)=>{const r=await originalFetch(origin+'/api'+p,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}),v=await r.json();assert(r.ok,'product HTTP '+r.status+': '+String(v.error??''));return v;};
try{
 for(const j of jobs){
  if(gate.halted)break;const start=performance.now(),row:any={id:j.id,mode,startedAt:new Date().toISOString()};
  try{
   const view=await call('/sessions',{gamePackId:j.packId,gamePackVersion:j.packVersion,recordingMode:'simple',name:'격리 현재사진 시험 '+j.gameId,players}),p='/sessions/'+view.session.id;row.sessionId=view.session.id;
   // Session creation binds player-select options. Pin recognition source/policies and the
   // guarded definition, rather than mistaking those legitimate UI options for source drift.
   const livePack=effectiveRecognitionPack(view.pack),basePack=packs.get(j.id);
   assert.equal(livePack.id,j.packId);assert.equal(livePack.version,j.packVersion);assert.equal(livePack.runtime.source.sha256,j.sourceDefinitionSHA);
   assert.equal(photoDefinition(livePack,j.definitionSHA).definitionSHA,j.definitionSHA);
   assert.equal(digest(livePack.restorationPolicy),digest(basePack.restorationPolicy));assert.equal(digest(livePack.photoReadingPolicy),digest(basePack.photoReadingPolicy));
   const source=await call(p+'/evidence',{scope:'public',width:j.width,height:j.height,dataUrl:'data:'+j.mimeType+';base64,'+inputBytes.get(j.id)!.toString('base64')});
   let selected=[source.createdEvidenceId],current=source;
   const reading={reader:j.selection,evidenceIds:selected},saved=await call(p+'/commit',{allowIncomplete:true,reading});assert(saved.saveIntentId);assert(saved.session.evidence.some((e:any)=>e.id===source.createdEvidenceId));
   const submitted=await call(p+'/analysis-jobs',{...reading,saveIntentId:saved.saveIntentId,requestId:'current-'+j.id,expectedCaptureEpoch:saved.session.captureEpoch,sameStaticState:true,purpose:'capture',scope:'public'});assert(submitted.job.id);row.jobId=submitted.job.id;
   let job:any;const deadline=Date.now()+identity.timeoutMs+60000;
   do{job=(await call(p+'/analysis-jobs')).jobs.find((v:any)=>v.id===submitted.job.id);if(job&&!['queued','running'].includes(job.state))break;await new Promise(r=>setTimeout(r,mode==='mock'?10:1000));}while(Date.now()<deadline);
   await Promise.all(j.unitIds.map((id:string)=>pending.get(id)?.capture));
   const reopened=await call(p);await save(path.join(work,j.id+'.reopened.json'),reopened);await save(path.join(work,j.id+'.job.json'),job??null);
   row.jobState=job?.state??'poll-timeout';row.jobTimings=job?.timings??null;row.unitStates=job?.scanBundle?.units??[];
   row.nativeStatuses=j.unitIds.map((id:string)=>({id,httpStatus:pending.get(id)?.httpStatus??null,status:pending.get(id)?.native?.status??null,decoded:pending.get(id)?.decoded??false}));
   const savedReceipts=[...new Map(reopened.session.assertions.flatMap((a:any)=>a.observationReceipts??[]).map((r:any)=>[digest(r),r])).values()] as any[];
   const receipts=job?.observationReceipts??savedReceipts;
   await save(path.join(work,j.id+'.saved-receipts.json'),savedReceipts);
   await save(path.join(work,j.id+'.receipts.json'),receipts);Object.assign(row,literalCounts(receipts));const oo=receipts.flatMap((r:any)=>r.result.observations);row.formatInvalidProperties=oo.flatMap((o:any)=>Object.values(o.properties)).filter((p:any)=>p.state==='unknown'&&p.reason==='format-invalid').length;row.formatInvalidWireProperties=new Set(receipts.flatMap((r:any)=>(r.hostedWire?.deferred??[]).filter((d:any)=>d.reason==='format-invalid').map((d:any)=>r.request.taskId+'\0'+d.ref+'\0'+d.property))).size;
   const expectedValues=digest(reopened.session.assertions.map((a:any)=>({id:a.id,value:a.value,receipts:a.observationReceipts??[]})));
   row.completionSnapshots=reopened.session.snapshots.filter((s:any)=>s.analysisJobId===job?.id).length;
   if(job?.state==='completed'){
    assert.equal(row.completionSnapshots,1);const resumed=await call(p+'/resume',{scope:'public'});row.resumePreserved=expectedValues===digest(resumed.session.assertions.map((a:any)=>({id:a.id,value:a.value,receipts:a.observationReceipts??[]})));assert(row.resumePreserved);await save(path.join(work,j.id+'.resumed.json'),resumed);
   }
   row.status=job?.state==='completed'&&row.nativeStatuses.every((u:any)=>u.httpStatus===200&&u.status==='completed'&&u.decoded)&&row.unitStates.every((u:any)=>u.state==='completed')?'completed':'unavailable';row.error=job?.error??null;
  }catch(e){row.status='local-or-product-failure';row.error=redactError(e);}
  row.measurements=await Promise.all(j.unitIds.map(async(id:string)=>{
   const u=units.find(u=>u.id===id),slot=pending.get(id),hashes:any={};
   for(const suffix of ['request.json','native.json','decoded.json','transport.txt']){try{hashes[suffix]=sha(await fs.readFile(path.join(work,id+'.'+suffix)));}catch(e:any){if(e.code!=='ENOENT')throw e;hashes[suffix]=null;}}
   return {id,sourceSHA:u.sourceSHA,inputSHA:u.inputSHA,bodySHA:u.bodySHA,hashes,requestSHA:slot?digest(slot.request):null,transformsSHA:slot?digest(slot.transforms):null,providerMs:slot?.providerMs??null,usage:slot?.native?.usage??null,estimatedUSD:(phase==='smoke'?null:pricing.usageCost(identity.model,slot?.native?.usage)),actualBilledUSD:null};
  }));
  row.elapsedMs=performance.now()-start;row.finishedAt=new Date().toISOString();rows.push(row);await save(path.join(work,'result.json'),{mode,sourceSHA:plan.sourceSHA,rows,providerCalls:gate.issued.size,retries:0,peak,halted:gate.halted,actualBilledUSD:null});
  console.log(JSON.stringify({id:j.id,status:row.status,jobState:row.jobState??null,issued:gate.issued.size}));
  if(row.status==='local-or-product-failure'){gate.halted??='local-or-product-failure';break;}
 }
}finally{
 await Promise.all(captures);await ledger();await save(path.join(work,'result.json'),{mode,sourceSHA:plan.sourceSHA,rows,providerCalls:gate.issued.size,retries:0,peak,halted:gate.halted,unattempted:units.filter(u=>!gate.issued.has(u.id)).map(u=>u.id),actualBilledUSD:null});
 server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));
}
if(mode==='mock'){assert.equal(gate.issued.size,count);assert.equal(rows.length,count);assert(rows.every(r=>r.status==='completed'&&r.resumePreserved));assert.equal(peak,1);console.log(JSON.stringify({mockProductJobs:count,mockTransportCalls:count,realProviderCalls:0,keyReads:0,peak,resumePreserved:count}));}
