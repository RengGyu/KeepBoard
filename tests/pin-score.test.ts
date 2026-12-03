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
