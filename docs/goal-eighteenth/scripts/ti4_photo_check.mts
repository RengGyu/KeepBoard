/**
 * 실사진 TI4 은하 점검: 손으로 찍은 타일 중심(정규화 좌표)과 눈으로 정한 참 축 좌표를 비교한다.
 * 사용: npx tsx docs/goal-eighteenth/scripts/ti4_photo_check.mts <주석 폴더>
 * 주석 파일: {imageId,width,height,tiles:[{id,x,y,trueQ,trueR,note}]} (x,y는 0..1)
 */
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fitHexLattice,type LatticePoint} from '../../../shared/hexLatticeFit.ts';

interface Tile {id:string;x:number;y:number;trueQ:number;trueR:number;note?:string}
interface Ann {imageId:string;caption?:string;width:number;height:number;tiles:Tile[]}

const hexDist=(aq:number,ar:number,bq:number,br:number)=>(Math.abs(aq-bq)+Math.abs(ar-br)+Math.abs(aq+ar-bq-br))/2;
const median=(xs:number[])=>{const s=[...xs].sort((a,b)=>a-b);return s.length?s[Math.floor(s.length/2)]:0;};

/** 고정 시드 난수(mulberry32). */
function rng(seed:number){let t=seed>>>0;return()=>{t=(t+0x6D2B79F5)>>>0;let r=Math.imul(t^(t>>>15),1|t);r^=r+Math.imul(r^(r>>>7),61|r);return((r^(r>>>14))>>>0)/4294967296;};}

/** 화면비를 펴서(x에 width/height를 곱해) 왜곡 없는 사진 좌표로 바꾼다. */
const toPoints=(ann:Ann,tiles:Tile[]):LatticePoint[]=>tiles.map(t=>({id:t.id,x:t.x*ann.width/ann.height,y:t.y}));

/** 참 이웃 쌍의 사진 거리 중앙값 = 타일 간격. */
function spacing(ann:Ann){
 const pts=toPoints(ann,ann.tiles),d:number[]=[];
 for(let i=0;i<ann.tiles.length;i++)for(let j=i+1;j<ann.tiles.length;j++){const a=ann.tiles[i],b=ann.tiles[j];
  if(hexDist(a.trueQ,a.trueR,b.trueQ,b.trueR)===1)d.push(Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y));}
 return median(d);
}

interface Result {annotated:number;fitted:number;outliers:string[];nullFit:boolean;pairs:number;mismatch:number;lostNb:number;fakeNb:number;trueNbPairs:number;maxResidual:number;examples:string[]}

function check(ann:Ann,tiles:Tile[],pts:LatticePoint[]):Result{
 const origin=tiles.find(t=>t.trueQ===0&&t.trueR===0)?.id??null;
 const fit=fitHexLattice(pts,{originId:origin});
 const base={annotated:tiles.length,pairs:0,mismatch:0,lostNb:0,fakeNb:0,trueNbPairs:0,examples:[] as string[]};
 if(!fit)return {...base,fitted:0,outliers:tiles.map(t=>t.id),nullFit:true,maxResidual:NaN};
 const byId=new Map(tiles.map(t=>[t.id,t]));
 const r:Result={...base,fitted:fit.cells.length,outliers:fit.outliers,nullFit:false,maxResidual:Math.max(...fit.cells.map(c=>c.residual))};
 for(let i=0;i<fit.cells.length;i++)for(let j=i+1;j<fit.cells.length;j++){
  const a=fit.cells[i],b=fit.cells[j],ta=byId.get(a.id)!,tb=byId.get(b.id)!;
  const df=hexDist(a.q,a.r,b.q,b.r),dt=hexDist(ta.trueQ,ta.trueR,tb.trueQ,tb.trueR);
  r.pairs++;if(dt===1)r.trueNbPairs++;
  if(df!==dt){r.mismatch++;if(r.examples.length<4)r.examples.push(`${a.id}-${b.id} 참${dt}/맞춤${df}`);}
  if(dt===1&&df!==1)r.lostNb++;
  if(dt!==1&&df===1)r.fakeNb++;
 }
 return r;
}

