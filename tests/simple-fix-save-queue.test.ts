// 간단 화면 고치기 저장 줄(2026-12-17): 화면은 바로 바꾸고, 저장은 한 번에 하나씩·마지막 상태만 이어서·실패하면 되돌린다.
import test from 'node:test';import assert from 'node:assert/strict';
import {createFixSaveQueue} from '../src/fixSaveQueue';
import {EMPTY_FIXES,setPieceValue,removeOne,fixesUpdate,FIX_NOTE_KEY,type SimpleFixes} from '../src/simpleFixes';

/** 손으로 끝내는 가짜 저장: 부른 값을 쌓고, ok/fail로 하나씩 끝낸다. */
function fakeServer(){
 const calls:{value:SimpleFixes;ok:()=>void;fail:()=>void}[]=[];
 const save=(value:SimpleFixes)=>new Promise<string>((resolve,reject)=>{calls.push({value,ok:()=>resolve(fixesUpdate(value).notes[FIX_NOTE_KEY]),fail:()=>reject(new Error('down'))});});
 return {calls,save};
}
const tick=()=>new Promise(r=>setImmediate(r));
function setup(confirmed:SimpleFixes=EMPTY_FIXES){
 const server=fakeServer(),shown:(SimpleFixes|null)[]=[],settled:{saved?:string;failed:boolean;confirmed:SimpleFixes}[]=[];
 const q=createFixSaveQueue<SimpleFixes,string>({confirmed,save:server.save,onChange:v=>shown.push(v),onSettled:r=>{settled.push(r);}});
 return {q,server,shown,settled};
}

test('빠른 세 번 고침: 화면은 바로 바뀌고, 마지막 저장에 세 고침이 모두 들어간다', async()=>{
 const {q,server,shown,settled}=setup();
 // 컴포넌트처럼 매번 화면 값(q.shown) 위에서 다음 값을 만든다.
 q.edit(setPieceValue(q.shown(),'k1','variant','forest'));
 q.edit(setPieceValue(q.shown(),'k2','variant','hills'));
 q.edit(removeOne(q.shown(),['k3']));
 assert.equal(shown.length,3);assert.deepEqual(q.shown().values,{k1:{variant:'forest'},k2:{variant:'hills'}});assert.deepEqual(q.shown().removed,['k3']);
 assert.equal(server.calls.length,1,'한 번에 하나만 보낸다');assert.ok(q.busy());
 server.calls[0].ok();await tick();
 assert.equal(server.calls.length,2,'사이 값은 건너뛰고 마지막 상태만 이어서 보낸다');
 server.calls[1].ok();await q.flush();
 const last=server.calls.at(-1)!.value;
 assert.deepEqual(last.values,{k1:{variant:'forest'},k2:{variant:'hills'}});assert.deepEqual(last.removed,['k3']);
 assert.deepEqual(q.confirmed(),last);assert.equal(q.busy(),false);
 assert.equal(shown.at(-1),null,'끝나면 지역 값을 버린다');
 assert.equal(settled.length,1);assert.equal(settled[0].failed,false);assert.equal(settled[0].saved,JSON.stringify(last));
});

test('중간 실패: 마지막으로 서버가 받은 값으로 되돌리고 남은 값은 보내지 않는다', async()=>{
 const {q,server,shown,settled}=setup();
 const a=setPieceValue(q.shown(),'k1','variant','forest');q.edit(a);
 server.calls[0].ok();await tick();assert.deepEqual(q.confirmed(),a);
 const b=setPieceValue(q.shown(),'k2','variant','hills');q.edit(b);
 const c=removeOne(q.shown(),['k3']);q.edit(c);
 assert.equal(server.calls.length,2);assert.deepEqual(server.calls[1].value,b);
 server.calls[1].fail();await q.flush();
 assert.equal(server.calls.length,2,'실패 뒤 c는 보내지 않는다');
 assert.ok(shown.some(v=>v===a),'실패하면 화면을 a로 되돌린다');
 assert.deepEqual(q.confirmed(),a);assert.deepEqual(q.shown(),a);
 assert.deepEqual(settled.map(s=>s.failed),[false,true]);assert.deepEqual(settled[1].confirmed,a);
 // 첫 묶음의 성공 응답이 없으면 saved는 비어 있다(되돌린 값은 이미 서버 값).
 assert.equal(settled[1].saved,undefined);
});

