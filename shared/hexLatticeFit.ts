/**
 * 사진 속 육각 타일 중심들로 육각 격자를 맞춘다. 게임별 칸 자산 없이 "어느 타일이 어느 칸 옆인지"를 사진에서 직접 얻는다.
 * 사진 좌표(0..1 정규화 또는 픽셀)는 원근 때문에 기울어 있으므로 격자를 아핀 변환으로 맞추고(RANSAC으로 이상치 제거),
 * 타일마다 축 좌표(q,r)를 낸다. 결과 위치는 추정이며 판 방향은 사진 방향을 그대로 따른다.
 */
export interface LatticePoint {id:string;x:number;y:number}
export interface Point {x:number;y:number}
export interface LatticeCell {id:string;q:number;r:number;residual:number}
export interface HexLatticeFit {
 /** 원점 칸(q=0,r=0)의 사진 좌표와 두 이웃 방향 벡터(사진 좌표). b는 a에서 60° 돌아간 이웃이다. */
 origin:Point;a:Point;b:Point;
 cells:LatticeCell[];
 /** 격자에 맞지 않거나 같은 칸을 다른 타일이 더 잘 차지한 점. */
 outliers:string[];
 /** 사진에서 a 방향의 각도(라디안). 반듯한 맵을 사진과 같은 방향으로 그릴 때 쓴다. */
 renderAngle:number;
 /** 원근 변환으로 맞췄으면 사진→반듯한 평면 변환과 원래 원점(이동 전 칸). 칸 찾기에 쓴다. */
 toPlane?:{h:number[];origin:{q:number;r:number}};
}
export interface HexLocation {q:number;r:number;residual:number}

const sub=(p:Point,q:Point):Point=>({x:p.x-q.x,y:p.y-q.y});
const len=(p:Point)=>Math.hypot(p.x,p.y);
const cross=(p:Point,q:Point)=>p.x*q.y-p.y*q.x;
const median=(xs:number[])=>{const s=[...xs].sort((a,b)=>a-b);return s[Math.floor(s.length/2)];};

/** 축 좌표의 실수 값을 가장 가까운 육각 칸으로 반올림한다(큐브 좌표 반올림). */
export function hexRound(q:number,r:number):{q:number;r:number}{
 const x=q,z=r,y=-x-z;let rx=Math.round(x),ry=Math.round(y),rz=Math.round(z);
 const dx=Math.abs(rx-x),dy=Math.abs(ry-y),dz=Math.abs(rz-z);
 if(dx>dy&&dx>dz)rx=-ry-rz;else if(dy<=dz)rz=-rx-ry;
 return {q:rx+0,r:rz+0};
}

function toLattice(origin:Point,a:Point,b:Point,p:Point){
 const det=cross(a,b);if(Math.abs(det)<1e-12)return null;
 const d=sub(p,origin);return {q:cross(d,b)/det,r:cross(a,d)/det};
}
const fromLattice=(origin:Point,a:Point,b:Point,q:number,r:number):Point=>({x:origin.x+q*a.x+r*b.x,y:origin.y+q*a.y+r*b.y});

function evaluate(points:readonly LatticePoint[],origin:Point,a:Point,b:Point,tolerance:number){
 const scale=(len(a)+len(b))/2,cells:LatticeCell[]=[];
 for(const p of points){
  const f=toLattice(origin,a,b,p);if(!f)return null;
  const {q,r}=hexRound(f.q,f.r),residual=len(sub(p,fromLattice(origin,a,b,q,r)))/scale;
  if(residual<=tolerance)cells.push({id:p.id,q,r,residual});
 }
 return cells;
}

