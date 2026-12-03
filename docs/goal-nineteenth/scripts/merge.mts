// Free: no network. Scores three saved runs of the same photo one by one, in every pair and all together (shared/mergeReads.ts).
// usage: npx tsx docs/goal-nineteenth/scripts/merge.mts <dev|sealed> <condition>   e.g. product | product-haiku
import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const [split,condition]=process.argv.slice(2);if(!['dev','sealed'].includes(split)||!condition)throw Error('usage: merge.mts <dev|sealed> <condition>');
globalThis.fetch=async()=>{throw Error('no network in replay');};
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),root=path.join(process.env.HOME!,'KeepBoard-private/round19'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {ClaudeGameReader}=await L('server/ai/claudeGameReader.ts');const {analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');const {mapObservationRegion}=await L('shared/photoGeometry.ts');
const {mergeReads}=await L('shared/mergeReads.ts');const {photoMapFor}=await L('shared/photoMapProjection.ts');const {scorePins,groupByTile,colourTokens}=await L('tools/photo-map/pinScore.ts');
const seals=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'));
const colour=(o:any)=>{const v=['observedColor','dieColor'].map(id=>o.properties?.[id]).find((p:any)=>p?.state==='observed');if(!v)return null;const c=String(v.value);return [...colourTokens(c)].sort().join('+')||c.toLowerCase();};
const sets:[string,number[]][]=[['1',[0]],['2',[1]],['3',[2]],['1+2',[0,1]],['1+3',[0,2]],['2+3',[1,2]],['1+2+3',[0,1,2]]];
const pass=(s:any)=>!!s&&s.hitRate>=0.9&&s.wrongRate<=0.05;
for(const name of Object.keys(seals).filter(n=>seals[n].split===split&&(split==='sealed'||n.endsWith('-large'))).sort()){
 const bytes=await fs.readFile(path.join(root,split,name+'.truth.json'));if(createHash('sha256').update(bytes).digest('hex')!==seals[name].truthSHA)throw Error('truth changed after sealing: '+name);
 const truth=JSON.parse(bytes.toString()),image=await fs.readFile(truth.photo),pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game))),runs:any[]=[];
 for(const suffix of ['','--r2','--r3']){
  const dir=path.join(root,'reads',split,name+'--'+condition+suffix),native=await fs.readFile(path.join(dir,'native.sse')).catch(()=>null);if(!native){runs.push(null);continue;}
  const plan=JSON.parse(await fs.readFile(path.join(dir,'plan.json'),'utf8')),e=plan.request.images[0];
  const reader=new ClaudeGameReader({identity:plan.reader,key:async()=>'offline',fetch:(async()=>new Response(native,{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch});
  try{const r=(await analyzeHostedObservation({plan,pack,reader,session:{},turnInstanceId:'round-19-replay',evidence:[{id:e.evidenceId,scope:'public',captureEpoch:plan.request.scope.captureEpoch}],readImage:async()=>({data:image,mimeType:truth.photo.endsWith('.webp')?'image/webp':'image/jpeg'})})).observationReceipts[0];
   runs.push(r.result.observations.map((o:any)=>{let b:any=null;try{b=mapObservationRegion(o,r.request,r.transforms);}catch{}return {id:runs.length+':'+o.ref,kind:o.componentId,color:colour(o),box:b};}));}
  catch(err){runs.push(null);console.log('  ',name,'run',suffix||'1','failed',String(err).slice(0,160));}
 }
 const map=photoMapFor(truth.game),grouped=map?.groupedComponentIds??[],judged=grouped.length?groupByTile(truth.objects,grouped,map.tileComponentId):truth.objects;
 const score=(use:number[],objects:any[])=>use.some(i=>!runs[i])?null:scorePins(objects,mergeReads(use.map(i=>runs[i])).map((r:any)=>({id:r.id,kind:r.kind,color:r.color,point:r.box?{x:r.box.x+r.box.width/2,y:r.box.y+r.box.height/2}:null})));
 const text=(s:any)=>s?`${s.hits}/${s.required} wrong ${s.wrong}/${s.pins} dup ${s.duplicate} stray ${s.stray}`:'failed';
 const results=new Map(sets.map(([label,use])=>[label,score(use,judged)]));
 console.log(name+(grouped.length?' (by tile)':''));
 for(const [label,use] of sets){const s=results.get(label);console.log(`  ${label.padEnd(6)} ${text(s)}${s?` = ${(100*s.hitRate).toFixed(1)}% / ${(100*(s.wrongRate??0)).toFixed(1)}% ${pass(s)?'PASS':'fail'}`:''}${grouped.length?'   one by one '+text(score(use,truth.objects)):''}`);}
 const all=(labels:string[])=>labels.every(l=>pass(results.get(l)));
 console.log('  fewest runs that always pass:',all(['1','2','3'])?1:all(['1+2','1+3','2+3'])?2:all(['1+2+3'])?3:'not even 3','| all three pairs pass:',all(['1+2','1+3','2+3']));
}
