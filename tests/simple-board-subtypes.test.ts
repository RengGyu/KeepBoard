// 옵션 1(사용자 결정 2026-12-17): 같은 색·다른 모양 말의 닫힌 하위 종류 목록, 판 위 조각 하나씩 고치기, 종류 바꾸기, 칸 나누기, 칠하기, 예측 자리.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');
const {simpleRead}=await import('../src/simpleBoard');const {partTiles}=await import('../src/simpleBoardParts');
const {readFixes,fixesUpdate,hasFixes,setPieceValue,setKind,splitOff,FIX_NOTE_KEY,EMPTY_FIXES}=await import('../src/simpleFixes');
const {subtypeOptions,matchSubtype,subtypeGames}=await import('../src/subtypeOptions');
const {choosableProperties,chosenValue,PieceFixer,PartFixer,PaintBar}=await import('../src/SimpleBoardSections');
const {SimpleBoardView}=await import('../src/SimpleBoardView');
const {pieceConfidence,isLowConfidence,suggestedValues}=await import('../src/piecePredictions');
const {photoDefinitionFor,loadPhotoDefinitions}=await import('../src/photoDefinitionSource');
const pack=(id:string)=>effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id===id))));
const players=[{id:'p1',name:'하나',color:'#cf6656'},{id:'p2',name:'둘',color:'#5c83a8'}];
const box=(i:number)=>({x:.05+i*.1,y:.1,width:.05,height:.05});
const obs=(ref:string,componentId:string,props:Record<string,unknown>,i:number,quantity=1)=>({ref,componentId,bbox:box(i),quantity,face:'front',properties:Object.fromEntries(Object.entries(props).map(([k,v])=>[k,{state:'observed',value:v}]))});
const assertion=(observations:any[])=>({id:'a1',field:'galaxy.scene',status:'accepted',value:null,observationReceipts:[{request:{images:[{evidenceId:'e1'}]},result:{observations}}]});
const ti4=pack('twilight-imperium-4');
// 같은 색 함선 넷이 "ship"으로, 하나는 묶음 줄(q=3)로 읽힌 판.
const board=[assertion([obs('u1','units',{observedColor:'red',unitType:'ship'},0),obs('u2','units',{observedColor:'red',unitType:'ship'},1),obs('u3','units',{observedColor:'red',unitType:'ship'},2),obs('u4','units',{observedColor:'red',unitType:'ship'},3,3),obs('u5','units',{observedColor:'red',unitType:'War Sun'},4)])];
const tiles=(read:any)=>partTiles(read.items,read.info,read.labelFor,read.kindLabel);
const counts=(read:any)=>Object.fromEntries(tiles(read).map((t:any)=>[t.name,t.count]));

