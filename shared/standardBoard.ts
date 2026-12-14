import {fitHexLattice} from './hexLatticeFit';
import {fitPerspective} from './catanSlotSuggestion';
import {CATAN_TOPOLOGY,COASTAL_EDGES,type Point} from './scene';
/**
 * 정형 판(28회차, 사용자 요청 2026-12-14): 사진 위치 그대로 그린 부품을 카탄 표준 판(19칸 3·4·5·4·3)의 칸·꼭짓점·변에 옮긴다.
 * 계산만 한다(모델 호출 없음). 지형 상자 중심으로 육각 격자를 맞추고(원근 포함, shared/hexLatticeFit), 표준 판 19칸에 겹치는 방향을 고른 뒤,
 * 지형 자리로 사진→판 원근 변환을 만들어 나머지 부품을 가장 가까운 자리에 놓는다. 자리를 못 찾은 부품은 버리지 않고 unplaced로 돌려준다.
 * 판 방향은 사진에서 보던 방향과 가장 가깝게(60° 단위) 고른다.
 */
export interface BoardPiece {ref:string;componentId:string;box:{x:number;y:number;width:number;height:number};values:Record<string,unknown>}
export type SlotType='hex'|'vertex'|'edge'|'harbor';
export interface PlacedPiece {ref:string;componentId:string;slot:SlotType;id:string;distance:number}
export interface StandardBoard {placed:PlacedPiece[];unplaced:string[];
 /** 지형으로 자리를 정한 칸 수와 원근 변환의 평균 어긋남(칸 간격 단위). */anchors:number;rms:number}

const HEX_KINDS=new Set(['terrain','number-token','robber']),VERTEX_KINDS=new Set(['settlement','city']);
const MIN_TERRAIN=12,MAX_RMS=0.35,MAX_DIST:Record<SlotType,number>={hex:0.75,vertex:0.5,edge:0.5,harbor:0.9};
/**
 * 격자 맞추기는 같은 점 격자를 다른 축 한 쌍으로 잡을 수 있다(비스듬한 사진에서 한 축이 두 줄 위 칸을 가리키는 경우, 28회차 사진 02).
 * 그래서 회전 6가지가 아니라 행렬식 1인 작은 정수 변환(뒤집기 없음: 원근 변환은 거울상도 똑같이 맞추므로 뒤집기를 허용하면 구분이 안 된다)을 모두 시도하고, 사진→판 원근 변환이 가장 잘 맞는 것을 고른다.
 */
const BASES:number[][]=(()=>{const out:number[][]=[],v=[-2,-1,0,1,2];for(const a of v)for(const b of v)for(const c of v)for(const d of v)if(a*d-b*c===1)out.push([a,b,c,d]);return out;})();
const project=(h:number[],p:Point):Point=>{const w=h[6]*p.x+h[7]*p.y+1;return {x:(h[0]*p.x+h[1]*p.y+h[2])/w,y:(h[3]*p.x+h[4]*p.y+h[5])/w};};
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

/** 사진 속 한 부품이 판에 닿는 점(사진 픽셀). 서 있는 말(건물·도둑)은 상자 아래쪽이 판에 닿는다. */
function footprint(p:BoardPiece,width:number,height:number):Point{
 const b=p.box,down=VERTEX_KINDS.has(p.componentId)||p.componentId==='robber'?0.8:0.5;
 return {x:(b.x+b.width/2)*width,y:(b.y+b.height*down)*height};
}

