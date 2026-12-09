// Free: no network. Round 21 success criteria (docs/goal-twenty-first/PREREG.md) over a score of arm d21 on the round 21 truth:
//   npx tsx docs/goal-twentieth/scripts/score.mts d21 --truthRoot=$HOME/KeepBoard-private/round21 --rows --json=<file>
//   npx tsx docs/goal-twenty-first/scripts/check.mts <file>
// Every one of the nine single answers must: reach 90% in place with at most 5% wrong (count scoring), skip no kind, have no uncounted group;
// on the Splendor Duel photo write each of the four decks as exactly one cards row with q=1; on the Agricola photo write fences one per side.
import fs from 'node:fs';import path from 'node:path';
const file=process.argv[2],root=path.join(process.env.HOME!,'KeepBoard-private/round21');
const s=JSON.parse(fs.readFileSync(file,'utf8'));if(s.arm!=='d21'||s.truthRoot!=='round21')throw Error('not an arm d21 score on the round 21 truth: '+file);
const PHOTOS=['splendor-duel-9761570-large','agricola-9315170','sagrada-user20190811'],PILES=['g29','g34','g35','g36'];
const truth=(n:string)=>JSON.parse(fs.readFileSync(path.join(root,'truth',n+'.truth.json'),'utf8'));
const px=(t:any,o:any)=>[o.box.x*t.width,o.box.y*t.height,(o.box.x+o.box.width)*t.width,(o.box.y+o.box.height)*t.height];
const inBox=(p:number[],b:number[])=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3],centre=(b:number[])=>[(b[0]+b[2])/2,(b[1]+b[3])/2];
const out:any={version:'round21-check-v1',score:path.basename(file),photos:{}};let all=true;
for(const n of PHOTOS){const t=truth(n),p=s.photos[n];out.photos[n]={};
 for(const run of ['1','2','3']){const set=p?.sets?.[run],r:any={answered:!!set};
  if(set){
   if(!Array.isArray(set.rowList))throw Error('score was made without --rows');
   r.inPlace=`${set.count.hits}/${set.count.required}`;r.wrong=`${set.count.wrong}/${set.count.weight}`;r.scorePass=set.count.pass;r.skipped=set.skippedKinds;r.uncounted=set.uncountedGroups;
   const rows=set.rowList;
   if(n==='splendor-duel-9761570-large'){
    // A deck is written as one: exactly one cards row has its pin inside the deck's truth box, and its q is 1.
    r.piles=PILES.map(id=>{const b=px(t,t.objects.find((o:any)=>o.id===id)),on=rows.filter((x:any)=>x.kind==='cards'&&x.pin&&inBox(x.pin,b));return {id,rows:on.length,q:on.map((x:any)=>x.count)};});
    r.pilesOk=r.piles.every((x:any)=>x.rows===1&&x.q[0]===1);}
   if(n==='agricola-9315170'){
    // Fence rows: rows of the fence kind (people) whose pin is inside a fence truth box (f1..f9) and not inside another required people truth.
    // One per side: their pieces add up to at most 9, and no side gets 2 or more (a row goes to the side whose box centre is nearest among the boxes holding its pin).
    const fences=t.objects.filter((o:any)=>/^f\d+$/.test(o.id)).map((o:any)=>({id:o.id,b:px(t,o)})),others=t.objects.filter((o:any)=>o.kind==='people'&&!/^f\d+$/.test(o.id)&&!o.optional).map((o:any)=>px(t,o));
    const on=rows.filter((x:any)=>x.kind==='people'&&x.pin&&fences.some((f:any)=>inBox(x.pin,f.b))&&!others.some((b:number[])=>inBox(x.pin,b)));
    const per:Record<string,number>={};for(const x of on){const d=(f:any)=>Math.hypot(centre(f.b)[0]-x.pin[0],centre(f.b)[1]-x.pin[1]);const f=fences.filter((f:any)=>inBox(x.pin,f.b)).sort((a:any,b:any)=>d(a)-d(b))[0];per[f.id]=(per[f.id]??0)+x.count;}
    r.fenceRows=on.length;r.fencePieces=on.reduce((a:number,x:any)=>a+x.count,0);r.perSide=per;r.sides=fences.length;
    r.fenceOk=r.fencePieces<=fences.length&&Object.values(per).every(v=>v<=1);}
   r.ok=r.scorePass&&!r.skipped.length&&r.uncounted===0&&(r.pilesOk??true)&&(r.fenceOk??true);
  }else r.ok=false;
  all&&=r.ok;out.photos[n][run]=r;
  console.log(n,run,set?`in place ${r.inPlace} wrong ${r.wrong} score ${r.scorePass?'PASS':'fail'} skipped ${r.skipped.length} uncounted ${r.uncounted}`+(r.piles?` piles ${JSON.stringify(r.piles.map((x:any)=>x.id+':'+x.rows+'row q'+x.q.join(',')))} ${r.pilesOk?'OK':'NO'}`:'')+(r.perSide?` fences rows ${r.fenceRows} pieces ${r.fencePieces}/${r.sides} per side ${JSON.stringify(r.perSide)} ${r.fenceOk?'OK':'NO'}`:''):'not read','=>',r.ok?'PASS':'FAIL');
 }}
out.pass=all;console.log('ROUND 21 CRITERIA:',all?'PASS':'FAIL');
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(out,null,1)+'\n');
