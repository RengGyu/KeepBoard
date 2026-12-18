// 2026-12-18 외부 검토 지적 고침: 끌기는 고른 조각만, 도둑 자리 눌림 판정, 묶음 줄 하나 빼기, 나누기의 따라 바뀌는 값,
// 종류 바꾸기의 자리·값 정리, "모름" 뒤 다른 묶음 값, 항구 종류별 개수, 양모 이름.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');
const {choosableProperties,narrowProperty,PieceFixer,kindAccepts,splitWithLinked,splitTarget,paintFits}=await import('../src/SimpleBoardSections');
const {SimpleBoardView}=await import('../src/SimpleBoardView');
const {simpleRead}=await import('../src/simpleBoard');const {partTiles}=await import('../src/simpleBoardParts');
const {simpleChecks}=await import('../src/simpleChecks');
const {EMPTY_FIXES,removeOne,setKind,setPlace,setPieceValue}=await import('../src/simpleFixes');
const {moveSlotOf,nearestFree,standardSpot}=await import('../src/boardPlaces');
const {CATAN_TOPOLOGY}=await import('../shared/scene');
const {photoDefinitionFor,loadPhotoDefinitions}=await import('../src/photoDefinitionSource');
const pack=(id:string)=>effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id===id))));
const catan=pack('catan-base'),ti4=pack('twilight-imperium-4');await loadPhotoDefinitions(catan);await loadPhotoDefinitions(ti4);
const def=photoDefinitionFor(catan)!,ti4Def=photoDefinitionFor(ti4)!;
const players=[{id:'p1',name:'하나',color:'#cf6656'}];
const obs=(ref:string,componentId:string,props:Record<string,unknown>,i=0,quantity=1)=>({ref,componentId,bbox:{x:(i%20)/20,y:Math.floor(i/20)/10,width:.04,height:.04},quantity,face:'front',properties:Object.fromEntries(Object.entries(props).map(([k,v])=>[k,{state:'observed',value:v}]))});
const readOf=(p:any,observations:any[],fixes=EMPTY_FIXES)=>simpleRead(p,[{id:'a1',field:'board.scene',status:'accepted',value:null,observationReceipts:[{request:{images:[{evidenceId:'e1'}]},result:{observations}}]}] as any,undefined,fixes);
const tilesOf=(read:any)=>partTiles(read.items,read.info,read.labelFor,read.kindLabel);

test('robber drop: a tap near a drawn target dot picks that dot\'s hex (dots sit off the number token, the hit test uses the same point)',()=>{
 let oldMisses=0;
 for(const hex of CATAN_TOPOLOGY.hexes){
  const dot=standardSpot({slot:'hex',id:hex.id,componentId:'robber'})!;
  assert.notDeepEqual([dot.x,dot.y],[hex.x,hex.y],'the robber dot is drawn off the hex centre');
  // 0.4칸: 강조된 점의 반지름(0.384칸) 안쪽. 16방향.
  for(let k=0;k<16;k++){const a=k*Math.PI/8,tap={x:dot.x+Math.cos(a)*.4,y:dot.y+Math.sin(a)*.4};
   assert.equal(nearestFree('hex',tap,new Set(),'robber'),hex.id,`${hex.id} dir ${k}`);
   if(nearestFree('hex',tap,new Set())!==hex.id)oldMisses++;}
 }
 assert(oldMisses>0,'measuring to the hex centre (the old way) missed some taps on the dot');
 assert.equal(nearestFree('hex',CATAN_TOPOLOGY.hexes[0],new Set(),'terrain'),CATAN_TOPOLOGY.hexes[0].id,'other hex pieces still measure to the centre');
});

