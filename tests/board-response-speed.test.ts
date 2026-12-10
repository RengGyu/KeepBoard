// 보드 응답 속도(2026-12-10): 서버가 되풀이되는 판독 덩어리를 복사·재해시하지 않고도, 화면이 받아서 푼 값은 예전 방식과 같아야 한다.
import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,cp,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createApp,boardResponseStats} from '../server/index';import {Store} from '../server/store';
import {encodeSession,decodeSession,decodeSessionShared,codecStats} from '../server/sessionCodec';
import {decodeStoredSession,cloneSharedRecord,unshareRecord,isSharedRecord,sharedBlockId,SESSION_WIRE_HEADER} from '../shared/sessionWire';
import {redactSession} from '../shared/privacy';
import {storeLargeBoard,syntheticReceipt,listen} from './helpers/large-board';

const small={bundleBytes:60_000,answerBytes:4_000};
function record():any{
 const assertions=[0,1,2].map(a=>({id:'a'+a,field:'f'+a,status:'accepted',value:{pieces:[]},observationReceipts:Array.from({length:6},(_,i)=>syntheticReceipt(i,small))}));
 return {id:'s',gamePack:{id:'g',restorationProfile:{regions:[1,2]}},players:[],assertions,evidence:[],preservations:[],snapshots:[{id:'n1',assertions:structuredClone(assertions),evidence:[],preservations:[],notes:{}},{id:'n2',assertions:structuredClone(assertions),evidence:[],preservations:[],notes:{}}],notes:{}};
}

test('the read-only decode shares repeated blocks, is frozen there, and is the same value as the copying decode',()=>{
 const session=record(),table=()=>JSON.parse(JSON.stringify(encodeSession(session)));
 const copied:any=decodeSession(table()),sharedRecord=decodeSessionShared(table()),shared:any=sharedRecord;
 assert.deepEqual(sharedRecord,copied);assert.deepEqual(sharedRecord,session);assert(isSharedRecord(shared));assert(!isSharedRecord(copied));
 const a:any=shared.assertions[0].observationReceipts,b:any=shared.snapshots[1].assertions[0].observationReceipts;
 assert.equal(a,b,'one block, many places');assert.equal(a[0].scanBundle,shared.assertions[2].observationReceipts[5].scanBundle);
 assert(Object.isFrozen(a)&&Object.isFrozen(a[0].scanBundle.plan.units[0]),'shared blocks cannot be changed');assert.throws(()=>{a[0].scanBundle.plan.id='changed';},TypeError);
 assert(!Object.isFrozen(shared)&&!Object.isFrozen(shared.assertions[0]),'the rest stays editable');assert.equal(typeof sharedBlockId(a),'string');
 // 다시 묶기: 내용을 다시 읽어 해시하지 않고도 예전과 글자까지 같은 표가 나온다.
 const before=JSON.stringify(encodeSession(copied));codecStats.hashedBlocks=codecStats.hashedChars=0;
 const after=JSON.stringify(encodeSession(shared));assert.equal(codecStats.hashedBlocks,0);assert.equal(after,before);
 // 개인 영역 가리기용 복사: 덩어리는 그대로 가리키고 나머지는 새 객체다.
 const clone:any=cloneSharedRecord(shared);assert.deepEqual(clone,shared);assert.notEqual(clone.assertions[0],shared.assertions[0]);assert.equal(clone.assertions[0].observationReceipts,a);
 clone.assertions.pop();clone.snapshots[0].notes.x='y';assert.equal(shared.assertions.length,3);assert.deepEqual(shared.snapshots[0].notes,{});
 codecStats.hashedBlocks=0;assert.equal(JSON.stringify(encodeSession(cloneSharedRecord(shared))),before);assert.equal(codecStats.hashedBlocks,0);
 // 되돌리기: 자리마다 따로 복사한, 고칠 수 있는 값(예전 풀기와 같다).
 const plainRecord=unshareRecord(shared),plain:any=plainRecord;assert.deepEqual(plainRecord,copied);assert(!isSharedRecord(plain));assert.notEqual(plain.assertions[0].observationReceipts,plain.snapshots[1].assertions[0].observationReceipts);
 plain.assertions[0].observationReceipts[0].scanBundle.plan.id='changed';assert.equal(plain.assertions[1].observationReceipts[0].scanBundle.plan.id,'synthetic-plan');assert.equal(a[0].scanBundle.plan.id,'synthetic-plan');
 assert.equal(JSON.stringify(encodeSession(unshareRecord(shared))),before);
 // 가리기 결과도 예전과 같다.
 const pack:any={id:'g',fields:[],preservation:[]};
 assert.deepEqual(redactSession(shared,pack,new Set(),new Set()),redactSession(copied,pack,new Set(),new Set()));
 // 양식이 아닌 값·깨진 참조는 예전 풀기와 똑같이 다룬다.
 assert.equal(decodeSessionShared(session),session);
 assert.throws(()=>decodeSessionShared({format:'keepboard/session-storage-v1',root:{value:{a:null},links:[{path:['a'],id:'missing'}]},objects:{}}),/Invalid session storage reference/);
 assert.throws(()=>decodeSessionShared({format:'keepboard/session-storage-v1',root:{value:{a:null},links:[{path:['a'],id:'x'}]},objects:{x:{value:{a:null},links:[{path:['a'],id:'x'}]}}}),/Invalid session storage reference/);
});

