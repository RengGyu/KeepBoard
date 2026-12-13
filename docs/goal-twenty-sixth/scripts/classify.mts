// ROUND 26 (docs/goal-twenty-sixth/PREREG.md), free: sorts what each single answer missed into four types, from a score.mts --rows file.
// usage: npx tsx docs/goal-twenty-sixth/scripts/classify.mts <score.json> [--photos=a,b] [--json=out.json]
// For each required object that the answer missed (count rule, score.mts):
//   empty-kind  its kind has required objects in the photo but the answer has no row of that kind;
//   wrong-kind  else, a row of another kind lies on it (the row's pin is inside the object's box, or the boxes overlap with IoU >= 0.3);
//   small-edge  else, the object is small (sqrt of its area in the sent photo < 60 px, score.mts size bin) or touches the photo edge (within 1% of a side);
//   other       everything else.
// Also per answer: wrong-kind rows (a row whose pin is inside a required object of another kind and inside no required object of its own kind),
// passing (score.mts rule), objects in place, wrong marks, and TI4 command tokens found.
import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath,pathToFileURL} from 'node:url';
const file=process.argv[2],photosArg=process.argv.find(a=>a.startsWith('--photos='))?.slice(9),jsonOut=process.argv.find(a=>a.startsWith('--json='))?.slice(7);
if(!file)throw Error('usage: classify.mts <score.json> [--photos=a,b] [--json=out.json]');
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),{sentPhoto}=await import(pathToFileURL(path.join(repo,'server/ai/claudePixelBoxes.ts')).href);
const score=JSON.parse(await fs.readFile(file,'utf8')),truthRoot=path.join(process.env.HOME!,'KeepBoard-private/round21/truth');
const iou=(a:number[],b:number[])=>{const w=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0])),h=Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1])),i=w*h;return i/((a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])-i||1);};
const out:any[]=[];
for(const [name,p] of Object.entries<any>(score.photos)){
 if(photosArg&&!photosArg.split(',').includes(name))continue;
 const truth=JSON.parse(await fs.readFile(path.join(truthRoot,name+'.truth.json'),'utf8')),mime=truth.photo.endsWith('.webp')?'image/webp':'image/jpeg',sent=await sentPhoto(await fs.readFile(truth.photo),mime);
 const W=truth.width,H=truth.height,req=truth.objects.filter((t:any)=>!t.optional&&t.kind!=='other');
 const px=(t:any)=>[t.box.x*W,t.box.y*H,(t.box.x+t.box.width)*W,(t.box.y+t.box.height)*H],inside=(pin:number[]|null,t:any)=>!!pin&&pin[0]>=t.box.x*W&&pin[0]<=(t.box.x+t.box.width)*W&&pin[1]>=t.box.y*H&&pin[1]<=(t.box.y+t.box.height)*H;
 const small=(t:any)=>Math.sqrt(t.box.width*sent.width*t.box.height*sent.height)<60,edge=(t:any)=>t.box.x<=0.01||t.box.y<=0.01||t.box.x+t.box.width>=0.99||t.box.y+t.box.height>=0.99;
 for(const k of ['1','2','3']){
  const s=p.sets[k];if(!s){out.push({photo:name,run:k,failed:p.reads[Number(k)-1]?.failed??'not read'});continue;}
  if(!s.rowList)throw Error('score file has no rows: run score.mts with --rows');
  const rows=s.rowList,skipped=new Set(s.skippedKinds),types={'empty-kind':0,'wrong-kind':0,'small-edge':0,other:0} as Record<string,number>,missed:Record<string,string[]>={};
  for(const id of s.count.missing){const t=req.find((x:any)=>x.id===id);if(!t)continue;
   const type=skipped.has(t.kind)?'empty-kind':rows.some((r:any)=>r.kind!==t.kind&&r.px&&(inside(r.pin,t)||iou(r.px,px(t))>=0.3))?'wrong-kind':small(t)||edge(t)?'small-edge':'other';
   types[type]++;(missed[type]??=[]).push(id);}
  const wrongKindRows=rows.filter((r:any)=>r.pin&&req.some((t:any)=>t.kind!==r.kind&&inside(r.pin,t))&&!req.some((t:any)=>t.kind===r.kind&&inside(r.pin,t))).length;
  out.push({photo:name,run:k,pass:s.count.pass,hits:s.count.hits,required:s.count.required,wrong:s.count.wrong,missedTypes:types,missed,wrongKindRows,skippedKinds:s.skippedKinds,...(s.count.byKind.command?{command:s.count.byKind.command}:{})});
 }
}
for(const a of out)console.log(a.failed?`${a.photo} ${a.run} FAILED ${a.failed}`:`${a.photo.padEnd(30)} ${a.run} ${a.pass?'PASS':'fail'} in-place ${a.hits}/${a.required} wrong ${a.wrong} | empty ${a.missedTypes['empty-kind']} wrong-kind ${a.missedTypes['wrong-kind']} small-edge ${a.missedTypes['small-edge']} other ${a.missedTypes.other} | wrong-kind rows ${a.wrongKindRows}${a.command?' | command '+a.command.join('/'):''}`);
const ok=out.filter(a=>!a.failed),sum=(f:(a:any)=>number)=>ok.reduce((n,a)=>n+f(a),0);
const total={answers:out.length,read:ok.length,passing:sum(a=>a.pass?1:0),hits:sum(a=>a.hits),required:sum(a=>a.required),wrong:sum(a=>a.wrong),empty:sum(a=>a.missedTypes['empty-kind']),wrongKind:sum(a=>a.missedTypes['wrong-kind']),smallEdge:sum(a=>a.missedTypes['small-edge']),other:sum(a=>a.missedTypes.other),wrongKindRows:sum(a=>a.wrongKindRows),answersWithEmptyKind:ok.filter(a=>a.skippedKinds.length).length,maxWrongKindRows:Math.max(0,...ok.map(a=>a.wrongKindRows))};
console.log('total',JSON.stringify(total));
if(jsonOut)await fs.writeFile(jsonOut,JSON.stringify({score:path.basename(file),answers:out,total},null,1)+'\n');
