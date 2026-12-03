// Free: replays saved responses through the current code (no network) and scores pins against sealed ground truth.
// usage: npx tsx docs/goal-nineteenth/scripts/score.mts <dev|sealed> <condition> [--detail]
import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const [split,condition,flag]=process.argv.slice(2);if(!['dev','sealed'].includes(split)||!condition)throw Error('usage: score.mts <dev|sealed> <condition> [--detail]');
globalThis.fetch=async()=>{throw Error('no network in replay');};
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),root=path.join(process.env.HOME!,'KeepBoard-private/round19');
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {ClaudeGameReader}=await L('server/ai/claudeGameReader.ts');const {analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {mapObservationRegion}=await L('shared/photoGeometry.ts');const {photoMapFor}=await L('shared/photoMapProjection.ts');const {scorePins,groupByTile}=await L('tools/photo-map/pinScore.ts');
const seals=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8')),out:any[]=[];
const colourOf=(o:any)=>{const v=['observedColor','dieColor'].map(id=>o.properties?.[id]).find((p:any)=>p?.state==='observed');return v?String(v.value):null;};
for(const name of Object.keys(seals).filter(n=>seals[n].split===split).sort()){
 const bytes=await fs.readFile(path.join(root,split,name+'.truth.json'));if(sha(bytes)!==seals[name].truthSHA)throw Error('truth changed after sealing: '+name);
 const truth=JSON.parse(bytes.toString()),dir=path.join(root,'reads',split,name+'--'+condition);
 const native=await fs.readFile(path.join(dir,'native.sse')).catch(()=>null);if(!native){out.push({name,game:truth.game,status:'no-response'});continue;}
 const plan=JSON.parse(await fs.readFile(path.join(dir,'plan.json'),'utf8')),image=await fs.readFile(truth.photo),e=plan.request.images[0];
 const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game)));
 const reader=new ClaudeGameReader({identity:plan.reader,key:async()=>'offline',fetch:(async()=>new Response(native,{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch});
 let result:any;try{result=await analyzeHostedObservation({plan,pack,reader,session:{},turnInstanceId:'round-19-replay',evidence:[{id:e.evidenceId,scope:'public',captureEpoch:plan.request.scope.captureEpoch}],readImage:async()=>({data:image,mimeType:truth.photo.endsWith('.webp')?'image/webp':'image/jpeg'})});}
 catch(err){out.push({name,game:truth.game,status:'read-failed',error:String(err).slice(0,300)});continue;}
 const r=result.observationReceipts[0];
 const pins=r.result.observations.map((o:any)=>{let b:any=null;try{b=mapObservationRegion(o,r.request,r.transforms);}catch{}return {id:o.ref,kind:o.componentId,color:colourOf(o),point:b?{x:b.x+b.width/2,y:b.y+b.height/2}:null};});
 out.push({name,game:truth.game,status:r.result.completion,nativeSHA:sha(native),...scorePins(truth.objects,pins)});
 const kindsOf=(objects:any[],missing:string[])=>{const k:any={};for(const t of objects)if(!t.optional&&t.kind!=='other'){const v=k[t.kind]??=[0,0];v[1]++;if(!missing.includes(t.id))v[0]++;}return Object.entries(k).map(([id,v]:any)=>id+' '+v[0]+'/'+v[1]).join(', ');};
 const atEdge=(t:any)=>Math.min(t.box.x,t.box.y,1-t.box.x-t.box.width,1-t.box.y-t.box.height)<0.003,base=out.at(-1),inner=truth.objects.filter((t:any)=>!t.optional&&t.kind!=='other'&&!atEdge(t));
 base.byKind=kindsOf(truth.objects,base.missing);base.innerHits=inner.filter((t:any)=>!base.missing.includes(t.id)).length;base.innerRequired=inner.length;
 const map=photoMapFor(truth.game),grouped=map?.groupedComponentIds??[];if(grouped.length){const g=groupByTile(truth.objects,grouped,map.tileComponentId),gs=scorePins(g,pins);base.byTile={hits:gs.hits,required:gs.required,wrong:gs.wrong,stray:gs.stray,duplicate:gs.duplicate,pins:gs.pins,byKind:kindsOf(g,gs.missing)};}
 if(flag==='--detail'){const last=out.at(-1),byKind:any={};for(const t of truth.objects)if(!t.optional&&t.kind!=='other'){const k=byKind[t.kind]??={required:0,missing:0};k.required++;if(last.missing.includes(t.id))k.missing++;}console.log(name,JSON.stringify(byKind));for(const p of pins)if(!['hit','excluded'].includes(last.verdicts[p.id]))console.log('  ',last.verdicts[p.id],p.id,p.kind,p.color,p.point&&[p.point.x.toFixed(3),p.point.y.toFixed(3)].join(','));}
}
const pct=(a:number,b:number)=>b?(100*a/b).toFixed(1)+'%':'-';
console.log('| photo | hit | wrong | stray | duplicate | missing | no box | left out | status |');console.log('|---|---|---|---|---|---|---|---|---|');
for(const o of out)console.log(o.required===undefined?`| ${o.name} | - | - | - | - | - | - | - | ${o.status} ${o.error??''} |`:`| ${o.name} | ${o.hits}/${o.required} ${pct(o.hits,o.required)} | ${o.wrong}/${o.pins} ${pct(o.wrong,o.pins)} | ${o.stray} | ${o.duplicate} | ${o.missing.length} | ${o.unplaced} | ${o.excluded} | ${o.status} |`);
for(const o of out)if(o.byKind){console.log('-',o.name,'| by kind:',o.byKind,'| without cut-off objects',o.innerHits+'/'+o.innerRequired);if(o.byTile)console.log('    grouped by tile:',o.byTile.hits+'/'+o.byTile.required,'wrong',o.byTile.wrong+'/'+o.byTile.pins,'stray',o.byTile.stray,'duplicate',o.byTile.duplicate,'|',o.byTile.byKind);}
const text=JSON.stringify(out,null,1)+'\n';await fs.mkdir(path.join(root,'scores'),{recursive:true});await fs.writeFile(path.join(root,'scores',split+'-'+condition+'.json'),text);console.log('result sha',sha(Buffer.from(text)).slice(0,16));
