// 19회차 1단계 핀 층(docs/goal-nineteenth/PLAN.md): 읽은 상자 자리에 그대로 표시한다. 칸·격자·게임을 모른다.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {register} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';import React from 'react';
import {pinLayer} from '../shared/pinLayer';import {photoMapFor,photoMapDeclarations} from '../shared/photoMapProjection';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {PhotoMapBoard,readGroups,chipText}=await import('../src/PhotoMapBoard');const {catalogPacks}=await import('../gamepacks/catalog');
const item=(pieceId:string,evidenceId:string|null,box:any,extra:any={})=>({assertionId:'a',pieceId,evidenceId,box,...extra});
const box=(x:number,y:number,width=0.1,height=0.1)=>({x,y,width,height});

test('every boxed piece gets exactly one pin at the centre of its box, on its own photo, in photo order',()=>{
 const l=pinLayer([item('p','g2',box(0.2,0.4)),item('q','g1',box(0,0,0.5,0.2)),item('r','g2',box(0.2,0.4))],['g1','g2']);
 assert.deepEqual(l.photos.map(p=>[p.evidenceId,p.pins.map(x=>x.pieceId)]),[['g1',['q']],['g2',['p','r']]]);
 assert.ok(Math.abs(l.photos[0].pins[0].x-0.25)<1e-9&&Math.abs(l.photos[0].pins[0].y-0.1)<1e-9);
 assert.deepEqual(l.unplaced,[]);
});
test('a piece without a box, photo or valid numbers is listed apart, never dropped or guessed',()=>{
 const l=pinLayer([item('a','g',null),item('b',null,box(0,0)),item('c','gone',box(0,0)),item('d','g',{x:NaN,y:0,width:1,height:1}),item('e','g',box(0.1,0.1,0,0.1))],['g']);
 assert.deepEqual(l.photos.flatMap(p=>p.pins),[]);assert.deepEqual(l.unplaced.map(p=>p.pieceId),['a','b','c','d','e']);
});
test('shown + apart equals the pieces given, even when boxes coincide',()=>{
 const items=Array.from({length:40},(_,i)=>item('p'+i,i%3?'g':'h',i%7?box(0.1,0.1):null)),l=pinLayer(items,['g','h']);
 assert.equal(l.photos.flatMap(p=>p.pins).length+l.unplaced.length,40);
});

