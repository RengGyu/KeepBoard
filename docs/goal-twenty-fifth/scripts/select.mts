// ROUND 25 (docs/goal-twenty-fifth/PREREG.md), free: ranks the conditions of each model on the pilot answers and applies the written rules.
// usage: npx tsx docs/goal-twenty-fifth/scripts/select.mts stageA   -> writes combos.json (the one combination per model, if any)
//        npx tsx docs/goal-twenty-fifth/scripts/select.mts final    -> writes chosen.json (the setting each model is read with in the full run)
//        npx tsx docs/goal-twenty-fifth/scripts/select.mts report   -> full-run verdict of the chosen settings (zone photos passed)
// Needs scores/<condition>.json from score.mts for every condition.
import fs from 'node:fs';import path from 'node:path';
import {STAGE_A,combos,conditions,PILOT,ZONE,RECORD_ONLY,MODELS,ROOT,type Condition,type Change} from './conditions.mts';
const mode=process.argv[2];if(!['stageA','final','report'].includes(mode))throw Error('usage: select.mts <stageA|final|report>');
const score=(code:string)=>{const f=path.join(ROOT,'scores',code+'.json');return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;};
const SINGLES=['1','2','3'],PAIRS=['1+2','1+3','2+3'];
export interface Candidate {code:string;m:string;merge:boolean;pass:number;hits:number;wrong:number;answers:number;usdPerPhoto:number;msPerRead:number|null}
/** Six pilot answers of a condition: the three single answers of both pilot photos, or (merge) the three pairs of both. A missing answer is not passing and adds no hits. */
function candidate(cond:Condition,merge:boolean):Candidate{
 const s=score(cond.code),sets=PILOT.flatMap(p=>(merge?PAIRS:SINGLES).map(k=>s?.photos?.[p]?.sets?.[k]??null)),reads=PILOT.flatMap(p=>(s?.photos?.[p]?.reads??[]).filter((r:any)=>!r.failed));
 const price=s?.cost?.pricePerMTok??[0,0],usd=reads.length?reads.reduce((a:number,r:any)=>a+r.input*price[0]/1e6+r.output*price[1]/1e6,0)/reads.length:0;
 return {code:cond.code,m:cond.m,merge,answers:sets.filter(Boolean).length,pass:sets.filter(x=>x?.count.pass).length,hits:sets.reduce((a,x)=>a+(x?.count.hits??0),0),wrong:sets.reduce((a,x)=>a+(x?.count.wrong??0),0),
  usdPerPhoto:+(usd*(merge?2:1)).toFixed(5),msPerRead:reads.length?Math.round(reads.reduce((a:number,r:any)=>a+(r.ms??0),0)/reads.length):null};
}
/** Better first: more passing answers, then a larger (objects in place minus wrong marks), then fewer wrong marks, then cheaper, then one reading before two. */
const quality=(a:Candidate,b:Candidate)=>b.pass-a.pass||(b.hits-b.wrong)-(a.hits-a.wrong)||a.wrong-b.wrong;
const order=(a:Candidate,b:Candidate)=>quality(a,b)||a.usdPerPhoto-b.usdPerPhoto||Number(a.merge)-Number(b.merge)||a.code.localeCompare(b.code);
const show=(c:Candidate)=>`${c.code}${c.merge?'+2reads':''} pass ${c.pass}/6 in-place ${c.hits} wrong ${c.wrong} answers ${c.answers} usd/photo ${c.usdPerPhoto} ms ${c.msPerRead}`;
if(mode==='stageA'){
 const out:{m:string;change:Change;from:string[]}[]=[];
 for(const m of Object.keys(MODELS)){
  const mine=STAGE_A.filter(c=>c.m===m),base=candidate(mine.find(c=>c.factor==='base')!,false),singles=mine.filter(c=>c.factor!=='base').map(c=>({cond:c,cand:candidate(c,false)}));
  console.log('==',m,MODELS[m]);console.log('  base    ',show(base));for(const x of singles)console.log('  ',x.cond.factor.padEnd(8),show(x.cand),quality(x.cand,base)<0?'BETTER than base':'');
  // A change counts when its condition is better than the base in quality (cost is not quality). Of several thinking levels the best one counts.
  const better=singles.filter(x=>quality(x.cand,base)<0),byFactor=new Map<string,typeof better[number]>();
  for(const x of better.sort((a,b)=>order(a.cand,b.cand)))if(!byFactor.has(x.cond.factor))byFactor.set(x.cond.factor,x);
  if(byFactor.size>=2){const picked=[...byFactor.values()];out.push({m,change:Object.assign({},...picked.map(x=>x.cond.change)),from:picked.map(x=>x.cond.code)});console.log('  combination:',picked.map(x=>x.cond.code).join(' + '));}
  else console.log('  no combination ('+byFactor.size+' change'+(byFactor.size===1?'':'s')+' better than base)');
 }
 fs.writeFileSync(path.join(ROOT,'combos.json'),JSON.stringify(out,null,1)+'\n');console.log('combos.json',JSON.stringify(out));
}
if(mode==='final'){
 const chosen:any[]=[];
 for(const m of Object.keys(MODELS)){
  const cands=conditions().filter(c=>c.m===m).flatMap(c=>[candidate(c,false),candidate(c,true)]).sort(order),top=cands[0];
  console.log('==',m,MODELS[m]);for(const c of cands)console.log('  ',show(c));
  // A model whose best setting has no object in place in the pilot has no usable answer: it is not read in the full run.
  if(top.hits===0){console.log('  OUT: no usable pilot answer');chosen.push({m,model:MODELS[m],out:true});continue;}
  const cond=conditions().find(c=>c.code===top.code)!;chosen.push({m,model:MODELS[m],code:top.code,merge:top.merge,change:cond.change,reuse24:cond.reuse24??null,pilot:top});console.log('  CHOSEN:',show(top));
 }
 fs.writeFileSync(path.join(ROOT,'chosen.json'),JSON.stringify(chosen,null,1)+'\n');
}
if(mode==='report'){
 const chosen=JSON.parse(fs.readFileSync(path.join(ROOT,'chosen.json'),'utf8'));
 for(const c of chosen){
  if(c.out){console.log('==',c.m,c.model,'OUT (no usable pilot answer): 0/8');continue;}
  const s=score(c.code),keys=c.merge?PAIRS:SINGLES,passes=(p:string)=>keys.every(k=>s.photos[p]?.sets?.[k]?.count.pass);
  console.log('==',c.m,c.model,c.code+(c.merge?'+2reads':''),'zone photos passed',ZONE.filter(passes).length+'/8');
  for(const p of [...ZONE,...RECORD_ONLY])console.log('  ',p.padEnd(34),RECORD_ONLY.includes(p)?'(record only)':'',keys.map(k=>{const x=s.photos[p]?.sets?.[k]?.count;return x?`${x.hits}/${x.required}·${x.wrong}${x.pass?'✓':'✗'}`:'failed';}).join(' '));
  console.log('   cost',JSON.stringify(s.cost));
 }
}
