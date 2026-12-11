// ROUND 23 COPY of docs/goal-twentieth/scripts/score.mts (docs/goal-twenty-third/PREREG.md). Free: no network. The scoring itself (tools/photo-map/pinScore.ts, the pass rule, the sets) is not changed.
// usage: npx tsx docs/goal-twenty-third/scripts/score.mts <h23|s23> [--json=out.json] [--detail] [--rows]
//   h23 = Haiku 5.5, default form (by-kind-single-v3, effort xhigh, plain values), answers under ~/KeepBoard-private/round23/reads/<photo>--product-v23h
//   s23 = the saved Sonnet 5.5 answers of the same photos: round 21 (by-kind-single-v2) where a photo has them, else round 20 variant D (by-kind-single-v1); both effort xhigh, one reading.
//         They were saved before the value form existed, so they are read with the value form on (the same as --plainValues in the round 20 script).
//   Both use the round 21 copy of the ground truth (~/KeepBoard-private/round21) unless --truthRoot= is given.
// Only these lines differ from the round 20 script: the arms, where an arm's answers are, the reader check, the default truth copy and the price used for the cost line.
import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const arm=process.argv[2],jsonOut=process.argv.find(a=>a.startsWith('--json='))?.slice(7)??'',detail=process.argv.includes('--detail'),baselineFile=process.argv.find(a=>a.startsWith('--baseline='))?.slice(11)??'',truthRootArg=process.argv.find(a=>a.startsWith('--truthRoot='))?.slice(12)??'',plainValues=process.argv.includes('--plainValues'),withRows=process.argv.includes('--rows');
const ARMS:Record<string,{suffix:string;listWire?:string;effort:string}>={h23:{suffix:'-v23h',listWire:'by-kind-single-v3',effort:'xhigh'},s23:{suffix:'-v21d',listWire:'by-kind-single-v2',effort:'xhigh'}};const ROUND20_ARMS:Record<string,{suffix:string;listWire?:string;effort:string}>={baseline:{suffix:'',effort:'high'},v20:{suffix:'-v20',listWire:'by-kind-v1',effort:'high'},a:{suffix:'-v20a',listWire:'by-kind-v2',effort:'high'},b:{suffix:'-v20b',listWire:'by-kind-count-v1',effort:'high'},c:{suffix:'-v20c',listWire:'by-kind-v2',effort:'xhigh'},d:{suffix:'-v20d',listWire:'by-kind-single-v1',effort:'xhigh'},d21:{suffix:'-v21d',listWire:'by-kind-single-v2',effort:'xhigh'}};
if(!ARMS[arm])throw Error('usage: score.mts <h23|s23> [--json=out.json] [--detail] [--rows]');
const MODEL=arm==='h23'?'claude-haiku-5-5':'claude-sonnet-5-5',PRICE=arm==='h23'?[0.1,0.5]:[2,10],forcePlain=plainValues||arm==='s23';
globalThis.fetch=async()=>{throw Error('no network in replay');};
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),home=process.env.HOME!,root=path.join(home,'KeepBoard-private/round20'),old=path.join(home,'KeepBoard-private/round19'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {default:Anthropic}=await import('@anthropic-ai/sdk') as any;
const {ClaudeGameReader,decodeMergedClaudeReads,CLAUDE_IDENTITY}=await L('server/ai/claudeGameReader.ts');
const {analyzeHostedObservation}=await L('server/hostedObservation.ts');const {sentPhoto}=await L('server/ai/claudePixelBoxes.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {mapObservationRegion}=await L('shared/photoGeometry.ts');const {photoMapFor}=await L('shared/photoMapProjection.ts');
const {scorePins,scoreCounts,groupByTile}=await L('tools/photo-map/pinScore.ts');
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const truthRoot=truthRootArg?path.resolve(truthRootArg):path.join(home,'KeepBoard-private/round21');
const seals=JSON.parse(await fs.readFile(path.join(truthRoot,'SEALS.json'),'utf8'));
/** Known limits, recorded only (PREREG G3): the whole-table TI4 photo and the Space Base photo with tucked cards. */
const RECORD_ONLY=['twilight-imperium-4-3788023-large','space-base-9713898-large'];
const SETS:[string,number[]][]=[['1',[0]],['2',[1]],['3',[2]],['1+2',[0,1]],['1+3',[0,2]],['2+3',[1,2]],['1+2+3',[0,1,2]]],PAIRS=['1+2','1+3','2+3'],SINGLES=['1','2','3'];
const PASS=(s:any)=>!!s&&s.hitRate!==null&&s.hitRate>=0.9&&(s.wrongRate??0)<=0.05;
const colourOf=(o:any)=>{const v=['observedColor','dieColor'].map(id=>o.properties?.[id]).find((p:any)=>p?.state==='observed');return v?String(v.value):null;};
const usageOf=(sse:string)=>{let u:any=null,input=0;for(const line of sse.split('\n')){if(!line.startsWith('data:'))continue;try{const e=JSON.parse(line.slice(5));if(e.type==='message_start')input=e.message?.usage?.input_tokens??0;if(e.type==='message_delta'&&e.usage)u=e.usage;}catch{}}return {input:u?.input_tokens??input,output:u?.output_tokens??0,thinking:u?.output_tokens_details?.thinking_tokens??0};};
const sizeBin=(t:any,w:number,h:number)=>{const s=Math.sqrt(t.box.width*w*t.box.height*h);return s<60?'<60':s<90?'60-90':'>=90';};
/** Saved SSE bytes back to the final message, with no network. */
async function message(native:Buffer,identity:any){
 const client=new Anthropic({apiKey:'offline',maxRetries:0,fetch:async()=>new Response(native,{status:200,headers:{'content-type':'text/event-stream'}})});
 return client.messages.stream({model:identity.model,max_tokens:16,messages:[{role:'user',content:'offline'}]}).finalMessage();
}
const out:any={version:'round20-score-v1',round:23,arm,model:MODEL,...(forcePlain?{valueWire:'plain-text-v1'}:{}),...(truthRootArg?{truthRoot:path.basename(truthRoot)}:{}),recordOnly:RECORD_ONLY,photos:{}};
for(const name of Object.keys(seals).sort()){
 const bytes=await fs.readFile(path.join(truthRoot,'truth',name+'.truth.json'));if(sha(bytes)!==seals[name].truthSHA)throw Error('truth changed after recording: '+name);
 const truth=JSON.parse(bytes.toString()),image=await fs.readFile(truth.photo),mimeType=truth.photo.endsWith('.webp')?'image/webp':truth.photo.endsWith('.png')?'image/png':'image/jpeg';
 if(sha(image)!==truth.sha256)throw Error('photo changed: '+name);
 const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game))),sent=await sentPhoto(image,mimeType);
 const map=photoMapFor(truth.game),grouped=map?.groupedComponentIds??[],judged=grouped.length?groupByTile(truth.objects,grouped,map.tileComponentId):truth.objects;
 const required=truth.objects.filter((t:any)=>!t.optional&&t.kind!=='other'),neededKinds=[...new Set(required.map((t:any)=>t.kind))].sort() as string[];
 const r21=path.join(home,'KeepBoard-private/round21/reads',name+'--product-v21d'),hasR21=arm==='s23'&&!!(await fs.stat(r21).catch(()=>null));
 // s23: the newest saved Sonnet answers of this photo (round 21 where it was read again, else round 20 variant D).
 const source=arm==='h23'?{base:path.join(home,'KeepBoard-private/round23/reads',name+'--product-v23h'),listWire:'by-kind-single-v3'}:hasR21?{base:r21,listWire:'by-kind-single-v2'}:{base:path.join(root,'reads',name+'--product-v20d'),listWire:'by-kind-single-v1'};
 const base=source.base;
 const runs:any[]=[],reads:any[]=[];
 for(const suffix of ['','--r2','--r3']){
  const dir=base+suffix,native=await fs.readFile(path.join(dir,'native.sse')).catch(()=>null),outcome=JSON.parse(await fs.readFile(path.join(dir,'outcome.json'),'utf8').catch(()=>'null'));
  // A failed reading stays a failure: every set that needs it fails too.
  if(!native||outcome?.ok!==true){runs.push(null);reads.push(outcome?{failed:outcome.error??'no answer saved',ms:outcome.ms}:{failed:'not read'});continue;}
  const plan=JSON.parse(await fs.readFile(path.join(dir,'plan.json'),'utf8'));
  if(plan.reader.model!==MODEL||plan.reader.effort!==ARMS[arm].effort||plan.reader.boxWire!==CLAUDE_IDENTITY.boxWire||plan.reader.listWire!==source.listWire||plan.reader.reads||(arm==='h23'&&plan.reader.valueWire!=='plain-text-v1'))throw Error('answer was not read with the expected reader: '+dir);
  if(forcePlain)plan.reader={...plan.reader,valueWire:'plain-text-v1'};
  const msg=await message(native,plan.reader);
  runs.push({plan,native,msg});reads.push({ms:outcome?.ms??null,...usageOf(native.toString('utf8')),stop:msg.stop_reason});
 }
 /** Rows as the app would show them: one answer as it is, or several merged by the app's own function. */
 const rowsOf=async(use:number[])=>{
  if(use.some(i=>!runs[i]))return null;
  const first=runs[use[0]].plan,e=first.request.images[0];
  const inner=new ClaudeGameReader({identity:first.reader,key:async()=>'offline',fetch:(async()=>new Response(runs[use[0]].native,{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch});
  const reader:any={identity:first.reader,status:()=>inner.status(),read:async(request:any,definition:any,img:Buffer,mime:string,transforms:any[]=[])=>{
   if(use.length===1)return inner.read(request,definition,img,mime,transforms);
   const d=decodeMergedClaudeReads(use.map(i=>runs[i].msg),request,definition,transforms,first.reader,sent);
   return {...d,timings:{readerMs:0,decodeStartedAt:Date.now(),readerDoneAt:Date.now()}};}};
  const r=(await analyzeHostedObservation({plan:first,pack,reader,session:{},turnInstanceId:'round-20-replay',evidence:[{id:e.evidenceId,scope:'public',captureEpoch:first.request.scope.captureEpoch}],readImage:async()=>({data:image,mimeType})})).observationReceipts[0];
  const units=r.hostedWire?.physicalUnits??{},notes=(r.hostedWire?.deferred??[]).filter((d:any)=>d.property==='listWire');
  const rows=r.result.observations.map((o:any)=>{let b:any=null;try{b=mapObservationRegion(o,r.request,r.transforms);}catch{}
   const group=units[o.ref]==='group',counted=group&&Number.isSafeInteger(o.quantity)&&o.quantity>=2;
   return {id:o.ref,kind:o.componentId,color:colourOf(o),box:b,point:b?{x:b.x+b.width/2,y:b.y+b.height/2}:null,count:counted?o.quantity:1,uncountedGroup:group&&!counted};});
  return {rows,notes};
 };
 const sets:any={};
 for(const [set,use] of SETS){
  const read=await rowsOf(use);if(!read){sets[set]=null;continue;}
  const {rows,notes}=read,c=scoreCounts(truth.objects,rows),o=scorePins(judged,rows),missing=new Set(c.missing);
  const tally=(key:(t:any)=>string)=>{const t:any={};for(const obj of required){const k=key(obj);(t[k]??=[0,0])[1]++;if(!missing.has(obj.id))t[k][0]++;}return t;};
  const rowKinds:Record<string,number>={};for(const r of rows)rowKinds[r.kind]=(rowKinds[r.kind]??0)+1;
  // A structure written as one object: a row counted 1 whose box holds the centres of two or more required objects of its kind (a pile drawn as one box is one object).
  const holds=(r:any,t:any)=>{const x=t.box.x+t.box.width/2,y=t.box.y+t.box.height/2;return x>=r.box.x&&x<=r.box.x+r.box.width&&y>=r.box.y&&y<=r.box.y+r.box.height;};
  const structureRows=rows.filter((r:any)=>r.count<2&&r.box&&required.filter((t:any)=>t.kind===r.kind&&holds(r,t)).length>=2).length;
  // Counted rows whose count equals the required objects of their kind inside their box (colour not compared).
  const countedRows=rows.filter((r:any)=>r.count>=2&&r.box),countedExact=countedRows.filter((r:any)=>required.filter((t:any)=>t.kind===r.kind&&holds(r,t)).length===r.count).length;
  const px=(b:any)=>b?[b.x*truth.width,b.y*truth.height,(b.x+b.width)*truth.width,(b.y+b.height)*truth.height].map(Math.round):null;
  const problemRows=rows.flatMap((r:any)=>{const v=c.rows[r.id];return v&&(v.wrong||v.stray||(r.count>=2&&v.hits+v.excluded<r.count))?[{id:r.id,kind:r.kind,count:r.count,px:px(r.box),...v}]:[];});
  sets[set]={count:{hits:c.hits,required:c.required,hitRate:c.hitRate,wrong:c.wrong,weight:c.weight,wrongRate:c.wrongRate,overflow:c.overflow,missing:c.missing,stray:c.stray,duplicate:c.duplicate,excluded:c.excluded,unplaced:c.unplaced,pass:PASS(c),byKind:tally(t=>t.kind),bySize:tally(t=>sizeBin(t,sent.width,sent.height))},
   old:{hits:o.hits,required:o.required,hitRate:o.hitRate,wrong:o.wrong,pins:o.pins,wrongRate:o.wrongRate,pass:PASS(o)},
   ...(withRows&&use.length===1?{rowList:rows.map((r:any)=>({id:r.id,kind:r.kind,count:r.count,uncounted:r.uncountedGroup,px:px(r.box),pin:r.point?[Math.round(r.point.x*truth.width),Math.round(r.point.y*truth.height)]:null}))}:{}),
   rows:rows.length,colouredRows:rows.filter((r:any)=>r.color!==null).length,countedRows:rows.filter((r:any)=>r.count>=2).length,countedExact,structureRows,problemRows,totalMismatch:notes.filter((d:any)=>d.reason==='kind-count-mismatch').length,rowKinds,
   // G1: a kind that has required objects but not one row. G2: a group row with no count (also what the per-kind form reports as a missing count).
   skippedKinds:neededKinds.filter(k=>!rowKinds[k]),uncountedGroups:rows.filter((r:any)=>r.uncountedGroup).length+notes.filter((d:any)=>d.reason==='row-count-missing').length,formNotes:notes.map((d:any)=>d.reason)};
  if(detail)for(const r of rows){const v=c.rows[r.id];if(v&&(v.wrong||(!v.hits&&!v.excluded)))console.log('  ',name,set,r.id,r.kind,'x'+r.count,JSON.stringify(v),r.point&&[r.point.x.toFixed(3),r.point.y.toFixed(3)].join(','));}
 }
 out.photos[name]={game:truth.game,answers:path.basename(path.dirname(path.dirname(base)))+'/'+source.listWire,recordOnly:RECORD_ONLY.includes(name),required:required.length,requiredOldRule:judged.filter((t:any)=>!t.optional&&t.kind!=='other').length,oldRuleJudgedBy:grouped.length?'tile groups':'single objects',optional:truth.objects.filter((t:any)=>t.optional).length,neededKinds,reads,sets,
  minPairHits:PAIRS.every(k=>sets[k])?Math.min(...PAIRS.map(k=>sets[k].count.hits)):null,maxPairWrongRate:PAIRS.every(k=>sets[k])?Math.max(...PAIRS.map(k=>sets[k].count.wrongRate??0)):null,
  allPairsPass:PAIRS.every(k=>sets[k]?.count.pass),allSinglesPass:SINGLES.every(k=>sets[k]?.count.pass),allPairsPassOldRule:PAIRS.every(k=>sets[k]?.old.pass)};
}
// Gates over what was read. A set that could not be formed counts as not passing.
const photos=Object.entries<any>(out.photos),singleReads=photos.flatMap(([n,p])=>SINGLES.map(k=>[n,k,p.sets[k]] as const));
out.gates={
 G1:{skippedReads:singleReads.filter(([, ,s])=>!s||s.skippedKinds.length).map(([n,k,s])=>({photo:n,run:k,skipped:s?s.skippedKinds:'failed'})),reads:singleReads.length},
 G2:{uncountedGroups:singleReads.reduce((n,[, ,s])=>n+(s?.uncountedGroups??0),0),readsWithOne:singleReads.filter(([, ,s])=>s?.uncountedGroups).length},
 G3:{photos:photos.filter(([,p])=>!p.recordOnly).map(([n,p])=>({photo:n,pass:p.allPairsPass}))},
 // Amendment 2: the same gate judged on single answers (each of the three answers passes).
 G3singles:{photos:photos.filter(([,p])=>!p.recordOnly).map(([n,p])=>({photo:n,pass:p.allSinglesPass,passing:SINGLES.filter(k=>p.sets[k]?.count.pass).length}))},
 singlesOnly:{photos:photos.map(([n,p])=>({photo:n,pass:p.allSinglesPass}))},
};
// Gates over the photos that were read in this arm are also given, for a pilot that reads only some photos.
const readPhotos=photos.filter(([,p])=>p.reads.some((r:any)=>!r.failed||r.failed!=='not read'));
out.readPhotos=readPhotos.map(([n])=>n);
out.gates.G1.pass=!out.gates.G1.skippedReads.length&&singleReads.length===30;out.gates.G2.pass=out.gates.G2.uncountedGroups===0&&singleReads.every(([, ,s])=>!!s);out.gates.G3.pass=out.gates.G3.photos.every((p:any)=>p.pass);out.gates.G3singles.pass=out.gates.G3singles.photos.every((p:any)=>p.pass);
// Amendment 2, G4: no regression against the baseline's merged pairs, judged here on single answers.
if(baselineFile){const base=JSON.parse(await fs.readFile(baselineFile,'utf8'));if(base.arm!=='baseline')throw Error('not a baseline score: '+baselineFile);
 const list=Object.entries<any>(base.photos).filter(([,p])=>p.allPairsPass).map(([n])=>({photo:n,pass:!!out.photos[n]?.allSinglesPass,passing:SINGLES.filter(k=>out.photos[n]?.sets[k]?.count.pass).length}));
 out.gates.G4singles={baseline:path.basename(baselineFile),photos:list,pass:list.length>0&&list.every(p=>p.pass)};}
// Amendment 2, pilot selection: passing single answers and the sum of wrong marks over the photos read in this arm.
const readSingles=readPhotos.flatMap(([n,p]:any)=>SINGLES.map(k=>p.sets[k])),sum=(f:(s:any)=>number)=>readSingles.reduce((n:number,s:any)=>n+(s?f(s):0),0);
out.singleAnswers={answers:readSingles.length,passing:readSingles.filter((s:any)=>s?.count.pass).length,wrong:sum(s=>s.count.wrong),stray:sum(s=>s.count.stray),hits:sum(s=>s.count.hits),required:sum(s=>s.count.required),rows:sum(s=>s.rows),countedRows:sum(s=>s.countedRows),countedExact:sum(s=>s.countedExact),structureRows:sum(s=>s.structureRows)};
const usage=photos.flatMap(([,p])=>p.reads).filter((r:any)=>!r.failed);
out.cost={reads:usage.length,input:usage.reduce((n:number,r:any)=>n+r.input,0),output:usage.reduce((n:number,r:any)=>n+r.output,0),thinking:usage.reduce((n:number,r:any)=>n+r.thinking,0),meanMs:usage.length?Math.round(usage.reduce((n:number,r:any)=>n+(r.ms??0),0)/usage.length):null};
out.cost.usd=+(out.cost.input*PRICE[0]/1e6+out.cost.output*PRICE[1]/1e6).toFixed(4);out.cost.pricePerMTok=PRICE;
const text=JSON.stringify(out,null,1)+'\n';if(jsonOut)await fs.writeFile(jsonOut,text);
const pct=(v:number|null)=>v===null?'-':(100*v).toFixed(1)+'%';
for(const [name,p] of photos){
 if(!out.readPhotos.includes(name))continue;
 console.log(name+(p.recordOnly?' (record only)':''),'required',p.required,'| min pair',p.minPairHits,'max pair wrong',p.maxPairWrongRate===null?'-':(100*p.maxPairWrongRate).toFixed(1)+'%','|','| old rule',p.requiredOldRule,p.oldRuleJudgedBy,'| pairs pass:',p.allPairsPass,'| singles pass:',p.allSinglesPass,'| old-rule pairs pass:',p.allPairsPassOldRule);
 for(const [set,s] of Object.entries<any>(p.sets))console.log('   ',set.padEnd(6),s?`count ${s.count.hits}/${s.count.required} ${pct(s.count.hitRate)} wrong ${s.count.wrong}/${s.count.weight} ${pct(s.count.wrongRate)} stray ${s.count.stray}${s.count.pass?' PASS':''} | old ${s.old.hits}/${s.old.required} wrong ${s.old.wrong}/${s.old.pins}${s.old.pass?' PASS':''} | rows ${s.rows} coloured ${s.colouredRows} counted ${s.countedRows} exact ${s.countedExact} structure ${s.structureRows} skipped ${JSON.stringify(s.skippedKinds)} uncounted ${s.uncountedGroups} total-mismatch ${s.totalMismatch} ${JSON.stringify(s.count.byKind)}`:'failed');
 console.log('    reads',p.reads.map((r:any)=>r.failed?'failed':`in ${r.input} think ${r.thinking} out ${r.output} ${r.ms}ms`).join(' · '));
}
console.log('G1 no skipped kind:',out.gates.G1.pass,JSON.stringify(out.gates.G1.skippedReads.filter((r:any)=>out.readPhotos.includes(r.photo))),'(photos read:',out.readPhotos.length+')');
console.log('G2 no uncounted group:',out.gates.G2.pass,'uncounted',out.gates.G2.uncountedGroups,'in',out.gates.G2.readsWithOne,'reads');
console.log('G3 (amendment 2) eight zone photos, every single answer:',out.gates.G3singles.pass,JSON.stringify(out.gates.G3singles.photos.filter((p:any)=>out.readPhotos.includes(p.photo)).map((p:any)=>p.photo+' '+p.passing+'/3')));
if(out.gates.G4singles)console.log('G4 (amendment 2) baseline-passing photos, every single answer:',out.gates.G4singles.pass,JSON.stringify(out.gates.G4singles.photos.map((p:any)=>p.photo+' '+p.passing+'/3')));
console.log('single answers of the photos read:',JSON.stringify(out.singleAnswers));
console.log('G3 eight zone photos, all three pairs:',out.gates.G3.pass,JSON.stringify(out.gates.G3.photos.filter((p:any)=>!p.pass).map((p:any)=>p.photo)));
console.log('photos passing on every single answer:',out.gates.singlesOnly.photos.filter((p:any)=>p.pass).length,'/',photos.length);
console.log('cost',JSON.stringify(out.cost));console.log('score sha',sha(Buffer.from(text)));
