// Paid: exactly one Terra/high v7 reading for one (version, photo). Retries 0. Global cap 12 via calls.json.
// usage: npx tsx read15.mts <product|candidate> <photoOrder 1..6>
import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash,randomUUID} from 'node:crypto';
const REPOS:any={product:'/Users/jeonggyuju/Project_folder/KeepBoard',candidate:'/Users/jeonggyuju/KeepBoard-private/goal-fifteenth/candidate'};
const [label,ord]=process.argv.slice(2);const repo=REPOS[label];if(!repo)throw Error('label');
const root='/Users/jeonggyuju/KeepBoard-private/goal-fifteenth',ledger=path.join(root,'p2/calls.json');
const seals=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'));const photo=seals.photos.find((p:any)=>p.order===Number(ord));
const dir=path.join(root,'p2/reads',label,photo.game+'-'+photo.galleryPhotoId);await fs.mkdir(dir,{recursive:false}).catch(()=>{throw Error('already read: '+dir);});
const write=(n:string,v:unknown)=>fs.writeFile(path.join(dir,n+'.json'),JSON.stringify(v)+'\n');
const L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {LunaGameReader,TERRA_HIGH_IDENTITY}=await L('server/ai/terraGameReader.ts');const {prepareHostedObservation,analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');
const image=await fs.readFile(photo.path);if(createHash('sha256').update(image).digest('hex')!==photo.sha256)throw Error('photo mismatch');
const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===photo.game)));let used=0;
const reader=new LunaGameReader({identity:TERRA_HIGH_IDENTITY,profile:'literal-compact-visible-instance-v7',automaticRetries:0,fetch:async(url:string,init:RequestInit)=>{
 const led=JSON.parse(await fs.readFile(ledger,'utf8').catch(()=>'[]'));if(led.length>=12||used>=1)throw Error('paid cap reached');
 used++;led.push({label,order:photo.order,game:photo.game,id:photo.galleryPhotoId,time:new Date().toISOString()});await fs.writeFile(ledger,JSON.stringify(led,null,1)+'\n');
 const r=await fetch(url,init);await write('http',{status:r.status,call:led.length});
 if(r.ok){const b=Buffer.from(await r.arrayBuffer());await fs.writeFile(path.join(dir,'native.json'),b);return new Response(b,{status:r.status,headers:r.headers});}
 await fs.writeFile(path.join(dir,'error-body.txt'),(await r.text()).replace(/sk-[\w-]+/g,'[redacted]').slice(0,2000));return new Response('',{status:r.status});}});
const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}];
const readImage=async()=>({data:image,mimeType:'image/jpeg'});
const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage,selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target}});
await write('plan',plan);const t0=Date.now();
try{const result=await analyzeHostedObservation({plan,pack,reader,session:{},evidence,readImage,turnInstanceId:randomUUID()});
 const rc=result.observationReceipts[0];await write('outcome',{ok:true,completion:rc.result.completion,observations:rc.result.observations.length,ms:Date.now()-t0});console.log(label,photo.game,photo.galleryPhotoId,rc.result.completion,rc.result.observations.length,'ms',Date.now()-t0);}
catch(e){const m=String(e).replace(/sk-[\w-]+/g,'[redacted]').slice(0,400);await write('outcome',{ok:false,error:m,ms:Date.now()-t0});console.log(label,photo.game,photo.galleryPhotoId,'reading failed',m);}
console.log('calls this run',used);