/** 카탄 기본판만 다룬다. 지형이 12칸 미만이거나 판에 맞지 않으면 null(사진 위치 그림을 그대로 쓴다). */
export function standardCatanBoard(pieces:readonly BoardPiece[],photo:{width:number;height:number}):StandardBoard|null{
 const {width,height}=photo,terrain=pieces.filter(p=>p.componentId==='terrain');
 if(terrain.length<MIN_TERRAIN)return null;
 const fit=fitHexLattice(terrain.map(p=>({id:p.ref,...footprint(p,width,height)})));
 if(!fit||fit.cells.length<MIN_TERRAIN)return null;
 const hexAt=new Map(CATAN_TOPOLOGY.hexes.map(h=>[h.q+','+h.r,h])),byRef=new Map(pieces.map(p=>[p.ref,p]));
 // 격자 좌표(q,r)와 판 좌표 사이의 정수 변환(BASES)과 이동 후보마다 사진→판 원근 변환을 만들고, 모든 지형을 옮겨 서로 다른 칸 중심 가까이 떨어지는 수로 고른다.
 // 격자가 판 일부만 맞았을 때(비스듬한 사진) 이동이 여러 개 가능하므로, 겹친 칸 수만으로 고르지 않는다.
 // 같은 수면 어긋남이 작은 것, 그다음 사진에서 보던 방향과 가까운 것(19칸 판은 60°마다 모양이 같다).
 const anchorsOf=(h:number[])=>{const claims=terrain.map(p=>{const at=project(h,footprint(p,width,height)),near=CATAN_TOPOLOGY.hexes.map(x=>({hex:x,d:dist(at,x)})).sort((a,b)=>a.d-b.d)[0];return {p,hex:near.hex,d:near.d};}).filter(c=>c.d<=0.5).sort((a,b)=>a.d-b.d);
  const used=new Set<string>();return claims.filter(c=>!used.has(c.hex.id)&&(used.add(c.hex.id),true));};
 type Pick={h:number[];anchors:ReturnType<typeof anchorsOf>;rms:number;turn:number};let best:Pick|null=null;const tried=new Set<string>();
 for(const m of BASES){
  const rotated=fit.cells.map(c=>({c,q:m[0]*c.q+m[1]*c.r,r:m[2]*c.q+m[3]*c.r}));
  const a={q:m[0],r:m[2]},angle=Math.atan2(1.5*a.r,Math.sqrt(3)*(a.q+a.r/2)),turn=Math.abs(Math.atan2(Math.sin(angle-fit.renderAngle),Math.cos(angle-fit.renderAngle)));
  for(const hx of CATAN_TOPOLOGY.hexes){
   const dq=hx.q-rotated[0].q,dr=hx.r-rotated[0].r,key=m.join(',')+':'+dq+':'+dr;if(tried.has(key))continue;tried.add(key);
   const pairs=rotated.flatMap(x=>{const t=hexAt.get((x.q+dq)+','+(x.r+dr));return t?[{from:footprint(byRef.get(x.c.id)!,width,height),to:t as Point}]:[];});
   if(pairs.length<Math.min(MIN_TERRAIN,fit.cells.length))continue;
   // 원근 변환을 다듬는다: 옮긴 지형이 가까운 칸에 붙으면 그 칸을 짝으로 다시 맞춘다(두 번).
   let h=fitPerspective(pairs),anchors:ReturnType<typeof anchorsOf>=[];
   for(let i=0;i<2&&h;i++){anchors=anchorsOf(h);if(anchors.length<4)break;h=fitPerspective(anchors.map(c=>({from:footprint(c.p,width,height),to:c.hex})))??h;}
   if(!h)continue;anchors=anchorsOf(h);if(anchors.length<MIN_TERRAIN)continue;
   const rms=Math.sqrt(anchors.reduce((n,c)=>n+c.d**2,0)/anchors.length);
   if(!best||anchors.length>best.anchors.length||anchors.length===best.anchors.length&&(rms<best.rms-1e-6||Math.abs(rms-best.rms)<=1e-6&&turn<best.turn-1e-9))best={h,anchors,rms,turn};
  }
 }
 if(!best||!(best.rms<=MAX_RMS))return null;
 const h=best.h,rms=best.rms,placed:PlacedPiece[]=[],taken=new Map<string,PlacedPiece>();
 for(const c of best.anchors){const p={ref:c.p.ref,componentId:'terrain',slot:'hex' as const,id:c.hex.id,distance:c.d};placed.push(p);taken.set('terrain:'+c.hex.id,p);}
 const pairs=best.anchors;
 // 나머지 부품: 가까운 것부터 자리를 차지한다. 같은 자리를 두 번 주지 않는다(지형 칸에는 숫자 토큰 하나, 도둑 하나).
 const options=pieces.filter(p=>!placed.some(x=>x.ref===p.ref)).flatMap(p=>{
  const slot:SlotType|null=p.componentId==='terrain'||HEX_KINDS.has(p.componentId)?'hex':VERTEX_KINDS.has(p.componentId)?'vertex':p.componentId==='road'?'edge':p.componentId==='harbor'?'harbor':null;
  if(!slot)return [];
  const at=project(h,footprint(p,width,height)),list=slot==='hex'?CATAN_TOPOLOGY.hexes:slot==='vertex'?CATAN_TOPOLOGY.vertices:slot==='edge'?CATAN_TOPOLOGY.edges:COASTAL_EDGES;
  // 인쇄된 항구는 바다 쪽에 있으므로 해안 변에서 바깥으로 나간 점과 견준다.
  const point=(s:Point&{id:string})=>{if(slot!=='harbor')return s;const e=s as typeof COASTAL_EDGES[number],hex=CATAN_TOPOLOGY.byId.hex.get(e.hexIds[0])!,d=Math.hypot(e.x-hex.x,e.y-hex.y);return {x:e.x+(e.x-hex.x)/d*.72,y:e.y+(e.y-hex.y)/d*.72};};
  const near=list.map(s=>({id:s.id,d:dist(at,point(s))})).sort((a,b)=>a.d-b.d)[0];
  return near&&near.d<=MAX_DIST[slot]?[{ref:p.ref,componentId:p.componentId,slot,id:near.id,distance:near.d}]:[];
 }).sort((a,b)=>a.distance-b.distance);
 const key=(p:PlacedPiece)=>(p.slot==='hex'?p.componentId:p.slot)+':'+p.id;
 for(const o of options){if(taken.has(key(o)))continue;taken.set(key(o),o);placed.push(o);}
 const done=new Set(placed.map(p=>p.ref));
 return {placed,unplaced:pieces.filter(p=>!done.has(p.ref)).map(p=>p.ref),anchors:pairs.length,rms:+rms.toFixed(3)};
}
