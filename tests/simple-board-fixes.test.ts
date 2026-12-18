// 간단 화면 고치기(사용자 결정 2026-12-14): 부품 칸을 누르면 값 바꾸기·하나 빼기·하나 더·부품 추가. 판독 영수증은 바꾸지 않는다.
import test from 'node:test';import assert from 'node:assert/strict';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');
const {simpleRead}=await import('../src/simpleBoard');const {partTiles}=await import('../src/simpleBoardParts');
const {readFixes,fixesUpdate,removeOne,addOne,setValue,FIX_NOTE_KEY,EMPTY_FIXES,ADDED_PREFIX}=await import('../src/simpleFixes');
const {PartFixer,PartAdder,choosableProperties,playerColourChoice,publicComponentIds,colourFamily}=await import('../src/SimpleBoardSections');
const {photoDefinitionFor,loadPhotoDefinitions}=await import('../src/photoDefinitionSource');
const pack=(id:string)=>effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id===id))));
const players=[{id:'p1',name:'하나',color:'#cf6656'},{id:'p2',name:'둘',color:'#5c83a8'}];
const obs=(ref:string,componentId:string,props:Record<string,unknown>,bbox={x:.1,y:.1,width:.1,height:.1})=>({ref,componentId,bbox,quantity:1,face:'front',properties:Object.fromEntries(Object.entries(props).map(([k,v])=>[k,{state:'observed',value:v}]))});
const assertion=(observations:any[])=>({id:'a1',field:'board.layout',status:'accepted',value:null,observationReceipts:[{request:{images:[{evidenceId:'e1'}]},result:{observations}}]});
const catan=pack('catan-base'),board=[assertion([obs('t1','terrain',{variant:'forest'}),obs('t2','terrain',{variant:'forest'},{x:.3,y:.1,width:.1,height:.1}),obs('r1','road',{observedColor:'red'}),obs('n1','number-token',{number:6})])];
const tiles=(read:any)=>partTiles(read.items,read.info,read.labelFor,read.kindLabel);
const counts=(read:any)=>Object.fromEntries(tiles(read).map((t:any)=>[t.name,t.count]));

