// 28회차: 읽은 결과를 게임팩 개수 규칙과 견주는 검사. 값을 바꾸지 않고 "확인 필요"만 낸다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {countChecks,type CountPart} from '../shared/countChecks';
import {checkText} from '../src/simpleChecks';

const TERRAIN={forest:4,pasture:4,fields:4,hills:3,mountains:3,desert:1},NUMBERS=[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12];
const part=(componentId:string,values:Record<string,unknown>={},count=1):CountPart=>({componentId,count,values});
const board=(numbers=NUMBERS):CountPart[]=>[...Object.entries(TERRAIN).map(([v,n])=>part('terrain',{variant:v},n)),...numbers.map(n=>part('number-token',{number:n})),part('robber')];
const pieces=(colour:string,settlements:number,roads:number,cities=0)=>[part('settlement',{observedColor:colour},settlements),part('road',{observedColor:colour},roads),...(cities?[part('city',{observedColor:colour},cities)]:[])];
const ids=(cs:ReturnType<typeof countChecks>)=>cs.map(c=>[c.ruleId,c.colour??c.value??'',c.read,c.expected].join(' '));

test('a full Catan board set up by the rules raises nothing',()=>{
 assert.deepEqual(countChecks('catan-base',[...board(),...pieces('red',4,4),...pieces('white',2,3),...pieces('blue',2,2)]),[]);
});

test('a number read three times and a missing number are both raised when all eighteen tokens were read',()=>{
 const read=NUMBERS.map((n,i)=>n===9&&NUMBERS.indexOf(9)===i?6:n);
 assert.deepEqual(ids(countChecks('catan-base',board(read))),['number-each 6 3 2','number-each 9 1 2']);
});

test('a photo with part of the board raises the total only, not every missing value',()=>{
 assert.deepEqual(ids(countChecks('catan-base',board(NUMBERS.slice(0,10)))),['number-total  10 18']);
});

test('buildings without enough roads of the same colour are raised per colour',()=>{
 const checks=countChecks('catan-base',[...board(),...pieces('white',1,0,3),...pieces('red',4,4)]);
 assert.deepEqual(ids(checks),['road-per-building white 0 4']);
 assert.equal(checkText(checks[0],id=>({road:'도로',settlement:'마을',city:'도시'} as any)[id]),'흰색 도로 0개 · 마을·도시 4개보다 적어요');
});

test('pieces of unknown colour are not counted against any player, and another game has no rules',()=>{
 assert.deepEqual(countChecks('catan-base',[...board(),part('settlement',{},3),part('road',{observedColor:'??'},0)]),[]);
 assert.deepEqual(countChecks('rummikub',[part('tile',{},200)]),[]);
});

test('more pieces than the box holds are raised',()=>{
 assert.deepEqual(ids(countChecks('catan-base',[...board(),...pieces('blue',6,16)])),['settlement-most blue 6 5','road-most blue 16 15']);
});

test('a player colour with no buildings is raised once the board is past setup, and never before it',()=>{
 const players=['red','white','blue'];
 const checks=countChecks('catan-base',[...board(),...pieces('red',2,2),...pieces('blue',2,2)],players);
 assert.deepEqual(ids(checks),['buildings-per-player white 0 2']);
 assert.equal(checkText(checks[0],id=>({settlement:'마을',city:'도시'} as any)[id]??id),'흰색 마을·도시 0개 · 이 색 플레이어의 말을 못 읽었을 수 있어요');
 assert.deepEqual(countChecks('catan-base',board(),players),[],'an empty board before setup raises nothing');
});
