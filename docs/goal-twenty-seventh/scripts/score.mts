// ROUND 27 CATAN CHECK: count-level scoring of the saved readings against the sealed truth (docs/goal-twenty-seventh/PREREG.md). No network.
// usage: npx tsx docs/goal-twenty-seventh/scripts/score.mts [--json=out.json]
import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),root=path.join(process.env.HOME!,'KeepBoard-private/round27');
const {colourName}=await import(pathToFileURL(path.join(repo,'shared/colourWords.ts')).href);
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex'),jsonOut=process.argv.find(a=>a.startsWith('--json='))?.slice(7);
const seals=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'));
const TERRAIN:Record<string,string>={mountains:'mountains',mountain:'mountains',ore:'mountains',forest:'forest',lumber:'forest',pasture:'pasture',wool:'pasture',fields:'fields',field:'fields',grain:'fields',hills:'hills',hill:'hills',brick:'hills',desert:'desert'};
const COLOURS=['red','blue','white'],colourOf=(c:unknown)=>{const n=c==null?null:colourName(String(c));return n&&COLOURS.includes(n)?n:n==null?'unknown':'other:'+n;};
const overlap=(a:Record<string,number>,b:Record<string,number>)=>Object.keys(a).reduce((s,k)=>s+Math.min(a[k],b[k]??0),0);
const tally=(xs:string[])=>xs.reduce((t:any,x)=>(t[x]=(t[x]??0)+1,t),{});
const out:any={version:'round27-score-v1',photos:{}};
for(const name of Object.keys(seals).sort()){
 const tb=await fs.readFile(path.join(root,'truth',name+'.truth.json'));if(sha(tb)!==seals[name].truthSHA)throw Error('truth changed: '+name);
 const truth=JSON.parse(tb.toString()),dir=path.join(root,'reads',name+'--product-v27');
 const outcome=JSON.parse(await fs.readFile(path.join(dir,'outcome.json'),'utf8').catch(()=>'null'));
 if(!outcome?.ok){out.photos[name]={read:false,error:outcome?.error??'not read'};continue;}
 const rows=JSON.parse(await fs.readFile(path.join(dir,'rows.json'),'utf8')),by=(k:string)=>rows.filter((r:any)=>r.kind===k);
 const terrain=tally(by('terrain').map((r:any)=>TERRAIN[String(r.variant??'').toLowerCase()]??'unknown'));
 const numbers=tally(by('number-token').map((r:any)=>String(r.number??'unknown'))),truthNumbers=tally(truth.numbers.map(String));
 const pieces:any={};for(const kind of ['road','settlement','city'])for(const r of by(kind)){const c=colourOf(r.colour);(pieces[c]??={road:0,settlement:0,city:0})[kind]++;}
 const colourRows:any={};let pieceHits=0,pieceTruth=0,buildingExact=true,roadsWithinOne=true,typeExact=true;
 for(const c of new Set([...Object.keys(truth.pieces),...Object.keys(pieces)])){
  const t=truth.pieces[c]??{settlement:0,road:0},r=pieces[c]??{road:0,settlement:0,city:0},tb=(t.settlement??0)+(t.city??0),rb=r.settlement+r.city;
  colourRows[c]={truth:{buildings:tb,roads:t.road??0},read:{buildings:rb,settlements:r.settlement,cities:r.city,roads:r.road}};
  pieceTruth+=tb+(t.road??0);pieceHits+=Math.min(tb,rb)+Math.min(t.road??0,r.road);
  if(rb!==tb)buildingExact=false;if(Math.abs(r.road-(t.road??0))>1)roadsWithinOne=false;if(r.settlement!==(t.settlement??0)||r.city!==(t.city??0))typeExact=false;}
 const other=rows.filter((r:any)=>!['terrain','number-token','robber','road','settlement','city'].includes(r.kind));
 const s={read:true,rows:rows.length,ms:outcome.ms,usage:outcome.usage,
  terrain:{read:terrain,hits:overlap(truth.terrain,terrain),of:19,rows:by('terrain').length},
  numbers:{read:numbers,hits:overlap(truthNumbers,numbers),of:18,rows:by('number-token').length},
  robber:{rows:by('robber').length},
  pieces:{byColour:colourRows,hits:pieceHits,of:pieceTruth,rows:by('road').length+by('settlement').length+by('city').length},
  otherRows:tally(other.map((r:any)=>r.kind))} as any;
 s.gates={terrain:s.terrain.hits>=18&&s.terrain.rows<=20,numbers:s.numbers.hits>=17&&s.numbers.rows<=19,robber:s.robber.rows===1,buildings:buildingExact,roads:roadsWithinOne};
 s.pass=Object.values(s.gates).every(Boolean);s.typeExact=typeExact;
 out.photos[name]=s;
}
const ps=Object.values<any>(out.photos).filter(p=>p.read);
out.summary={read:ps.length,pass:ps.filter(p=>p.pass).length,usd:+ps.reduce((n,p)=>n+p.usage.input*2/1e6+p.usage.output*10/1e6,0).toFixed(4),meanSeconds:ps.length?+(ps.reduce((n,p)=>n+p.ms,0)/ps.length/1000).toFixed(1):null};
const text=JSON.stringify(out,null,1)+'\n';if(jsonOut)await fs.writeFile(jsonOut,text);
for(const [n,p] of Object.entries<any>(out.photos)){if(!p.read){console.log(n,'not read:',p.error);continue;}
 console.log(n,p.pass?'PASS':'fail',JSON.stringify(p.gates),'| terrain',p.terrain.hits+'/19 rows',p.terrain.rows,'| numbers',p.numbers.hits+'/18 rows',p.numbers.rows,'| robber',p.robber.rows,'| pieces',p.pieces.hits+'/'+p.pieces.of,'rows',p.pieces.rows,JSON.stringify(p.pieces.byColour),'| other',JSON.stringify(p.otherRows),'|',Math.round(p.ms/1000)+'s');}
console.log('summary',JSON.stringify(out.summary),'score sha',sha(Buffer.from(text)));
