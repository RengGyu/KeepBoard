// Offline: build the hosted request for each of the 9 games with a synthetic image; no network.
import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const [repo,outFile]=process.argv.slice(2);globalThis.fetch=async()=>{throw Error('no network');};
const L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {LunaGameReader,TERRA_HIGH_IDENTITY}=await L('server/ai/terraGameReader.ts');const {prepareHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');
const sharp=(await import('sharp')).default;const image=await sharp({create:{width:1600,height:1200,channels:3,background:'#808080'}}).jpeg().toBuffer();
const games=['agricola','azul','codenames','king-of-tokyo','tiny-towns','istanbul','sagrada','space-base','splendor-duel'];const out:any={};
for(const g of games){const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===g)));
 const reader=new LunaGameReader({identity:TERRA_HIGH_IDENTITY,profile:'literal-compact-visible-instance-v7',automaticRetries:0,key:async()=>'offline'});
 const target=publicSceneTarget(pack),captureEpoch='00000000-0000-4000-8000-000000000000',evidence=[{id:'00000000-0000-4000-8000-000000000001',scope:'public',captureEpoch}];
 const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:'00000000-0000-4000-8000-000000000002',reader,readImage:async()=>({data:image,mimeType:'image/jpeg'}),selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target}});
 out[g]={plan,areaIds:target.areaIds};}
await fs.writeFile(outFile,JSON.stringify(out));console.log('ok',outFile);