test('the sub-type table only names text properties the photo definitions really have; reading is not changed',()=>{
 const table=JSON.parse(readFileSync(new URL('../gamepacks/policies/subtype-options.json',import.meta.url),'utf8'));
 const defs=JSON.parse(readFileSync(new URL('../game-photo-definitions/index.json',import.meta.url),'utf8')).games;
 assert.equal(table.version,'subtype-options-v1');assert.equal(subtypeGames().length,27);
 for(const [game,components] of Object.entries<any>(table.games))for(const [componentId,properties] of Object.entries<any>(components))for(const [propertyId,options] of Object.entries<any>(properties)){
  const property=defs.find((d:any)=>d.gameId===game)?.components.find((c:any)=>c.id===componentId)?.properties.find((p:any)=>p.id===propertyId);
  assert.equal(property?.type,'text',`${game}/${componentId}/${propertyId} is a free-text property in the photo definition`);
  assert(options.length>=2&&new Set(options.map((o:any)=>o.value)).size===options.length&&options.every((o:any)=>o.value&&o.label&&o.value===o.value.toLowerCase()),`${game}/${componentId}/${propertyId} options`);
 }
 assert.deepEqual(subtypeOptions('twilight-imperium-4','units','unitType')!.map(o=>o.value),['fighter','infantry','mech','destroyer','cruiser','carrier','dreadnought','war sun','flagship','space dock','pds']);
 // 판독 요청은 촬영 정의와 게임팩 선언에서 만든다. 이 표는 화면 코드만 읽는다.
 const files=(dir:string):string[]=>readdirSync(new URL(dir,import.meta.url),{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(dir+e.name+'/'):/\.(ts|mts)$/.test(e.name)?[dir+e.name]:[]);
 for(const f of [...files('../server/'),...files('../shared/')])assert.doesNotMatch(readFileSync(new URL(f,import.meta.url),'utf8'),/subtype-options|subtypeOptions/,f);
 assert.equal(defs.find((d:any)=>d.gameId==='twilight-imperium-4').components.find((c:any)=>c.id==='units').properties.find((p:any)=>p.id==='unitType').options,undefined,'the TI4 photo definition keeps a free-text unit type');
});
test('a read value maps to a listed sub-type by words, the longest match first; anything else is unknown',()=>{
 const options=subtypeOptions('twilight-imperium-4','units','unitType')!;
 assert.equal(matchSubtype(options,'War Sun')?.value,'war sun');assert.equal(matchSubtype(options,'red war sun')?.value,'war sun');assert.equal(matchSubtype(options,'PDS')?.value,'pds');
 assert.equal(matchSubtype(options,'ship'),undefined);assert.equal(matchSubtype(options,'small ship'),undefined);assert.equal(matchSubtype(options,''),undefined);
 assert.equal(matchSubtype(options,'구축함')?.value,'destroyer','the Korean label is accepted too');
 const swr=subtypeOptions('star-wars-rebellion','units','unitType')!;assert.equal(matchSubtype(swr,'Mon Calamari cruiser')?.value,'mon calamari cruiser');assert.equal(matchSubtype(swr,'X-wing fighter')?.value,'x-wing');
});
test('the fixer offers the closed list with "모름" first, and shows what was read when it is not on the list',async()=>{
 await loadPhotoDefinitions(ti4);const definition=photoDefinitionFor(ti4)!;
 const unit=choosableProperties(definition,'units').find(p=>p.id==='unitType')!;
 assert.equal(unit.closed,true);assert.equal(unit.options.length,11);assert.equal(chosenValue(unit,'ship'),'');assert.equal(chosenValue(unit,'War Sun'),'war sun');
 const read=simpleRead(ti4,board as any),ship=tiles(read).find((t:any)=>t.name==='빨강 · 함선')!;
 const html=renderToStaticMarkup(React.createElement(PartFixer,{tile:ship,keys:ship.refs.map(read.keyFor),parts:ship.refs.map((r:any)=>({key:read.keyFor(r),count:read.info(r).quantity??1})),name:'빨강 · 함선',definition,players,fixes:EMPTY_FIXES,disabled:false,onFix(){},onPaint(){}}));
 assert.match(html,/<option value="" selected="">모름 · 읽은 값 함선<\/option>/);for(const l of ['전투기','구축함','워 선','우주 도크'])assert(html.includes('>'+l+'<'),l);
 assert.match(html,/나누기/);assert.match(html,/판에서 하나씩 칠하기/);
 const catanDefinition=(await loadPhotoDefinitions(pack('catan-base')),photoDefinitionFor(pack('catan-base'))!);
 assert.equal(choosableProperties(catanDefinition,'terrain')[0].closed,undefined,'enum lists from the definition are unchanged');
});
test('one piece can get its own sub-type; "모름" clears it; other pieces of the tile stay as read',()=>{
 let f=EMPTY_FIXES,read=simpleRead(ti4,board as any,undefined,f);
 assert.deepEqual(counts(read),{'빨강 · 함선':6,'빨강 · 워 선':1});
 const first=read.keyFor(read.items[0]);
 f=setPieceValue(f,first,'unitType','destroyer');read=simpleRead(ti4,board as any,undefined,f);
 assert.deepEqual(counts(read),{'빨강 · 함선':5,'빨강 · 구축함':1,'빨강 · 워 선':1});
 f=setPieceValue(f,first,'unitType','');read=simpleRead(ti4,board as any,undefined,f);
 assert.equal(counts(read)['빨강 · 구축함'],undefined);assert.equal(read.info(read.items[0]).values.unitType,undefined,'"모름" shows no value');
});
test('a piece can change kind; going back to the read kind removes the note; old notes still read the same',()=>{
 const read0=simpleRead(ti4,board as any),key=read0.keyFor(read0.items[0]);
 let f=setKind(EMPTY_FIXES,key,'command','units');assert.deepEqual(f.kinds,{[key]:'command'});assert(hasFixes(f));
 const read=simpleRead(ti4,board as any,undefined,f);assert.equal(read.info(read.items[0]).componentId,'command');assert.equal(read.readKindFor!(read.items[0]),'units');
 assert.equal(read.info(read.items[0]).values.unitType,undefined,'a property the new kind does not have is not shown');assert.equal(read.info(read.items[0]).values.observedColor,'red');
 f=setKind(f,key,'units','units');assert.equal(f.kinds,undefined);assert.deepEqual(f,EMPTY_FIXES);
 const old={removed:['k'],values:{k:{unitType:'ship'}},added:[]};assert.deepEqual(readFixes({notes:fixesUpdate(old).notes} as any),old,'a note without the new fields reads exactly as before');
 const both={...old,kinds:{k:'command'},counts:{k:2}};assert.deepEqual(readFixes({notes:fixesUpdate(both).notes} as any),both);
 assert.deepEqual(readFixes({notes:{[FIX_NOTE_KEY]:JSON.stringify({...old,kinds:{a:1,b:''},counts:{a:0,b:1.5}})}} as any),old,'bad kinds/counts are dropped');
});
test('splitting a tile takes whole pieces from the end first and cuts a counted row only when needed',()=>{
 const read=simpleRead(ti4,board as any),ship=tiles(read).find((t:any)=>t.name==='빨강 · 함선')!;
 const parts=ship.refs.map((r:any)=>({key:read.keyFor(r),count:read.info(r).quantity??1}));
 assert.equal(splitOff(EMPTY_FIXES,parts,6,'units',ship.values,'unitType','carrier',()=>'n'),EMPTY_FIXES,'taking the whole tile is not a split');
 let f=splitOff(EMPTY_FIXES,parts,2,'units',ship.values,'unitType','carrier',()=>'n1');
 let after=simpleRead(ti4,board as any,undefined,f);assert.deepEqual(counts(after),{'빨강 · 함선':4,'빨강 · 수송선':2,'빨강 · 워 선':1});
 assert.deepEqual(f.counts,{[parts[3].key]:1},'the counted row of 3 keeps 1');assert.equal(f.added[0].count,2);assert.equal(f.added[0].values.unitType,'carrier');
 f=splitOff(EMPTY_FIXES,parts,4,'units',ship.values,'unitType','fighter',()=>'n2');after=simpleRead(ti4,board as any,undefined,f);
 assert.deepEqual(counts(after),{'빨강 · 함선':2,'빨강 · 전투기':4,'빨강 · 워 선':1});assert.equal(f.added.length,0,'the counted row of 3 and one single piece move whole: nothing is cut');assert.equal(f.counts,undefined);
});
test('board pieces are buttons with names when fixing is on, and stay hidden decoration otherwise',()=>{
 const read=simpleRead(ti4,board as any),photo=[{id:'e1',kind:'photo',url:'/g.jpg',width:1000,height:800}] as any;
 const plain=renderToStaticMarkup(React.createElement(SimpleBoardView,{photos:photo,items:read.items,info:read.info,game:'twilight-imperium-4',artState:'ready',mapping:{components:[]} as any,onPhoto(){}}));
 assert.doesNotMatch(plain,/<button[^>]*sb-piece/);
 const html=renderToStaticMarkup(React.createElement(SimpleBoardView,{photos:photo,items:read.items,info:read.info,game:'twilight-imperium-4',artState:'ready',mapping:{components:[]} as any,onPhoto(){},onPiece(){},selected:read.items[1],pieceLabel:(r:any)=>read.labelFor(r),doubtful:(r:any)=>r.pieceId===read.items[2].pieceId}));
 assert.equal((html.match(/<button class="sb-piece is-tappable/g)??[]).length,5);
 assert.match(html,/class="sb-piece is-tappable is-selected[^"]*"[^>]*aria-pressed="true" aria-label="빨강 · 함선"/);assert.match(html,/is-doubtful/);
});
test('the piece fixer offers sub-type, colour, kind, remove and paint; predictions show as suggestions',async()=>{
 await loadPhotoDefinitions(ti4);const definition=photoDefinitionFor(ti4)!;
 const props={pieceKey:'k',name:'빨강 · 함선',componentId:'units',readKind:'units',values:{observedColor:'red',unitType:'ship'},definition,players,kinds:['units','command'],kindLabel:(id:string)=>id,fixes:EMPTY_FIXES,disabled:false,onFix(){},onPaint(){},onClose(){}};
 const html=renderToStaticMarkup(React.createElement(PieceFixer,props));
 for(const t of ['모름 · 읽은 값 함선','구축함','>색<','>종류<','이 조각 빼기','칠하기'])assert(html.includes(t),t);assert.doesNotMatch(html,/추천/);
 const hinted=renderToStaticMarkup(React.createElement(PieceFixer,{...props,prediction:{key:'k',values:{unitType:[{value:'cruiser',p:.3},{value:'destroyer',p:.6},{value:'ship',p:.9}]}}}));
 assert.match(hinted,/aria-label="추천".*구축함 60%.*순양함 30%/,'listed values only, most likely first');
 const bar=renderToStaticMarkup(React.createElement(PaintBar,{paint:{componentId:'units',property:'unitType',value:'destroyer'},definition,kindLabel:()=>'유닛',disabled:false,onPaint(){},onStop(){}}));
 assert.match(bar,/role="radio" aria-checked="true" class="sb-chip is-on"[^>]*>구축함</);assert.match(bar,/>모름</);assert.match(bar,/끝내기/);
});
test('prediction data: confidence, low-confidence flag and suggestion order are pure and optional',()=>{
 assert.equal(pieceConfidence(undefined),undefined);assert.equal(isLowConfidence(undefined),false,'no prediction is never flagged');
 assert.equal(pieceConfidence({key:'k',confidence:1.4}),1);assert.equal(pieceConfidence({key:'k',values:{a:[{value:'x',p:.2},{value:'y',p:.55}]}}),.55);
 assert.equal(isLowConfidence({key:'k',confidence:.4}),true);assert.equal(isLowConfidence({key:'k',confidence:.9}),false);
 assert.deepEqual(suggestedValues({key:'k',values:{t:[{value:'a',p:.1},{value:'b',p:.7},{value:'b',p:.2},{value:'c',p:.5},{value:'d',p:.4}]}},'t',undefined,3).map(v=>v.value),['b','c','d']);
 assert.deepEqual(suggestedValues({key:'k',values:{t:[{value:'a',p:.9},{value:'b',p:.1}]}},'t',['b']).map(v=>v.value),['b']);
});
