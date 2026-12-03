// Free: puts saved readings through the app's own save path, renders the real restore screen and scores the pins that are drawn.
// usage: npx tsx docs/goal-nineteenth/scripts/screen.mts <dev|sealed> <condition>
import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {register} from 'node:module';import {fileURLToPath,pathToFileURL} from 'node:url';
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
const [split,condition]=process.argv.slice(2);if(!['dev','sealed'].includes(split)||!condition)throw Error('usage: screen.mts <dev|sealed> <condition>');
globalThis.fetch=async()=>{throw Error('no network in replay');};
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),root=path.join(process.env.HOME!,'KeepBoard-private/round19'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
register(pathToFileURL(path.join(repo,'docs/board-story/feedback/skip-css.mjs')).href);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const {ClaudeGameReader}=await L('server/ai/claudeGameReader.ts');const {analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {projectRestorationScene}=await L('shared/sceneProjection.ts');const {RestorationSceneView}=await L('src/RestorationSceneView.tsx');const {scorePins}=await L('tools/photo-map/pinScore.ts');
const seals=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'));let bad=0;
console.log('| photo | read with a box | pins on screen | listed without place | hit | wrong | stray |');console.log('|---|---|---|---|---|---|---|');
for(const name of Object.keys(seals).filter(n=>seals[n].split===split).sort()){
 const dir=path.join(root,'reads',split,name+'--'+condition),native=await fs.readFile(path.join(dir,'native.sse')).catch(()=>null);if(!native)continue;
 const bytes=await fs.readFile(path.join(root,split,name+'.truth.json'));if(sha(bytes)!==seals[name].truthSHA)throw Error('truth changed after sealing: '+name);
 const truth=JSON.parse(bytes.toString()),plan=JSON.parse(await fs.readFile(path.join(dir,'plan.json'),'utf8')),image=await fs.readFile(truth.photo),e=plan.request.images[0],epoch=plan.request.scope.captureEpoch;
 const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game)));
 const evidence=[{id:e.evidenceId,kind:'photo',scope:'public',captureEpoch:epoch,url:'/photo',label:'photo',width:truth.width,height:truth.height}];
 const reader=new ClaudeGameReader({identity:plan.reader,key:async()=>'offline',fetch:(async()=>new Response(native,{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch});
 const result=await analyzeHostedObservation({plan,pack,reader,session:{},turnInstanceId:'turn',evidence,readImage:async()=>({data:image,mimeType:truth.photo.endsWith('.webp')?'image/webp':'image/jpeg'})});
 const boxed=result.observationReceipts[0].result.observations.filter((o:any)=>o.bbox).length;
 const assertions=result.assertions.map((a:any)=>({...a,status:'accepted'}));
 const session:any={id:'replay',name:'replay',gamePack:pack,gamePackId:pack.id,gamePackVersion:pack.version,captureEpoch:epoch,turnInstanceId:'turn',stage:'capture',players:[],evidence,assertions,notes:{},activity:[],preservations:[],snapshots:[]};
 const scene=projectRestorationScene({session,pack});
 const html=renderToStaticMarkup(React.createElement(RestorationSceneView,{scene,pack,assertions,evidence,players:[],preservations:[],questions:[],stateKey:'turn',busy:false,readonly:true,onSelect(){},onCommand:async()=>{}} as any)).split('photo-map-more')[0];
 const pieces=new Map(assertions.flatMap((a:any)=>(a.value?.pieces??[]).map((p:any)=>[p.id,p] as const)));
 const tags=html.match(/<button[^>]*data-drawing-piece="[^"]*"[^>]*>/g)??[];
 const drawn=tags.filter((t:string)=>t.includes('data-pin=""')),pins=drawn.map((t:string)=>{const id=/data-drawing-piece="([^"]*)"/.exec(t)![1],at=/left:([\d.]+)%;top:([\d.]+)%/.exec(t)!,p:any=pieces.get(id),v=p?.readout?.values??{};
  return {id,kind:p?.componentId??null,color:typeof v.observedColor==='string'?v.observedColor:typeof v.dieColor==='string'?v.dieColor:null,point:{x:+at[1]/100,y:+at[2]/100}};});
 const s=scorePins(truth.objects,pins);if(drawn.length!==boxed)bad++;
 console.log(`| ${name} | ${boxed} | ${drawn.length} | ${tags.length-drawn.length} | ${s.hits}/${s.required} | ${s.wrong}/${s.pins} | ${s.stray} |`);
}
console.log('photos where drawn pins differ from boxed readings:',bad);
