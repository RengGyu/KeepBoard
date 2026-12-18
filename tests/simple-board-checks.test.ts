// 간단 화면(2026-12-18): 확인 필요 경고함(접힘), 지형 개수 검사가 읽은 값을 제대로 센다, 개인 패 고르기는 종류별로 따로 든다.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');
const {simpleRead,sceneVariantLabel}=await import('../src/simpleBoard');const {partTiles,partName}=await import('../src/simpleBoardParts');
const {simpleChecks}=await import('../src/simpleChecks');
const {CheckList,HandPanel,handChosen,handPick,EMPTY_DRAFT}=await import('../src/SimpleBoardSections');
const {photoDefinitionFor,loadPhotoDefinitions}=await import('../src/photoDefinitionSource');
const {handKinds,stepHand}=await import('../src/simpleHands');
const pack=(id:string)=>effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id===id))));
const catan=pack('catan-base');await loadPhotoDefinitions(catan);const definition=photoDefinitionFor(catan)!;
const mapping=JSON.parse(readFileSync(new URL('../public/game-art/games/catan/mapping.json',import.meta.url),'utf8'));
const obs=(ref:string,componentId:string,props:Record<string,unknown>,i:number)=>({ref,componentId,bbox:{x:(i%20)/20,y:Math.floor(i/20)/10,width:.04,height:.08},quantity:1,face:'front',properties:Object.fromEntries(Object.entries(props).map(([k,v])=>[k,{state:'observed',value:v}]))});
const board=(terrain:Record<string,number>,prop='variant')=>{let i=0;return [{id:'a1',field:'board.layout',status:'accepted',value:null,observationReceipts:[{request:{images:[{evidenceId:'e1'}]},result:{observations:Object.entries(terrain).flatMap(([v,n])=>Array.from({length:n},()=>obs('t'+i,'terrain',{[prop]:v},i++)))}}]}] as any;};
const NUMBERS=[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12];
const withTokens=(a:any[])=>{const os=a[0].observationReceipts[0].result.observations;os.push(...NUMBERS.map((n,i)=>obs('n'+i,'number-token',{number:n},200+i)),obs('rb','robber',{},300));return a;};
const FULL={forest:4,pasture:4,fields:4,hills:3,mountains:3,desert:1};
const checksOf=(assertions:any[],colours:string[]=[])=>{const read=simpleRead(catan,assertions),tiles=partTiles(read.items,read.info,read.labelFor,read.kindLabel);
 return {read,tiles,checks:simpleChecks('catan-base',tiles,id=>read.kindLabel(id),definition,colours,(componentId,_p,value)=>{const n=partName(mapping,{componentId,name:value});return n!==value?n:undefined;})};};

