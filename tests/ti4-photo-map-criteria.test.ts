// 18회차 TI4 완성 기준 시험(docs/goal-eighteenth/PLAN-TI4.md): B1 누락 0, B3 정정 기록, C3 모바일 기본 항목.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {register} from 'node:module';
import {projectPhotoMap,photoMapFor,groupOccupants,type PhotoMapItem,type PhotoMapPieceInfo} from '../shared/photoMapProjection';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){}};
const {withPieceEdit,withoutPiece}=await import('../src/PieceSheet');

const ti4=photoMapFor('twilight-imperium-4')!;
function table(){
 const items:PhotoMapItem[]=[],info=new Map<string,PhotoMapPieceInfo>();
 const add=(id:string,ev:string,box:PhotoMapItem['box'],v:PhotoMapPieceInfo)=>{items.push({assertionId:'a',pieceId:id,evidenceId:ev,box});info.set(id,v);};
 let n=0;for(let q=-2;q<=2;q++)for(let r=-2;r<=2;r++){if(Math.abs(q+r)>2)continue;const x=q+r*0.5,y=r*Math.sqrt(3)/2,id=String(18+n++);
  add('t'+id,'g',{x:0.5+0.1*x-0.04,y:0.5+0.08*y-0.04,width:0.08,height:0.08},{componentId:'systems',quantity:1,values:{tileLabel:id}});}
 const t=(id:string)=>items.find(i=>i.pieceId==='t'+id)!.box;
 add('u1','g',{x:t('19').x+0.02,y:t('19').y-0.02,width:0.02,height:0.06},{componentId:'units',quantity:2,values:{observedColor:'빨강',unitType:'전함'}});
 add('u2','g',{x:t('19').x+0.04,y:t('19').y-0.01,width:0.02,height:0.06},{componentId:'units',quantity:1,values:{observedColor:'빨강',unitType:'전함'}});
 add('c1','g',{x:t('25').x+0.03,y:t('25').y+0.03,width:0.015,height:0.015},{componentId:'command',quantity:1,values:{observedColor:'파랑'}});
 add('far','g',{x:0.97,y:0.01,width:0.02,height:0.04},{componentId:'units',quantity:1,values:{observedColor:'초록',unitType:'보병'}});
 add('card','g',{x:0.02,y:0.9,width:0.05,height:0.08},{componentId:'cards',quantity:1,values:{printedName:'Leadership'}});
 for(let i=0;i<5;i++)add('p'+i,'player',{x:0.1+i*0.15,y:0.4,width:0.05,height:0.05},{componentId:i%2?'trade':'command',quantity:i+1,values:{observedColor:'빨강'}});
 return {items,get:(i:PhotoMapItem)=>info.get(i.pieceId)!};
}

test('B1: every read piece is shown exactly once on the map (tile, occupant, off-map or photo panel)',()=>{
 const {items,get}=table(),map=projectPhotoMap(ti4,items,get);
 assert.ok(map.galaxy);
 const shown=[...map.galaxy.tiles.map(t=>t.item),...map.galaxy.occupants.map(o=>o.item),...map.galaxy.offMap,...map.panels.flatMap(p=>p.items)].map(i=>i.pieceId);
 assert.equal(shown.length,items.length,'shown count equals read count');
 assert.deepEqual([...new Set(shown)].sort(),items.map(i=>i.pieceId).sort());
 // 같은 칸·색·종류는 한 표시로 묶이지만 묶음 안에 원래 조각이 모두 남는다.
 const grouped=groupOccupants(map.galaxy.occupants,get).flatMap(g=>g.items.map(i=>i.pieceId)).sort();
 assert.deepEqual(grouped,map.galaxy.occupants.map(o=>o.item.pieceId).sort());
});

test('B1: without a fitted galaxy nothing is dropped either',()=>{
 const {items,get}=table(),map=projectPhotoMap(null,items,get);
 assert.equal(map.panels.flatMap(p=>p.items).length,items.length);
});

test('B3: the sheet changes only the tapped piece, keeps order, and deletion removes only that piece',()=>{
 const pieces=['a','b','c'].map(id=>({id,componentId:'units',variant:null,quantity:1,label:'',anchor:'',evidenceId:null,region:null}));
 const record={version:'game-component-record-v1' as const,pieces};
 const edited=withPieceEdit(record,{...pieces[1],quantity:3});
 assert.deepEqual(edited.pieces.map(p=>[p.id,p.quantity]),[['a',1],['b',3],['c',1]]);
 assert.equal(record.pieces[1].quantity,1,'original record untouched');
 assert.deepEqual(withoutPiece(record,'b').pieces.map(p=>p.id),['a','c']);
});

test('C3: mobile basics — tap highlight and touch-action cover summary/label, map CSS uses dvh, contained overscroll, 44px targets, no ungated hover',()=>{
 const global=readFileSync(new URL('../src/styles.css',import.meta.url),'utf8'),map=readFileSync(new URL('../src/photo-map-board.css',import.meta.url),'utf8');
 assert.match(global,/html,button,a,input,textarea,select,summary,label\{-webkit-tap-highlight-color:transparent\}/);
 assert.match(global,/button,a,summary,label,select,\[role="button"\]\{touch-action:manipulation\}/);
 assert.match(map,/\.photo-map-viewport\{[^}]*max-height:\d+dvh/);
 assert.doesNotMatch(map,/\d+vh/);
 assert.match(map,/\.photo-map-viewport\{[^}]*overscroll-behavior:contain/);
 for(const cls of ['photo-map-tile','photo-map-occupant','photo-map-marker','photo-map-original'])assert.match(map,new RegExp('\\.'+cls+'\\{[^}]*min-height:44px'),cls);
 assert.doesNotMatch(map,/:hover/);
});
