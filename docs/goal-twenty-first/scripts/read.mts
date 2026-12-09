// ROUND 21 COPY (docs/goal-twenty-first/PREREG.md): variant d = by-kind-single-v2 (singles first + uncountable pile is 1 + a fence is one side of a space), effort xhigh, one reading.
// Truth and seals: ~/KeepBoard-private/round21, answers: ~/KeepBoard-private/round21/reads/<photo>--product-v21d[--r2|--r3]. Ledger entries round 21, turn 1, at most 10.
// usage: KEEPBOARD_ANTHROPIC_API_KEY_FILE=... npx tsx docs/goal-twenty-first/scripts/read.mts d <photo> <1|2|3> "<purpose>" [--dry]
// The lines below are the round 20 script with only those values changed.
// Paid: ONE Claude reading of one round-20 development photo in one variant of the per-kind answer form (PREREG.md amendment 1). Retries 0. Refuses to read the same variant+photo+run twice.
// usage: KEEPBOARD_ANTHROPIC_API_KEY_FILE=... npx tsx docs/goal-twentieth/scripts/read.mts <a|b|c|d> <photo> <1|2|3> "<purpose>" [--dry]
//   a = rows only (by-kind-v2) · b = note, total, rows (by-kind-count-v1) · c = rows only at effort xhigh · d = singles first at effort xhigh (by-kind-single-v1, amendment 2)
// The request is what the app would send for a boxes reading with that reader; the app sends it twice at once, here each run is one request so pairs can be formed afterwards.
// Every request is written to the shared ledger (~/KeepBoard-private/round19/calls.json) before it is sent. The third turn (amendment 2) may send at most 32.
// A failed reading exits with code 2, so a loop (run.sh) stops at the first failure and never sends the same rejected request again.
import fs from 'node:fs/promises';import path from 'node:path';import {createHash,randomUUID} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const [variant,name,run,purpose,flag]=process.argv.slice(2),dry=flag==='--dry',LIMIT=10,TURN=1;
const VARIANTS:Record<string,{listWire:string;effort:string}>={d:{listWire:'by-kind-single-v2',effort:'xhigh'}};
if(!VARIANTS[variant]||!name||!['1','2','3'].includes(run)||!purpose)throw Error('usage: read.mts <a|b|c|d> <photo> <1|2|3> "<purpose>" [--dry]');
const CONDITION='product-v21'+variant;
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),home=process.env.HOME!,root=path.join(home,'KeepBoard-private/round21'),ledger=path.join(home,'KeepBoard-private/round19/calls.json');
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const truthBytes=await fs.readFile(path.join(root,'truth',name+'.truth.json')),truth=JSON.parse(truthBytes.toString());
const seal=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'))[name];
if(!seal||seal.truthSHA!==sha(truthBytes))throw Error('ground truth is not recorded for round 20, or changed after recording: '+name);
const image=await fs.readFile(truth.photo);if(sha(image)!==truth.sha256||seal.photoSHA!==truth.sha256)throw Error('photo mismatch');
const dir=path.join(root,'reads',name+'--'+CONDITION+(run==='1'?'':'--r'+run));
const {ClaudeGameReader,CLAUDE_IDENTITY}=await L('server/ai/claudeGameReader.ts');const {prepareHostedObservation,analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');
if(CLAUDE_IDENTITY.model!=='claude-sonnet-5-5'||CLAUDE_IDENTITY.boxWire!=='pixel-xyxy-v2'||CLAUDE_IDENTITY.effort!=='high')throw Error('the product reader is not the one written in PREREG.md');
// The variant changes only the answer form and, for c, the effort. Everything else is the product reader.
const identity={...CLAUDE_IDENTITY,...VARIANTS[variant],reads:undefined};
const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game)));
const write=(n:string,v:unknown)=>fs.writeFile(path.join(dir,n+'.json'),JSON.stringify(v)+'\n'),hide=(s:string)=>s.replace(/sk-ant-[\w-]+/g,'[redacted]');
/** Token counts from the saved stream: the last message_delta carries the totals, thinking included. */
export const usageOf=(sse:string)=>{let u:any=null,input=0;for(const line of sse.split('\n')){if(!line.startsWith('data:'))continue;try{const e=JSON.parse(line.slice(5));if(e.type==='message_start')input=e.message?.usage?.input_tokens??0;if(e.type==='message_delta'&&e.usage)u=e.usage;}catch{}}return {input:u?.input_tokens??input,output:u?.output_tokens??0,thinking:u?.output_tokens_details?.thinking_tokens??0};};
let used=0;
// One request per run: the same request the app sends, without the app's second simultaneous copy.
const reader=new ClaudeGameReader({identity,...(dry?{key:async()=>'offline'}:{}),fetch:(async(url:any,init:any)=>{
 if(used)throw Error('one request only');used++;
 const led=JSON.parse(await fs.readFile(ledger,'utf8'));
 if(led.filter((c:any)=>c.round===21&&c.turn===TURN).length>=LIMIT)throw Error('round 21 request limit reached: '+LIMIT);
 led.push({n:led.length+1,round:21,turn:TURN,variant,game:truth.game,photo:name,split:'dev20',condition:CONDITION+(run==='1'?'':' repeat '+run),purpose,time:new Date().toISOString()});await fs.writeFile(ledger,JSON.stringify(led,null,1)+'\n');
 const r=await fetch(url,init);await write('http',{status:r.status,call:led.length});
 const body=Buffer.from(await r.arrayBuffer());
 if(r.ok){await fs.writeFile(path.join(dir,'native.sse'),body);return new Response(body,{status:r.status,headers:{'content-type':r.headers.get('content-type')??'text/event-stream'}});}
 await fs.writeFile(path.join(dir,'error-body.txt'),hide(body.toString()).slice(0,2000));
 return new Response('{"type":"error","error":{"type":"api_error","message":"see error-body.txt"}}',{status:r.status,headers:{'content-type':'application/json'}});}) as typeof fetch});
