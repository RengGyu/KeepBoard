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
