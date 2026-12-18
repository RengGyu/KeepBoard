// 2026-12-17 사용자 지적 후속(규격대로 고치기): TI4 유닛 종류는 함선·지상군·구조물 묶음 안에서만, 카탄 말은 판 위 자리(변·꼭짓점·육각)가 같을 때만 바뀐다.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');
const {compatibleKinds,subtypeChoices,byGroup}=await import('../src/simpleKinds');
const {publicComponentIds,choosableProperties,narrowProperty,paintFits,PieceFixer,PartFixer,PaintBar}=await import('../src/SimpleBoardSections');
const {simpleRead}=await import('../src/simpleBoard');const {partTiles}=await import('../src/simpleBoardParts');const {EMPTY_FIXES}=await import('../src/simpleFixes');
const {photoDefinitionFor,loadPhotoDefinitions}=await import('../src/photoDefinitionSource');
const pack=(id:string)=>effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id===id))));
const ti4=pack('twilight-imperium-4'),catan=pack('catan-base');
await loadPhotoDefinitions(ti4);await loadPhotoDefinitions(catan);
const ti4Def=photoDefinitionFor(ti4)!,catanDef=photoDefinitionFor(catan)!;
const unitType=choosableProperties(ti4Def,'units').find(p=>p.id==='unitType')!;
/** 읽은 하위 종류(글 그대로)로 고를 수 있는 값. */
const choices=(read:unknown,now?:unknown)=>narrowProperty(unitType,[read],now).options.map(o=>o.value);
const SHIPS=['fighter','destroyer','cruiser','carrier','dreadnought','war sun','flagship'],GROUND=['infantry','mech'],STRUCTURES=['space dock','pds'];
const players=[{id:'p1',name:'하나',color:'#cf6656'}];

