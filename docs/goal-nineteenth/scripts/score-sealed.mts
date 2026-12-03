// Free: no network. Scores saved sealed-photo answers the way the app reads them.
// Two reads are merged by the app's own decodeMergedClaudeReads (not by a copy), then pins are scored by tools/photo-map/pinScore.ts.
// usage: npx tsx docs/goal-nineteenth/scripts/score-sealed.mts [--split=sealed|dev] [--only-large] [--json=out.json]
import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const opt=(n:string,d:string)=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]??d;
const split=opt('split','sealed'),onlyLarge=process.argv.includes('--only-large'),jsonOut=opt('json','');
globalThis.fetch=async()=>{throw Error('no network in replay');};
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),root=path.join(process.env.HOME!,'KeepBoard-private/round19'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {default:Anthropic}=await import('@anthropic-ai/sdk') as any;
const {ClaudeGameReader,decodeMergedClaudeReads,CLAUDE_IDENTITY}=await L('server/ai/claudeGameReader.ts');
const {analyzeHostedObservation}=await L('server/hostedObservation.ts');const {sentPhoto}=await L('server/ai/claudePixelBoxes.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {mapObservationRegion}=await L('shared/photoGeometry.ts');const {photoMapFor}=await L('shared/photoMapProjection.ts');
const {scorePins,groupByTile}=await L('tools/photo-map/pinScore.ts');
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const seals=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'));
const MODELS=[['sonnet','product','claude-sonnet-5-5'],['haiku','product-haiku','claude-haiku-5-5']] as const;
const SETS:[string,number[]][]=[['1',[0]],['2',[1]],['3',[2]],['1+2',[0,1]],['1+3',[0,2]],['2+3',[1,2]],['1+2+3',[0,1,2]]];
const PASS=(s:any)=>!!s&&s.hitRate>=0.9&&s.wrongRate<=0.05;
const colourOf=(o:any)=>{const v=['observedColor','dieColor'].map(id=>o.properties?.[id]).find((p:any)=>p?.state==='observed');return v?String(v.value):null;};
// Size of one object in sent-photo pixels: square root of box area (the measure behind RESOLUTION-DECISION.md).
const sizeBin=(t:any,w:number,h:number)=>{const s=Math.sqrt(t.box.width*w*t.box.height*h);return s<60?'<60':s<90?'60-90':'>=90';};
const out:any={version:'round19-sealed-score-v1',split,photos:{}};
/** Saved SSE bytes back to the final message, with no network. */
async function message(native:Buffer,identity:any){
 const client=new Anthropic({apiKey:'offline',maxRetries:0,fetch:async()=>new Response(native,{status:200,headers:{'content-type':'text/event-stream'}})});
 return client.messages.stream({model:identity.model,max_tokens:16,messages:[{role:'user',content:'offline'}]}).finalMessage();
}
for(const name of Object.keys(seals).filter(n=>seals[n].split===split&&(!onlyLarge||n.endsWith('-large'))).sort()){
 const bytes=await fs.readFile(path.join(root,split,name+'.truth.json'));if(sha(bytes)!==seals[name].truthSHA)throw Error('truth changed after sealing: '+name);
 const truth=JSON.parse(bytes.toString()),image=await fs.readFile(truth.photo),mimeType=truth.photo.endsWith('.webp')?'image/webp':truth.photo.endsWith('.png')?'image/png':'image/jpeg';
 if(sha(image)!==truth.sha256)throw Error('photo changed after sealing: '+name);
 const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game))),sent=await sentPhoto(image,mimeType);
 const map=photoMapFor(truth.game),grouped=map?.groupedComponentIds??[],judged=grouped.length?groupByTile(truth.objects,grouped,map.tileComponentId):truth.objects;
 const rec:any=out.photos[name]={game:truth.game,judgedBy:grouped.length?'tile groups':'single objects',required:judged.filter((t:any)=>!t.optional&&t.kind!=='other').length,optional:truth.objects.filter((t:any)=>t.optional).length,requiredSingle:truth.objects.filter((t:any)=>!t.optional&&t.kind!=='other').length,models:{}};
 for(const [label,condition,modelName] of MODELS){
  const runs:any[]=[],usage:any[]=[];
  for(const suffix of ['','--r2','--r3']){
   const dir=path.join(root,'reads',split,name+'--'+condition+suffix),native=await fs.readFile(path.join(dir,'native.sse')).catch(()=>null);
   const outcome=JSON.parse(await fs.readFile(path.join(dir,'outcome.json'),'utf8').catch(()=>'null'));
   // A failed reading stays a failure: every pair that needs it fails too.
   if(!native||outcome?.ok!==true){runs.push(null);usage.push(outcome?{failed:outcome.error??'no answer saved',ms:outcome.ms}:null);continue;}
   const plan=JSON.parse(await fs.readFile(path.join(dir,'plan.json'),'utf8'));
   if(plan.reader.model!==modelName||plan.reader.effort!==CLAUDE_IDENTITY.effort||plan.reader.boxWire!==CLAUDE_IDENTITY.boxWire)throw Error('answer was not read in product mode: '+dir);
   const msg=await message(native,plan.reader);
   runs.push({plan,native,msg});usage.push({ms:outcome?.ms??null,in:msg.usage?.input_tokens??0,out:msg.usage?.output_tokens??0,cacheRead:msg.usage?.cache_read_input_tokens??0,stop:msg.stop_reason});
  }
  /** Observations as the app would show them: one read as it is, or several merged by the app's own function. */
  const pinsOf=async(use:number[])=>{
   if(use.some(i=>!runs[i]))return null;
   const first=runs[use[0]].plan,e=first.request.images[0];
   const inner=new ClaudeGameReader({identity:first.reader,key:async()=>'offline',fetch:(async()=>new Response(runs[use[0]].native,{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch});
   const reader:any={identity:first.reader,status:()=>inner.status(),read:async(request:any,definition:any,img:Buffer,mime:string,transforms:any[]=[])=>{
    if(use.length===1)return inner.read(request,definition,img,mime,transforms);
    const d=decodeMergedClaudeReads(use.map(i=>runs[i].msg),request,definition,transforms,first.reader,sent);
    return {...d,timings:{readerMs:0,decodeStartedAt:Date.now(),readerDoneAt:Date.now()}};}};
   const r=(await analyzeHostedObservation({plan:first,pack,reader,session:{},turnInstanceId:'round-19-sealed-replay',evidence:[{id:e.evidenceId,scope:'public',captureEpoch:first.request.scope.captureEpoch}],readImage:async()=>({data:image,mimeType})})).observationReceipts[0];
   return r.result.observations.map((o:any)=>{let b:any=null;try{b=mapObservationRegion(o,r.request,r.transforms);}catch{}return {id:o.ref,kind:o.componentId,color:colourOf(o),point:b?{x:b.x+b.width/2,y:b.y+b.height/2}:null};});
  };
  const sets:any={};
  for(const [set,use] of SETS){
   const pins=await pinsOf(use);if(!pins){sets[set]=null;continue;}
   const s=scorePins(judged,pins),single=grouped.length?scorePins(truth.objects,pins):s,missing=new Set(s.missing),req=judged.filter((t:any)=>!t.optional&&t.kind!=='other');
   const tally=(key:(t:any)=>string)=>{const t:any={};for(const o of req){const k=key(o);(t[k]??=[0,0])[1]++;if(!missing.has(o.id))t[k][0]++;}return t;};
   sets[set]={hits:s.hits,required:s.required,hitRate:s.hitRate,wrong:s.wrong,pins:s.pins,wrongRate:s.wrongRate,stray:s.stray,duplicate:s.duplicate,excluded:s.excluded,unplaced:s.unplaced,missing:s.missing.length,pass:PASS(s),byKind:tally(o=>o.kind),bySize:tally(o=>sizeBin(o,sent.width,sent.height)),
    ...(grouped.length?{single:{hits:single.hits,required:single.required,wrong:single.wrong,pins:single.pins}}:{})};
  }
  rec.models[label]={usage,sets,allPairsPass:['1+2','1+3','2+3'].every(k=>sets[k]?.pass)};
 }
}
const text=JSON.stringify(out,null,1)+'\n';if(jsonOut)await fs.writeFile(jsonOut,text);
for(const [name,p] of Object.entries<any>(out.photos)){
 console.log(name,p.judgedBy,'required',p.required,'optional',p.optional,p.judgedBy==='tile groups'?'single '+p.requiredSingle:'');
 for(const [label,m] of Object.entries<any>(p.models)){
  if(!Object.values(m.sets).some(Boolean))continue;
  console.log(' ',label,'all three pairs pass:',m.allPairsPass);
  for(const [set,s] of Object.entries<any>(m.sets))console.log('    ',set.padEnd(6),s?`${s.hits}/${s.required} wrong ${s.wrong}/${s.pins} stray ${s.stray} dup ${s.duplicate} unplaced ${s.unplaced}${s.pass?' PASS':''}`:'failed',s?JSON.stringify(s.byKind)+' '+JSON.stringify(s.bySize):'');
 }
}
console.log('score sha',sha(Buffer.from(text)));