test('the real Catan terrain is read as "variant" (not "terrainType"), with the pack labels',()=>{
 const terrain=definition.components.find(c=>c.id==='terrain')!;
 assert(terrain.properties.some(p=>p.id==='variant'),'terrain carries its kind in "variant"');assert(!terrain.properties.some(p=>p.id==='terrainType'),'there is no "terrainType" on Catan terrain');
 assert.deepEqual((terrain.properties.find(p=>p.id==='variant') as any).options.map((o:any)=>o.value),['forest','pasture','fields','hills','mountains','desert'],'the same ids the count rule counts by');
 const rule=JSON.parse(readFileSync(new URL('../gamepacks/count-rules.json',import.meta.url),'utf8')).packs['catan-base'].find((r:any)=>r.id==='terrain-each');
 assert.equal(rule.by,'variant');assert.deepEqual(Object.keys(rule.exactly),['forest','pasture','fields','hills','mountains','desert']);
 const make=readFileSync(new URL('../tools/simple-board-preview/make-fixtures.mts',import.meta.url),'utf8');
 assert.match(make,/'terrain',\[[^\]]+\],W,H,\{variant:t\}/,'the synthetic preview reads terrain the way a real reading does');assert.doesNotMatch(make,/terrainType/);
});
test('a full terrain set read with the real shape raises nothing; the parts list and the check use the same names',()=>{
 assert.deepEqual(checksOf(withTokens(board(FULL))).checks.map(c=>c.text),[]);
 const {tiles,checks}=checksOf(withTokens(board({...FULL,fields:3,hills:4}))),names=tiles.map(t=>partName(mapping,t));
 assert.deepEqual(checks.map(c=>c.text).sort(),['밭 3개 · 상자에는 4개','언덕 4개 · 상자에는 3개']);
 for(const c of checks){const name=c.text.split(' ')[0];assert(names.includes(name),`"${name}" is also a parts-list name: ${names.join(',')}`);}
 assert(checks.every(c=>c.tileKey),'each line picks its part tile');
});
test('terrain read under a property the pack does not have is counted as zero — that was the preview fixture, not a real reading',()=>{
 const {checks}=checksOf(board(FULL,'terrainType'));
 assert(checks.some(c=>/ 0개 · 상자에는 4개/.test(c.text)),'every value shows 0 when the property id is wrong');
});
test('buildings: a colour with fewer roads than buildings, and a player colour with no buildings, are raised',()=>{
 const a=withTokens(board(FULL));const o=(ref:string,k:string,colour:string,i:number)=>obs(ref,k,{observedColor:colour},100+i);
 a[0].observationReceipts[0].result.observations.push(o('s1','settlement','white',0),o('c1','city','white',1),o('r1','road','white',2),o('s2','settlement','red',3),o('s3','settlement','red',4),o('r2','road','red',5),o('r3','road','red',6));
 const {checks}=checksOf(a,['red','white','yellow']);
 assert.deepEqual(checks.map(c=>c.text),['흰색 도로 1개 · 마을·도시 2개보다 적어요','노랑 마을·도시 0개 · 이 색 플레이어의 말을 못 읽었을 수 있어요']);
});

test('the warning box is a one-line strip (direction A): count and first line, the list opens on tap',()=>{
 const checks=[{check:{} as any,text:'숲 3개 · 상자에는 4개',tileKey:'k1'},{check:{} as any,text:'노랑 마을·도시 0개'}];
 const closed=renderToStaticMarkup(React.createElement(CheckList,{checks,onPick(){}}));
 assert.match(closed,/<button type="button" class="sb-warnbar" aria-expanded="false">/);assert.match(closed,/<b class="sb-warnbar-n">확인 2<\/b><span class="sb-warnbar-text">숲 3개 · 상자에는 4개<\/span>/,'one line: count + first warning');
 assert.doesNotMatch(closed,/확인 필요|sb-check-list|aria-controls|노랑/,'the list is not in the page while collapsed');
 const open=renderToStaticMarkup(React.createElement(CheckList,{checks,onPick(){},defaultOpen:true,picked:'k1'}));
 assert.match(open,/aria-expanded="true" aria-controls="sb-checks-panel"/);assert.match(open,/id="sb-checks-panel"/);
 assert.match(open,/<button type="button" class="sb-check is-picked" aria-pressed="true">숲 3개 · 상자에는 4개<\/button>/,'a tapped line still picks its tile');assert.match(open,/<span class="sb-check">노랑/);
 assert.equal(renderToStaticMarkup(React.createElement(CheckList,{checks:[],onPick(){}})),'','nothing to check → no box');
});