test('"하나 빼기" on a counted row (quantity ≥2) lowers its count by one instead of removing the whole row',()=>{
 const roads=[obs('r1','road',{observedColor:'red'},0,3)],read=readOf(catan,roads),tile=tilesOf(read)[0],keys=tile.refs.map(read.keyFor);
 const parts=tile.refs.map((r:any)=>({key:read.keyFor(r),count:read.info(r).quantity??1}));
 assert.equal(tile.count,3);
 let f=removeOne(EMPTY_FIXES,keys,parts);assert.deepEqual(f.counts,{[keys[0]]:2});assert.deepEqual(f.removed,[]);
 assert.equal(tilesOf(readOf(catan,roads,f))[0].count,2);
 f=removeOne(f,keys,parts);assert.deepEqual(f.counts,{[keys[0]]:1},'the note count wins over the stale part count');
 f=removeOne(f,keys,parts);assert.deepEqual(f.removed,[keys[0]],'the last one removes the row');assert.equal(tilesOf(readOf(catan,roads,f)).length,0);
 assert.deepEqual(removeOne(EMPTY_FIXES,['k']),{...EMPTY_FIXES,removed:['k']},'without counts a single piece is removed as before');
});

test('splitting a generic 3:1 harbor into a resource harbor also sets its ratio to 2; the split target never equals the current value',()=>{
 const values={variant:'generic',ratio:3};
 let f=splitWithLinked(EMPTY_FIXES,[{key:'h1',count:1},{key:'h2',count:1}],1,'harbor',values,'catan','variant','ore',()=>'n');
 assert.deepEqual(f.values,{h2:{variant:'ore',ratio:2}});
 f=splitWithLinked(EMPTY_FIXES,[{key:'h',count:3}],1,'harbor',values,'catan','variant','ore',()=>'n');
 assert.deepEqual(f.counts,{h:2});assert.deepEqual(f.added,[{id:'n',componentId:'harbor',values:{variant:'ore',ratio:2},count:1}]);
 const others=[{value:'lumber'},{value:'ore'}];
 assert.equal(splitTarget(others,'ore'),'ore');assert.equal(splitTarget(others,'generic'),'lumber','a pick that became the current value falls back to a real choice');assert.equal(splitTarget(others,''),'lumber');
});

test('changing kind clears the moved place (kept for settlement↔city) and hides values the new kind does not take',()=>{
 const accepts=(k:string,p:string,v:unknown)=>kindAccepts(def,k,p,v),slotOf=(id:string)=>moveSlotOf(catan,id);
 const terrain=[obs('t1','terrain',{variant:'forest'})],read=readOf(catan,terrain),key=read.keyFor(read.items[0]);
 assert.equal(kindAccepts(def,'harbor','variant','forest'),false);assert.equal(kindAccepts(def,'harbor','variant','ore'),true);assert.equal(kindAccepts(def,'terrain','variant','forest'),true);
 let f=setKind(EMPTY_FIXES,key,'harbor','terrain',{accepts,shown:read.info(read.items[0]).values,slotOf});
 let after=readOf(catan,terrain,f);assert.equal(after.info(after.items[0]).componentId,'harbor');assert.equal(after.info(after.items[0]).values.variant,undefined,'forest is not carried into the harbor');
 f=setKind(f,key,'terrain','terrain',{accepts,shown:after.info(after.items[0]).values,slotOf});assert.deepEqual(f,EMPTY_FIXES,'back to the read kind: the read value shows again');
 assert.equal(readOf(catan,terrain,f).info(readOf(catan,terrain,f).items[0]).values.variant,'forest');
 const s=setPlace(EMPTY_FIXES,'s','vertex:r1c1.N'),r=setPlace(EMPTY_FIXES,'r','edge:r1c1.NE');
 assert.deepEqual(setKind(s,'s','city','settlement',{slotOf}).places,{s:'vertex:r1c1.N'},'a city sits on the same vertex');
 assert.equal(setKind(r,'r','settlement','road',{slotOf}).places,undefined,'a road place is no settlement place');
 assert.equal(setKind(s,'s','city','settlement').places,undefined,'without slot info the place is cleared');
});