const fmt=(r:Result)=>r.nullFit?`annotated ${r.annotated} | fit=null`:
 `annotated ${r.annotated} | fitted ${r.fitted} | outliers ${r.outliers.length}${r.outliers.length?' ['+r.outliers.join(',')+']':''} | pairs ${r.pairs} | dist mismatch ${r.mismatch} | lost nb ${r.lostNb}/${r.trueNbPairs} | fake nb ${r.fakeNb} | max residual ${r.maxResidual.toFixed(2)}${r.examples.length?' | e.g. '+r.examples.join('; '):''}`;

/** 작은 선형계 풀이(부분 피벗 가우스). */
function solve(A:number[][],v:number[]):number[]|null{
 const n=v.length,M=A.map((row,i)=>[...row,v[i]]);
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;if(Math.abs(M[p][c])<1e-12)return null;[M[c],M[p]]=[M[p],M[c]];
  for(let r=0;r<n;r++)if(r!==c){const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k];}}
 return M.map((row,i)=>row[n]/row[i]);
}
/** 최소제곱: rows·x ≈ rhs. */
function lsq(rows:number[][],rhs:number[]){const n=rows[0].length,A=Array.from({length:n},()=>Array(n).fill(0)),v=Array(n).fill(0);
 rows.forEach((row,k)=>{for(let i=0;i<n;i++){v[i]+=row[i]*rhs[k];for(let j=0;j<n;j++)A[i][j]+=row[i]*row[j];}});return solve(A,v);}
/**
 * 참 축 좌표를 알 때(정답 대응) 가장 잘 맞는 아핀·원근(호모그래피) 변환의 잔차를 타일 간격 단위로 낸다.
 * 아핀 잔차가 크면 fitHexLattice의 아핀 가정 자체가 사진과 맞지 않는다는 뜻이다.
 */
function oracleResiduals(ann:Ann,sp:number){
 const pts=toPoints(ann,ann.tiles),plane=ann.tiles.map(t=>({X:t.trueQ+t.trueR/2,Y:t.trueR*Math.sqrt(3)/2}));
 const stats=(res:number[])=>({rms:Math.sqrt(res.reduce((s,e)=>s+e*e,0)/res.length)/sp,max:Math.max(...res)/sp});
 const ax=lsq(plane.map(p=>[1,p.X,p.Y]),pts.map(p=>p.x)),ay=lsq(plane.map(p=>[1,p.X,p.Y]),pts.map(p=>p.y));
 const affine=ax&&ay?stats(plane.map((p,i)=>Math.hypot(ax[0]+ax[1]*p.X+ax[2]*p.Y-pts[i].x,ay[0]+ay[1]*p.X+ay[2]*p.Y-pts[i].y))):null;
 // 호모그래피 h33=1 선형화(DLT) 후 결과 잔차.
 const rows:number[][]=[],rhs:number[]=[];
 plane.forEach((p,i)=>{const {x,y}=pts[i];rows.push([p.X,p.Y,1,0,0,0,-x*p.X,-x*p.Y]);rhs.push(x);rows.push([0,0,0,p.X,p.Y,1,-y*p.X,-y*p.Y]);rhs.push(y);});
 const h=lsq(rows,rhs);
 const homography=h?stats(plane.map((p,i)=>{const w=h[6]*p.X+h[7]*p.Y+1;return Math.hypot((h[0]*p.X+h[1]*p.Y+h[2])/w-pts[i].x,(h[3]*p.X+h[4]*p.Y+h[5])/w-pts[i].y);})):null;
 return {affine,homography};
}

