import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeReads,type ReadItem} from '../shared/mergeReads';
const r=(id:string,x:number,extra:Partial<ReadItem>={}):ReadItem=>({id,kind:'dice',color:null,box:{x,y:0.1,width:0.1,height:0.1},...extra});
const ids=(runs:ReadItem[][])=>mergeReads(runs).map(x=>x.id);

test('what both runs saw stays once (the first run), what only one saw is kept',()=>{
 assert.deepEqual(ids([[r('a',0.1),r('b',0.5)],[r('a2',0.11),r('c',0.8)]]),['a','b','c']);
});
test('one run is returned as it is, also when two of its boxes coincide',()=>{
 assert.deepEqual(ids([[r('a',0.1),r('b',0.1)]]),['a','b']);assert.deepEqual(ids([]),[]);
});
test('two coinciding objects in both runs stay two, not four and not one',()=>{
 assert.deepEqual(ids([[r('a',0.1),r('b',0.1)],[r('c',0.1),r('d',0.1)]]),['a','b']);
 assert.deepEqual(ids([[r('a',0.1)],[r('c',0.1),r('d',0.1)]]),['a','d']);
});
test('another kind, another known colour or a box that overlaps little is another object; an unread colour is not',()=>{
 assert.equal(ids([[r('a',0.1)],[r('b',0.1,{kind:'cards'})]]).length,2);
 assert.equal(ids([[r('a',0.1,{color:'red'})],[r('b',0.1,{color:'blue'})]]).length,2);
 assert.equal(ids([[r('a',0.1)],[r('b',0.16)]]).length,2);
 assert.equal(ids([[r('a',0.1,{color:'red'})],[r('b',0.1)]]).length,1);
});
test('the best overlap is matched first, whatever the order',()=>{
 const first=[r('a',0.1),r('b',0.14)];
 assert.deepEqual(ids([first,[r('x',0.14),r('y',0.1)]]),['a','b']);assert.deepEqual(ids([first,[r('y',0.1),r('x',0.14)]]),['a','b']);
});
test('items without a box are matched among themselves, so none is dropped and none doubles',()=>{
 assert.deepEqual(ids([[r('a',0,{box:null})],[r('b',0,{box:null}),r('c',0,{box:null})]]),['a','c']);
});
test('a third run only adds what the first two missed',()=>{
 assert.deepEqual(ids([[r('a',0.1)],[r('b',0.5)],[r('c',0.1),r('d',0.51),r('e',0.8)]]),['a','b','e']);
});

// 20회차 보정 1: 한 판독의 묶음 줄(개수 2 이상)과 다른 판독의 낱개 줄들이 같은 물건이면 두 번 세지 않는다. 게임을 모른다.
const group=(id:string,x:number,width:number,count:number,extra:Partial<ReadItem>={}):ReadItem=>({id,kind:'dice',color:null,box:{x,y:0.1,width,height:0.1},count,...extra});
test('a counted row in one run and at least as many single rows inside its box in the other run: the singles stay, the counted row goes',()=>{
 assert.deepEqual(ids([[group('g',0.1,0.4,3)],[r('a',0.1),r('b',0.25),r('c',0.4)]]),['a','b','c']);
 assert.deepEqual(ids([[r('a',0.1),r('b',0.25),r('c',0.4)],[group('g',0.1,0.4,3)]]),['a','b','c']);
 assert.deepEqual(ids([[group('g',0.1,0.4,2)],[r('a',0.1),r('b',0.25),r('c',0.4)]]),['a','b','c']);
});
test('fewer single rows than the count: the counted row stays and those singles go',()=>{
 assert.deepEqual(ids([[r('a',0.1),r('z',0.8)],[group('g',0.1,0.4,3)]]),['z','g']);
 assert.deepEqual(ids([[group('g',0.1,0.4,3)],[r('a',0.1),r('b',0.25),r('z',0.8)]]),['g','z']);
});
test('a single row that the run with the counted row also listed apart is another object and stays',()=>{
 assert.deepEqual(ids([[r('a',0.1)],[r('a2',0.1),group('g',0.1,0.4,3)]]),['a','g']);
});
test('rows of one run are never folded into each other',()=>{
 assert.deepEqual(ids([[group('g',0.1,0.4,3),r('a',0.1),r('b',0.25),r('c',0.4)]]),['g','a','b','c']);
 assert.deepEqual(ids([[group('g',0.1,0.4,3),r('a',0.1)],[group('g2',0.1,0.4,3),r('a2',0.1)]]),['g','a']);
});
test('another kind, another known colour, or a centre outside the box is left alone',()=>{
 assert.deepEqual(ids([[group('g',0.1,0.4,3)],[r('a',0.1,{kind:'cards'}),r('b',0.6)]]),['g','a','b']);
 assert.deepEqual(ids([[group('g',0.1,0.4,3,{color:'red'})],[r('a',0.1,{color:'blue'}),r('b',0.25,{color:'red'})]]),['g','a']);
});
test('rows without a count merge exactly as before',()=>{
 const big:ReadItem={id:'g',kind:'dice',color:null,box:{x:0.1,y:0.1,width:0.4,height:0.1}};
 assert.deepEqual(ids([[big],[r('a',0.1),r('b',0.25),r('c',0.4)]]),['g','a','b','c']);
});
