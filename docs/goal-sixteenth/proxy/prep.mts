// Offline: build the Claude plan (worktree) and two prompts for each sealed round-15 photo. No network.
import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import {randomUUID} from 'node:crypto';
globalThis.fetch=async()=>{throw Error('no network');};
const W='/Users/jeonggyuju/Project_folder/KeepBoard-worktrees/round16-automation',P='/Users/jeonggyuju/Project_folder/KeepBoard',out='/Users/jeonggyuju/KeepBoard-private/round16/proxy';
const L=(r:string,p:string)=>import(pathToFileURL(path.join(r,p)).href);
const {ClaudeGameReader,buildClaudeGameBody}=await L(W,'server/ai/claudeGameReader.ts');const {prepareHostedObservation}=await L(W,'server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L(W,'gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L(W,'shared/recognition.ts');
const {publicSceneTarget}=await L(W,'shared/restoration.ts');const {photoDefinition}=await L(W,'server/photoDefinitions.ts');
const base=await L(P,'server/ai/terraGameReader.ts');const baseDef=await L(P,'server/photoDefinitions.ts'),basePacks=await L(P,'gamepacks/catalog.ts'),baseRec=await L(P,'shared/recognition.ts');
const sharp=(await import('sharp')).default;
const seals=JSON.parse(await fs.readFile('/Users/jeonggyuju/KeepBoard-private/goal-fifteenth/SEALS.json','utf8'));
for(const photo of seals.photos){
 const dir=path.join(out,photo.game+'-'+photo.galleryPhotoId);await fs.mkdir(dir,{recursive:true});
 const image=await fs.readFile(photo.path);await sharp(image).rotate().resize({width:1568,height:1568,fit:'inside'}).jpeg({quality:90}).toFile(path.join(dir,'image-1568.jpg'));
 const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===photo.game)));
 const reader=new ClaudeGameReader({key:async()=>'sk-ant-offline-0000000000000000'});
 const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}];
 const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage:async()=>({data:image,mimeType:'image/jpeg'}),selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target}});
 const def=photoDefinition(pack),body=buildClaudeGameBody(plan.request,def,image,'image/jpeg');
 const bpack=baseRec.effectiveRecognitionPack(basePacks.withRestoration(basePacks.catalogPacks.find((p:any)=>p.id===photo.game)));
 const bbody=base.buildTerraGameBody(plan.request,baseDef.photoDefinition(bpack),image,'image/jpeg',base.TERRA_HIGH_IDENTITY.adapterVersion,{},base.TERRA_HIGH_IDENTITY);
 const newPrompt=body.messages[0].content[1].text,basePrompt=bbody.input[0].content[0].text;
 await fs.writeFile(path.join(dir,'plan.json'),JSON.stringify(plan));await fs.writeFile(path.join(dir,'prompt-new.txt'),newPrompt);await fs.writeFile(path.join(dir,'prompt-base.txt'),basePrompt);
 await fs.writeFile(path.join(dir,'schema.json'),JSON.stringify(body.output_config.format.schema,null,1));
 console.log(photo.game,'new',newPrompt.length,'base',basePrompt.length,'landmarks',(newPrompt.match(/orientationLandmark/g)??[]).length,(basePrompt.match(/orientationLandmark/g)??[]).length);
}