const dir=process.argv[2];if(!dir){console.error('usage: ti4_photo_check.mts <dir>');process.exit(1);}
const files=readdirSync(dir).filter(f=>f.endsWith('.json')).sort();
const TRIALS=20;
const summary:string[]=[];
for(const f of files){
 const ann:Ann=JSON.parse(readFileSync(join(dir,f),'utf8'));
 const sp=spacing(ann);
 console.log(`\n=== ${ann.imageId} (${ann.width}x${ann.height}) spacing ${sp.toFixed(4)} (height units) ===`);
 const o=oracleResiduals(ann,sp);
 console.log(`oracle     : affine residual rms ${o.affine?.rms.toFixed(3)} max ${o.affine?.max.toFixed(3)} | homography rms ${o.homography?.rms.toFixed(3)} max ${o.homography?.max.toFixed(3)} (tile spacing units)`);
 summary.push(`${ann.imageId}\toracle\taffine rms ${o.affine?.rms.toFixed(3)} max ${o.affine?.max.toFixed(3)}\thomography rms ${o.homography?.rms.toFixed(3)} max ${o.homography?.max.toFixed(3)}`);
 const clean=check(ann,ann.tiles,toPoints(ann,ann.tiles));
 console.log('clean      :',fmt(clean));
 summary.push(`${ann.imageId}\tclean\t${clean.annotated}\t${clean.fitted}\t${clean.outliers.length}\t${clean.mismatch}/${clean.pairs}\t${clean.lostNb}\t${clean.fakeNb}`);
 // 견고성: 잡음(간격의 ±p, 축마다 균등), 20% 무작위 빼기, 둘 다. 시드 1..TRIALS 고정.
 const scenarios:[string,number,number][]=[['noise2%',0.02,0],['drop20%',0,0.2],['noise2%+drop20%',0.02,0.2],['noise5%',0.05,0],['noise10%',0.10,0],['noise15%',0.15,0]];
 for(const [name,noise,drop] of scenarios){
  let ok=0,nulls=0,fittedSum=0,annSum=0,outSum=0,mis=0,pairs=0,lost=0,fake=0;let worst='';let worstMis=-1;
  for(let s=1;s<=TRIALS;s++){
   const rand=rng(s*7919+(noise*1000|0)+(drop*100|0));
   let tiles=ann.tiles;
   if(drop>0){const k=Math.round(tiles.length*drop);const idx=tiles.map((_,i)=>i).sort(()=>0).map(i=>({i,k:rand()})).sort((a,b)=>a.k-b.k).slice(k).map(o=>o.i).sort((a,b)=>a-b);tiles=idx.map(i=>tiles[i]);}
   const pts=toPoints(ann,tiles).map(p=>({id:p.id,x:p.x+(rand()*2-1)*noise*sp,y:p.y+(rand()*2-1)*noise*sp}));
   const r=check(ann,tiles,pts);
   if(r.nullFit){nulls++;continue;}
   annSum+=r.annotated;fittedSum+=r.fitted;outSum+=r.outliers.length;mis+=r.mismatch;pairs+=r.pairs;lost+=r.lostNb;fake+=r.fakeNb;
   if(r.mismatch===0)ok++;
   if(r.mismatch>worstMis){worstMis=r.mismatch;worst=`seed${s}: `+fmt(r);}
  }
  const n=TRIALS-nulls;
  const line=`${name.padEnd(16)}: ${TRIALS} trials | null ${nulls} | all-pairs-correct ${ok}/${TRIALS} | mean fitted ${(fittedSum/Math.max(n,1)).toFixed(1)}/${(annSum/Math.max(n,1)).toFixed(1)} | mean outliers ${(outSum/Math.max(n,1)).toFixed(1)} | dist mismatch ${mis}/${pairs} | lost nb ${lost} | fake nb ${fake}`;
  console.log(line);
  if(worstMis>0)console.log(`   worst ${worst}`);
  summary.push(`${ann.imageId}\t${name}\tok ${ok}/${TRIALS}\tnull ${nulls}\tfitted ${(fittedSum/Math.max(n,1)).toFixed(1)}/${(annSum/Math.max(n,1)).toFixed(1)}\tmismatch ${mis}/${pairs}\tlost ${lost}\tfake ${fake}`);
 }
}
console.log('\n--- TSV summary ---');for(const s of summary)console.log(s);
