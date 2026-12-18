// 2026-12-18 사용자 요청: 카탄 종류는 그대로 두고 값(숫자·지형·항구)과 판 위 자리(도둑·도로·마을·도시)를 고친다. "모름"을 고르면 종류·하위 종류 제한이 풀린다.
import test from 'node:test';import assert from 'node:assert/strict';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');
const {choosableProperties,publicComponentIds,PieceFixer,PartFixer,withLinked}=await import('../src/SimpleBoardSections');
const {simpleRead}=await import('../src/simpleBoard');const {partTiles}=await import('../src/simpleBoardParts');
const {EMPTY_FIXES,readFixes,fixesUpdate,setPlace,setPieceValue,pickedUnknown,hasFixes}=await import('../src/simpleFixes');
const {moveSlotOf,parsePlace,placeText,applyPlaces,nearestFree,takenFor}=await import('../src/boardPlaces');
const {linkedValues,linkedTargets}=await import('../src/linkedValues');
const {compatibleKinds}=await import('../src/simpleKinds');
const {CATAN_TOPOLOGY}=await import('../shared/scene');
const {photoDefinitionFor,loadPhotoDefinitions}=await import('../src/photoDefinitionSource');
const pack=(id:string)=>effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id===id))));
const catan=pack('catan-base'),ti4=pack('twilight-imperium-4');await loadPhotoDefinitions(catan);await loadPhotoDefinitions(ti4);
const def=photoDefinitionFor(catan)!,ti4Def=photoDefinitionFor(ti4)!;
const players=[{id:'p1',name:'하나',color:'#cf6656'}];
// 선택지는 <select>의 option 또는 1탭 칩(data-value, 10개 이하)으로 그려진다.
const options=(html:string)=>[...html.matchAll(/(?:<option value|data-value)="([^"]*)"[^>]*>([^<]*)</g)].map(m=>({value:m[1],label:m[2]}));
const fixer=(props:Record<string,unknown>)=>renderToStaticMarkup(React.createElement(PieceFixer,{pieceKey:'k',name:'조각',readKind:null,definition:def,players,kinds:[],kindLabel:(id:string)=>catan.runtime!.components.find(c=>c.id===id)?.name??id,fixes:EMPTY_FIXES,disabled:false,onFix(){},onClose(){},...props} as any));
const obs=(ref:string,componentId:string,props:Record<string,unknown>,i=0)=>({ref,componentId,bbox:{x:.05*i,y:.1,width:.04,height:.04},quantity:1,face:'front',properties:Object.fromEntries(Object.entries(props).map(([k,v])=>[k,{state:'observed',value:v}]))});
const readOf=(observations:any[],fixes=EMPTY_FIXES)=>simpleRead(catan,[{id:'a1',field:'board.scene',status:'accepted',value:null,observationReceipts:[{request:{images:[{evidenceId:'e1'}]},result:{observations}}]}] as any,undefined,fixes);

