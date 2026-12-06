import test from 'node:test';
import assert from 'node:assert/strict';
import {scorePins,groupByTile,colourTokens,type TruthObject,type Pin} from '../tools/photo-map/pinScore';

const box=(x:number,y:number,width=0.1,height=0.1)=>({x,y,width,height});
const obj=(id:string,kind:string,b=box(0,0),extra:Partial<TruthObject>={}):TruthObject=>({id,kind,box:b,...extra});
const pin=(id:string,kind:string|null,x:number,y:number,color:string|null=null):Pin=>({id,kind,color,point:{x,y}});

test('a pin inside a same-kind truth box is a hit; truth without a pin is missing',()=>{
 const r=scorePins([obj('a','dice',box(0,0)),obj('b','dice',box(0.5,0.5))],[pin('p','dice',0.05,0.05)]);
 assert.deepEqual([r.hits,r.required,r.missing,r.wrong,r.stray],[1,2,['b'],0,0]);
});
test('one truth object counts one pin; a second pin on it is a duplicate, not a hit',()=>{
 const r=scorePins([obj('a','dice')],[pin('p','dice',0.05,0.05),pin('q','dice',0.06,0.05)]);
 assert.deepEqual([r.hits,r.duplicate,r.wrong],[1,1,0]);
});
test('a pin over another kind is wrong, on nothing it is stray',()=>{
 const r=scorePins([obj('a','dice'),obj('b','cards',box(0.5,0.5))],[pin('p','dice',0.55,0.55),pin('q','dice',0.3,0.3)]);
 assert.deepEqual([r.hits,r.wrong,r.stray,r.pins],[0,1,1,2]);
});
test('a pin of a different known colour is wrong, so a grid shifted by one is not scored as hits',()=>{
 const r=scorePins([obj('a','dice',box(0,0),{color:'red'}),obj('b','dice',box(0.1,0),{color:'blue'})],[pin('p','dice',0.15,0.05,'red'),pin('q','dice',0.05,0.05,'blue')]);
 assert.deepEqual([r.hits,r.wrong],[0,2]);
});
test('an unread colour matches on kind alone',()=>{
 assert.equal(scorePins([obj('a','dice',box(0,0),{color:'red'})],[pin('p','dice',0.05,0.05,null)]).hits,1);
 assert.equal(scorePins([obj('a','dice',box(0,0),{color:'red'})],[pin('p','dice',0.05,0.05,'알 수 없는 표현')]).hits,1);
});
test('overlapping boxes are matched so that both pins hit regardless of order',()=>{
 const t=[obj('big','cards',box(0,0,0.4,0.4)),obj('small','cards',box(0.1,0.1))];
 const both=[pin('p','cards',0.15,0.15),pin('q','cards',0.3,0.3)];
 assert.equal(scorePins(t,both).hits,2);
 assert.equal(scorePins(t,[...both].reverse()).hits,2);
});
test('pins on an optional object leave both rates',()=>{
 const r=scorePins([obj('a','dice'),obj('o','cards',box(0.5,0.5),{optional:true})],[pin('p','dice',0.05,0.05),pin('q','cards',0.55,0.55)]);
 assert.deepEqual([r.required,r.hits,r.excluded,r.pins,r.wrong],[1,1,1,1,0]);
});
test('a pin on an "other" thing such as the game box is wrong',()=>{
 assert.equal(scorePins([obj('x','other')],[pin('p','cards',0.05,0.05)]).wrong,1);
});
test('a reading without a box is no pin and is counted apart',()=>{
 const r=scorePins([obj('a','dice')],[{id:'p',kind:'dice',color:null,point:null}]);
 assert.deepEqual([r.pins,r.unplaced,r.hits,r.missing],[0,1,0,['a']]);
});
test('empty input gives null rates instead of NaN',()=>{
 const r=scorePins([],[]);assert.deepEqual([r.hitRate,r.wrongRate],[null,null]);
});
test('colour words from both languages share tokens',()=>{
 assert.deepEqual([...colourTokens('금색 노랑')],['yellow']);
 assert.deepEqual([...colourTokens('Gold')],['yellow']);
 assert.deepEqual([...colourTokens('보라')],[...colourTokens('purple')]);
 assert.equal(colourTokens('').size,0);
});
test('units group only by tile: same colour on one tile is one, neighbours on the next tile and things off the tiles stay apart',()=>{
 const t=[obj('t1','systems',box(0,0,0.3,0.3)),obj('t2','systems',box(0.3,0,0.3,0.3)),obj('a','units',box(0.02,0.02),{color:'red'}),obj('b','units',box(0.18,0.1),{color:'red'}),obj('c','units',box(0.1,0.18,0.05,0.05),{color:'blue'}),obj('d','units',box(0.31,0.05),{color:'red'}),obj('e','units',box(0.8,0.8),{color:'red'}),obj('f','units',box(0.85,0.8),{color:'red'})];
 const g=groupByTile(t,['units'],'systems');
 assert.deepEqual(g.filter(x=>x.group).map(x=>x.id),['t1|units|red']);
 assert.deepEqual(g.filter(x=>x.kind==='units').length,5);
 assert.equal(scorePins(g,[pin('p','units',0.15,0.1,'red')]).hits,1);
});