const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}],readImage=async()=>({data:image,mimeType:truth.photo.endsWith('.webp')?'image/webp':'image/jpeg'});
const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage,selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'}});
if(dry){console.log('dry ok',variant,name,'run',run,'kinds',plan.request.allowedComponents.length,'listWire',plan.reader.listWire,'effort',plan.reader.effort,'->',dir);process.exit(0);}
await fs.mkdir(path.dirname(dir),{recursive:true});await fs.mkdir(dir,{recursive:false}).catch(()=>{throw Error('already read: '+dir);});
await write('plan',plan);const t0=Date.now();
try{const result=await analyzeHostedObservation({plan,pack,reader,session:{},evidence,readImage,turnInstanceId:randomUUID()});
 const rc=result.observationReceipts[0],ms=Date.now()-t0,usage=usageOf(await fs.readFile(path.join(dir,'native.sse'),'utf8'));
 // What the pilot looks at: rows per kind (a required kind with no row is a skip) and what the form forbids.
 const rows:Record<string,number>={};for(const o of rc.result.observations)rows[o.componentId]=(rows[o.componentId]??0)+1;
 const needed=[...new Set(truth.objects.filter((t:any)=>!t.optional&&t.kind!=='other').map((t:any)=>t.kind))] as string[],skipped=needed.filter(k=>!rows[k]);
 const units=rc.hostedWire?.physicalUnits??{},uncounted=rc.result.observations.filter((o:any)=>units[o.ref]==='group'&&!(o.quantity>=2)).length+(rc.hostedWire?.deferred??[]).filter((d:any)=>d.property==='listWire'&&d.reason==='row-count-missing').length;
 const formNotes=(rc.hostedWire?.deferred??[]).filter((d:any)=>d.property==='listWire').length,totalMismatch=(rc.hostedWire?.deferred??[]).filter((d:any)=>d.reason==='kind-count-mismatch').length;
 await write('outcome',{ok:true,completion:rc.result.completion,observations:rc.result.observations.length,ms,usage,rows,skippedKinds:skipped,uncountedGroups:uncounted,formNotes,totalMismatch});
 console.log(variant,name,'run',run,rc.result.completion,'rows',rc.result.observations.length,JSON.stringify(rows),'skipped kinds',JSON.stringify(skipped),'uncounted groups',uncounted,'form notes',formNotes,'total mismatch',totalMismatch,'input',usage.input,'thinking',usage.thinking,'output',usage.output,'ms',ms);}
catch(e){const m=hide(String(e)).slice(0,400);await write('outcome',{ok:false,error:m,ms:Date.now()-t0});console.log(variant,name,'run',run,'reading failed',m);process.exitCode=2;}
console.log('requests this run',used);
