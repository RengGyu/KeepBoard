// 방향 A(정리형, 사용자 결정 2026-12-19): 부품 묶음과 규칙 개수, 색 행 경고·주인 없는 색 안내, TI4 지휘 토큰 표.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {countExpectations,partSections}=await import('../src/simpleBoardParts');const {PartsGrid}=await import('../src/SimpleBoardSections');
const rules=JSON.parse(readFileSync(new URL('../gamepacks/count-rules.json',import.meta.url),'utf8'));
const mapping=(id:string)=>JSON.parse(readFileSync(new URL(`../public/game-art/games/${id}/mapping.json`,import.meta.url),'utf8'));
const tile=(componentId:string,name:string,count:number,values:Record<string,unknown>={})=>({key:componentId+'\u0000'+name,componentId,name,count,values,refs:[]});
const kinds:Record<string,string>={terrain:'지형','number-token':'숫자 토큰',settlement:'마을',city:'도시',road:'도로',robber:'도둑',systems:'시스템 타일',units:'함선·지상군·시설',command:'지휘·지배 토큰',trade:'상품·교역품'};
const kindLabel=(id:string|null)=>kinds[id??'']??'종류 미확인';

test('group counts come from the game-pack count rules, not hard-coded numbers',()=>{
 const e=countExpectations('catan-base'),r=rules.packs['catan-base'];
 assert.equal(e.get('terrain')!.total,r.find((x:any)=>x.id==='terrain-total').exactly);assert.equal(e.get('number-token')!.total,r.find((x:any)=>x.id==='number-total').exactly);
 assert.deepEqual(e.get('number-token')!.each,r.find((x:any)=>x.id==='number-each').exactly);assert.equal(e.get('robber')!.total,1);
 assert.equal(e.has('road'),false,'per-colour "at most" rules give no box total');assert.equal(countExpectations('twilight-imperium-4').size,0,'no rules → no ✓ badge');
});
test('Catan: terrain chips with ✓ n/m, one number-token panel incl. missing values, a colour × piece table with warnings and an unlinked colour',()=>{
 const tiles=[tile('terrain','숲',4,{variant:'forest'}),tile('terrain','목초지',4,{variant:'pasture'}),tile('terrain','밭',4,{variant:'fields'}),tile('terrain','언덕',3,{variant:'hills'}),tile('terrain','산',3,{variant:'mountains'}),tile('terrain','사막',1,{variant:'desert'}),
  tile('number-token','숫자 토큰 · 6',2,{number:'6'}),tile('number-token','숫자 토큰 · 2',1,{number:'2'}),
  tile('settlement','마을 · 빨강',2,{observedColor:'red'}),tile('road','도로 · 빨강',2,{observedColor:'red'}),tile('settlement','마을 · 흰색',1,{observedColor:'white'}),tile('city','도시 · 흰색',1,{observedColor:'white'}),tile('road','도로 · 흰색',1,{observedColor:'white'}),tile('robber','도둑',1)];
 const s=partSections(tiles,{packId:'catan-base',kindLabel,playerColours:['red','yellow']});
 assert.deepEqual(s.map(x=>[x.type,x.label,x.count,'expected' in x?x.expected:undefined]),[['chips','지형',19,19],['tokens','숫자 토큰',3,18],['table','색별 말',7,undefined],['list','기타',1,1]]);
 const tokens=s[1] as any;assert.deepEqual(tokens.cells.map((c:any)=>[c.value??c.tile.values.number,c.count]),[['2',1],['3',0],['4',0],['5',0],['6',2],['8',0],['9',0],['10',0],['11',0],['12',0]],'missing numbers show as 0, sorted 2..12');
 assert(!tokens.cells.some((c:any)=>c.bad),'a partly read set is not marked wrong');
 const table=s[2] as any;assert.deepEqual(table.columns.map((c:any)=>c.label),['마을','도로','도시']);assert.deepEqual(table.rows.map((r:any)=>r.name),['red','yellow','white'],'player colours first (even with no pieces), then the rest');
 const checks=[{check:{colour:'white'} as any,text:'흰색 도로 1개 · 마을·도시 2개보다 적어요'},{check:{colour:'yellow'} as any,text:'노랑 마을·도시 0개'}];
 const players=[{id:'p1',name:'민지',color:'#c65d4b'},{id:'p3',name:'서연',color:'#e8c53a'}];
 const html=renderToStaticMarkup(React.createElement(PartsGrid,{tiles,game:'catan-base',mapping:mapping('catan'),state:'ready',onPick(){},kindLabel,checks,players,playerColours:['red','yellow']}));
 assert.match(html,/<span class="sb-ok"[^>]*>✓ 19\/19<\/span>/);assert.match(html,/<span class="sb-bad"[^>]*>3\/18<\/span>/);assert.match(html,/<span class="sb-ok"[^>]*>✓ 1\/1<\/span>/,'robber');
 assert.match(html,/흰색<svg class="sb-warn-icon"[^]*?<small>주인 없음<\/small>/,'warning ⚠ on the white row');assert.match(html,/플레이어에 연결하거나 색을 고쳐 주세요/);assert.match(html,/class="is-warn"><svg[^]*?<\/svg>흰색 도로 1개/);
 assert.match(html,/노랑<svg class="sb-warn-icon"[^]*?<small>서연<\/small>/);assert.match(html,/<small>민지<\/small>/);
 assert.match(html,/<button type="button" class="sb-ccell" aria-pressed="false" aria-label="빨강 마을 2개">/,'a cell opens the fixer');assert.match(html,/class="sb-ccell is-zero" aria-label="빨강 도시 0개"/,'an empty cell is not a button');
});
test('TI4: system-tile name chips, units by colour, a command-token table in Korean (전술·함대·전략), other',()=>{
 const tiles=[tile('systems','Mecatol Rex',1,{printedName:'Mecatol Rex'}),tile('systems','Quann',1,{printedName:'Quann'}),
  tile('units','빨강 · 수송선',1,{observedColor:'red',unitType:'carrier'}),tile('units','빨강 · 전투기',2,{observedColor:'red',unitType:'fighter'}),tile('units','파랑 · 순양함',1,{observedColor:'blue',unitType:'cruiser'}),tile('units','파랑 · 구축함',1,{observedColor:'blue',unitType:'destroyer'}),tile('units','노랑 · 보병',1,{observedColor:'yellow',unitType:'infantry'}),
  tile('command','빨강 · 전략',2,{observedColor:'red',pool:'strategy'}),tile('command','빨강 · 전술',1,{observedColor:'red',pool:'tactic'}),tile('command','파랑 · 함대',2,{observedColor:'blue',pool:'fleet'}),tile('trade','교역품',4)];
 const s=partSections(tiles,{packId:'twilight-imperium-4',kindLabel,playerColours:['red','blue']});
 assert.deepEqual(s.map(x=>[x.type,x.label,x.count]),[['names','시스템 타일',2],['colourChips','함선·지상군·시설 (색별)',6],['table','지휘·지배 토큰',5],['list','기타',4]]);
 const cmd=s[2] as any;assert.deepEqual(cmd.columns.map((c:any)=>c.label),['전술','함대','전략']);assert.deepEqual(cmd.rows.map((r:any)=>[r.name,Object.fromEntries(Object.entries(r.cells).map(([k,c]:any)=>[k,c.count]))]),[['red',{전략:2,전술:1}],['blue',{함대:2}]]);
 assert.deepEqual((s[1] as any).rows.map((r:any)=>[r.name,r.list.map((c:any)=>c.name)]),[['red',['수송선','전투기']],['blue',['순양함','구축함']],['yellow',['보병']]]);
 assert(!s.some(x=>'expected' in x&&x.expected!==undefined),'no count rules for TI4');
});
