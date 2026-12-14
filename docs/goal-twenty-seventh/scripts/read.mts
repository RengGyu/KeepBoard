// ROUND 27 CATAN CHECK (docs/goal-twenty-seventh/PREREG.md): one reading of each of the user's five Catan photos with the product reader
// exactly as the simple screen sends it (Sonnet 5.5, boxes, by-kind-single-v3, effort xhigh, plain values). Truth: ~/KeepBoard-private/round27 (count-level, sealed before reading).
// Answers: ~/KeepBoard-private/round27/reads/<photo>--product-v27. Ledger entries round 27, turn 1, at most 5. Retries 0. Refuses to read the same photo twice.
// usage: KEEPBOARD_ANTHROPIC_API_KEY_FILE=... npx tsx docs/goal-twenty-seventh/scripts/read.mts <photo> "<purpose>" [--dry]
// The lines below are the round 22 script with the reader check, the ledger round and the row dump changed.
import fs from 'node:fs/promises';import path from 'node:path';import {createHash,randomUUID} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const [name,purpose,flag]=process.argv.slice(2),dry=flag==='--dry',LIMIT=5,TURN=1,ROUND=27,run='1',variant='v27';
if(!name||!purpose)throw Error('usage: read.mts <photo> "<purpose>" [--dry]');
const CONDITION='product-v27';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),home=process.env.HOME!,root=path.join(home,'KeepBoard-private/round27'),ledger=path.join(home,'KeepBoard-private/round19/calls.json');
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const truthBytes=await fs.readFile(path.join(root,'truth',name+'.truth.json')),truth=JSON.parse(truthBytes.toString());
const seal=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'))[name];
if(!seal||seal.truthSHA!==sha(truthBytes))throw Error('ground truth is not recorded for round 27, or changed after recording: '+name);
const image=await fs.readFile(truth.photo);if(sha(image)!==truth.sha256||seal.photoSHA!==truth.sha256)throw Error('photo mismatch');
const dir=path.join(root,'reads',name+'--'+CONDITION+(run==='1'?'':'--r'+run));
const {ClaudeGameReader,CLAUDE_IDENTITY}=await L('server/ai/claudeGameReader.ts');const {prepareHostedObservation,analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');
if(CLAUDE_IDENTITY.model!=='claude-sonnet-5-5'||CLAUDE_IDENTITY.boxWire!=='pixel-xyxy-v2'||CLAUDE_IDENTITY.effort!=='xhigh'||CLAUDE_IDENTITY.listWire!=='by-kind-single-v3'||CLAUDE_IDENTITY.valueWire!=='plain-text-v1'||CLAUDE_IDENTITY.reads)throw Error('the product reader is not the one written in PREREG.md');
// The product reader, unchanged.
const identity={...CLAUDE_IDENTITY};
const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.packId)));
const write=(n:string,v:unknown)=>fs.writeFile(path.join(dir,n+'.json'),JSON.stringify(v)+'\n'),hide=(s:string)=>s.replace(/sk-ant-[\w-]+/g,'[redacted]');
/** Token counts from the saved stream: the last message_delta carries the totals, thinking included. */
export const usageOf=(sse:string)=>{let u:any=null,input=0;for(const line of sse.split('\n')){if(!line.startsWith('data:'))continue;try{const e=JSON.parse(line.slice(5));if(e.type==='message_start')input=e.message?.usage?.input_tokens??0;if(e.type==='message_delta'&&e.usage)u=e.usage;}catch{}}return {input:u?.input_tokens??input,output:u?.output_tokens??0,thinking:u?.output_tokens_details?.thinking_tokens??0};};
let used=0;
// One request per run: the same request the app sends, without the app's second simultaneous copy.
const reader=new ClaudeGameReader({identity,...(dry?{key:async()=>'offline'}:{}),fetch:(async(url:any,init:any)=>{
 if(used)throw Error('one request only');used++;
 const led=JSON.parse(await fs.readFile(ledger,'utf8'));
 if(led.filter((c:any)=>c.round===ROUND&&c.turn===TURN).length>=LIMIT)throw Error('round 27 request limit reached: '+LIMIT);
 led.push({n:led.length+1,round:ROUND,turn:TURN,variant,model:CLAUDE_IDENTITY.model,game:truth.game,photo:name,split:'user27',condition:CONDITION+(run==='1'?'':' repeat '+run),purpose,time:new Date().toISOString()});await fs.writeFile(ledger,JSON.stringify(led,null,1)+'\n');
 const r=await fetch(url,init);await write('http',{status:r.status,call:led.length});
 const body=Buffer.from(await r.arrayBuffer());
 if(r.ok){await fs.writeFile(path.join(dir,'native.sse'),body);return new Response(body,{status:r.status,headers:{'content-type':r.headers.get('content-type')??'text/event-stream'}});}
 await fs.writeFile(path.join(dir,'error-body.txt'),hide(body.toString()).slice(0,2000));
 return new Response('{"type":"error","error":{"type":"api_error","message":"see error-body.txt"}}',{status:r.status,headers:{'content-type':'application/json'}});}) as typeof fetch});
