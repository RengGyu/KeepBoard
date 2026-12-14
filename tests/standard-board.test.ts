// 28회차: 사진 위치 그대로 읽은 카탄 부품을 표준 19칸 판의 칸·꼭짓점·변에 옮긴다(계산만, 모델 없음).
import test from 'node:test';
import assert from 'node:assert/strict';
import {standardCatanBoard,type BoardPiece} from '../shared/standardBoard';
import {CATAN_TOPOLOGY} from '../shared/scene';

const W=1170,H=1560;
/** 판을 비스듬히 찍은 사진처럼: 판 좌표 → 사진 픽셀(원근 변환, 위쪽이 멀어 작다). turn은 판을 사진에서 돌린 각도. */
function photoOf(turn=0){
 const c=Math.cos(turn),s=Math.sin(turn);
 return (p:{x:number;y:number})=>{const x=p.x*c-p.y*s,y=p.x*s+p.y*c,w=1+0.06*y;return {x:W/2+x*110/w,y:H/2+y*80/w};};
}
const box=(p:{x:number;y:number},w:number,h:number,lift=0.5)=>({x:(p.x-w/2)/W,y:(p.y-h*lift)/H,width:w/W,height:h/H});
function scene(turn=0,drop:string[]=[]){
 const toPhoto=photoOf(turn),pieces:BoardPiece[]=[];
 for(const h of CATAN_TOPOLOGY.hexes){if(drop.includes(h.id))continue;const p=toPhoto(h);pieces.push({ref:'t-'+h.id,componentId:'terrain',box:box(p,190,130),values:{}});pieces.push({ref:'n-'+h.id,componentId:'number-token',box:box(p,40,30),values:{}});}
 const v=CATAN_TOPOLOGY.vertices[10],e=CATAN_TOPOLOGY.edges[20];
 pieces.push({ref:'s',componentId:'settlement',box:box(toPhoto(v),30,40,0.8),values:{}},{ref:'r',componentId:'road',box:box(toPhoto(e),40,20),values:{}});
 return {pieces,v:v.id,e:e.id};
}

test('an angled photo of a full board puts every tile, token, settlement and road on its own place',()=>{
 const {pieces,v,e}=scene(),board=standardCatanBoard(pieces,{width:W,height:H})!;
 assert.ok(board);assert.equal(board.anchors,19);assert.deepEqual(board.unplaced,[]);
 const at=(ref:string)=>board.placed.find(p=>p.ref===ref)!.id;
 for(const h of CATAN_TOPOLOGY.hexes){assert.equal(at('t-'+h.id),h.id);assert.equal(at('n-'+h.id),h.id);}
 assert.equal(at('s'),v);assert.equal(at('r'),e);
});

test('a board turned in the photo keeps its neighbours: each token stays on the tile it was read on',()=>{
 const {pieces}=scene(Math.PI/3+0.1),board=standardCatanBoard(pieces,{width:W,height:H})!;
 assert.equal(board.anchors,19);
 for(const h of CATAN_TOPOLOGY.hexes){const t=board.placed.find(p=>p.ref==='t-'+h.id)!,n=board.placed.find(p=>p.ref==='n-'+h.id)!;assert.equal(n.id,t.id);}
});

test('too few tiles give no standard board, so the screen keeps the photo-position drawing',()=>{
 const {pieces}=scene(0,CATAN_TOPOLOGY.hexes.slice(0,8).map(h=>h.id));
 assert.equal(standardCatanBoard(pieces,{width:W,height:H}),null);
});
