// Paid: ONE Claude reading of one photo whose ground truth is already sealed. Retries 0. Refuses to read the same photo+condition twice.
// usage: KEEPBOARD_ANTHROPIC_API_KEY_FILE=... npx tsx docs/goal-nineteenth/scripts/read.mts <dev|sealed> <game-photoId> <condition> "<purpose>"
// condition: boxes (rules off: readMode boxes, same for every game) | product (what the app sends: boxes, pixel coordinates, kind by kind; earlier saved runs are called pixels) | default (product request with board areas and sentences)
// offline check without any call: add --dry
import fs from 'node:fs/promises';import path from 'node:path';import {createHash,randomUUID} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const [split,name,condition,purpose,flag]=process.argv.slice(2),dry=flag==='--dry';
// --repeat=N (N>=2): step 4 only, same photo and condition again to measure run-to-run change. Kept in its own folder.
const repeat=/^--repeat=([23])$/.exec(flag??'')?.[1];
if(!['dev','sealed'].includes(split)||!name||!['boxes','default','product','product-haiku'].includes(condition)||!purpose)throw Error('usage: read.mts <dev|sealed> <game-photoId> <boxes|default|product> "<purpose>" [--dry]');
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),root=path.join(process.env.HOME!,'KeepBoard-private/round19'),ledger=path.join(root,'calls.json');
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const truthBytes=await fs.readFile(path.join(root,split,name+'.truth.json')),truth=JSON.parse(truthBytes.toString());
const seal=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'))[name];
if(!seal||seal.truthSHA!==sha(truthBytes))throw Error('ground truth is not sealed, or changed after sealing: '+name);
const image=await fs.readFile(truth.photo);if(sha(image)!==truth.sha256||seal.photoSHA!==truth.sha256)throw Error('photo mismatch');
const dir=path.join(root,'reads',split,name+'--'+condition+(repeat?'--r'+repeat:''));
const {ClaudeGameReader,CLAUDE_IDENTITY}=await L('server/ai/claudeGameReader.ts');const {prepareHostedObservation,analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');
const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game)));
const write=(n:string,v:unknown)=>fs.writeFile(path.join(dir,n+'.json'),JSON.stringify(v)+'\n'),hide=(s:string)=>s.replace(/sk-ant-[\w-]+/g,'[redacted]');
let used=0;
const reader=new ClaudeGameReader({...(condition==='boxes'?{identity:{...CLAUDE_IDENTITY,boxWire:undefined,reads:undefined}}:condition==='product-haiku'?{identity:{...CLAUDE_IDENTITY,model:'claude-haiku-5-5',reads:undefined}}:condition==='product'?{identity:{...CLAUDE_IDENTITY,reads:undefined}}:{}),...(dry?{key:async()=>'offline'}:{}),fetch:(async(url:any,init:any)=>{
 if(used)throw Error('one request only');used++;
 const led=JSON.parse(await fs.readFile(ledger,'utf8').catch(()=>'[]'));
 led.push({n:led.length+1,game:truth.game,photo:name,split,condition:condition+(repeat?' repeat '+repeat:''),purpose,time:new Date().toISOString()});await fs.writeFile(ledger,JSON.stringify(led,null,1)+'\n');
 const r=await fetch(url,init);await write('http',{status:r.status,call:led.length});
 const body=Buffer.from(await r.arrayBuffer());
 if(r.ok){await fs.writeFile(path.join(dir,'native.sse'),body);return new Response(body,{status:r.status,headers:{'content-type':r.headers.get('content-type')??'text/event-stream'}});}
 await fs.writeFile(path.join(dir,'error-body.txt'),hide(body.toString()).slice(0,2000));
 return new Response('{"type":"error","error":{"type":"api_error","message":"see error-body.txt"}}',{status:r.status,headers:{'content-type':'application/json'}});}) as typeof fetch});
const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}],readImage=async()=>({data:image,mimeType:truth.photo.endsWith('.webp')?'image/webp':'image/jpeg'});
const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage,selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target,...(condition!=='default'?{readMode:'boxes'}:{})}});
if(dry){console.log('dry ok',name,condition,'spatial',plan.request.spatial?.frames.length??0);process.exit(0);}
await fs.mkdir(path.dirname(dir),{recursive:true});await fs.mkdir(dir,{recursive:false}).catch(()=>{throw Error('already read: '+dir);});
await write('plan',plan);const t0=Date.now();
try{const result=await analyzeHostedObservation({plan,pack,reader,session:{},evidence,readImage,turnInstanceId:randomUUID()});
 const rc=result.observationReceipts[0];await write('outcome',{ok:true,completion:rc.result.completion,observations:rc.result.observations.length,ms:Date.now()-t0});console.log(name,condition,rc.result.completion,'observations',rc.result.observations.length,'ms',Date.now()-t0);}
catch(e){const m=hide(String(e)).slice(0,400);await write('outcome',{ok:false,error:m,ms:Date.now()-t0});console.log(name,condition,'reading failed',m);}
console.log('requests this run',used);