const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}],readImage=async()=>({data:image,mimeType:truth.photo.endsWith('.webp')?'image/webp':'image/jpeg'});
const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage,selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'}});
if(dry){console.log('dry ok',variant,name,'run',run,'kinds',plan.request.allowedComponents.length,'listWire',plan.reader.listWire,'effort',plan.reader.effort,'valueWire',plan.reader.valueWire,'->',dir);process.exit(0);}
await fs.mkdir(path.dirname(dir),{recursive:true});await fs.mkdir(dir,{recursive:false}).catch(()=>{throw Error('already read: '+dir);});
await write('plan',plan);const t0=Date.now();
try{const result=await analyzeHostedObservation({plan,pack,reader,session:{},evidence,readImage,turnInstanceId:randomUUID()});
 const rc=result.observationReceipts[0],ms=Date.now()-t0,usage=usageOf(await fs.readFile(path.join(dir,'native.sse'),'utf8'));
 // What the pilot looks at: rows per kind (a required kind with no row is a skip) and what the form forbids.
 const rows:Record<string,number>={};for(const o of rc.result.observations)rows[o.componentId]=(rows[o.componentId]??0)+1;
 const needed=truth.kindsRequired as string[],skipped=needed.filter(k=>!rows[k]);
 // Rows for scoring: kind, the read values and the box in photo fractions.
 const {mapObservationRegion}=await L('shared/photoGeometry.ts');
 const value=(o:any,id:string)=>{const p=o.properties?.[id];return p?.state==='observed'?p.value:null;};
 await write('rows',rc.result.observations.map((o:any,i:number)=>{let b=null;try{b=mapObservationRegion(o,rc.request,rc.transforms);}catch{}return {i:i+1,kind:o.componentId,colour:value(o,'observedColor'),variant:value(o,'variant'),number:value(o,'number'),face:value(o,'face'),q:o.quantity??null,b};}));
 const units=rc.hostedWire?.physicalUnits??{},uncounted=rc.result.observations.filter((o:any)=>units[o.ref]==='group'&&!(o.quantity>=2)).length+(rc.hostedWire?.deferred??[]).filter((d:any)=>d.property==='listWire'&&d.reason==='row-count-missing').length;
 const formNotes=(rc.hostedWire?.deferred??[]).filter((d:any)=>d.property==='listWire').length,totalMismatch=(rc.hostedWire?.deferred??[]).filter((d:any)=>d.reason==='kind-count-mismatch').length;
 await write('outcome',{ok:true,completion:rc.result.completion,observations:rc.result.observations.length,ms,usage,rows,skippedKinds:skipped,uncountedGroups:uncounted,formNotes,totalMismatch});
 console.log(variant,name,'run',run,rc.result.completion,'rows',rc.result.observations.length,JSON.stringify(rows),'skipped kinds',JSON.stringify(skipped),'uncounted groups',uncounted,'form notes',formNotes,'total mismatch',totalMismatch,'input',usage.input,'thinking',usage.thinking,'output',usage.output,'ms',ms);}
catch(e){const m=hide(String(e)).slice(0,400);await write('outcome',{ok:false,error:m,ms:Date.now()-t0});console.log(variant,name,'run',run,'reading failed',m);process.exitCode=2;}
console.log('requests this run',used);