test('a large board opened or changed through the real routes decodes to exactly what the previous way returns, private areas included',async()=>{
 const now=await mkdtemp(path.join(os.tmpdir(),'keepboard-speed-now-')),old=await mkdtemp(path.join(os.tmpdir(),'keepboard-speed-old-'));
 const storeNow=new Store(now),fast=await listen(await createApp({store:storeNow}));let legacy:Awaited<ReturnType<typeof listen>>|undefined;
 const json={'Content-Type':'application/json'},wire={[SESSION_WIRE_HEADER]:'1'};
 async function call(base:string,route:string,init:RequestInit={}){const r=await fetch(base+route,init),text=await r.text();assert(r.ok,text.slice(0,300));return {text,body:JSON.parse(text)};}
 const open=(body:any)=>({...body,session:decodeStoredSession<any>(body.session)});
 try{
  const created=(await call(fast.base,'/api/sessions',{method:'POST',headers:json,body:JSON.stringify({name:'synthetic large board'})})).body,id=created.session.id,owner=created.session.players[0].id,route='/api/sessions/'+id;
  await storeLargeBoard(storeNow,id,{...small,privateOwner:true});
  await call(fast.base,route+'/privacy/'+owner,{method:'PUT',headers:json,body:JSON.stringify({enabled:true,pin:'2468'})});
  // 같은 저장 내용을 두 폴더에 두고, 한쪽은 예전 방식으로, 한쪽은 지금 방식으로 응답을 만든다.
  await cp(now,old,{recursive:true});legacy=await listen(await createApp({store:new Store(old),legacyBoardResponse:true}));
  const token=async(base:string)=>({'X-KeepBoard-Private-Token':(await call(base,route+'/privacy/'+owner+'/unlock',{method:'POST',headers:json,body:JSON.stringify({pin:'2468'})})).body.token});
  const fallbacks=boardResponseStats.fallbacks;

  // 1) 잠긴 개인 영역: 그 사람의 판독은 실리지 않는다.
  const lockedOld=await call(legacy.base,route,{headers:wire});codecStats.hashedBlocks=0;
  const lockedNow=await call(fast.base,route,{headers:wire});
  assert.equal(codecStats.hashedBlocks,0,'opening a board does not hash its contents again');
  assert.equal(lockedNow.body.session.format,'keepboard/session-storage-v1');
  assert.deepEqual(open(lockedNow.body),open(lockedOld.body));assert.equal(lockedNow.text,lockedOld.text,'even the bytes are the same');
  const seen=open(lockedNow.body);assert.deepEqual(seen.session.assertions.filter((a:any)=>a.basis==='observation').map((a:any)=>a.id),['reading-1','reading-2']);
  assert(seen.session.snapshots.every((s:any)=>s.assertions.every((a:any)=>a.id!=='reading-0')));assert.deepEqual(seen.privacy.protectedOwnerIds,[owner]);
  assert.equal(seen.session.assertions.at(-1).observationReceipts.length,6);assert(JSON.stringify(seen.session).length>20*lockedNow.text.length/3,'the decoded record is the full expanded one');

  // 2) 연 개인 영역: 모두 실린다.
  const openOld=await call(legacy.base,route,{headers:{...wire,...await token(legacy.base)}}),openNow=await call(fast.base,route,{headers:{...wire,...await token(fast.base)}});
  assert.deepEqual(open(openNow.body),open(openOld.body));assert.equal(openNow.text,openOld.text);
  assert.deepEqual(open(openNow.body).session.assertions.filter((a:any)=>a.basis==='observation').map((a:any)=>a.id),['reading-0','reading-1','reading-2']);

  // 3) 머리말 없는 예전 양식 응답도 같고, 푼 값과 같다.
  const plainOld=await call(legacy.base,route),plainNow=await call(fast.base,route);
  assert.equal(plainNow.text,plainOld.text);assert.deepEqual(plainNow.body,open(lockedNow.body));

  // 4) 고치고 받는 응답: 요청마다 새로 생기는 값(저장 시각, 저장 번호, 활동 기록의 id와 시각)만 빼면 같다.
  const scrub=(view:any)=>{const v=structuredClone(open(view));delete v.session.updatedAt;delete v.session.storageRevision;v.session.activity=v.session.activity.map(({id,at,...rest}:any)=>rest);return v;};
  const patch=(base:string,headers:Record<string,string>)=>call(base,route,{method:'PATCH',headers:{...json,...headers},body:JSON.stringify({name:'renamed large board'})});
  const patchedOld=await patch(legacy.base,wire),patchedNow=await patch(fast.base,wire);
  assert.equal(patchedNow.body.session.format,'keepboard/session-storage-v1');assert.equal(scrub(patchedNow.body).session.name,'renamed large board');
  assert.deepEqual(scrub(patchedNow.body),scrub(patchedOld.body));
  const patchedPlainOld=await patch(legacy.base,{}),patchedPlainNow=await patch(fast.base,{});assert.deepEqual(scrub(patchedPlainNow.body),scrub(patchedPlainOld.body));
  // 고친 뒤 다시 열어도 같고, 저장된 것은 고친 응답과 같은 기록이다.
  const againOld=await call(legacy.base,route,{headers:wire}),againNow=await call(fast.base,route,{headers:wire});
  assert.deepEqual(scrub(againNow.body),scrub(againOld.body));assert.deepEqual(open(againNow.body).session,open(patchedPlainNow.body).session,'what was saved is what the change response showed');
  assert.equal(boardResponseStats.fallbacks,fallbacks,'the quick way was used throughout, with no retreat to the previous way');
 }finally{fast.server.close();legacy?.server.close();await rm(now,{recursive:true,force:true});await rm(old,{recursive:true,force:true});}
});
