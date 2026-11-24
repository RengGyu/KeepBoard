// Paid (from 2026-12-01): one Claude Sonnet reading for one sealed round-15 photo. Retries 0. Cap from KEEPBOARD_PAID_CAP.
// usage: KEEPBOARD_ANTHROPIC_API_KEY_FILE=... KEEPBOARD_PAID_CAP=6 npx tsx read-claude.mts claude <photoOrder 1..6>
import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash,randomUUID} from 'node:crypto';
const REPOS:any={claude:'/Users/jeonggyuju/Project_folder/KeepBoard-worktrees/round16-automation'};
const [label,ord]=process.argv.slice(2);const repo=REPOS[label];if(!repo)throw Error('label');
const root='/Users/jeonggyuju/KeepBoard-private/goal-fifteenth',out16='/Users/jeonggyuju/KeepBoard-private/round17',ledger=path.join(out16,'calls.json');
const seals=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'));const photo=seals.photos.find((p:any)=>p.order===Number(ord));
const dir=path.join(out16,'reads',label,photo.game+'-'+photo.galleryPhotoId);await fs.mkdir(path.dirname(dir),{recursive:true});await fs.mkdir(dir,{recursive:false}).catch(()=>{throw Error('already read: '+dir);});
const write=(n:string,v:unknown)=>fs.writeFile(path.join(dir,n+'.json'),JSON.stringify(v)+'\n');
const L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {ClaudeGameReader}=await L('server/ai/claudeGameReader.ts');const {prepareHostedObservation,analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');
const image=await fs.readFile(photo.path);if(createHash('sha256').update(image).digest('hex')!==photo.sha256)throw Error('photo mismatch');
const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===photo.game)));let used=0;
// Paid: wraps fetch only to count calls against the approved cap; the SDK never retries (maxRetries 0).
const CAP=Number(process.env.KEEPBOARD_PAID_CAP??'0');if(!(CAP>0))throw Error('set KEEPBOARD_PAID_CAP to the approved number of paid reads');
const reader=new ClaudeGameReader({fetch:(async(url:any,init:any)=>{
 const led=JSON.parse(await fs.readFile(ledger,'utf8').catch(()=>'[]'));if(led.length>=CAP||used>=1)throw Error('paid cap reached');
 used++;led.push({label,order:photo.order,game:photo.game,id:photo.galleryPhotoId,time:new Date().toISOString()});await fs.mkdir(path.dirname(ledger),{recursive:true});await fs.writeFile(ledger,JSON.stringify(led,null,1)+'\n');
 const r=await fetch(url,init);await write('http',{status:r.status,call:led.length});
 if(r.ok){const b=Buffer.from(await r.arrayBuffer());await fs.writeFile(path.join(dir,'native.sse'),b);return new Response(b,{status:r.status,headers:r.headers});}
 await fs.writeFile(path.join(dir,'error-body.txt'),(await r.text()).replace(/sk-ant-[\w-]+/g,'[redacted]').slice(0,2000));return new Response('{"type":"error","error":{"type":"api_error","message":"see error-body.txt"}}',{status:r.status,headers:{'content-type':'application/json'}});}) as typeof fetch});
const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}];
const readImage=async()=>({data:image,mimeType:'image/jpeg'});
const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage,selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target}});
await write('plan',plan);const t0=Date.now();
try{const result=await analyzeHostedObservation({plan,pack,reader,session:{},evidence,readImage,turnInstanceId:randomUUID()});
 const rc=result.observationReceipts[0];await write('outcome',{ok:true,completion:rc.result.completion,observations:rc.result.observations.length,ms:Date.now()-t0});console.log(label,photo.game,photo.galleryPhotoId,rc.result.completion,rc.result.observations.length,'ms',Date.now()-t0);}
catch(e){const m=String(e).replace(/sk-ant-[\w-]+/g,'[redacted]').slice(0,400);await write('outcome',{ok:false,error:m,ms:Date.now()-t0});console.log(label,photo.game,photo.galleryPhotoId,'reading failed',m);}
console.log('calls this run',used);