test('fixes live in one board note; a missing or broken note reads as nothing fixed',()=>{
 assert.deepEqual(readFixes({notes:{}} as any),EMPTY_FIXES);assert.deepEqual(readFixes({notes:{[FIX_NOTE_KEY]:'깨짐'}} as any),EMPTY_FIXES);
 const f={removed:['k'],values:{k:{variant:'hills'}},added:[{id:'x',componentId:'road',values:{observedColor:'red'},count:2}]};
 assert.deepEqual(readFixes({notes:fixesUpdate(f).notes} as any),f);
 assert.deepEqual(readFixes({notes:{[FIX_NOTE_KEY]:JSON.stringify({removed:[1,'k'],values:{k:{a:{deep:1},b:'ok'}},added:[{id:'y',componentId:'road',count:0},{id:'z',componentId:'road',values:{},count:1}]})}} as any),
  {removed:['k'],values:{k:{b:'ok'}},added:[{id:'z',componentId:'road',values:{},count:1}]},'only simple values and positive counts are kept');
});
test('without fixes the simple read is the same as before; every part has a stable fix key',()=>{
 const read=simpleRead(catan,board as any);
 assert.equal(read.items.length,4);assert.deepEqual(counts(read),{'숲':2,'도로 · 빨강':1,'숫자 토큰 · 6':1});
 assert.deepEqual(read.items.map(i=>read.keyFor(i)),['t1','t2','r1','n1'].map((r,i)=>'e1\u0000'+r+'\u0000'+JSON.stringify(board[0].observationReceipts[0].result.observations[i].bbox)));
});
test('removing, changing and adding change only what the screen shows; the reading itself is untouched',()=>{
 const before=JSON.stringify(board);let f=EMPTY_FIXES,read=simpleRead(catan,board as any,undefined,f);
 const forest=tiles(read).find((t:any)=>t.name==='숲')!,keys=forest.refs.map(read.keyFor);
 f=removeOne(f,keys);read=simpleRead(catan,board as any,undefined,f);assert.equal(counts(read)['숲'],1,'one forest removed');
 f=setValue(f,tiles(read).find((t:any)=>t.name==='숲')!.refs.map(read.keyFor),'variant','hills');read=simpleRead(catan,board as any,undefined,f);
 assert.equal(counts(read)['숲'],undefined);assert.equal(counts(read)['언덕'],1,'the other forest is now hills');
 const road=tiles(read).find((t:any)=>t.componentId==='road')!;
 f=addOne(f,'road',road.values,()=>'n1');f=addOne(f,'road',road.values,()=>'n2');read=simpleRead(catan,board as any,undefined,f);
 assert.equal(counts(read)['도로 · 빨강'],3,'two red roads added to the one read');assert.equal(f.added.length,1,'same values: one added entry, count 2');
 const added=read.items.find(i=>i.pieceId===ADDED_PREFIX+'n1')!;assert.equal(added.box,null,'an added part has no place on the photo');assert.equal(added.evidenceId,'');
 f=removeOne(f,tiles(read).find((t:any)=>t.componentId==='road')!.refs.map(read.keyFor));assert.equal(f.added[0].count,1,'removing takes an added one first');assert.equal(f.removed.length,1);
 assert.equal(JSON.stringify(board),before,'the receipts are not modified');
});
test('the fixer offers the photo definition’s value lists and the players’ colours; the adder offers the public kinds',async()=>{
 await loadPhotoDefinitions(catan);const definition=photoDefinitionFor(catan)!;
 assert.deepEqual(choosableProperties(definition,'terrain').map(p=>p.id),['variant']);assert.deepEqual(choosableProperties(definition,'number-token').map(p=>p.id),['number']);
 assert.deepEqual(choosableProperties(definition,'road'),[],'roads have no value list');assert(publicComponentIds(definition).includes('road')&&!publicComponentIds(definition).includes('resource-card'),'hand cards are private');
 assert.deepEqual(playerColourChoice(players,{observedColor:'red'}),{now:'red',choices:['red','blue']},'player colours are stored as #RRGGBB and offered as colour names');assert.equal(colourFamily('#d1c7b7'),'white');assert.equal(playerColourChoice(players,{observedColor:'green'}),undefined,'terrain green is not a player colour');
 const read=simpleRead(catan,board as any),t=tiles(read).find((x:any)=>x.componentId==='terrain')!;
 const html=renderToStaticMarkup(React.createElement(PartFixer,{tile:t,keys:t.refs.map(read.keyFor),name:'숲',definition,players,fixes:EMPTY_FIXES,disabled:false,onFix(){}}));
 for(const label of ['숲','목초지','밭','언덕','산','사막'])assert(html.includes('>'+label+'<'),label);assert(html.includes('하나 빼기')&&html.includes('하나 더'));
 const r=tiles(read).find((x:any)=>x.componentId==='road')!,roadHtml=renderToStaticMarkup(React.createElement(PartFixer,{tile:r,keys:r.refs.map(read.keyFor),name:'도로 · 빨강',definition,players,fixes:EMPTY_FIXES,disabled:false,onFix(){}}));
 assert(roadHtml.includes('>색<')&&roadHtml.includes('파랑'),'a road can change to another player colour');
 assert(renderToStaticMarkup(React.createElement(PartAdder,{definition,players,areaComponentIds:publicComponentIds(definition),kindLabel:(id:string)=>id,fixes:EMPTY_FIXES,disabled:false,onFix(){}})).includes('부품 추가'));
});
test('Rummikub tiles can change colour and number from the definition’s lists',async()=>{
 const rk=pack('rummikub');await loadPhotoDefinitions(rk);const definition=photoDefinitionFor(rk)!;
 const props=choosableProperties(definition,'numbers');assert.deepEqual(props.map(p=>p.id),['color','number']);
 assert.equal(props[1].options.length,13);assert.deepEqual(props[0].options.map(o=>o.value),['red','blue','black','orange']);
});