test('묶음 안에서 앞 저장이 성공하고 뒤가 실패하면 성공한 응답을 넘긴다', async()=>{
 const {q,server,settled}=setup();
 const a=setPieceValue(q.shown(),'k1','variant','forest');q.edit(a);
 q.edit(setPieceValue(q.shown(),'k2','variant','hills'));
 server.calls[0].ok();await tick();server.calls[1].fail();await q.flush();
 assert.equal(settled.length,1);assert.equal(settled[0].failed,true);assert.equal(settled[0].saved,JSON.stringify(a));assert.deepEqual(q.shown(),a);
});

test('저장 중에 고친 것은 그 저장이 끝난 뒤 보낸다', async()=>{
 const {q,server}=setup();
 q.edit(setPieceValue(q.shown(),'k1','variant','forest'));
 assert.equal(server.calls.length,1);
 q.edit(setPieceValue(q.shown(),'k1','variant','hills'));
 await tick();assert.equal(server.calls.length,1,'앞 저장이 끝나기 전에는 보내지 않는다');
 server.calls[0].ok();await tick();
 assert.equal(server.calls.length,2);assert.deepEqual(server.calls[1].value.values,{k1:{variant:'hills'}});
 server.calls[1].ok();await q.flush();assert.equal(q.busy(),false);
});

test('정리(onSettled) 중에 고친 것도 이어서 보낸다', async()=>{
 const server=fakeServer();let release!:()=>void,edits=0;
 const q=createFixSaveQueue<SimpleFixes,string>({confirmed:EMPTY_FIXES,save:server.save,onChange:()=>{},onSettled:()=>edits++===0?new Promise<void>(r=>{release=r;}):undefined});
 q.edit(setPieceValue(q.shown(),'k1','variant','forest'));server.calls[0].ok();await tick();
 q.edit(setPieceValue(q.shown(),'k2','variant','hills'));release();await tick();
 assert.equal(server.calls.length,2);assert.deepEqual(server.calls[1].value.values,{k1:{variant:'forest'},k2:{variant:'hills'}});
 server.calls[1].ok();await q.flush();assert.equal(q.busy(),false);assert.equal(edits,2);
});

test('flush는 저장이 없으면 바로 끝나고, reset은 저장 중이 아닐 때만 기준 값을 바꾼다', async()=>{
 const {q,server}=setup();await q.flush();
 const outside=setPieceValue(EMPTY_FIXES,'x','variant','sea');q.reset(outside);assert.deepEqual(q.confirmed(),outside);assert.deepEqual(q.shown(),outside);
 q.edit(setPieceValue(q.shown(),'k1','variant','forest'));q.reset(EMPTY_FIXES);
 assert.deepEqual(q.confirmed(),outside,'저장 중에는 서버 값으로 덮지 않는다');
 server.calls[0].ok();await q.flush();assert.deepEqual(q.confirmed().values,{x:{variant:'sea'},k1:{variant:'forest'}});
});

test('flush reports a failed save (false) so "이어서 저장"·뒤로 가기 can stop; a clean save or an idle queue gives true',async()=>{
 const {q,server}=setup();
 assert.equal(await q.flush(),true,'nothing to wait for');
 q.edit(setPieceValue(q.shown(),'k1','variant','forest'));const waiting=q.flush();server.calls[0].fail();
 assert.equal(await waiting,false,'the save it waited for failed');
 q.edit(setPieceValue(q.shown(),'k1','variant','hills'));const next=q.flush();server.calls[1].ok();
 assert.equal(await next,true);
});

test('edit takes an updater built on the shown value, so two edits before a re-render both land',async()=>{
 const {q,server}=setup();
 const stale=q.shown();
 q.edit(c=>setPieceValue(c,'k1','variant','forest'));
 q.edit(c=>setPieceValue(c,'k2','variant','hills'));
 assert.deepEqual(q.shown().values,{k1:{variant:'forest'},k2:{variant:'hills'}});
 assert.deepEqual(stale,EMPTY_FIXES,'the value a component rendered with is untouched');
 server.calls[0].ok();await tick();server.calls[1].ok();assert.equal(await q.flush(),true);
 assert.deepEqual(server.calls.at(-1)!.value.values,{k1:{variant:'forest'},k2:{variant:'hills'}});
});
