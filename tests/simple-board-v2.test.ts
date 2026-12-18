// 간단 화면 2차(사용자 요청 2026-12-10): 보드 → 차례 → 플레이어 정보 → 부품, 판·부품 그림, 확대 범위, 플레이어 정보 저장.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {mkdtemp,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');
const {tallyItems,tallyUpdate,tallyValue,partTiles,artVariantFor,artColorFor,artNumberFor,shortTallyLabel,TALLY_NOTE_KEY}=await import('../src/simpleBoardParts');
const {clampZoom,stepZoom,pieceSize,BOARD_ZOOM,SimpleBoardView}=await import('../src/SimpleBoardView');const {SimpleBoardContent,PlayerTable,Pawn,pawnInk,PartsGrid}=await import('../src/SimpleBoardSections');
const {simpleRead}=await import('../src/simpleBoard');
const pack=(id:string)=>effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id===id))));
const mapping=(id:string)=>JSON.parse(readFileSync(new URL(`../public/game-art/games/${id}/mapping.json`,import.meta.url),'utf8'));
const players=[{id:'p1',name:'하나',color:'#c65d4b'},{id:'p2',name:'둘',color:'#6285aa'},{id:'p3',name:'셋',color:'#f1eadb'}];
const session=(extra:any={})=>({id:'s',name:'합성',players,stage:'capture',captureEpoch:'e',turnInstanceId:'t',assertions:[],evidence:[],preservations:[],snapshots:[],notes:{},activity:[],...extra}) as any;