test('TI4 "모름" does not re-lock: infantry → 모름 → fighter, then destroyer can be picked',()=>{
 const unitType=choosableProperties(ti4Def,'units').find(p=>p.id==='unitType')!;
 const after=narrowProperty(unitType,['infantry'],'fighter').options.map(o=>o.value);
 assert(after.includes('destroyer'),'fighter\'s group (ships) is open');assert(after.includes('mech'),'the read group stays open too');assert(!after.includes('pds'));
 let fixes=setPieceValue(EMPTY_FIXES,'k','unitType','');fixes=setPieceValue(fixes,'k','unitType','fighter');
 const html=renderToStaticMarkup(React.createElement(PieceFixer,{pieceKey:'k',name:'빨강 · 전투기',componentId:'units',readKind:'units',definition:ti4Def,players,kinds:['units'],kindLabel:(id:string)=>id,fixes,disabled:false,onFix(){},onClose(){},values:{observedColor:'red',unitType:'fighter'},readValues:{observedColor:'red',unitType:'infantry'}} as any));
 assert.match(html,/>구축함</,'destroyer is offered');
 assert.equal(paintFits(ti4Def,{componentId:'units',property:'unitType',value:'destroyer'},{unitType:'infantry'},'fighter'),true,'painting follows the chosen value too');
 assert.deepEqual(narrowProperty(unitType,['infantry'],'mech').options.map(o=>o.value),['infantry','mech'],'inside the read group nothing changes');
});

test('base Catan harbors are counted per kind: two ore harbors are flagged',()=>{
 const harbors=(v:string[])=>readOf(catan,v.map((x,i)=>obs('h'+i,'harbor',{variant:x},i)));
 const harborChecks=(read:any)=>simpleChecks('catan-base',tilesOf(read),(id:string)=>read.kindLabel(id),def).filter(c=>c.check.ruleId==='harbor-each');
 const two=harborChecks(harbors(['generic','ore','ore']));
 assert.equal(two.length,1);assert.equal(two[0].check.value,'ore');assert.equal(two[0].check.read,2);assert.equal(two[0].check.expected,1);assert.match(two[0].text,/광석 항구 2개 · 상자에는 1개/);
 assert.deepEqual(harborChecks(harbors(['generic','generic','generic','generic','lumber','brick','wool','grain','ore'])),[],'the box set raises nothing');
 assert.deepEqual(harborChecks(harbors(['generic','ore'])).length,0,'a partial photo is not short of anything');
 assert.equal(harborChecks(harbors(['generic','generic','generic','generic','generic','lumber','brick','wool','grain'])).map(c=>c.check.value).join(),'generic,ore','a full count with a fifth generic harbor flags it and the missing ore harbor');
});

test('Catan board view: only the selected movable piece takes the touch (touch-action:none); others leave panning to the browser',()=>{
 const fixtures=JSON.parse(readFileSync(new URL('../tools/simple-board-preview/fixtures.json',import.meta.url),'utf8')),session=fixtures.catan.after.session;
 const read=simpleRead(catan,session.assertions),road=read.items.find((i:any)=>read.info(i).componentId==='road')!;
 const props={photos:session.evidence,items:read.items,info:read.info,game:'catan-base',artState:'ready',mapping:JSON.parse(readFileSync(new URL('../public/game-art/games/catan/mapping.json',import.meta.url),'utf8')),onPhoto(){},onPiece(){},pieceLabel:(r:any)=>read.labelFor(r),moveSlot:(id:string)=>moveSlotOf(catan,id),placeOf:()=>null,onPlace(){}};
 const none=renderToStaticMarkup(React.createElement(SimpleBoardView,props as any));
 assert.match(none,/data-view="board"/);assert.doesNotMatch(none,/touch-action:none/,'no piece grabs the touch before it is selected');
 const html=renderToStaticMarkup(React.createElement(SimpleBoardView,{...props,selected:road} as any));
 assert.equal((html.match(/touch-action:none/g)??[]).length,1,'only the selected road can be dragged');assert.equal((html.match(/data-draggable=""/g)??[]).length,1);
});

test('the wool resource is named 양모 everywhere (ComponentArt matches scene.ts)',()=>{
 const art=readFileSync(new URL('../src/ComponentArt.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(art,/양털/);assert.match(art,/wool: '양모'/);
});