/** 최소제곱으로 p = O + q·a + r·b 를 다시 맞춘다. */
function refine(points:readonly LatticePoint[],cells:readonly LatticeCell[]){
 if(cells.length<3)return null;
 const byId=new Map(points.map(p=>[p.id,p]));
 const m=[[0,0,0],[0,0,0],[0,0,0]],vx=[0,0,0],vy=[0,0,0];
 for(const c of cells){const p=byId.get(c.id)!,row=[1,c.q,c.r];for(let i=0;i<3;i++){vx[i]+=row[i]*p.x;vy[i]+=row[i]*p.y;for(let j=0;j<3;j++)m[i][j]+=row[i]*row[j];}}
 const solve=(v:number[])=>{
  const A=m.map((row,i)=>[...row,v[i]]);
  for(let c=0;c<3;c++){let piv=c;for(let r=c+1;r<3;r++)if(Math.abs(A[r][c])>Math.abs(A[piv][c]))piv=r;if(Math.abs(A[piv][c])<1e-12)return null;[A[c],A[piv]]=[A[piv],A[c]];
   for(let r=0;r<3;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let k=c;k<4;k++)A[r][k]-=f*A[c][k];}}
  return A.map((row,i)=>row[3]/row[i]);
 };
 const sx=solve(vx),sy=solve(vy);if(!sx||!sy)return null;
 return {origin:{x:sx[0],y:sy[0]},a:{x:sx[1],y:sy[1]},b:{x:sx[2],y:sy[2]}};
}

const SQ=Math.sqrt(3)/2;
/** 반듯한 평면에서 칸 중심(칸 간격 1). */
const ideal=(q:number,r:number):Point=>({x:q+r*0.5,y:r*SQ});
const fromIdeal=(u:Point)=>{const r=u.y/SQ;return {q:u.x-r*0.5,r};};
function solveN(a:number[][],b:number[]):number[]|null{
 const n=b.length,m=a.map((row,i)=>[...row,b[i]]);
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(m[r][c])>Math.abs(m[p][c]))p=r;if(Math.abs(m[p][c])<1e-12)return null;[m[c],m[p]]=[m[p],m[c]];
  for(let r=0;r<n;r++){if(r===c)continue;const f=m[r][c]/m[c][c];for(let k=c;k<=n;k++)m[r][k]-=f*m[c][k];}}
 return m.map((row,i)=>row[n]/row[i]);
}
/** 최소제곱 원근 변환(호모그래피) from→to. 점이 4개 미만이면 null. */
function fitHomography(pairs:readonly {from:Point;to:Point}[]):number[]|null{
 if(pairs.length<4)return null;
 const n=8,ata=Array.from({length:n},()=>Array(n).fill(0)),atb=Array(n).fill(0);
 const add=(row:number[],v:number)=>{for(let i=0;i<n;i++){atb[i]+=row[i]*v;for(let j=0;j<n;j++)ata[i][j]+=row[i]*row[j];}};
 for(const {from:f,to:t} of pairs){add([f.x,f.y,1,0,0,0,-f.x*t.x,-f.y*t.x],t.x);add([0,0,0,f.x,f.y,1,-f.x*t.y,-f.y*t.y],t.y);}
 return solveN(ata,atb);
}
const applyH=(h:number[],p:Point):Point|null=>{const w=h[6]*p.x+h[7]*p.y+1;if(Math.abs(w)<1e-9)return null;return {x:(h[0]*p.x+h[1]*p.y+h[2])/w,y:(h[3]*p.x+h[4]*p.y+h[5])/w};};

/** 사진 → 반듯한 평면 / 반듯한 평면 → 사진 두 방향 모형. 처음에는 아핀, 칸이 모이면 원근 변환. */
interface Model {toPlane:(p:Point)=>Point|null;toPhoto:(u:Point)=>Point|null;h?:number[]}
function affineModel(origin:Point,a:Point,b:Point):Model|null{
 const det=cross(a,b);if(Math.abs(det)<1e-12)return null;
 return {toPlane:p=>{const d=sub(p,origin),q=cross(d,b)/det,r=cross(a,d)/det;return ideal(q,r);},toPhoto:u=>{const {q,r}=fromIdeal(u);return fromLattice(origin,a,b,q,r);}};
}
function modelFrom(points:ReadonlyMap<string,Point>,cells:readonly LatticeCell[]):Model|null{
 const pairs=cells.map(c=>({photo:points.get(c.id)!,plane:ideal(c.q,c.r)}));
 if(cells.length>=6){
  const to=fitHomography(pairs.map(p=>({from:p.photo,to:p.plane}))),back=fitHomography(pairs.map(p=>({from:p.plane,to:p.photo})));
  if(to&&back)return {toPlane:p=>applyH(to,p),toPhoto:u=>applyH(back,u),h:to};
 }
 const aff=refine([...points].map(([id,p])=>({id,...p})),cells);
 return aff?affineModel(aff.origin,aff.a,aff.b):null;
}
function locate(model:Model,p:Point){
 const u=model.toPlane(p);if(!u)return null;const f=fromIdeal(u),{q,r}=hexRound(f.q,f.r),c=ideal(q,r);
 return {q,r,residual:Math.hypot(u.x-c.x,u.y-c.y)};
}
const hexDistance=(a:{q:number;r:number},b:{q:number;r:number})=>(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r))/2;

