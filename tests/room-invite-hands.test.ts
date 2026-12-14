// 방 초대와 개인 패(사용자 요청 2026-12-14). 설계: docs/release-step1/room-invite-hands.md
// 단계마다 받아들임 시험을 여기에 더한다. 서버를 실제로 띄우고 기기(쿠키)마다 따로 부른다. 외부 판독 호출 없음.
import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
const project=process.cwd(),bootstrap=await mkdtemp(path.join(os.tmpdir(),'kb-rih-'));process.chdir(bootstrap);
for(const key of ['GEMINI_API_KEY','GOOGLE_API_KEY','OPENAI_API_KEY','KEEPBOARD_AI_GATEWAY_URL','ANTHROPIC_API_KEY'])delete process.env[key];
const {createApp}=await import('./fixtures/drawingTestApp');const {Store}=await import('../server/store.ts');process.chdir(project);await rm(bootstrap,{recursive:true,force:true});
const {handsUpdate,HAND_NOTE_KEY}=await import('../src/simpleHands');
async function fixture(){const root=await mkdtemp(path.join(os.tmpdir(),'kb-rih-')),store=new Store(root,path.join(project,'public')),app=await createApp({store});const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const base=`http://127.0.0.1:${(server.address() as {port:number}).port}`;
 function client(){let cookie='';return {async call(route:string,method='GET',body?:unknown){const res=await fetch(base+route,{method,headers:{Origin:base,Connection:'close',...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});const set=res.headers.get('set-cookie');if(set)cookie=set.split(';')[0];return {status:res.status,body:res.headers.get('content-type')?.includes('application/json')?await res.json():null};},init(){return this.call('/api/rooms/device','POST',{});}};}
 return {base,store,client,close:async()=>{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(root,{recursive:true,force:true});}};}
const PLAYERS=[{id:'p1',name:'하나',color:'#cf6656'},{id:'p2',name:'둘',color:'#5c83a8'},{id:'p3',name:'셋',color:'#d5a44d'}];
/** 한 휴대폰에서 만든 보드(방 없음). saved면 간단 화면의 저장(commit)까지 한다. */
async function board(c:any,saved=true){const made=(await c.call('/api/sessions','POST',{gamePackId:'catan-base',players:PLAYERS})).body,id=made.session.id,p='/api/sessions/'+id,ids=made.session.players.map((x:any)=>x.id) as string[];
 if(saved)assert.equal((await c.call(p+'/commit','POST',{allowIncomplete:true,recordingMode:'simple'})).status,200);return {id,p,ids};}

test('stage 1: after save the board gets an invite that stores the hand privacy option and returns a join link',async()=>{const f=await fixture();try{
 const h=f.client(),x=f.client();await h.init();await x.init();
 const early=await board(h,false);assert.equal((await h.call(early.p+'/invite','POST',{handPrivacy:'secret',hostPlayerId:early.ids[0]})).status,409,'no invite before the board is saved');
 const {id,p,ids}=await board(h);
 assert.equal((await h.call(p,'PATCH',handsUpdate({[ids[1]]:[{componentId:'resource-card',values:{variant:'ore'},count:2}]}))).status,200);
 assert.equal((await h.call(p+'/invite','POST',{handPrivacy:'maybe',hostPlayerId:ids[0]})).status,400,'the option is one of two');
 assert.equal((await h.call(p+'/invite','POST',{handPrivacy:'secret',hostPlayerId:'nobody'})).status,400,'the host seat is a player of this board');
 const made=await h.call(p+'/invite','POST',{handPrivacy:'secret',hostPlayerId:ids[0]});assert.equal(made.status,200);
 assert.equal(made.body.handPrivacy,'secret');assert.match(made.body.code,/^[A-Z2-9]{8}$/);assert.equal(made.body.joinUrl,f.base+'/#join='+made.body.token);
 const raw=(await f.store.getSession(id))!.room as any;assert.equal(raw.handPrivacy,'secret');assert.equal(raw.seats,'pick');assert.equal(raw.capacity,3);
 assert.deepEqual(raw.members.map((m:any)=>[m.playerId,m.role]),[[ids[0],'host']]);
 const again=await h.call(p+'/invite','POST',{handPrivacy:'open',hostPlayerId:ids[1]});assert.equal(again.status,200);assert.equal(again.body.code,made.body.code,'the same room is reused');assert.equal(again.body.handPrivacy,'secret','the option is set once, when the room is made');
 assert.equal((await x.call(p+'/invite','POST',{handPrivacy:'open',hostPlayerId:ids[1]})).status,403,'another device cannot take over the room');
 const seen=(await h.call(p)).body;assert.equal(seen.roomAccess.role,'host');assert.equal(seen.roomAccess.playerId,ids[0]);assert.equal(seen.session.room.handPrivacy,'secret');
 assert.equal(seen.session.notes[HAND_NOTE_KEY],undefined,'the one-phone hand note moves to per-player notes');
 assert.equal((await x.call(p)).status,403,'the board is now a room');
}finally{await f.close();}});
