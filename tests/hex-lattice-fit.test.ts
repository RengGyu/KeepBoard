import test from 'node:test';import assert from 'node:assert/strict';
import {fitHexLattice,locateInHexLattice,hexMapPosition,hexRound} from '../shared/hexLatticeFit';

// 37칸 은하(반지름 3)를 이상적인 육각 좌표로 만들고, 사진처럼 회전·기울기·크기·잡음을 넣는다.
const galaxy=()=>{const cells:{q:number;r:number}[]=[];for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++)if(Math.abs(q+r)<=3)cells.push({q,r});return cells;};
const dist=(a:{q:number;r:number},b:{q:number;r:number})=>(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r))/2;
let seed=7;const rand=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
function photo(cells:{q:number;r:number}[],{angle=0.4,shear=0.15,squash=0.75,size=0.07,noise=0.06}={}){
 return cells.map(c=>{
  const x=c.q+c.r*0.5,y=c.r*Math.sqrt(3)/2;
  let px=x*Math.cos(angle)-y*Math.sin(angle),py=x*Math.sin(angle)+y*Math.cos(angle);
  px+=shear*py;py*=squash; // 비스듬히 찍은 사진(원근을 아핀으로 근사)
  return {id:`t${c.q},${c.r}`,x:0.5+px*size+(rand()-0.5)*noise*size,y:0.5+py*size+(rand()-0.5)*noise*size};
 });
}

test('a tilted, rotated, noisy 37-tile galaxy keeps every neighbour relation',()=>{
 const truth=galaxy(),fit=fitHexLattice(photo(truth),{originId:'t0,0'});
 assert.ok(fit);assert.equal(fit.cells.length,37);assert.deepEqual(fit.outliers,[]);
 const got=new Map(fit.cells.map(c=>[c.id,c]));
 assert.deepEqual({q:got.get('t0,0')!.q,r:got.get('t0,0')!.r},{q:0,r:0});
 for(const a of truth)for(const b of truth)assert.equal(dist(got.get(`t${a.q},${a.r}`)!,got.get(`t${b.q},${b.r}`)!),dist(a,b));
});

test('missing tiles and stray boxes do not break the fit; strays are reported as outliers',()=>{
 const truth=galaxy().filter((_,i)=>i%5!==2);
 const points=[...photo(truth),{id:'stray-1',x:0.02,y:0.03},{id:'stray-2',x:0.5+0.07*0.5,y:0.5+0.07*0.43}];
 const fit=fitHexLattice(points,{originId:'t0,0'});
 assert.ok(fit);assert.ok(fit.outliers.includes('stray-1'));
 const got=new Map(fit.cells.map(c=>[c.id,c]));
 for(const a of truth)for(const b of truth){const ga=got.get(`t${a.q},${a.r}`),gb=got.get(`t${b.q},${b.r}`);if(ga&&gb)assert.equal(dist(ga,gb),dist(a,b));}
 assert.ok(truth.filter(c=>got.has(`t${c.q},${c.r}`)).length>=truth.length-1);
});

test('without an origin hint the middle tile becomes (0,0)',()=>{
 const fit=fitHexLattice(photo(galaxy()));assert.ok(fit);
 const centre=fit.cells.find(c=>c.q===0&&c.r===0)!;assert.equal(centre.id,'t0,0');
});

test('pieces are placed on the tile under them; far-away points get a large residual or a far cell',()=>{
 const pts=photo(galaxy(),{noise:0}),fit=fitHexLattice(pts,{originId:'t0,0'})!;
 const tile=pts.find(p=>p.id==='t2,-1')!,cell=fit.cells.find(c=>c.id==='t2,-1')!;
 const on=locateInHexLattice(fit,{x:tile.x+0.01,y:tile.y-0.012})!;
 assert.deepEqual({q:on.q,r:on.r},{q:cell.q,r:cell.r});assert.ok(on.residual<0.4);
 const off=locateInHexLattice(fit,{x:-0.5,y:-0.5})!;
 assert.ok(!fit.cells.some(c=>c.q===off.q&&c.r===off.r),'far point must not land on a fitted tile');
});

test('random scatter that is not a hex grid is refused',()=>{
 const pts=Array.from({length:20},(_,i)=>({id:'p'+i,x:rand(),y:rand()}));
 assert.equal(fitHexLattice(pts),null);
 assert.equal(fitHexLattice(pts.slice(0,2)),null);
});

test('the straightened map keeps the photo handedness (no mirror) and unit spacing',()=>{
 const fit=fitHexLattice(photo(galaxy(),{noise:0}),{originId:'t0,0'})!;
 const p0=hexMapPosition(fit,0,0),pa=hexMapPosition(fit,1,0),pb=hexMapPosition(fit,0,1);
 assert.ok(Math.abs(Math.hypot(pa.x-p0.x,pa.y-p0.y)-1)<1e-9);
 const crossPhoto=fit.a.x*fit.b.y-fit.a.y*fit.b.x,crossMap=(pa.x-p0.x)*(pb.y-p0.y)-(pa.y-p0.y)*(pb.x-p0.x);
 assert.ok(crossPhoto>0&&crossMap>0);
 assert.deepEqual(hexRound(0.4,0.4),{q:0,r:1});assert.deepEqual(hexRound(-0.2,0.1),{q:0,r:0});
});