/** 씨앗 타일에서 시작해 반지름을 한 칸씩 넓히며 모형을 다시 맞춘다(넓은 사진의 원근을 따라간다). */
function grow(points:readonly LatticePoint[],byId:ReadonlyMap<string,Point>,seed:Model,tolerance:number){
 let model=seed,cells:LatticeCell[]=[];
 for(let radius=1,stale=0;radius<=12&&stale<2;radius++){
  const next=new Map<string,LatticeCell>();
  for(const p of points){const at=locate(model,p);if(!at||at.residual>tolerance||hexDistance(at,{q:0,r:0})>radius)continue;const key=at.q+','+at.r,prev=next.get(key);if(!prev||at.residual<prev.residual)next.set(key,{id:p.id,q:at.q,r:at.r,residual:at.residual});}
  const list=[...next.values()];
  stale=list.length>cells.length?0:stale+1;
  if(list.length>=cells.length)cells=list;
  const refit=cells.length>=3?modelFrom(byId,cells):null;if(refit)model=refit;
 }
 return {model,cells};
}

/** 원근 변환이 어느 칸에서 뒤집히면(이웃 방향의 회전 방향이 바뀌면) 접힌 엉뚱한 해다. */
function folded(model:Model,cells:readonly LatticeCell[]){
 for(const c of cells){const o=model.toPhoto(ideal(c.q,c.r)),a=model.toPhoto(ideal(c.q+1,c.r)),b=model.toPhoto(ideal(c.q,c.r+1));if(!o||!a||!b||cross(sub(a,o),sub(b,o))<=0)return true;}
 return false;
}

/**
 * 타일 중심점으로 육각 격자를 맞춘다. 점이 3개 미만이거나 절반 이상이 격자에 맞지 않으면 null(일반 사진 맵으로 둔다).
 * 비스듬히 찍은 사진도 따라가도록 씨앗 타일 주변에서 시작해 원근 변환으로 넓혀 간다(실사진 점검: docs/goal-eighteenth/TI4-PHOTO-CHECK.md).
 * originId가 맞춘 칸에 있으면 그 타일을 (0,0)으로, 없으면 맞춘 칸들의 가운데 칸을 (0,0)으로 둔다.
 */