test('player items come from the pack’s public per-player numbers; a "승점" item is added only when the pack has no score',()=>{
 const catan=tallyItems(pack('catan-base'));
 assert.equal(catan[0].label,'승점');assert.equal(catan[0].field,undefined,'Catan has no public score field: 승점 is kept in the board note');
 assert(catan.some(i=>i.field==='player.development.knightsPlayed'&&i.label==='기사'),'Catan knights');
 assert(!catan.some(i=>i.field==='player.score.hiddenVictoryPoints'),'owner-only fields stay out');assert(!catan.some(i=>i.field==='player.discard.remainingCount'),'this-turn fields stay out');
 assert(catan.length<=4);
 assert.deepEqual(tallyItems(pack('twilight-imperium-4')).map(i=>[i.label,i.field]),[['승점',undefined]],'TI4 has no player number field: 승점 only');
 assert.deepEqual(tallyItems(pack('splendor')).map(i=>[i.label,i.field]),[['명성','prestige']],'a pack score is used as is, no extra 승점');
 assert.equal(shortTallyLabel('내가 공개 사용한 기사 수'),'기사');assert.equal(shortTallyLabel('내 최장 연속 도로 길이'),'최장 도로');assert.equal(shortTallyLabel('현재 점수'),'점수');
});
test('one tap changes a cell by one through the existing update body: pack fields as owner answers, 승점 as a board note',()=>{
 const items=tallyItems(pack('catan-base')),knights=items.find(i=>i.field==='player.development.knightsPlayed')!,vp=items[0];
 let s=session();
 assert.deepEqual(tallyUpdate(s,knights,'p1',1),{answers:[{field:'player.development.knightsPlayed',ownerId:'p1',value:1}]},'unknown + 1 = 1');
 assert.deepEqual(tallyUpdate(s,knights,'p1',-1),{answers:[{field:'player.development.knightsPlayed',ownerId:'p1',value:0}]},'unknown − 1 = 0');
 s=session({assertions:[{id:'a',field:'player.development.knightsPlayed',ownerId:'p1',status:'accepted',value:2}]});
 assert.equal(tallyValue(s,knights,'p1'),2);assert.equal(tallyValue(s,knights,'p2'),null);
 assert.deepEqual(tallyUpdate(s,knights,'p1',1).answers![0].value,3);
 s=session({notes:{[TALLY_NOTE_KEY]:JSON.stringify({p2:{vp:4}})}});
 const body=tallyUpdate(s,vp,'p1',1);assert.deepEqual(JSON.parse(body.notes![TALLY_NOTE_KEY]),{p2:{vp:4},p1:{vp:1}},'other players kept');
 assert.equal(tallyValue(s,vp,'p2'),4);assert.equal(tallyValue(session({notes:{[TALLY_NOTE_KEY]:'깨짐'}}),vp,'p2'),null,'a broken note reads as unknown');
 assert.deepEqual(JSON.parse(tallyUpdate(s,vp,'p2',-10).notes![TALLY_NOTE_KEY]).p2,{vp:0},'never below 0');
});
test('the board saves player items through PATCH: a Catan knight count as an owner answer and 승점 in the notes',async()=>{
 const project=process.cwd(),bootstrap=await mkdtemp(path.join(os.tmpdir(),'kb-tally-bootstrap-'));process.chdir(bootstrap);
 const {createApp}=await import('../server/index');const {Store}=await import('../server/store');process.chdir(project);await rm(bootstrap,{recursive:true,force:true});
 const directory=await mkdtemp(path.join(os.tmpdir(),'kb-tally-')),store=new Store(directory,path.join(project,'public'));
 const server=(await createApp({store})).listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const base=`http://127.0.0.1:${(server.address()as any).port}/api`;
 const call=async(route:string,body?:unknown,method=body===undefined?'GET':'POST')=>{const r=await fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});assert(r.ok,await r.clone().text());return r.json();};
 try{
  let view=await call('/sessions',{gamePackId:'catan-base',recordingMode:'simple',players:players.map(p=>({...p}))});const route='/sessions/'+view.session.id,items=tallyItems(view.pack);
  const knights=items.find(i=>i.field==='player.development.knightsPlayed')!,vp=items.find(i=>!i.field)!;
  view=await call(route,tallyUpdate(view.session,knights,'p2',1),'PATCH');view=await call(route,tallyUpdate(view.session,knights,'p2',1),'PATCH');
  view=await call(route,tallyUpdate(view.session,vp,'p1',1),'PATCH');view=await call(route);
  assert.equal(tallyValue(view.session,knights,'p2'),2);assert.equal(tallyValue(view.session,vp,'p1'),1);assert.equal(tallyValue(view.session,knights,'p1'),null);
 }finally{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(directory,{recursive:true,force:true});}
});
test('parts join the same kind and name into one tile with a count, and pick a drawing from the game-pack art table',()=>{
 const items=['a','b','c','d'].map(pieceId=>({assertionId:'x',pieceId,evidenceId:'g',box:null})),kind:any={a:'terrain',b:'terrain',c:'terrain',d:'road'},name:any={a:'숲',b:'숲',c:'?',d:'빨강'};
 const tiles=partTiles(items,r=>({componentId:kind[r.pieceId],quantity:r.pieceId==='b'?2:null,values:{}}),r=>name[r.pieceId],id=>id==='terrain'?'지형':'도로');
 assert.deepEqual(tiles.map(t=>[t.name,t.count]),[['숲',3],['지형',1],['도로 · 빨강',1]],'a colour alone gets its kind name');
 const catan=mapping('catan'),ti4=mapping('twilight-imperium-4');
 assert.equal(artVariantFor(catan,'terrain',{terrainType:'forest'}),'forest');assert.equal(artVariantFor(catan,'terrain',{terrainType:'Mountains'}),'mountains');
 assert.equal(artVariantFor(catan,'terrain',{}),'forest','no value: the first drawing of the kind');assert.equal(artVariantFor(catan,'road',{observedColor:'red'}),'default');
 assert.equal(artVariantFor(ti4,'units',{unitType:'ship'}),'함선 조각');assert.equal(artVariantFor(ti4,'nothing',{}),undefined);
 assert.equal(artColorFor({observedColor:'blue metallic'}),artColorFor({observedColor:'blue'}));assert.equal(artColorFor({unitType:'ship'}),undefined);assert.equal(artNumberFor({number:'8'}),8);assert.equal(artNumberFor({printedName:'Mecatol Rex'}),undefined);
});
test('zoom has a fixed range and pieces keep a readable size on the drawing',()=>{
 assert.deepEqual([BOARD_ZOOM.min,BOARD_ZOOM.max],[1,4]);assert.equal(clampZoom(0.2),1);assert.equal(clampZoom(9),4);assert.equal(clampZoom(2.25),2.25);
 assert.deepEqual([stepZoom(1,1),stepZoom(1.5,1),stepZoom(2.6,1),stepZoom(4,1),stepZoom(4,-1),stepZoom(2.6,-1),stepZoom(1,-1)],[1.5,2,3,4,3,2,1]);
 assert.equal(pieceSize({width:0.001,height:0.001},1),0.04);assert.equal(pieceSize({width:0.9,height:0.9},1),0.3);assert.equal(pieceSize({width:0.1,height:0.2},2),0.1);
});

