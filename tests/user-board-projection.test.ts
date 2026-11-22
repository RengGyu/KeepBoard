import assert from 'node:assert/strict';
import test from 'node:test';
import {makeBoardDecision} from '../shared/userBoardProjection';
import type {BoardQuestion,RegistrationObject} from '../shared/userBoardTypes';
import {projectPhotoPoint,photoFrameTransform} from '../shared/photoGeometry';

const corners=[{x:.12,y:.16},{x:.87,y:.08},{x:.94,y:.83},{x:.22,y:.94}];
const quad=[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];
const picture=photoFrameTransform({correspondences:quad.map((p,i)=>({photoPointNormalized:p,canonicalPoint:corners[i]}))}).forwardMatrix;
const object=(id:string,x:number,y:number):RegistrationObject=>({ref:id,pieceId:'piece-'+id,label:id,componentId:'token',quantity:1,eligible:true,center:projectPhotoPoint(picture,{x,y})});
const base:BoardQuestion={key:'photo:board',reason:'missing-board',evidenceId:'photo',photoSHA:'sha',taskId:'task',frameSHA:'frame',
 template:{id:'grid',label:'판',reference:'표지가 위',rows:3,columns:4},objects:[],
 cells:Array.from({length:12},(_,i)=>({row:Math.floor(i/4)+1,column:i%4+1,address:'cell-'+i,slotId:'s'+i,capacity:1}))};
function register(question:BoardQuestion,points=corners) {
 const answer=makeBoardDecision(question,{action:'register',corners:points});
 assert.equal(answer?.status,'registered');return answer;
}
test('four different perspective corners place stable centers and preserve object identity, boundary gaps and source',()=>{
 const q={...base,objects:[object('center',.375,.5),object('boundary',.50,.5),object('outside',.1,-.05)]};
 const original=structuredClone(q),result=register(q);
 assert.deepEqual(result.cells,[{ref:'center',pieceId:'piece-center',row:2,column:2,address:'cell-5',slotId:'s5',reason:'user-geometry-inset'}]);
 assert.deepEqual(result.unresolvedRefs,['boundary','outside']);assert.equal(result.source,'user-registration');
 assert.deepEqual(q,original);assert.deepEqual(result.corners,corners);assert.notEqual(result.corners,corners);
});
test('capacity never elects an arbitrary winner or replaces a prior occupant; unbounded capacity remains unbounded',()=>{
 const a=object('first',.375,.5),b=object('second',.375,.5);
 for(const objects of [[a,b],[b,a]]) assert.deepEqual(register({...base,objects}).cells,[]);
 assert.deepEqual(register({...base,objects:[a],cells:base.cells.map(c=>({...c,occupiedCount:1}))}).cells,[]);
 const locked={...a,eligible:false,occupiedAddresses:['cell-5']};
 assert.deepEqual(register({...base,objects:[locked,b]}).cells,[]);
 assert.equal(register({...base,objects:[{...locked,center:{x:0,y:0}},b]}).cells.length,1);
 assert.equal(register({...base,objects:[a,b],cells:base.cells.map(c=>({...c,capacity:null}))}).cells.length,2);
});
test('skipping, clearing and correcting never fabricate a cell or accept crossed or reversed quadrilaterals',()=>{
 assert.deepEqual(makeBoardDecision(base,{action:'clear'}),null);
 assert.equal(makeBoardDecision(base,{action:'skip'})?.status,'skipped');
 for(const points of [[corners[0],corners[2],corners[1],corners[3]],[...corners].reverse(),Array(4).fill(corners[0])])
  assert.throws(()=>register(base,points));
 assert.equal(register({...base,objects:[{...object('manual',.375,.5),eligible:false}]}).cells.length,0);
});
