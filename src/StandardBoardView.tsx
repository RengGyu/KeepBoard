import type {PinItem} from '../shared/pinLayer';
import type {PhotoMapPieceInfo} from '../shared/photoMapProjection';
import {CATAN_TOPOLOGY,harborPoint} from '../shared/scene';
import type {StandardBoard} from '../shared/standardBoard';
import type {ArtMapping} from './artResolver';
import {GameComponentArt} from './GameComponentArt';
import {artNumberFor,artColorFor,artVariantFor} from './simpleBoardParts';
/**
 * 간단 화면의 정형 판(28회차): 읽은 부품을 카탄 표준 판(19칸)의 칸·꼭짓점·변에 놓아 그린다. 자리는 shared/standardBoard.ts가 계산한다.
 * 읽지 못한 칸은 점선 칸으로 남긴다(값을 만들어 넣지 않는다). 부품 목록·확인 필요에서 고른 부품은 테두리로 표시한다.
 */
type Ref=Pick<PinItem,'assertionId'|'pieceId'>;
const U=100,PAD=150,{minX,minY,maxX,maxY}=CATAN_TOPOLOGY.bounds;
const VIEW=[minX*U-PAD,minY*U-PAD,(maxX-minX)*U+PAD*2,(maxY-minY)*U+PAD*2];
const corner=(i:number,r:number,cx=0,cy=0)=>{const a=(-90+60*i)*Math.PI/180;return `${cx+Math.cos(a)*r},${cy+Math.sin(a)*r}`;};
const HEX=(cx:number,cy:number,r:number)=>[0,1,2,3,4,5].map(i=>corner(i,r,cx,cy)).join(' ');
const FRAME=[0,1,2,3,4,5].map(i=>{const a=60*i*Math.PI/180;return `${Math.cos(a)*5.75*U},${Math.sin(a)*5.75*U}`;}).join(' ');
const SIZE:Record<string,number>={terrain:200,'number-token':64,robber:70,road:92,settlement:54,city:66,harbor:80};
const ORDER=['harbor','road','settlement','city','number-token','robber'];

export function StandardBoardView({board,items,info,game,mapping,highlight}:{board:StandardBoard;items:readonly PinItem[];info:(ref:Ref)=>PhotoMapPieceInfo;game:string;mapping?:ArtMapping;highlight?:readonly Ref[]}){
 const key=(r:Ref)=>r.assertionId+'\u0000'+r.pieceId,byKey=new Map(items.map(i=>[key(i),i])),marked=new Set((highlight??[]).map(key));
 const art=(ref:string,size:number,rotate=0)=>{const item=byKey.get(ref);if(!item)return null;const v=info(item),variant=mapping?artVariantFor(mapping,v.componentId,v.values):undefined;if(!variant||!v.componentId)return null;
  return <g transform={`rotate(${rotate}) translate(${-size/2} ${-size/2})`}><GameComponentArt game={game} mapping={mapping} componentId={v.componentId} kind={v.componentId} variant={variant} color={artColorFor(v.values)} number={artNumberFor(v.values)} size={size} label=""/></g>;};
 const at=(p:StandardBoard['placed'][number])=>{
  if(p.slot==='hex'){const h=CATAN_TOPOLOGY.byId.hex.get(p.id)!;return {x:h.x*U+(p.componentId==='robber'?42:0),y:h.y*U+(p.componentId==='robber'?-30:0),rotate:0};}
  if(p.slot==='vertex'){const v=CATAN_TOPOLOGY.byId.vertex.get(p.id)!;return {x:v.x*U,y:v.y*U,rotate:0};}
  if(p.slot==='edge'){const e=CATAN_TOPOLOGY.byId.edge.get(p.id)!;return {x:e.x*U,y:e.y*U,rotate:e.angle};}
  const h=harborPoint(p.id)!;return {x:h.x*U,y:h.y*U,rotate:0};
 };
 const terrain=new Map(board.placed.filter(p=>p.componentId==='terrain').map(p=>[p.id,p.ref]));
 const others=board.placed.filter(p=>p.componentId!=='terrain').sort((a,b)=>ORDER.indexOf(a.componentId)-ORDER.indexOf(b.componentId));
 return <svg className="sb-standard" viewBox={VIEW.join(' ')} role="img" aria-label={`표준 판 · 지형 ${terrain.size}/19칸`}>
  <polygon points={FRAME} className="sb-standard-sea"/>
  {CATAN_TOPOLOGY.hexes.map(h=>{const ref=terrain.get(h.id);return <g key={h.id} transform={`translate(${h.x*U} ${h.y*U})`}>
   {ref?art(ref,SIZE.terrain):null}
   <polygon points={HEX(0,0,U*0.97)} className={ref?'sb-standard-hex':'sb-standard-hex is-empty'}/>
   {ref&&marked.has(ref)&&<polygon points={HEX(0,0,U*0.9)} className="sb-standard-mark"/>}
  </g>;})}
  {others.map(p=>{const {x,y,rotate}=at(p),size=SIZE[p.componentId]??50;return <g key={p.ref} transform={`translate(${x} ${y})`}>
   {art(p.ref,size,rotate)}
   {marked.has(p.ref)&&<circle r={size*0.55} className="sb-standard-mark"/>}
  </g>;})}
 </svg>;
}