// 합성 판독: 카탄 지형 3개와 도로 1개를 사진 한 장에서 읽은 것처럼.
function catanView(){
 const p={...pack('catan-base'),releaseTier:'drawing' as const},o=(ref:string,componentId:string,x:number,props:any)=>({ref,componentId,bbox:{x,y:0.2,width:0.2,height:0.25},quantity:1,properties:props});
 const receipt={request:{images:[{evidenceId:'g'}],readMode:'boxes'},result:{completion:'complete',observations:[o('o1','terrain',0.1,{terrainType:{state:'observed',value:'forest'}}),o('o2','terrain',0.4,{terrainType:{state:'observed',value:'forest'}}),o('o3','terrain',0.7,{terrainType:{state:'observed',value:'hills'}}),o('o4','road',0.45,{observedColor:{state:'observed',value:'red'}})]}};
 const s=session({evidence:[{id:'g',kind:'photo',scope:'public',captureEpoch:'e',url:'/g.jpg',width:1200,height:900}],assertions:[{id:'as',field:'board.layout',status:'accepted',value:null,evidenceIds:['g'],observationReceipts:[receipt]}]});
 return {view:{pack:p,session:s,questions:[],briefing:[]} as any,read:simpleRead(p,s.assertions)};
}
const labels=(html:string)=>[...html.matchAll(/<section class="sb-section[^"]*" aria-label="([^"]+)"/g)].map(m=>m[1]);
test('the screen reads top to bottom (direction A): board with overlay tools, one-line check strip, one player table, grouped parts; no view tabs or zoom row',()=>{
 const {view,read}=catanView(),html=renderToStaticMarkup(React.createElement(SimpleBoardContent,{view,photos:view.session.evidence,read,disabled:false,onTurn(){},onStep(){},onPhoto(){}}));
 // 이 합성 판은 지형 일부만 있어 개수 규칙의 확인 띠가 보드 바로 아래에 나온다.
 assert.deepEqual(labels(html),['보드','확인','플레이어','부품']);
 const board=html.slice(html.indexOf('aria-label="보드"'),html.indexOf('aria-label="확인"'));
 assert(board.indexOf('sb-viewport')<board.indexOf('aria-label="축소"'),'zoom buttons overlay the board');assert.match(board,/class="sb-fab sb-fab-br sb-zoom" role="group" aria-label="확대 100%"/);assert.match(board,/aria-label="축소" disabled=""/,'at the minimum, − is off');
 assert.doesNotMatch(board,/role="radio"|>100%</,'no 판/그림/사진 tabs and no zoom value row');assert.match(board,/data-view="art"/,'the drawing is chosen automatically when the board is not matched');assert.match(board,/aria-pressed="false"[^>]*>원사진</);
 assert.match(html,/aria-label="부품"><h2>판 구성 <span class="sb-count">4개 읽음<\/span><\/h2>/);assert.match(html,/class="sb-part-name">[^<]+<\/span><span class="sb-part-count">2</);
 assert.doesNotMatch(html,/읽은 것 \d+개/,'no "읽은 것 N개" list');
 const css=readFileSync(new URL('../src/simple-board.css',import.meta.url),'utf8');
 assert.deepEqual([...css.matchAll(/([^{}]+)\{[^}]*overflow(?:-x)?:(?:auto|scroll)/g)].map(m=>m[1].trim()),['.sb-viewport.is-zoomed'],'only the zoomed board scrolls inside');
 assert.doesNotMatch(css,/gradient|box-shadow:(?!none)|backdrop-filter|text-transform:uppercase/);
});
test('the board switches between the game-pack drawing and the photo; before any reading it is not drawn',()=>{
 const {view,read}=catanView(),photo=view.session.evidence;
 const art=renderToStaticMarkup(React.createElement(SimpleBoardView,{photos:photo,items:read.items,info:read.info,game:'catan-base',mapping:mapping('catan'),artState:'ready',onPhoto(){}}));
 assert.equal((art.match(/class="sb-piece/g)??[]).length,4,'every read piece is drawn at its place');assert.doesNotMatch(art,/<img/);
 const failed=renderToStaticMarkup(React.createElement(SimpleBoardView,{photos:photo,items:read.items,info:read.info,game:'catan-base',artState:'failed',onPhoto(){}}));
 assert.match(failed,/<img src="\/g.jpg"/);assert.match(failed,/부품 그림을 불러오지 못해 사진으로 보여 드려요/);assert.match(failed,/class="sb-fab-btn sb-original">원사진</,'no drawing: 원사진 opens the photo');
 const parts=renderToStaticMarkup(React.createElement(PartsGrid,{tiles:partTiles(read.items,read.info,read.labelFor,read.kindLabel),game:'catan-base',mapping:mapping('catan'),state:'ready',onPick(){}}));
 assert.match(parts,/<svg[^>]*>.*class="sb-part-name">숲<\/span><span class="sb-part-count">2</,'drawing, Korean name and count');
 assert.equal(renderToStaticMarkup(React.createElement(SimpleBoardView,{photos:[],items:[],info:read.info,game:'x',artState:'ready',onPhoto(){}})),'');
});
test('one player table (direction A): turn by row highlight and a 차례 tag, icon headers, unknown values as a faint "?" apart from 0',()=>{
 const p=pack('catan-base'),items=tallyItems(p),knights=items.find(i=>i.field==='player.development.knightsPlayed')!;
 const v=(extra:any={})=>({pack:p,session:session({assertions:[{id:'k',field:knights.field,ownerId:'p1',status:'accepted',value:0}],...extra})}) as any;
 const html=renderToStaticMarkup(React.createElement(PlayerTable,{view:v(),turn:{current:'',onChange(){}},disabled:false,onStep(){}}));
 assert.deepEqual([...html.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map(m=>m[1]),['1','2','3']);assert.match(html,/차례 <span class="sb-unk" aria-label="모름">\?<\/span>/,'unknown turn is "?"');
 assert.match(html,/aria-label="하나 기사 0">0</,'a known 0 is 0');assert.match(html,/aria-label="둘 기사 모름"><span class="sb-unk"/,'unknown is a faint ?');assert.doesNotMatch(html,/>모름</,'no visible 모름 or –');
 for(const l of ['승점','자원 카드','기사','최장 도로'])assert.match(html,new RegExp(`<svg class="sb-glyph"[^]*?<span>${l}</span>`),l+' has an icon');
 const now=renderToStaticMarkup(React.createElement(PlayerTable,{view:v(),turn:{current:'p2',onChange(){}},disabled:false,onStep(){}}));
 assert.match(now,/<tr class="is-now"><th scope="row"><button type="button" role="radio" aria-checked="true"[^>]*><svg[^]*?<span class="sb-who-name">둘<\/span><span class="sb-turn-tag">차례<\/span>/);assert.match(now,/차례 둘/);
 // 자원 카드는 사람마다 값 하나: 개인 패의 자원 카드 장수가 그 칸이고, "0장"과 "모름"이 나란히 보이지 않는다.
 const hands={p1:[{componentId:'resource-card',values:{variant:'ore'},count:3}]},kinds=[{componentId:'resource-card',properties:[]}] as any;
 const withHands=renderToStaticMarkup(React.createElement(PlayerTable,{view:v(),hands,handKinds:kinds,onHands(){},disabled:false,onStep(){}}));
 assert.match(withHands,/aria-label="하나 자원 카드 3">3</);assert.match(withHands,/aria-label="둘 자원 카드 모름"/);assert.doesNotMatch(withHands,/<span>패<\/span>|장</,'no separate hand column or 0장 when the pack has a resource total');
 assert.equal(pawnInk('#f1eadb'),'#111827');assert.equal(pawnInk('#38445e'),'#ffffff');
 assert.match(renderToStaticMarkup(React.createElement(Pawn,{text:'?'})),/fill="#d1d5db"/,'an unknown pawn is grey');
});

test('turn is kept in currentPlayer (player id) or, for packs without it such as TI4, in the public "turn" text as the player name',async()=>{
 const {turnField,turnPlayer,turnUpdate}=await import('../src/simpleBoardParts');
 assert.deepEqual(turnField(pack('catan-base')),{key:'currentPlayer',stores:'id'});const ti4=turnField(pack('twilight-imperium-4'))!;assert.deepEqual(ti4,{key:'turn',stores:'name'});
 const s=session();assert.deepEqual(turnUpdate(s,ti4,'p2'),{answers:[{field:'turn',value:'둘'}]});assert.deepEqual(turnUpdate(s,ti4,null),{answers:[{field:'turn',value:null}]});
 assert.equal(turnPlayer(session({assertions:[{field:'turn',status:'accepted',value:'둘'}]}),ti4),'p2');assert.equal(turnPlayer(session({assertions:[{field:'turn',status:'accepted',value:'파랑 차례였음'}]}),ti4),'','free text stays unknown');
});

test('part names from a real Catan read: no quantity, colour only when alone, kind before bare values', async () => {
 const {partLabel}=await import('../src/simpleBoard.ts');
 assert.equal(partLabel('도시',[],['빨강']),'도시 · 빨강');
 assert.equal(partLabel('숫자 토큰',['6'],['나무색']),'숫자 토큰 · 6');
 assert.equal(partLabel('지형',['목초지'],['연두']),'목초지');
 assert.equal(partLabel('종류 미확인',['뒷면'],['회색']),'종류 미확인 · 뒷면');
 assert.equal(partLabel('도둑',[],[]),'도둑');
});

test('a read quantity property is neither a name part nor a drawn number', async () => {
 const {simpleRead}=await import('../src/simpleBoard.ts');const {builtinPacks}=await import('../gamepacks/catalog');
 const pack=builtinPacks().find((p:any)=>p.id==='catan-base')!;
 const obs=(ref:string,componentId:string,properties:Record<string,unknown>)=>({ref,componentId,bbox:{x:0.1,y:0.1,width:0.1,height:0.1},quantity:1,properties:Object.fromEntries(Object.entries(properties).map(([k,v])=>[k,{state:'observed',value:v}]))});
 const a:any={id:'a1',status:'accepted',ownerId:null,observationReceipts:[{request:{images:[{evidenceId:'e1'}]},result:{observations:[obs('o1','city',{observedColor:'red',quantity:1}),obs('o2','number-token',{number:6,observedColor:'beige',quantity:1})]}}]};
 const read=simpleRead(pack as any,[a],undefined);
 assert.deepEqual(read.items.map(i=>read.labelFor(i)),['도시 · 빨강','숫자 토큰 · 6']);
 assert.deepEqual(read.items.map(i=>'quantity' in read.info(i).values),[false,false]);
});
