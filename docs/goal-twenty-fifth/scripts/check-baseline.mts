// ROUND 25, free (no network): the base setting of gemini-3.1-flash-lite and gemini-3.8-flash must send exactly the request round 24 sent
// (same text, same settings, same answer form, same photo bytes) for all ten photos. Only then are the round 24 answers used as the base condition.
// usage: npx tsx docs/goal-twenty-fifth/scripts/check-baseline.mts
import fs from 'node:fs/promises';import path from 'node:path';import {createHash,randomUUID} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
import {STAGE_A,ZONE,RECORD_ONLY,readDir,HOME} from './conditions.mts';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href),sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const {GeminiBoxReader,buildGeminiBoxBody,commonFormIdentity}=await L('server/ai/geminiBoxReader.ts');const {geminiProfile}=await L('server/ai/geminiProfiles.ts');
const {buildClaudeGameBody}=await L('server/ai/claudeGameReader.ts');const {sentPhoto}=await L('server/ai/claudePixelBoxes.ts');const {prepareHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');
let same=0,diff=0;
for(const cond of STAGE_A.filter(c=>c.reuse24))for(const name of [...ZONE,...RECORD_ONLY]){
 const truth=JSON.parse(await fs.readFile(path.join(HOME,'KeepBoard-private/round21/truth',name+'.truth.json'),'utf8')),image=await fs.readFile(truth.photo),mime=truth.photo.endsWith('.webp')?'image/webp':'image/jpeg';
 const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game))),profile=geminiProfile(cond.model,cond.change),reader=new GeminiBoxReader({profile,key:async()=>'offline'});
 const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}];
 const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage:async()=>({data:image,mimeType:mime}),selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'}});
 const sent=await sentPhoto(image,mime),body=buildGeminiBoxBody(buildClaudeGameBody(plan.request,plan.definition,sent.data,sent.mimeType,commonFormIdentity(reader.identity),sent),sent,profile);
 const mine={mimeType:body.contents[0].parts[0].inlineData.mimeType,sha256:sha(Buffer.from(body.contents[0].parts[0].inlineData.data,'base64')),text:body.contents[0].parts[1].text,generationConfig:body.generationConfig};
 for(const run of [1,2,3]){const old=JSON.parse(await fs.readFile(path.join(readDir(cond,name,run),'request.json'),'utf8')),p=old.contents[0].parts;
  const theirs={mimeType:p[0].inlineData.mimeType,sha256:p[0].inlineData.sha256,text:p[1].text,generationConfig:old.generationConfig};
  if(JSON.stringify(mine)===JSON.stringify(theirs))same++;else{diff++;console.log('DIFFERENT',cond.code,name,run);}}
}
console.log('round 24 requests equal to the round 25 base request:',same,'different:',diff);process.exitCode=diff?1:0;
