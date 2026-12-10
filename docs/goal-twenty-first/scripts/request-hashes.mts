// Free: no network. Prints a short hash of the whole request body the Claude reader would send, per game and answer form, for a blank 1000x1000 photo.
// Used to show that adding a form leaves the requests of the earlier forms byte for byte the same (run before and after the change).
// usage: npx tsx docs/goal-twenty-first/scripts/request-hashes.mts <listWire|flat> [...]
import {createHash} from 'node:crypto';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import sharp from 'sharp';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {ClaudeGameReader,CLAUDE_IDENTITY,CLAUDE_IDENTITY_ROUND19,buildClaudeGameBody}=await L('server/ai/claudeGameReader.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts'),{effectiveRecognitionPack}=await L('shared/recognition.ts'),{photoDefinition}=await L('server/photoDefinitions.ts');
const {publicSceneTarget}=await L('shared/restoration.ts'),{prepareHostedObservation}=await L('server/hostedObservation.ts');
// The earlier forms are measured on the round 19 reader (effort high), as before the default changed. 'default' is the current default reader.
const out:Record<string,string>={},{listWire:_l,...flat}=CLAUDE_IDENTITY_ROUND19;
for(const gameId of ['agricola','sagrada','space-base','splendor-duel','twilight-imperium-4']){
 const photo=await sharp({create:{width:1000,height:1000,channels:3,background:'#fff'}}).png().toBuffer(),pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===gameId))),definition=photoDefinition(pack),target:any=publicSceneTarget(pack);
 const e:any={id:'p',scope:'public',kind:'photo',captureEpoch:'c',capturedAt:'now',url:'/mock',label:''};
 const plan=await prepareHostedObservation({pack,selection:{kind:'claude-game-observation-v1',definitionSHA:definition.definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'},taskId:'t',captureEpoch:'c',evidence:[e],reader:new ClaudeGameReader({key:async()=>'offline'}),readImage:async()=>({data:photo,mimeType:'image/png'})});
 for(const lw of process.argv.slice(2)){const id=lw==='default'?CLAUDE_IDENTITY:{...flat,...(lw==='flat'?{}:{listWire:lw}),...(lw.startsWith('by-kind-single')?{effort:'xhigh',reads:undefined}:{})};
  out[gameId+' '+lw]=createHash('sha256').update(JSON.stringify(buildClaudeGameBody(plan.request,definition,photo,'image/png',id,{width:1000,height:1000}))).digest('hex').slice(0,16);}
}
console.log(JSON.stringify(out,null,1));
