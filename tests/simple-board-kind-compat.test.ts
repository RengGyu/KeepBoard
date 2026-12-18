// 2026-12-17 사용자 지적: 고른 타일이 위로 올라와 함선을 덮었고, 종류 칸에서 타일이 말·토큰으로, 전투기가 카드·승점으로 바뀔 수 있었다.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');
const {kindCategory,compatibleKinds,boardLayer}=await import('../src/simpleKinds');
const {publicComponentIds,choosableProperties}=await import('../src/SimpleBoardSections');
const {SimpleBoardView}=await import('../src/SimpleBoardView');const {simpleRead}=await import('../src/simpleBoard');
const {photoDefinitionFor,loadPhotoDefinitions}=await import('../src/photoDefinitionSource');
const pack=(id:string)=>effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id===id))));
const ti4=pack('twilight-imperium-4'),catan=pack('catan-base');
await loadPhotoDefinitions(ti4);await loadPhotoDefinitions(catan);
const ti4Def=photoDefinitionFor(ti4)!,catanDef=photoDefinitionFor(catan)!;
const ti4Kinds=(readKind:string|null)=>compatibleKinds({pack:ti4,definition:ti4Def,readKind,candidates:publicComponentIds(ti4Def)});

test('the physical category comes from the pack’s runtime component kind; Catan names fold into the generic kinds',()=>{
 assert.deepEqual(['systems','units','command','cards','score'].map(id=>kindCategory(ti4,id)),['tile','piece','token','card','token']);
 assert.deepEqual(['terrain','number-token','settlement','city','road','robber','harbor','unknown'].map(id=>kindCategory(catan,id)),['tile','token','piece','piece','piece','piece','harbor',null]);
 assert.equal(kindCategory(ti4,null),null);assert.equal(kindCategory(ti4,'no-such-kind'),null);
});
test('a TI4 system tile cannot become a unit or a token',()=>{
 assert.deepEqual(publicComponentIds(ti4Def),['systems','units','command','custodians','cards','score'],'before: every public kind');
 assert.deepEqual(ti4Kinds('systems'),['systems']);
});
test('a fighter cannot become a card or a score token, but can become another ship type',()=>{
 const kinds=ti4Kinds('units');assert.deepEqual(kinds,['units']);for(const id of ['cards','score','command','systems'])assert(!kinds.includes(id),id);
 // 배 종류는 종류(componentId)가 아니라 하위 종류(unitType 닫힌 목록)로 바꾼다.
 const unitType=choosableProperties(ti4Def,'units').find(p=>p.id==='unitType')!;
 assert.equal(unitType.closed,true);for(const v of ['fighter','destroyer','cruiser','carrier','dreadnought'])assert(unitType.options.some(o=>o.value===v),v);
});
test('tokens stay tokens that share an area; unknown read kinds keep every public kind',()=>{
 assert.deepEqual(ti4Kinds('command'),['command','custodians'],'the score token lives only on the agenda, not with command tokens');
 assert.deepEqual(ti4Kinds(null),publicComponentIds(ti4Def));
 const cat=(k:string|null)=>compatibleKinds({pack:catan,definition:catanDef,readKind:k,candidates:publicComponentIds(catanDef)});
 // 카탄 말은 게임팩 자리(placement.slots)로 한 번 더 나뉜다(tests/simple-board-kind-rules.test.ts).
 assert.deepEqual(cat('settlement'),['settlement','city']);assert.deepEqual(cat('terrain'),['terrain']);assert.deepEqual(cat('number-token'),['number-token']);
 assert.deepEqual(cat('unknown'),publicComponentIds(catanDef));
});
test('board layers: tiles under tokens under units, and selecting does not change the stacking order',()=>{
 const layer=(id:string)=>boardLayer(kindCategory(ti4,id));
 assert(layer('systems')<layer('command')&&layer('command')<layer('units'));assert(layer('cards')<layer('score'));
 const obs=(ref:string,componentId:string,box:number[],props:Record<string,unknown>)=>({ref,componentId,bbox:{x:box[0],y:box[1],width:box[2],height:box[3]},quantity:1,face:'front',properties:Object.fromEntries(Object.entries(props).map(([k,v])=>[k,{state:'observed',value:v}]))});
 // 읽은 순서가 말 → 토큰 → 타일이어도 그리는 순서는 타일 → 토큰 → 말.
 const assertion={id:'a1',field:'galaxy.scene',status:'accepted',value:null,observationReceipts:[{request:{images:[{evidenceId:'e1'}]},result:{observations:[
  obs('u1','units',[.4,.4,.05,.05],{observedColor:'red',unitType:'fighter'}),obs('c1','command',[.45,.35,.05,.05],{observedColor:'red'}),obs('s1','systems',[.3,.3,.3,.3],{printedName:'Arnor'}),obs('u2','units',[.5,.5,.05,.05],{observedColor:'blue',unitType:'cruiser'})]}}]};
 const read=simpleRead(ti4,[assertion] as any),photo=[{id:'e1',kind:'photo',url:'/g.jpg',width:1000,height:1000}] as any;
 const html=(selected:any)=>renderToStaticMarkup(React.createElement(SimpleBoardView,{photos:photo,items:read.items,info:read.info,game:'twilight-imperium-4',artState:'ready',mapping:{components:[]} as any,onPhoto(){},onPiece(){},selected,pieceLabel:(r:any)=>read.labelFor(r),layerOf:(id:string|null)=>boardLayer(kindCategory(ti4,id))}));
 const order=(h:string)=>[...h.matchAll(/<button[^>]*aria-label="([^"]+)"/g)].map(m=>m[1]).filter(l=>!/축소|확대|그림|사진|판/.test(l));
 const plain=order(html(null)),tile=read.items.find(i=>read.info(i).componentId==='systems')!,ship=read.items[0];
 assert.match(plain[0],/시스템|Arnor/);assert.match(plain[1],/지휘|빨강/);assert.equal(plain.length,4);
 for(const sel of [tile,ship]){const h=html(sel);assert.deepEqual(order(h),plain,'same DOM order when selected');
  assert.match(h,/<span class="sb-select-ring is-round" aria-hidden="true"/);assert(h.indexOf('sb-select-ring')>h.lastIndexOf('sb-piece is-tappable'),'the ring is drawn above every piece');}
 const css=readFileSync(new URL('../src/simple-board.css',import.meta.url),'utf8');
 assert.doesNotMatch(css,/is-(selected|marked)[^{]*\{[^}]*z-index/,'selection and marking never change z-index');
});
