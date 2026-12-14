// 방 초대·개인 패 0단계(2026-12-14): 이 작업이 기대는 지금 동작을 고정한다. 설계: docs/release-step1/room-invite-hands.md
import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
const project=process.cwd(),bootstrap=await mkdtemp(path.join(os.tmpdir(),'kb-rih0-'));process.chdir(bootstrap);
for(const key of ['GEMINI_API_KEY','GOOGLE_API_KEY','OPENAI_API_KEY','KEEPBOARD_AI_GATEWAY_URL','ANTHROPIC_API_KEY'])delete process.env[key];
const {createApp}=await import('./fixtures/drawingTestApp');const {Store}=await import('../server/store.ts');process.chdir(project);await rm(bootstrap,{recursive:true,force:true});
const {readHands,handsUpdate,HAND_NOTE_KEY}=await import('../src/simpleHands');
async function fixture(){const root=await mkdtemp(path.join(os.tmpdir(),'kb-rih0-')),store=new Store(root,path.join(project,'public')),app=await createApp({store});const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const base=`http://127.0.0.1:${(server.address() as {port:number}).port}`;
 function client(){let cookie='';return {async call(route:string,method='GET',body?:unknown){const res=await fetch(base+route,{method,headers:{Origin:base,Connection:'close',...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});const set=res.headers.get('set-cookie');if(set)cookie=set.split(';')[0];return {status:res.status,body:res.headers.get('content-type')?.includes('application/json')?await res.json():null};},init(){return this.call('/api/rooms/device','POST',{});}};}
 return {store,client,close:async()=>{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(root,{recursive:true,force:true});}};}

test('today: a room is made with a new board, joining adds a new player and cannot pick an existing seat',async()=>{const f=await fixture();try{
 const h=f.client(),a=f.client();await h.init();await a.init();
 const made=(await h.call('/api/rooms','POST',{gamePackId:'catan-base',capacity:3,me:{name:'방장',color:'#ff0000'},clientRequestId:'rih0'})).body,id=made.session.id,host=made.roomAccess.playerId;
 assert.equal(made.session.players.length,1);const invite=(await h.call('/api/rooms/'+id+'/invite')).body.code;
 assert.equal((await a.call('/api/rooms/join','POST',{invite,playerId:host,name:'가짜',color:'#00ff00'})).status,403,'no seat picking today');
 const joined=await a.call('/api/rooms/join','POST',{invite,name:'둘',color:'#0000ff'});assert.equal(joined.status,200);
 assert.equal(joined.body.session.players.length,2,'join adds a player');assert.notEqual(joined.body.roomAccess.playerId,host);assert.equal(joined.body.roomAccess.role,'member');
}finally{await f.close();}});

test('today: in a room a player-keyed note is hidden from the host, and the one-note hand record cannot be written',async()=>{const f=await fixture();try{
 const h=f.client(),a=f.client();await h.init();await a.init();
 const made=(await h.call('/api/rooms','POST',{gamePackId:'catan-base',capacity:2,me:{name:'H',color:'#ff0000'},clientRequestId:'rih0b'})).body,id=made.session.id,p='/api/sessions/'+id;
 const invite=(await h.call('/api/rooms/'+id+'/invite')).body.code,A=(await a.call('/api/rooms/join','POST',{invite,name:'A',color:'#0000ff'})).body.roomAccess.playerId;
 assert.equal((await a.call(p,'PATCH',{notes:{[A]:'A-ONLY'},expectedRevisions:{[A]:0}})).status,200);
 assert(!JSON.stringify((await h.call(p)).body).includes('A-ONLY'),'the host does not receive another player\'s note');
 const hands=handsUpdate({[A]:[{componentId:'resource-card',values:{variant:'ore'},count:2}]});
 assert.equal((await h.call(p,'PATCH',{...hands,expectedRevisions:{public:0}})).status,403,'room writes only accept public or player keys');
}finally{await f.close();}});

test('today: without a room the hand record is one board note that everyone receives',async()=>{const f=await fixture();try{
 const c=f.client();const made=(await c.call('/api/sessions','POST',{gamePackId:'catan-base',players:[{id:'p1',name:'하나',color:'#cf6656'},{id:'p2',name:'둘',color:'#5c83a8'}]})).body,p='/api/sessions/'+made.session.id;
 const ids=made.session.players.map((x:any)=>x.id);
 const r=await c.call(p,'PATCH',handsUpdate({[ids[1]]:[{componentId:'resource-card',values:{variant:'ore'},count:2}]}));assert.equal(r.status,200);
 assert.equal(readHands(r.body.session)[ids[1]][0].count,2);assert(r.body.session.notes[HAND_NOTE_KEY]);
}finally{await f.close();}});
