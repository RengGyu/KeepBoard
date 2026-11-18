import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileProvisionalValue} from '../server/provisionalReading';
const source='photo';
const region={x:.1,y:.2,width:.1,height:.1};
const piece=(id:string,quantity:number,observedColor:string)=>({id,componentId:'tokens',evidenceId:source,region,quantity,readout:{values:{observedColor},sources:{observedColor:'model'}}});
test('fallback with visually coincident pieces keeps the identified manual change exactly once',()=>{
 const low={pieces:[piece('a',1,'blue'),piece('b',1,'red')]},edit=structuredClone(low);
 edit.pieces[1].quantity=5;
 assert.deepEqual(reconcileProvisionalValue(low,edit,low),edit);
 assert.equal(low.pieces[1].quantity,1);
});
test('one physical match preserves only edited leaves and retains independent high observations',()=>{
 const low={pieces:[piece('low',1,'green')]},edit=structuredClone(low);
 edit.pieces[0].quantity=7;
 const high={pieces:[piece('high',3,'blue'),{...piece('extra',2,'red'),region:{...region,x:.7}}]};
 const merged=reconcileProvisionalValue(low,edit,high);
 assert.deepEqual(merged,{pieces:[{...high.pieces[0],quantity:7},high.pieces[1]]});
 assert.equal(high.pieces[0].quantity,3);
});
test('unresolved correspondence keeps the edited original independently of both high detections',()=>{
 const low={pieces:[piece('low',1,'green')]},edit=structuredClone(low),high={pieces:[piece('one',1,'blue'),piece('two',2,'red')]};
 edit.pieces[0].quantity=4;
 assert.deepEqual(reconcileProvisionalValue(low,edit,high),{pieces:[...high.pieces,edit.pieces[0]]});
});
