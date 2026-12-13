// ROUND 26, free: counts answers whose rows all carry the selected area (request.areaId) against answers that also list the other areas of the public scene. Run from ~/KeepBoard-private: node <repo>/docs/goal-twenty-sixth/scripts/areas.cjs
const fs=require('fs'),path=require('path');
const rowsOf=(dir)=>{ // returns {rows:[{k,ar}],selected}
 const plan=JSON.parse(fs.readFileSync(dir+'/plan.json'));const selected=plan.request.areaId;
 let files=fs.readdirSync(dir).filter(f=>/^gemini(-\d+)?\.json$/.test(f));
 if(files.length){if(files.length!==1)return null;const g=JSON.parse(fs.readFileSync(dir+'/'+files[0]));let a;try{a=JSON.parse(g.candidates[0].content.parts.filter(p=>!p.thought).map(p=>p.text).join(''));}catch{return null;}
  const rows=a.rows?a.rows:Object.entries(a.kinds??{}).flatMap(([k,l])=>Array.isArray(l)?l.map(r=>({...r,k:+k.slice(1)})):[]);return {rows,selected};}
 if(fs.existsSync(dir+'/native.sse')){let text='';for(const line of fs.readFileSync(dir+'/native.sse','utf8').split('\n')){if(!line.startsWith('data:'))continue;try{const e=JSON.parse(line.slice(5));if(e.type==='content_block_delta'&&e.delta?.type==='text_delta')text+=e.delta.text;}catch{}}
  let a;try{a=JSON.parse(text);}catch{return null;}const rows=Object.entries(a.kinds??{}).flatMap(([k,l])=>Array.isArray(l)?l.map(r=>({...r,k:+k.slice(1)})):(l.rows??[]).map(r=>({...r,k:+k.slice(1)})));return {rows,selected};}
 return null;};
const tally=(label,dirs,score)=>{let only=0,union=0,onlyPass=0,unionPass=0,n=0;const per=[];
 for(const [dir,photo,run] of dirs){if(!fs.existsSync(dir+'/plan.json'))continue;const r=rowsOf(dir);if(!r||!r.rows.length)continue;n++;const other=r.rows.filter(x=>x.ar!==r.selected).length;const pass=score?.photos?.[photo]?.sets?.[run]?.count?.pass;
  if(other===0){only++;if(pass)onlyPass++;}else{union++;if(pass)unionPass++;}per.push(photo.slice(0,14)+run+':'+(other===0?'ONLY':other+'/'+r.rows.length));}
 console.log(label,'answers',n,'| selected-area-only',only,'(pass '+onlyPass+')','| with other areas',union,'(pass '+unionPass+')');return per;};
const photos=['agricola-9104426-large','agricola-9315170','sagrada-9690360-large','sagrada-user20190811','space-base-9483035','space-base-9713898-large','splendor-duel-9761570-large','splendor-duel-9795357','twilight-imperium-4-3704115','twilight-imperium-4-3788023-large'];
const dirs=(root,suffix,ps=photos)=>ps.flatMap(p=>['','--r2','--r3'].map((s,i)=>[root+'/'+p+'--product-'+suffix+s,p,String(i+1)]));
const S=f=>JSON.parse(fs.readFileSync(f));
const pilot=['twilight-imperium-4-3704115','agricola-9104426-large'];
let per=tally('24회차 f38 기준(10장)',dirs('round24/reads','v24f38'),S('round25/scores/f38-B.json'));console.log('  ',per.join(' '));
tally('25회차 f38-T 생각↑(시범)',dirs('round25/reads','v25f38-T',pilot),S('round25/scores/f38-T.json'));
tally('25회차 f38-R 해상도↑(시범)',dirs('round25/reads','v25f38-R',pilot),S('round25/scores/f38-R.json'));
tally('26회차 F1(시범)',dirs('round26/reads','v26f38-F1',pilot),S('round26/scores/f38-F1.json'));
// Sonnet
const s23=S('round23/scores/s23.json');const sd=photos.flatMap(p=>{const base=s23.photos[p].answers.startsWith('round21')?'round21/reads/'+p+'--product-v21d':'round20/reads/'+p+'--product-v20d';return ['','--r2','--r3'].map((s,i)=>[base+s,p,String(i+1)]);});
per=tally('Sonnet(10장)',sd,s23);console.log('  ',per.join(' '));