// 20회차 개수 채점(docs/goal-twentieth/PREREG.md): 묶음 줄은 개수만큼 센다. 기존 scorePins는 그대로다.
const {scoreCounts}=await import('../tools/photo-map/pinScore');
const row=(id:string,kind:string|null,b:{x:number;y:number;width:number;height:number}|null,count=1,color:string|null=null)=>({id,kind,color,count,box:b,point:b?{x:b.x+b.width/2,y:b.y+b.height/2}:null});
const cubes=(n:number,extra:Partial<TruthObject>={})=>Array.from({length:n},(_,i)=>obj('c'+i,'goods',box(0.1+0.1*i,0.1,0.08,0.08),extra));

test('single rows score exactly as pins do',()=>{
 const truth=[obj('a','dice'),obj('b','cards',box(0.5,0.5)),obj('o','cards',box(0.7,0.7),{optional:true})];
 const rows=[row('p','dice',box(0.02,0.02,0.04,0.04)),row('q','dice',box(0.03,0.03,0.04,0.04)),row('r','dice',box(0.52,0.52,0.04,0.04)),row('s','dice',box(0.3,0.3,0.02,0.02)),row('t','cards',box(0.72,0.72,0.04,0.04)),row('u','dice',null)];
 const old=scorePins(truth,rows),now=scoreCounts(truth,rows);
 assert.deepEqual([now.hits,now.required,now.wrong,now.weight,now.stray,now.duplicate,now.excluded,now.unplaced],[old.hits,old.required,old.wrong,old.pins,old.stray,old.duplicate,old.excluded,old.unplaced]);
 assert.deepEqual([now.hitRate,now.wrongRate],[old.hitRate,old.wrongRate]);
});
test('a counted row is credited for the same-kind objects whose centres lie in its box, up to its count',()=>{
 const r=scoreCounts(cubes(3),[row('g','goods',box(0.08,0.08,0.32,0.12),3)]);
 assert.deepEqual([r.hits,r.required,r.wrong,r.weight,r.missing],[3,3,0,3,[]]);
 assert.equal(r.hitRate,1);assert.equal(r.wrongRate,0);
});
test('a count above the objects that are there is wrong by the excess, and weighs its full count',()=>{
 const r=scoreCounts(cubes(3),[row('g','goods',box(0.08,0.08,0.32,0.12),5)]);
 assert.deepEqual([r.hits,r.wrong,r.overflow,r.weight],[3,2,2,5]);assert.equal(r.wrongRate,2/5);
});
test('a count below the objects that are there leaves the rest missing, without a wrong mark',()=>{
 const r=scoreCounts(cubes(3),[row('g','goods',box(0.08,0.08,0.32,0.12),2)]);
 assert.deepEqual([r.hits,r.wrong,r.weight,r.missing.length],[2,0,2,1]);
});
// 보정 2: 묶음 상자 안에 같은 종류 정답이 하나도 없으면 낱개 핀과 같은 규칙이다. 다른 물건 위면 틀린 표시 1, 아니면 빗나감이고, 나머지 수는 빗나감이다.
test('a counted row with nothing of its kind in its box follows the single-pin rule: wrong once when it sits on another object, otherwise stray',()=>{
 const r=scoreCounts([obj('x','cards',box(0.1,0.1,0.3,0.3))],[row('g','goods',box(0.15,0.15,0.2,0.2),4)]);
 assert.deepEqual([r.hits,r.wrong,r.stray,r.overflow,r.weight],[0,1,3,0,4]);assert.equal(r.wrongRate,1/4);
 const empty=scoreCounts([obj('x','cards',box(0.7,0.7))],[row('g','goods',box(0.1,0.1,0.2,0.2),2)]);
 assert.deepEqual([empty.wrong,empty.stray,empty.weight],[0,2,2]);assert.equal(empty.wrongRate,0);
});
test('a counted row that does hold objects of its kind is still wrong by the excess, also when those objects are already taken',()=>{
 assert.deepEqual((r=>[r.hits,r.wrong,r.stray,r.overflow])(scoreCounts(cubes(1),[row('g','goods',box(0.08,0.08,0.32,0.12),3)])),[1,2,0,2]);
 const truth=cubes(2),taken=scoreCounts(truth,[row('g','goods',box(0.08,0.08,0.22,0.12),2),...truth.map((t,i)=>row('s'+i,'goods',t.box))]);
 assert.deepEqual([taken.hits,taken.wrong,taken.stray],[2,2,0]);
});
test('objects of another kind or a different known colour in the box are not credited',()=>{
 const truth=[...cubes(2,{color:'red'}),obj('d','dice',box(0.3,0.1,0.08,0.08))];
 assert.deepEqual((r=>[r.hits,r.wrong])(scoreCounts(truth,[row('g','goods',box(0.08,0.08,0.34,0.12),3,'red')])),[2,1]);
 assert.deepEqual((r=>[r.hits,r.wrong,r.stray])(scoreCounts(truth,[row('g','goods',box(0.08,0.08,0.34,0.12),2,'blue')])),[0,1,1]);
});
test('single rows are matched first and a counted row gets what is left, so objects reported twice cost the excess',()=>{
 const truth=cubes(3),singles=truth.map((t,i)=>row('s'+i,'goods',t.box));
 const r=scoreCounts(truth,[row('g','goods',box(0.08,0.08,0.32,0.12),3),...singles]);
 assert.deepEqual([r.hits,r.wrong,r.weight],[3,3,6]);
 const part=scoreCounts(truth,[row('g','goods',box(0.08,0.08,0.32,0.12),3),singles[0]]);
 assert.deepEqual([part.hits,part.wrong,part.weight],[3,1,4]);
});
test('two counted rows share the objects so that the most are credited, in either order',()=>{
 const truth=cubes(4),left=row('l','goods',box(0.08,0.08,0.32,0.12),2),all=row('a','goods',box(0.08,0.08,0.42,0.12),2);
 assert.equal(scoreCounts(truth,[left,all]).hits,4);assert.equal(scoreCounts(truth,[all,left]).hits,4);
});
test('the excess of a counted row over an optional object or a pile drawn as one box leaves both rates',()=>{
 const optional=scoreCounts([...cubes(1),obj('o','goods',box(0.2,0.1,0.08,0.08),{optional:true})],[row('g','goods',box(0.08,0.08,0.22,0.12),4)]);
 assert.deepEqual([optional.hits,optional.wrong,optional.excluded,optional.weight],[1,2,1,3]);
 const zone=scoreCounts([obj('z','goods',box(0,0,0.9,0.9),{optional:true})],[row('g','goods',box(0.4,0.4,0.1,0.1),6)]);
 assert.deepEqual([zone.hits,zone.wrong,zone.excluded,zone.weight],[0,0,6,0]);assert.equal(zone.wrongRate,null);
 const pile=scoreCounts([obj('p','tokens',box(0.1,0.1,0.3,0.3),{group:true})],[row('g','tokens',box(0.12,0.12,0.2,0.2),10)]);
 assert.deepEqual([pile.hits,pile.required,pile.wrong,pile.excluded,pile.weight],[1,1,0,9,1]);
});
test('a counted row without a box is unplaced; a count below two is a single row',()=>{
 const r=scoreCounts(cubes(2),[row('g','goods',null,2),row('h','goods',box(0.08,0.08,0.22,0.12),1)]);
 assert.deepEqual([r.unplaced,r.weight,r.hits],[1,1,0]);
});
test('per-row results say how each row was counted',()=>{
 const r=scoreCounts(cubes(3),[row('g','goods',box(0.08,0.08,0.32,0.12),5),row('s','dice',box(0.5,0.5,0.1,0.1))]);
 assert.deepEqual(r.rows.g,{count:5,hits:3,wrong:2,excluded:0,stray:0});assert.deepEqual(r.rows.s,{count:1,hits:0,wrong:0,excluded:0,stray:1});
});
// 21회차(사용자 결정 2026-12-07): 빨강과 주황은 조명에 따라 서로 바꿔 읽는다. 정답이 빨강일 때도 주황을 받아 준다(그 반대는 이미 받아 줬다).
test('red and orange are neighbours both ways; a clearly different colour is still another object',()=>{
 const red=[{...obj('a','dice'),color:'red'}],at=(color:string)=>scorePins(red,[{...pin('p','dice',0.05,0.05),color}]);
 assert.equal(at('orange').hits,1);assert.equal(at('주황').hits,1);
 assert.equal(scorePins([{...obj('a','dice'),color:'orange'}],[{...pin('p','dice',0.05,0.05),color:'red'}]).hits,1);
 assert.equal(at('blue').hits,0);assert.equal(at('blue').wrong,1);
});