export function fitHexLattice(points:readonly LatticePoint[],options:{originId?:string|null;tolerance?:number}={}):HexLatticeFit|null{
 const tolerance=options.tolerance??0.3;
 if(points.length<3)return null;
 const byId=new Map(points.map(p=>[p.id,{x:p.x,y:p.y}]));
 const nn=points.map(p=>Math.min(...points.filter(o=>o!==p).map(o=>len(sub(o,p)))));
 const d=median(nn);if(!(d>0))return null;
 const near=(v:Point)=>{const l=len(v);return l>=0.6*d&&l<=1.5*d;};
 let best:{model:Model;cells:LatticeCell[];error:number}|null=null;
 for(const p of points){
  const ns=points.filter(o=>o!==p&&near(sub(o,p))).map(o=>sub(o,p));
  // 씨앗마다 이웃 두 개로 만든 정삼각형 하나면 충분하다(다른 쌍은 같은 격자를 60°씩 돌린 것).
  let seed:Model|null=null;
  for(let i=0;i<ns.length&&!seed;i++)for(let j=0;j<ns.length&&!seed;j++){
   if(i===j||!near(sub(ns[j],ns[i])))continue;
   let a=ns[i],b=ns[j];if(cross(a,b)<0)[a,b]=[b,a];
   seed=affineModel(p,a,b);
  }
  if(!seed)continue;
  const {model,cells}=grow(points,byId,seed,tolerance);
  if(folded(model,cells))continue;
  const error=cells.reduce((s,c)=>s+c.residual,0),score=cells.length-2*error/Math.max(1,cells.length)*cells.length;
  if(!best||score>best.error)best={model,cells,error:score};
 }
 if(!best)return null;
 let cells=best.cells;
 // 격자는 평면 전체로 이어지므로 멀리 떨어진 엉뚱한 상자도 우연히 칸 중심 근처에 올 수 있다.
 // 타일 배치는 이어진 덩어리라서, 빈 칸 하나까지 건너 이어진(거리 2 이하) 가장 큰 덩어리만 남긴다.
 let largest:LatticeCell[]=[];const seen=new Set<LatticeCell>();
 for(const start of cells){if(seen.has(start))continue;const group=[start];seen.add(start);
  for(let i=0;i<group.length;i++)for(const c of cells)if(!seen.has(c)&&hexDistance(group[i],c)<=2){seen.add(c);group.push(c);}
  if(group.length>largest.length)largest=group;}
 cells=largest;
 if(cells.length<Math.max(3,Math.ceil(points.length*0.5)))return null;
 const originCell=(options.originId&&cells.find(c=>c.id===options.originId))||(()=>{const mq=cells.reduce((s,c)=>s+c.q,0)/cells.length,mr=cells.reduce((s,c)=>s+c.r,0)/cells.length;return cells.reduce((m,c)=>Math.hypot(c.q-mq,c.r-mr)<Math.hypot(m.q-mq,m.r-mr)?c:m);})();
 const {q:oq,r:or}=originCell,model=best.model;
 const at=(q:number,r:number)=>model.toPhoto(ideal(q,r));
 const origin=at(oq,or),pa=at(oq+1,or),pb=at(oq,or+1);if(!origin||!pa||!pb)return null;
 const a=sub(pa,origin),b=sub(pb,origin),kept=new Set(cells.map(c=>c.id));
 return {origin,a,b,
  cells:cells.map(c=>({...c,q:c.q-oq+0,r:c.r-or+0})).sort((x,y)=>x.r-y.r||x.q-y.q),
  outliers:points.filter(p=>!kept.has(p.id)).map(p=>p.id),
  renderAngle:Math.atan2(a.y,a.x),
  toPlane:model.h?{h:model.h,origin:{q:oq,r:or}}:undefined};
}

/** 사진의 한 점을 맞춘 격자의 칸으로 옮긴다. residual은 칸 중심까지 거리(칸 간격 단위)다. */
export function locateInHexLattice(fit:HexLatticeFit,p:Point):HexLocation|null{
 if(fit.toPlane){const u=applyH(fit.toPlane.h,p);if(!u)return null;const f=fromIdeal(u),{q,r}=hexRound(f.q,f.r),c=ideal(q,r);return {q:q-fit.toPlane.origin.q+0,r:r-fit.toPlane.origin.r+0,residual:Math.hypot(u.x-c.x,u.y-c.y)};}
 const f=toLattice(fit.origin,fit.a,fit.b,p);if(!f)return null;
 const {q,r}=hexRound(f.q,f.r),scale=(len(fit.a)+len(fit.b))/2;
 return {q,r,residual:len(sub(p,fromLattice(fit.origin,fit.a,fit.b,q,r)))/scale};
}

/** 반듯한 맵에서 칸 중심 위치(칸 간격 = 1). 사진의 a 방향 각도만큼 돌려 사진과 같은 방향으로 그린다. */
export function hexMapPosition(fit:Pick<HexLatticeFit,'renderAngle'>,q:number,r:number):Point{
 const x=q+r*0.5,y=r*Math.sqrt(3)/2,c=Math.cos(fit.renderAngle),s=Math.sin(fit.renderAngle);
 return {x:x*c-y*s,y:x*s+y*c};
}