test('a number token changes to another Catan number (2–12 without 7): 6 → 8 is offered, 7 never is',()=>{
 const number=choosableProperties(def,'number-token').find(p=>p.id==='number')!;
 assert.deepEqual(number.options.map(o=>o.value),[2,3,4,5,6,8,9,10,11,12]);
 const html=fixer({componentId:'number-token',readKind:'number-token',values:{number:6},kinds:['number-token']});
 const shown=options(html).map(o=>o.value);assert(shown.includes('8'));assert(!shown.includes('7'),'7 is not a Catan number token');
 const read=readOf([obs('n1','number-token',{number:6})]),key=read.keyFor(read.items[0]),fixed=readOf([obs('n1','number-token',{number:6})],setPieceValue(EMPTY_FIXES,key,'number',8));
 assert.equal(fixed.info(fixed.items[0]).values.number,8);assert.equal(fixed.labelFor(fixed.items[0]),'숫자 토큰 · 8');
 assert.deepEqual(compatibleKinds({pack:catan,definition:def,readKind:'number-token',candidates:publicComponentIds(def)}),['number-token'],'the kind stays a number token');
});
test('a wrong terrain is corrected to one of the six Catan terrains',()=>{
 const html=fixer({componentId:'terrain',readKind:'terrain',values:{variant:'desert'},kinds:['terrain']});
 assert.deepEqual(options(html).filter(o=>['forest','pasture','fields','hills','mountains','desert'].includes(o.value)).map(o=>o.label),['숲','목초지','밭','언덕','산','사막']);
 const read=readOf([obs('t1','terrain',{variant:'desert'})]),key=read.keyFor(read.items[0]),fixed=readOf([obs('t1','terrain',{variant:'desert'})],setPieceValue(EMPTY_FIXES,key,'variant','hills'));
 assert.equal(fixed.info(fixed.items[0]).values.variant,'hills');assert.equal(fixed.items.length,1);
});
test('a harbor is corrected between the generic 3:1 and the five 2:1 harbors; the ratio follows the harbor',()=>{
 assert.deepEqual([...linkedTargets('catan','harbor')],['ratio']);
 const html=fixer({componentId:'harbor',readKind:'harbor',values:{variant:'generic',ratio:3},kinds:['harbor']});
 assert.deepEqual(options(html).filter(o=>o.value!=='harbor'&&o.value!=='*all*').map(o=>o.label),['일반 항구 3:1','목재 항구 2:1','벽돌 항구 2:1','양모 항구 2:1','곡물 항구 2:1','광석 항구 2:1']);
 assert.doesNotMatch(html,/교환 비율/,'the ratio is not chosen on its own');
 assert.deepEqual(linkedValues('catan','harbor','variant','ore'),{ratio:2});assert.deepEqual(linkedValues('catan','harbor','variant','generic'),{ratio:3});assert.deepEqual(linkedValues('catan','harbor','variant',''),{ratio:''});
 const next=withLinked(EMPTY_FIXES,['k'],'catan','harbor','variant','wool');assert.deepEqual(next.values.k,{variant:'wool',ratio:2});
 assert.deepEqual(withLinked(EMPTY_FIXES,['k'],'twilight-imperium-4','units','unitType','cruiser').values.k,{unitType:'cruiser'},'other games are unchanged');
});
test('the robber moves to another land hex; the move is saved in the board note and read back after reopening',()=>{
 assert.equal(moveSlotOf(catan,'robber'),'hex');assert.equal(CATAN_TOPOLOGY.hexes.length,19);
 const board={placed:[{ref:'rob',componentId:'robber',slot:'hex' as const,id:'r3c3',distance:.1},{ref:'t',componentId:'terrain',slot:'hex' as const,id:'r1c1',distance:0}],unplaced:[],anchors:19,rms:0};
 const target=nearestFree('hex',CATAN_TOPOLOGY.byId.hex.get('r1c1')!,takenFor(board,'rob','robber','hex'));assert.equal(target,'r1c1','a terrain on the hex does not block the robber');
 const fixes=setPlace(EMPTY_FIXES,'obs-key',placeText({slot:'hex',id:target!}));assert.equal(hasFixes(fixes),true);
 const reopened=readFixes({notes:fixesUpdate(fixes).notes});assert.deepEqual(reopened.places,{'obs-key':'hex:r1c1'});
 const moved=applyPlaces(board,[{ref:'rob',componentId:'robber',place:parsePlace(reopened.places!['obs-key'])!}],c=>moveSlotOf(catan,c));
 assert.deepEqual(moved.placed.find(p=>p.ref==='rob'),{ref:'rob',componentId:'robber',slot:'hex',id:'r1c1',distance:0});assert.equal(moved.placed.length,2);
 assert.deepEqual(readFixes({notes:fixesUpdate(setPlace(reopened,'obs-key',null)).notes}),EMPTY_FIXES,'"읽은 자리로" removes the move');
 assert.deepEqual(readFixes({notes:{'simple-board.fixes':JSON.stringify({removed:[],values:{},added:[]})}}),EMPTY_FIXES,'old notes still read');
 assert.equal(readFixes({notes:{'simple-board.fixes':JSON.stringify({removed:[],values:{},added:[],places:{a:'hex:r1c1',b:'moon:1',c:5}})}}).places!.a,'hex:r1c1');
 assert.deepEqual(Object.keys(readFixes({notes:{'simple-board.fixes':JSON.stringify({removed:[],values:{},added:[],places:{b:'moon:1'}})}})),['removed','values','added'],'bad places are dropped');
 assert.equal(parsePlace('hex:r9c9'),null);assert.equal(parsePlace('edge:r1c1'),null,'an edge id is needed for an edge');
 const unplaced=applyPlaces({...board,placed:board.placed.slice(1),unplaced:['rob']},[{ref:'rob',componentId:'robber',place:{slot:'hex',id:'r2c2'}}],c=>moveSlotOf(catan,c));
 assert.deepEqual(unplaced.unplaced,[]);assert(unplaced.placed.some(p=>p.ref==='rob'&&p.id==='r2c2'),'a robber the photo could not place can be put on the board');
});
test('a road stays a road on an edge; settlements and cities sit on vertices; terrain, numbers and harbors are not moved',()=>{
 assert.equal(moveSlotOf(catan,'road'),'edge');assert.equal(moveSlotOf(catan,'settlement'),'vertex');assert.equal(moveSlotOf(catan,'city'),'vertex');
 for(const id of ['terrain','number-token','harbor','token','unknown'])assert.equal(moveSlotOf(catan,id),null,id);
 assert.equal(moveSlotOf(ti4,'units'),null,'only the Catan board topology');
 const edge=CATAN_TOPOLOGY.edges[10],board={placed:[{ref:'road',componentId:'road',slot:'edge' as const,id:CATAN_TOPOLOGY.edges[0].id,distance:0},{ref:'house',componentId:'settlement',slot:'vertex' as const,id:CATAN_TOPOLOGY.vertices[0].id,distance:0},{ref:'other',componentId:'road',slot:'edge' as const,id:edge.id,distance:0}],unplaced:[],anchors:19,rms:0};
 const slot=(c:string)=>moveSlotOf(catan,c);
 assert.deepEqual(applyPlaces(board,[{ref:'road',componentId:'road',place:{slot:'hex',id:'r1c1'}}],slot),board,'a road is never put on a hex');
 assert.deepEqual(applyPlaces(board,[{ref:'road',componentId:'road',place:{slot:'vertex',id:CATAN_TOPOLOGY.vertices[5].id}}],slot),board,'nor on a vertex');
 assert.equal(nearestFree('edge',edge,takenFor(board,'road','road','edge')),null,'an edge holding another road is not offered');
 const free=CATAN_TOPOLOGY.edges[20];assert.equal(nearestFree('edge',{x:free.x+.1,y:free.y},takenFor(board,'road','road','edge')),free.id,'a tap near a free edge lands on it');
 assert.equal(nearestFree('edge',CATAN_TOPOLOGY.hexes[0],new Set()),null,'the middle of a hex is no edge');
 const city=applyPlaces(board,[{ref:'house',componentId:'city',place:{slot:'vertex',id:CATAN_TOPOLOGY.vertices[3].id}}],slot);assert.equal(city.placed.find(p=>p.ref==='house')!.id,CATAN_TOPOLOGY.vertices[3].id,'a settlement fixed to a city keeps its vertex move');
 const road=fixer({componentId:'road',readKind:'road',values:{observedColor:'red'},kinds:compatibleKinds({pack:catan,definition:def,readKind:'road',candidates:publicComponentIds(def)}),anyKinds:publicComponentIds(def),onMove(){}});
 assert.deepEqual(options(road).filter(o=>!['red'].includes(o.value)).map(o=>o.value),[],'the road kind has no other choice');assert.match(road,/>다른 종류</,'"모름 · 다른 종류" is a button');assert.match(road,/판에서 자리 옮기기/);
 const house=fixer({componentId:'settlement',readKind:'settlement',values:{},kinds:['settlement','city'],anyKinds:publicComponentIds(def)});
 assert.deepEqual(options(house).map(o=>o.value),['settlement','city'],'settlement ↔ city');assert.match(house,/>다른 종류</,'plus "모름 · 다른 종류"');assert.doesNotMatch(house,/판에서 자리 옮기기/,'no move button without a board');
});
test('"모름" lifts the restriction: any kind of the game, and any sub-type (TI4 fighter read as infantry)',()=>{
 const robber=fixer({componentId:'robber',readKind:'robber',values:{},kinds:['robber'],anyKinds:publicComponentIds(def)});
 assert.deepEqual(options(robber),[],'a single kind is not shown as a choice');assert.match(robber,/>다른 종류</);
 assert.doesNotMatch(fixer({componentId:'robber',readKind:'robber',values:{},kinds:['robber']}),/<select/,'without anyKinds nothing to lift');
 const base={pieceKey:'k',name:'빨강 · 보병',componentId:'units',readKind:'units',definition:ti4Def,players,kinds:['units'],kindLabel:(id:string)=>id,disabled:false,onFix(){},onClose(){},values:{observedColor:'red'},readValues:{observedColor:'red',unitType:'infantry'}};
 const ship=(fixes:any)=>options(renderToStaticMarkup(React.createElement(PieceFixer,{...base,fixes} as any))).map(o=>o.label);
 assert(!ship(EMPTY_FIXES).includes('전투기'),'read as infantry: ground forces only');
 const unknown=setPieceValue(EMPTY_FIXES,'k','unitType','');assert.equal(pickedUnknown(unknown,['k'],'unitType'),true);
 assert(ship(unknown).includes('전투기')&&ship(unknown).includes('PDS'),'after "모름" every unit type is offered');
 const obsT=(ref:string,i:number)=>({ref,componentId:'units',bbox:{x:.1*i,y:.1,width:.05,height:.05},quantity:1,face:'front',properties:{observedColor:{state:'observed',value:'red'},unitType:{state:'observed',value:'infantry'}}});
 const recs=[{id:'a1',field:'galaxy.scene',status:'accepted',value:null,observationReceipts:[{request:{images:[{evidenceId:'e1'}]},result:{observations:[obsT('u1',0),obsT('u2',1)]}}]}] as any;
 const read0=simpleRead(ti4,recs),keys=read0.items.map(read0.keyFor);let fixes=EMPTY_FIXES;for(const k of keys)fixes=setPieceValue(fixes,k,'unitType','');
 const read=simpleRead(ti4,recs,undefined,fixes),tile=partTiles(read.items,read.info,read.labelFor,read.kindLabel)[0];
 const part=(f:any)=>renderToStaticMarkup(React.createElement(PartFixer,{tile,keys,reads:[{unitType:'infantry'},{unitType:'infantry'}],name:'빨강 · 유닛',definition:ti4Def,players,fixes:f,disabled:false,onFix(){}} as any));
 assert.match(part(fixes),/>전투기</,'a tile whose pieces were all set to "모름" is not narrowed');assert.doesNotMatch(part(EMPTY_FIXES),/>전투기</);
 assert.equal(pickedUnknown(setPieceValue(EMPTY_FIXES,keys[0],'unitType',''),keys,'unitType'),false,'every piece must be "모름"');
});