test('hand adder: Catan has the five resources and the five development cards, each with an unknown back; a VP card is not a resource',()=>{
 const kinds=handKinds(definition),res=kinds.find(k=>k.componentId==='resource-card')!,dev=kinds.find(k=>k.componentId==='development-card')!;
 assert.deepEqual(res.properties[0].options.map(o=>o.value),['lumber','wool','grain','brick','ore','hidden']);
 assert.deepEqual(dev.properties[0].options.map(o=>o.value),['knight','victory-point','road-building','year-of-plenty','monopoly','hidden']);
 assert(!res.properties[0].options.some(o=>o.value==='victory-point'),'no VP among resources');assert(!dev.properties[0].options.some(o=>['lumber','wool','grain','brick','ore'].includes(String(o.value))),'no resource among development cards');
 assert.equal(res.properties[0].options.at(-1)!.label,'뒷면(종류 모름)');
});
test('hand adder: a value picked under one kind is not carried to another kind that shares the property id',()=>{
 const [res,dev]=['resource-card','development-card'].map(id=>handKinds(definition).find(k=>k.componentId===id)!);
 assert.equal(res.properties[0].id,dev.properties[0].id,'both kinds use "variant" — the reason the draft must carry its kind');
 let d=handPick(res,EMPTY_DRAFT,'variant','wool');assert.deepEqual(handChosen(res,d),{variant:'wool'});
 assert.deepEqual(handChosen(dev,d),{},'switching to 개발 카드 starts empty');
 d=handPick(dev,d,'variant','victory-point');assert.deepEqual(handChosen(dev,d),{variant:'victory-point'});assert.deepEqual(handChosen(res,d),{},'back to 자원 카드: the old wool is gone');
 assert.deepEqual(handChosen(res,handPick(res,EMPTY_DRAFT,'variant','victory-point')),{},'a value that is not in the kind’s list is never chosen');
 // 더하기 단추는 지금 종류의 값만 쓴다: 개발 카드 승점을 더하면 자원 카드 줄이 생기지 않는다.
 const hands=stepHand({},'p1','development-card',handChosen(dev,d),1);
 assert.deepEqual(hands,{p1:[{componentId:'development-card',values:{variant:'victory-point'},count:1}]});
 const twice=stepHand(stepHand(hands,'p1','development-card',{variant:'victory-point'},1),'p1','resource-card',{variant:'wool'},1);
 assert.deepEqual(twice.p1.map(e=>[e.componentId,e.values.variant,e.count]),[['development-card','victory-point',2],['resource-card','wool',1]],'same value adds up; different kinds stay separate lines');
 const minus=stepHand(stepHand(twice,'p1','development-card',{variant:'victory-point'},-1),'p1','resource-card',{variant:'wool'},-1);
 assert.deepEqual(minus.p1.map(e=>[e.componentId,e.count]),[['development-card',1]],'−  to zero removes the line; never below zero');
 assert.deepEqual(stepHand({},'p1','resource-card',{variant:'wool'},-1),{p1:[]},'− on nothing stays nothing');
});
test('hand adder renders one property select per kind and shows the picked kind’s first choice as empty',()=>{
 const kinds=handKinds(definition),player={id:'p1',name:'하나',color:'#cf6656'};
 const html=renderToStaticMarkup(React.createElement(HandPanel,{player,kinds,entries:[],kindLabel:(id:string)=>({'resource-card':'자원 카드','development-card':'개발 카드'} as any)[id]??id,disabled:false,onEntries(){},onClose(){}}));
 assert.equal([...html.matchAll(/<select/g)].length,2,'kind select + one property select');assert.match(html,/<option value="" selected="">고르기</);assert.match(html,/disabled=""[^>]*>＋ 패에 더하기/,'nothing chosen → add is off');
});
test('Catan terrain, harbour and card values show the official Korean name on the simple board (never the English value)',()=>{
 const read=simpleRead(catan,board({hills:1,fields:1,forest:1})),labels=read.items.map(i=>read.labelFor(i));
 assert(labels.some(l=>l==='지형 타일 · 언덕'||l.includes('언덕')),`hills shows 언덕: ${labels.join(',')}`);
 assert(labels.some(l=>l.includes('밭')));assert(!labels.some(l=>/hills|fields|forest/i.test(l)),'no English value in labels');
 assert.equal(sceneVariantLabel('terrain','hills'),'언덕');assert.equal(sceneVariantLabel('harbor','brick'),'벽돌 항구');
});
