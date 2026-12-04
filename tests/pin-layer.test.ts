// 19회차 1단계 핀 층(docs/goal-nineteenth/PLAN.md): 읽은 상자 자리에 그대로 표시한다. 칸·격자·게임을 모른다.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {register} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';import React from 'react';
import {pinLayer} from '../shared/pinLayer';import {photoMapFor,photoMapDeclarations} from '../shared/photoMapProjection';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {PhotoMapBoard}=await import('../src/PhotoMapBoard');const {catalogPacks}=await import('../gamepacks/catalog');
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
test('the screen shows each pin on the photo at the box centre, without hex cells, for a game with or without a declaration',()=>{
 for(const d of [null,photoMapFor('twilight-imperium-4')]){
  const html=render(d,[item('p','g',box(0,0.4)),item('q','g',box(0.9,0.4)),item('z','g',null)]);
  assert.equal((html.match(/data-pin=""/g)??[]).length,2);assert.equal((html.match(/data-drawing-piece=/g)??[]).length,3);
  assert.match(html,/data-drawing-piece="p"[^>]*style="left:5%;top:45%"/);assert.match(html,/data-drawing-piece="q"[^>]*style="left:95%;top:45%"/);
  assert.doesNotMatch(html,/photo-map-hex|photo-map-cell|photo-map-galaxy/);
 }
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
test('a pin for a counted row shows its count once',()=>{
 assert.equal(countLabel('울타리',3),'울타리 ×3');assert.equal(countLabel('울타리',1),'울타리');assert.equal(countLabel('울타리',null),'울타리');
 assert.equal(countLabel('울타리 ×3',3),'울타리 ×3');assert.equal(countLabel('울타리 3개',3),'울타리 3개');assert.equal(countLabel('빨강 13',3),'빨강 13 ×3');
 const html=render(null,[item('p','g',box(0,0.4)),item('q','g',box(0.5,0.4))],(r:any)=>({componentId:'x',quantity:r.pieceId==='p'?4:1,values:{}}));
 assert.match(html,/data-drawing-piece="p"[^>]*data-count="4"[^>]*><span>이름 p ×4<\/span>/);
 assert.match(html,/data-drawing-piece="q"[^>]*><span>이름 q<\/span>/);assert.ok(!/data-drawing-piece="q"[^>]*data-count/.test(html));
});
