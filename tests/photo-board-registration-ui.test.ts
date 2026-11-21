import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import type {BoardQuestion,UserBoardDecision} from '../shared/userBoardTypes';
import type {Assertion,GamePack,Evidence} from '../shared/types';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {photoBoardPoint,boardCornerError,registeredBoardMembers,PhotoBoardRegistration} = await import('../src/PhotoBoardRegistration');

test('photo taps use the exact displayed image rectangle in either orientation',() => {
  for (const rect of [{left:12,top:34,width:360,height:480},{left:24,top:10,width:780,height:330}]) {
    assert.deepEqual(photoBoardPoint(rect.left+rect.width*.25,rect.top+rect.height*.75,rect),{x:.25,y:.75});
    assert.equal(photoBoardPoint(rect.left-1,rect.top,rect),null);
  }
  assert.equal(photoBoardPoint(0,0,{left:0,top:0,width:0,height:100}),null);
});

test('four corners reject crossing, reverse winding and repeated points without guessing photo-up',() => {
  const points = [{x:.1,y:.2},{x:.8,y:.1},{x:.9,y:.8},{x:.2,y:.9}];
  assert.equal(boardCornerError(points),null);
  assert.equal(boardCornerError([...points.slice(2),...points.slice(0,2)]),null,'rotated real boards retain reference order');
  assert.match(boardCornerError([points[0],points[2],points[1],points[3]])!,/순서/);
  assert.match(boardCornerError([...points].reverse())!,/순서/);
  assert.match(boardCornerError([points[0],points[0],points[2],points[3]])!,/겹치/);
  assert(boardCornerError(points.slice(0,3)));
});

test('registered cells display only a unique accepted current source item within the same scope',() => {
  const question = {evidenceId:'photo',objects:[{ref:'qualified',pieceId:'piece'}]} as BoardQuestion;
  const decision = {status:'registered',cells:[{ref:'qualified',pieceId:'piece',row:1,column:2}]} as UserBoardDecision;
  const assertion = (id:string,ownerId?:string,status:Assertion['status']='accepted',evidenceId='photo') => ({
    id,ownerId,status,field:'__photo.public',basis:'observation',evidenceIds:[evidenceId],updatedAt:'2026-11-21T00:00:00Z',value:{version:'game-component-record-v1',pieces:[{id:'piece',evidenceId,label:'Current manually corrected name',quantity:1}]},
  }) as Assertion;
  const publicItem = assertion('public');
  const rows = registeredBoardMembers(question,decision,[publicItem,assertion('private','owner')],'public');
  assert.equal(rows.length,1);
  assert.equal(rows[0].assertion.id,'public');
  assert.equal(rows[0].piece.label,'Current manually corrected name');
  assert.equal(registeredBoardMembers(question,decision,[assertion('candidate',undefined,'candidate')],'public').length,0);
  assert.equal(registeredBoardMembers(question,decision,[assertion('other',undefined,'accepted','different-photo')],'public').length,0);
  assert.equal(registeredBoardMembers(question,decision,[publicItem,assertion('ambiguous')],'public').length,0);
  assert.equal(registeredBoardMembers(question,{status:'skipped'} as UserBoardDecision,[publicItem],'public').length,0);
});


test('a zero-cell registration says no stable objects and read-only controls cannot write',() => {
  const question = {key:'question',evidenceId:'photo',template:{id:'template',label:'판',reference:'인쇄 격자의 네 모서리',rows:4,columns:5},objects:[],cells:[]} as unknown as BoardQuestion;
  const decision:UserBoardDecision = {source:'user-registration',questionKey:'question',evidenceId:'photo',photoSHA:'photo-sha',taskId:'task',templateId:'template',frameSHA:'frame-sha',status:'registered',corners:[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}],cells:[],unresolvedRefs:['one','two','three']};
  const html = renderToStaticMarkup(createElement(PhotoBoardRegistration,{
    question,decision,photo:{id:'photo',url:'/original'} as Evidence,pack:{} as GamePack,
    assertions:[],scopeKey:'public',disabled:true,onAnswer:async()=>{throw Error('Rendering must never submit');},
  }));
  assert.match(html,/안정적으로 연결할 실물을 찾지 못했어요/);
  assert.match(html,/칸 미확인 3개/);
  assert.match(html,/data-registration-source="user-registration"/);
  assert.equal((html.match(/role="gridcell"/g)||[]).length,20);
  assert.equal((html.match(/data-drawing-piece=/g)||[]).length,0);
  assert.equal((html.match(/disabled=""/g)||[]).length,2);
});
