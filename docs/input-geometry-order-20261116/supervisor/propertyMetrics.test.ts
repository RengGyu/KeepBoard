import test from 'node:test';import assert from 'node:assert/strict';
import {validInputBox,propertyMetrics}from'./propertyMetrics';
const box={x:0,y:0,width:.2,height:.2};
test('only explicitly front, valid input boxes enter the primary unread denominator; unknown values stay unchanged',()=>{
 const rows=[{face:'front',bbox:box,properties:{a:{state:'observed'},b:{state:'unknown',reason:'format-invalid'}}},{face:'back',bbox:box,properties:{a:{state:'unknown'}}},{face:'unknown',bbox:box,properties:{a:{state:'unknown'}}},{face:'front',bbox:null,properties:{a:{state:'unknown'}}},{face:'front',bbox:{...box,width:-1},properties:{a:{state:'observed'}}}];
 const raw=JSON.stringify(rows),r=propertyMetrics(rows);assert.deepEqual(r.frontValid,{objects:1,known:1,unknown:1,formatInvalid:1});assert.deepEqual(r.other,{objects:4,known:1,unknown:3,formatInvalid:0});assert.deepEqual(r.total,{objects:5,known:2,unknown:4,formatInvalid:1});assert.equal(r.primaryUnknownRate,.5);assert.equal(JSON.stringify(rows),raw);
});
test('normalized boundary matches the existing observation validator, without repairing geometry',()=>{
 assert(validInputBox(box));for(const b of [null,undefined,[],{}, {...box,x:NaN},{...box,y:Infinity},{...box,height:0},{...box,x:-.01},{...box,x:.9}])assert(!validInputBox(b));assert(validInputBox({...box,x:.8}));assert.equal(propertyMetrics([]).primaryUnknownRate,null);
});