const evidence=[{id:'g',kind:'photo',scope:'public',url:'/g.jpg',width:1000,height:500},{id:'own',kind:'photo',scope:'public',url:'/o.jpg',width:500,height:500}] as any;
const render=(declaration:any,items:any[],info:(r:any)=>any=()=>({componentId:null,quantity:null,values:{}}))=>renderToStaticMarkup(React.createElement(PhotoMapBoard,{declaration,items,evidence,info,labelFor:(r:any)=>'이름 '+r.pieceId,onSelectRef(){},onEvidence(){}} as any));
// 출시 준비 1단계(사용자 결정 2026-12-10): 사진 위 이름표 핀을 없앴다. 기본은 사진만 보이고, 읽은 것은 사진 아래 종류별 목록에 있다.
// 목록에서 한 줄을 고를 때만 그 물건의 자리(상자 테두리와 가운데 점)를 사진 위에 표시한다.
test('the screen shows the photo without any pin; what was read is listed by kind under it, for a game with or without a declaration',()=>{
 for(const d of [null,photoMapFor('twilight-imperium-4')]){
  const html=render(d,[item('p','g',box(0,0.4)),item('q','g',box(0.9,0.4)),item('z','g',null)]);
  assert.equal((html.match(/data-pin=""/g)??[]).length,0,'no pin on the photo by default');assert.doesNotMatch(html,/photo-map-box/);
  assert.match(html,/<summary>읽은 것 2개<\/summary>/);assert.equal((html.match(/class="photo-map-chip"/g)??[]).length,2);
  assert.match(html,/aria-pressed="false"[^>]*>이름 p</);
  assert.equal((html.match(/data-drawing-piece=/g)??[]).length,1,'only the piece without a place keeps its own button');
  assert.doesNotMatch(html,/photo-map-hex|photo-map-cell|photo-map-galaxy/);
 }
});
test('choosing a line of the list marks just those pieces on the photo: an outline of the read box and a dot at its centre, no text',()=>{
 const items=[item('p','g',box(0,0.4)),item('q','g',box(0.9,0.4))];
 const html=renderToStaticMarkup(React.createElement(PhotoMapBoard,{declaration:null,items,evidence,info:()=>({componentId:'k',quantity:null,values:{}}),labelFor:(r:any)=>'이름 '+r.pieceId,kindLabel:()=>'종류',initialShown:{evidenceId:'g',key:'k\u0000이름 q'},onSelectRef(){},onEvidence(){}} as any));
 assert.equal((html.match(/data-pin=""/g)??[]).length,1);
 assert.match(html,/class="photo-map-box"[^>]*style="left:90%;top:40%;width:10%;height:10%"/);
 assert.match(html,/data-drawing-piece="q"[^>]*aria-label="이름 q 고치기"[^>]*style="left:95%;top:45%"[^>]*><span><\/span><\/button>/);
 assert.match(html,/aria-pressed="true"[^>]*>이름 q</);assert.match(html,/<h4>종류 <span>2<\/span><\/h4>/);
});
test('the list joins equal names into one line with a count, counts a grouped row by its quantity, and shows only a count where the name is just the kind',()=>{
 const pins=pinLayer([item('a','g',box(0,0)),item('b','g',box(0.2,0)),item('c','g',box(0.4,0)),item('d','g',box(0.6,0)),item('e','g',box(0.8,0))],['g']).photos[0].pins;
 const kind:any={a:'ship',b:'ship',c:'ship',d:'tile',e:'tile'},label:any={a:'빨강 · ship',b:'빨강 · ship',c:'파랑 · ship',d:'타일',e:'?'};
 const groups=readGroups(pins,r=>({componentId:kind[r.pieceId],quantity:r.pieceId==='b'?3:null,values:{}}),r=>label[r.pieceId],id=>id==='ship'?'함선':'타일');
 assert.deepEqual(groups.map(g=>[g.title,g.count,g.chips.map(c=>chipText(c,g.title))]),[['함선',5,['빨강 · ship ×4','파랑 · ship']],['타일',2,['1개','? 1개']]]);
 assert.deepEqual(groups[0].chips[0].pins.map(p=>p.pieceId),['a','b']);
});
test('the number list comes from the declaration and leaves out markers standing on the map photo',()=>{
 const d=photoMapFor('twilight-imperium-4')!,kinds:any={t1:'systems',t2:'systems',t3:'systems',c1:'command',c2:'command',k:'trade'};
 const info=(r:any)=>({componentId:kinds[r.pieceId],quantity:r.pieceId==='c2'?4:1,values:{observedColor:'red'}});
 const html=render(d,[...['t1','t2','t3','c1'].map((p,i)=>item(p,'g',box(0.1*i,0.1))),item('c2','own',box(0.1,0.1)),item('k','own',box(0.5,0.1))],info);
 assert.match(html,/<th>명령<\/th><th>교역품<\/th>/);assert.match(html,/<td>4<\/td><td>1<\/td>/);
 assert.doesNotMatch(render(null,[item('c2','own',box(0.1,0.1))],info),/<table/);
});
test('common pin code names no game and no game piece',()=>{
 const src=['../shared/pinLayer.ts','../src/PhotoMapBoard.tsx'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8')).join('\n');
 for(const p of catalogPacks as any[])assert.ok(!src.includes(p.id),p.id);
 for(const word of ["'command'","'trade'",'명령','교역품','TI4','은하'])assert.ok(!src.includes(word),word);
 assert.ok(photoMapDeclarations.every(d=>(d.countColumns??[]).every(c=>c.componentId&&c.label)));
});

// 20회차: 묶음 줄(개수 2 이상)은 이름표에 개수가 보여야 한다. 이미 보이면 그대로 둔다. 구조만 바꾼다.
const {countLabel}=await import('../src/PhotoMapBoard');
test('a counted row shows its count once: in the list line, and on its mark when chosen',()=>{
 assert.equal(countLabel('울타리',3),'울타리 ×3');assert.equal(countLabel('울타리',1),'울타리');assert.equal(countLabel('울타리',null),'울타리');
 assert.equal(countLabel('울타리 ×3',3),'울타리 ×3');assert.equal(countLabel('울타리 3개',3),'울타리 3개');assert.equal(countLabel('빨강 13',3),'빨강 13 ×3');
 const html=render(null,[item('p','g',box(0,0.4)),item('q','g',box(0.5,0.4))],(r:any)=>({componentId:'x',quantity:r.pieceId==='p'?4:1,values:{}}));
 assert.match(html,/class="photo-map-chip"[^>]*>이름 p ×4</);assert.match(html,/class="photo-map-chip"[^>]*>이름 q</);
 const shown=renderToStaticMarkup(React.createElement(PhotoMapBoard,{declaration:null,items:[item('p','g',box(0,0.4))],evidence,info:()=>({componentId:'x',quantity:4,values:{}}),labelFor:(r:any)=>'이름 '+r.pieceId,initialShown:{evidenceId:'g',key:'x\u0000이름 p'},onSelectRef(){},onEvidence(){}} as any));
 assert.match(shown,/data-drawing-piece="p"[^>]*data-count="4"[^>]*aria-label="이름 p ×4 고치기"/);
});