// 개인 패 기록(사용자 결정 2026-12-14): 플레이어마다 손에 든 것을 종류·값별 개수로 적는다. 적을 수 있는 것은 촬영 정의의 개인 영역에서 온다.
const {handKinds,readHands,handsUpdate,stepHand,handTotal,HAND_NOTE_KEY}=await import('../src/simpleHands');
const {PlayerTable,handEntryLabel}=await import('../src/SimpleBoardSections');
test('hand kinds come from the private area: Catan resource and development cards, Rummikub rack tiles',async()=>{
 await loadPhotoDefinitions(catan);const kinds=handKinds(photoDefinitionFor(catan));
 assert.deepEqual(kinds.map(k=>[k.componentId,k.properties.map(p=>p.id)]),[['resource-card',['variant']],['development-card',['variant']]]);
 assert.deepEqual(kinds[0].properties[0].options.map(o=>o.label).slice(0,5),['목재','양모','곡물','벽돌','광석']);
 const rk=pack('rummikub');await loadPhotoDefinitions(rk);
 assert.deepEqual(handKinds(photoDefinitionFor(rk)).map(k=>[k.componentId,k.properties.map(p=>p.id)]),[['numbers',['color','number']],['jokers',['color']]],'the rack itself has no value and is left out');
});
test('a hand is kept per player in one note; steps add, remove and drop empty lines',()=>{
 let h=stepHand({},'p1','resource-card',{variant:'ore'},1);h=stepHand(h,'p1','resource-card',{variant:'ore'},1);h=stepHand(h,'p1','resource-card',{variant:'wool'},1);h=stepHand(h,'p2','development-card',{variant:'knight'},1);
 assert.equal(handTotal(h,'p1'),3);assert.equal(handTotal(h,'p2'),1);assert.equal(h.p1.length,2);
 h=stepHand(h,'p1','resource-card',{variant:'wool'},-1);assert.deepEqual(h.p1,[{componentId:'resource-card',values:{variant:'ore'},count:2}]);
 assert.deepEqual(stepHand(h,'p1','resource-card',{variant:'brick'},-1),h,'removing what is not there changes nothing');
 assert.deepEqual(readHands({notes:handsUpdate(h).notes} as any),h);assert.deepEqual(readHands({notes:{[HAND_NOTE_KEY]:'깨짐'}} as any),{});
});
test('hands live in the one player table (direction A): a game without a resource total gets a 패 column; nobody written reads "?"',async()=>{
 const rk=pack('rummikub');await loadPhotoDefinitions(rk);const kinds=handKinds(photoDefinitionFor(rk));
 assert.equal(handEntryLabel(kinds[0],'숫자 타일',{color:'red',number:7}),'숫자 타일 · 빨강 · 7');
 await loadPhotoDefinitions(catan);const ck=handKinds(photoDefinitionFor(catan));assert.equal(handEntryLabel(ck[0],'자원 카드',{variant:'ore'}),'광석');
 const hands={p1:[{componentId:'numbers',values:{color:'red',number:7},count:2}]},view={pack:rk,session:{id:'s',players,assertions:[],notes:{}}} as any;
 const html=renderToStaticMarkup(React.createElement(PlayerTable,{view,hands,handKinds:kinds,kindLabel:(id:string)=>id,disabled:false,onStep(){},onHands(){}}));
 assert.match(html,/<span>패<\/span>/);assert.match(html,/aria-label="하나 패 2장">2<small>장<\/small>/);assert.match(html,/aria-label="둘 패 모름"><span class="sb-unk"[^>]*>\?<\/span>/,'nothing written is "?", not 0장');
 assert(!html.includes('빨강 · 7'),'closed: the tiles themselves are not shown');
});