test('the TI4 unit list carries the rulebook groups: ships (fighters included), ground forces, structures',()=>{
 const table=JSON.parse(readFileSync(new URL('../gamepacks/policies/subtype-options.json',import.meta.url),'utf8'));
 const groups:Record<string,string[]>={};for(const o of table.games['twilight-imperium-4'].units.unitType)(groups[o.group]??=[]).push(o.value);
 assert.deepEqual(groups,{ship:SHIPS,'ground-force':GROUND,structure:STRUCTURES});
 assert.deepEqual(unitType.options.map(o=>o.value),[...SHIPS,...GROUND,...STRUCTURES],'the closed list is shown group by group');
 assert.deepEqual(byGroup([{value:'a'},{value:'b',group:'x'},{value:'c'},{value:'d',group:'x'}]).map(o=>o.value),['a','b','d','c'],'ungrouped values keep their own place');
});
test('a unit changes only inside the group it was read as',()=>{
 assert.deepEqual(choices('fighter'),SHIPS);assert(choices('Fighter').includes('cruiser'),'fighter → cruiser');assert(!choices('fighter').includes('infantry'),'fighter → infantry is blocked');
 assert.deepEqual(choices('infantry'),GROUND,'infantry → mech');assert.deepEqual(choices('red mech'),GROUND);
 assert.deepEqual(choices('PDS'),STRUCTURES,'PDS → space dock');assert.deepEqual(choices('space dock'),STRUCTURES,'space dock → PDS');
 for(const unknown of ['ship','',undefined,null,'small ship'])assert.deepEqual(choices(unknown),unitType.options.map(o=>o.value),`unknown read ${unknown} → all`);
 // 2026-12-18 고침: 읽은 묶음 밖 값을 골랐으면(모름을 거쳐) 그 값의 묶음도 연다(예전: 그 값 하나만 남겨 다시 잠겼다).
 assert.deepEqual(choices('fighter','infantry'),[...SHIPS,...GROUND],'a value outside the read group opens its own group too');
});
test('a tile of several pieces changes only to values every piece may take',()=>{
 const values=unitType.options;
 assert.deepEqual(subtypeChoices(values,['fighter','','cruiser']).map(o=>o.value),SHIPS,'unknown pieces do not widen it');
 assert.deepEqual(subtypeChoices(values,['fighter','infantry'],'fighter').map(o=>o.value),['fighter'],'mixed groups: nothing new to change to');
 assert.deepEqual(subtypeChoices(values,['',undefined]).length,11);
});
test('the piece fixer, its suggestions and the tile split follow the read group, even after a fix or "모름"',()=>{
 const base={pieceKey:'k',name:'빨강 · 전투기',componentId:'units',readKind:'units',definition:ti4Def,players,kinds:['units'],kindLabel:(id:string)=>id,fixes:EMPTY_FIXES,disabled:false,onFix(){},onPaint(){},onClose(){}};
 const options=(html:string)=>[...html.matchAll(/(?:<option value|data-value)="([^"]*)"/g)].map(m=>m[1]).filter(v=>v!=='');
 for(const values of [{observedColor:'red',unitType:'fighter'},{observedColor:'red',unitType:'cruiser'},{observedColor:'red'}]){
  const html=renderToStaticMarkup(React.createElement(PieceFixer,{...base,values,readValues:{observedColor:'red',unitType:'fighter'}}));
  assert.deepEqual(options(html).filter(v=>v!=='red'),SHIPS,JSON.stringify(values));assert.doesNotMatch(html,/>보병</);
 }
 const unread=renderToStaticMarkup(React.createElement(PieceFixer,{...base,values:{unitType:'ship'},readValues:{unitType:'ship'}}));assert(unread.includes('>보병<')&&unread.includes('>PDS<'),'read as "ship": all');
 const hinted=renderToStaticMarkup(React.createElement(PieceFixer,{...base,values:{unitType:'fighter'},readValues:{unitType:'fighter'},prediction:{key:'k',values:{unitType:[{value:'infantry',p:.7},{value:'destroyer',p:.2}]}}}));
 assert.match(hinted,/aria-label="추천"[^]*구축함 20%/);assert.doesNotMatch(hinted,/보병 70%/,'a suggestion from another group is not offered');
 const obs=(ref:string,unit:string,i:number)=>({ref,componentId:'units',bbox:{x:.1*i,y:.1,width:.05,height:.05},quantity:1,face:'front',properties:{observedColor:{state:'observed',value:'red'},unitType:{state:'observed',value:unit}}});
 const read=simpleRead(ti4,[{id:'a1',field:'galaxy.scene',status:'accepted',value:null,observationReceipts:[{request:{images:[{evidenceId:'e1'}]},result:{observations:[obs('u1','fighter',0),obs('u2','fighter',1),obs('u3','fighter',2)]}}]}] as any);
 const tile=partTiles(read.items,read.info,read.labelFor,read.kindLabel)[0],keys=tile.refs.map(read.keyFor);
 const part=renderToStaticMarkup(React.createElement(PartFixer,{tile,keys,parts:keys.map(key=>({key,count:1})),reads:tile.refs.map(r=>read.info(r).values),name:'빨강 · 전투기',definition:ti4Def,players,fixes:EMPTY_FIXES,disabled:false,onFix(){},onPaint(){}}));
 const split=part.slice(part.indexOf('sb-split'));assert(split.includes('>순양함<'),'split into cruisers');assert.doesNotMatch(split,/>보병<|>PDS</,'split never makes ground forces or structures out of fighters');
 assert.doesNotMatch(part.slice(0,part.indexOf('sb-split')),/>보병</,'the tile value select is narrowed too');
});
test('painting a value only lands on pieces read in the same group; the paint bar still offers every value',()=>{
 const paint={componentId:'units',property:'unitType',value:'cruiser'};
 assert.equal(paintFits(ti4Def,paint,{unitType:'fighter'}),true);assert.equal(paintFits(ti4Def,paint,{unitType:'Infantry'}),false);assert.equal(paintFits(ti4Def,paint,{unitType:'pds'}),false);
 assert.equal(paintFits(ti4Def,paint,{unitType:'ship'}),true,'unknown read sub-type');assert.equal(paintFits(ti4Def,paint,{}),true);
 assert.equal(paintFits(ti4Def,{...paint,value:''},{unitType:'infantry'}),true,'"모름" fits any piece');assert.equal(paintFits(ti4Def,{...paint,value:'mech'},{unitType:'infantry'}),true);
 const bar=renderToStaticMarkup(React.createElement(PaintBar,{paint,definition:ti4Def,kindLabel:()=>'유닛',disabled:false,onPaint(){},onStop(){}}));
 for(const l of ['전투기','보병','PDS'])assert(bar.includes('>'+l+'<'),l);
});
test('Catan pieces change only between kinds that sit on the same spot of the board (pack placement)',()=>{
 const cat=(k:string|null)=>compatibleKinds({pack:catan,definition:catanDef,readKind:k,candidates:publicComponentIds(catanDef)});
 assert.deepEqual(catan.placement!.slots.map(s=>[s.kind,s.locationTypes.filter(t=>t!=='unplaced').join()]),[['road','edge'],['settlement','vertex'],['city','vertex'],['terrain','hex'],['number-token','hex'],['robber','hex'],['harbor','edge']]);
 assert.deepEqual(cat('settlement'),['settlement','city'],'settlement → city (upgrade or misread)');assert.deepEqual(cat('city'),['settlement','city'],'city → settlement');
 assert.deepEqual(cat('road'),['road'],'a road never becomes a settlement, city or robber');assert.deepEqual(cat('robber'),['robber'],'the robber never becomes anything else');
 assert.deepEqual(cat('terrain'),['terrain']);assert.deepEqual(cat('harbor'),['harbor']);
 assert.deepEqual(cat('number-token'),['number-token'],'a number token (on a hex) is not a special card / harbor marker token (no board spot)');assert.deepEqual(cat('token'),['token']);
 assert.deepEqual(cat('unknown'),publicComponentIds(catanDef),'unknown → every public kind');assert.deepEqual(cat(null),publicComponentIds(catanDef));
 const ti4Kinds=compatibleKinds({pack:ti4,definition:ti4Def,readKind:'command',candidates:publicComponentIds(ti4Def)});assert.deepEqual(ti4Kinds,['command','custodians'],'packs without placement are unchanged');
});
