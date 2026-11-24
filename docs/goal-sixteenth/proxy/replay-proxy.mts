// Offline replay of the saved paid responses through one code version. No network.
import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const [label,repo,variant]=process.argv.slice(2),root='/Users/jeonggyuju/KeepBoard-private/goal-fifteenth',proxy='/Users/jeonggyuju/KeepBoard-private/round16/proxy',runKey=JSON.parse(await (await import('node:fs/promises')).readFile(proxy+'/run-key.json','utf8'));
globalThis.fetch=async()=>{throw Error('no network in replay');};
const L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {ClaudeGameReader}=await L('server/ai/claudeGameReader.ts');const {analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {mapObservationRegion}=await L('shared/photoGeometry.ts');
let Q:any=null,G:any=null;try{Q=await L('shared/userBoardQuestions.ts');G=await L('shared/userBoardGroups.ts');}catch{}
const seals=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'));const sha=(b:any)=>createHash('sha256').update(b).digest('hex');
const digest=(s:string)=>sha(s);
const jitter=(c:any[],seed:string,i:number)=>{const xs=c.map(p=>p.x),ys=c.map(p=>p.y),dx=.03*(Math.max(...xs)-Math.min(...xs)),dy=.03*(Math.max(...ys)-Math.min(...ys));
 return c.map((p,j)=>{const n=(a:string)=>2*parseInt(digest(seed+'/'+i+'/'+j+'/'+a).slice(0,12),16)/0xffffffffffff-1;return {x:p.x+dx*n('x'),y:p.y+dy*n('y')};});};
const out=[];
for(const photo of seals.photos){
 const photoKey=photo.game+'-'+photo.galleryPhotoId,run=Object.entries(runKey).find(([,v]:any)=>v.photo===photoKey&&v.variant===variant)?.[0];
 let answer:string;try{answer=await fs.readFile(path.join(proxy,'runs',run!,'answer.json'),'utf8');}catch{out.push({game:photo.game,id:photo.galleryPhotoId,kind:photo.kind,status:'no-response'});continue;}
 let result:any;const native=Buffer.from(answer);
 const plan=JSON.parse(await fs.readFile(path.join(proxy,photoKey,'plan.json'),'utf8'));
 const ev=(t:string,d:unknown)=>`event: ${t}\ndata: ${JSON.stringify(d)}\n\n`,model=plan.reader.model;
 const stream=ev('message_start',{type:'message_start',message:{id:'msg_proxy',type:'message',role:'assistant',model,content:[],stop_reason:null,stop_sequence:null,usage:{input_tokens:1,output_tokens:1}}})+ev('content_block_start',{type:'content_block_start',index:0,content_block:{type:'text',text:''}})+ev('content_block_delta',{type:'content_block_delta',index:0,delta:{type:'text_delta',text:answer.trim()}})+ev('content_block_stop',{type:'content_block_stop',index:0})+ev('message_delta',{type:'message_delta',delta:{stop_reason:'end_turn',stop_sequence:null},usage:{output_tokens:1}})+ev('message_stop',{type:'message_stop'});
 const reader=new ClaudeGameReader({identity:plan.reader,key:async()=>'sk-ant-offline-0000000000000000',fetch:async()=>new Response(stream,{status:200,headers:{'content-type':'text/event-stream'}})});
 const image=await fs.readFile(photo.path),pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===photo.game))),e=plan.request.images[0];
 try{result=await analyzeHostedObservation({plan,pack,reader,session:{},turnInstanceId:'round-16-proxy',evidence:[{id:e.evidenceId,scope:'public',captureEpoch:plan.request.scope.captureEpoch}],readImage:async()=>({data:image,mimeType:'image/jpeg'})});}catch(err){out.push({game:photo.game,id:photo.galleryPhotoId,kind:photo.kind,status:'read-failed',error:String(err).slice(0,300)});continue;}
 const r=result.observationReceipts[0],pieces=result.assertions.flatMap((a:any)=>a.value?.pieces??[]);
 const rows=r.result.observations.map((o:any)=>{let box=null;try{box=mapObservationRegion(o,r.request,r.transforms);}catch{}
  const p=pieces.find((x:any)=>x.id===r.componentRefs[o.ref]),a=p?.spatial?.resolved?.anchor;
  return {ref:o.ref,kind:o.componentId,center:box?{x:box.x+box.width/2,y:box.y+box.height/2}:null,box,saved:!!p,original:a?{slotId:a.slotId,address:a.address,area:p.spatial.resolved.templateAreaId}:null};});
 const qs=Q?Q.questionsForReceipt(r):[];const tmpl=photo.seal.template;
 const matches=(q:any)=>q.template.id===tmpl||q.group?.regions?.some((m:any)=>m.question.template.id===tmpl);
 const answered=photo.kind==='board'?qs.filter(matches):[];
 const trials=[];
 if(answered.length){const corners=photo.seal.normalizedCorners.map(([x,y]:number[])=>({x,y}));
  for(let i=-1;i<20;i++){const pts=i<0?corners:jitter(corners,photo.sha256,i);const cells:any[]=[],errors:string[]=[];
   for(const q of answered){try{const d=G.makePhotoBoardDecision(q,{action:'register',corners:pts});
     const regions=d.group?d.group.regions:[d];for(const z of regions)for(const c of z.cells??[])cells.push({ref:c.ref,slotId:c.slotId,address:c.address,region:z.templateId??q.template.id,reason:c.reason??null});}
    catch(err){errors.push(String(err).slice(0,160));}}
   trials.push({i,cells,errors});}}
 out.push({game:photo.game,id:photo.galleryPhotoId,kind:photo.kind,status:r.result.completion,nativeSHA:sha(native),
  boards:(r.hostedWire?.spatial as any)?.boardInstances?.map((b:any)=>({ref:b.ref,frame:b.templateFrameId,areas:b.templateAreaIds,basis:b.bindingBasis,deg:b.orientationDegrees})),
  questions:qs.map((q:any)=>({template:q.template.id,reason:q.reason,objects:q.objects.length})),answered:answered.map((q:any)=>q.template.id),tapCount:answered.length*4,rows,trials});
 console.log(label,photo.game,photo.galleryPhotoId,r.result.completion,'obs',rows.length,'slots',rows.filter((x:any)=>x.original).length,'questions',qs.map((q:any)=>q.template.id+':'+q.reason));
}
await fs.writeFile(path.join(proxy,'replay-'+label+'.json'),JSON.stringify(out,null,1)+'\n');
