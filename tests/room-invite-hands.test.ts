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

/** 저장한 보드에 초대를 만들고 방장 기기와 초대 코드를 돌려준다. */
async function invited(f:any,handPrivacy:'secret'|'open'){const h=f.client();await h.init();const b=await board(h);const made=(await h.call(b.p+'/invite','POST',{handPrivacy,hostPlayerId:b.ids[0]})).body;return {...b,h,code:made.code as string,token:made.token as string};}

test('stage 2: opening the invite joins the room and the user picks a free seat; a taken seat cannot be taken again',async()=>{const f=await fixture();try{
 const {p,ids,h,code,token}=await invited(f,'secret');const a=f.client(),b=f.client();await a.init();await b.init();
 const preview=(await a.call('/api/rooms/preview','POST',{invite:token})).body;
 assert.deepEqual(preview.seats.map((s:any)=>[s.id,s.name,s.taken]),[[ids[0],'하나',true],[ids[1],'둘',false],[ids[2],'셋',false]]);assert.equal(preview.remaining,2);assert.equal(preview.handPrivacy,'secret');
 assert.equal((await a.call('/api/rooms/join','POST',{invite:code,name:'새',color:'#00ff00'})).status,400,'a seat room needs a seat, not a new player');
 assert.equal((await a.call('/api/rooms/join','POST',{invite:code,playerId:ids[0]})).status,409,'the host seat is taken');
 assert.equal((await a.call('/api/rooms/join','POST',{invite:code,playerId:'nobody'})).status,400);
 const both=await Promise.all([a,b].map(c=>c.call('/api/rooms/join','POST',{invite:token,playerId:ids[1]})));assert.deepEqual(both.map(r=>r.status).sort(),[200,409],'two people race for one seat: one wins');
 const winner=both[0].status===200?a:b,loser=winner===a?b:a,won=both[0].status===200?both[0]:both[1];
 assert.equal(won.body.roomAccess.role,'member');assert.equal(won.body.roomAccess.playerId,ids[1]);assert.equal(won.body.session.players.length,3,'no new player is made');
 assert.equal((await winner.call('/api/rooms/join','POST',{invite:code,playerId:ids[2]})).body.roomAccess.playerId,ids[1],'joining again keeps the first seat');
 assert.equal((await loser.call('/api/rooms/join','POST',{invite:code,playerId:ids[2]})).status,200);
 assert.equal((await f.client().call('/api/rooms/preview','POST',{invite:code})).body.remaining,0);
 assert.equal((await winner.call(p)).status,200);assert.equal((await h.call(p)).body.roomAccess.role,'host');
 assert.equal((await winner.call(p+'/invite','POST',{})).status,403,'only the host shows the invite');
}finally{await f.close();}});

const {parseRoomHand,roomHandKey}=await import('../shared/roomHands');
const HAND=[{componentId:'resource-card',values:{variant:'ore'},count:2},{componentId:'development-card',values:{variant:'knight'},count:1}];
/** 보드 응답에서 그 사람 패 칸(메모)을 읽는다. */
const handIn=(body:any,player:string)=>parseRoomHand(body.session.notes[roomHandKey(player)]);
async function seated(f:any,handPrivacy:'secret'|'open',before?:(h:any,b:any)=>Promise<void>){const h=f.client();await h.init();const b=await board(h,false);if(before)await before(h,b);
 assert.equal((await h.call(b.p+'/commit','POST',{allowIncomplete:true,recordingMode:'simple'})).status,200);
 const code=(await h.call(b.p+'/invite','POST',{handPrivacy,hostPlayerId:b.ids[0]})).body.code;const a=f.client(),c=f.client();await a.init();await c.init();
 assert.equal((await a.call('/api/rooms/join','POST',{invite:code,playerId:b.ids[1]})).status,200);assert.equal((await c.call('/api/rooms/join','POST',{invite:code,playerId:b.ids[2]})).status,200);
 return {...b,h,a,c};}

test('stage 3: with "secret" a member\'s hand reaches only that member; the host and others get the card count only',async()=>{const f=await fixture();try{
 const {id,p,ids,h,a,c}=await seated(f,'secret',async(h,b)=>{assert.equal((await h.call(b.p,'PATCH',handsUpdate({[b.ids[1]]:[{componentId:'resource-card',values:{variant:'wool'},count:5}]}))).status,200);});
 const own=await a.call(p+'/hands/'+ids[1],'PUT',{entries:HAND});assert.equal(own.status,200);
 assert.deepEqual(handIn(own.body,ids[1]),{entries:HAND,by:ids[1],at:(handIn(own.body,ids[1]) as any).at},'the member sees what they wrote');
 const raw=parseRoomHand((await f.store.getSession(id))!.notes[roomHandKey(ids[1])]) as any;assert.equal(raw.by,ids[1],'the server records who wrote it');
 for(const viewer of [h,c]){const body=(await viewer.call(p)).body;assert.deepEqual(handIn(body,ids[1]),{hidden:true,count:3},'count only');
  const text=JSON.stringify({notes:body.session.notes,snapshots:body.session.snapshots.map((s:any)=>s.notes)});assert(!/knight|"ore"/.test(text),'no value of the member\'s hand anywhere in notes, saved copies included');
  if(viewer===c)assert(!/wool/.test(text),'what the host wrote on one phone before the room stays away from members too');}
 assert.equal((await c.call(p+'/hands/'+ids[1],'PUT',{entries:[]})).status,403,'another member cannot write it');
 assert.equal((await h.call(p+'/hands/'+ids[1],'PUT',{entries:[]})).status,403,'the host cannot write it without "대신 찍기"');
 assert.equal((await a.call(p,'PATCH',{notes:{[roomHandKey(ids[1])]:JSON.stringify({entries:[],by:ids[0],at:''})},expectedRevisions:{[ids[1]]:1}})).status,403,'the hand note is written only through the hand route');
 assert.equal((await a.call(p+'/hands/'+ids[1],'PUT',{entries:[{componentId:'x',values:{},count:-1}]})).status,400);
 assert.equal((await h.call(p,'PATCH',{notes:{'simple-board.tally':JSON.stringify({[ids[0]]:{vp:3}})},expectedRevisions:{public:0}})).status,200,'the host still keeps the table: tallies are public');
 assert.equal((await a.call(p,'PATCH',{notes:{'simple-board.tally':'{}'},expectedRevisions:{public:1}})).status,403,'a member does not');
 const list=JSON.stringify((await c.call('/api/sessions')).body);assert(!/knight/.test(list));
}finally{await f.close();}});

test('stage 3: with "open" everyone at the table sees each hand',async()=>{const f=await fixture();try{
 const {p,ids,h,a,c}=await seated(f,'open');assert.equal((await a.call(p+'/hands/'+ids[1],'PUT',{entries:HAND})).status,200);
 for(const viewer of [h,a,c])assert.deepEqual((handIn((await viewer.call(p)).body,ids[1]) as any).entries,HAND);
 assert.equal((await c.call(p+'/hands/'+ids[1],'PUT',{entries:[]})).status,403,'open to read, still only the owner writes');
}finally{await f.close();}});

test('stage 3: a board without a room keeps the one-note hand record and has no hand route',async()=>{const f=await fixture();try{
 const c=f.client();await c.init();const {p,ids}=await board(c);assert.equal((await c.call(p+'/hands/'+ids[1],'PUT',{entries:HAND})).status,409);
 const r=await c.call(p,'PATCH',handsUpdate({[ids[1]]:HAND}));assert.equal(r.status,200);assert(r.body.session.notes[HAND_NOTE_KEY].includes('knight'));
}finally{await f.close();}});

test('stage 4: "대신 찍기" — only the host records for another player, the entry is attributed, and it works with nobody else joined',async()=>{const f=await fixture();try{
 const h=f.client();await h.init();const {id,p,ids}=await board(h);const code=(await h.call(p+'/invite','POST',{handPrivacy:'secret',hostPlayerId:ids[0]})).body.code;
 const proxy=await h.call(p+'/hands/'+ids[1],'PUT',{entries:HAND,proxy:true});assert.equal(proxy.status,200,'one phone: the host records for player 2 with nobody joined');
 assert.deepEqual((handIn(proxy.body,ids[1]) as any).entries,HAND,'the host sees what the host entered');
 const raw=parseRoomHand((await f.store.getSession(id))!.notes[roomHandKey(ids[1])]) as any;assert.equal(raw.by,ids[0],'stored as entered by the host');
 assert.equal((await h.call(p+'/hands/'+ids[2],'PUT',{entries:HAND,proxy:'yes'})).status,403,'the tick must be explicit');
 const a=f.client(),c=f.client();await a.init();await c.init();
 assert.equal((await a.call('/api/rooms/join','POST',{invite:code,playerId:ids[1]})).status,200);assert.equal((await c.call('/api/rooms/join','POST',{invite:code,playerId:ids[2]})).status,200);
 const mine=handIn((await a.call(p)).body,ids[1]) as any;assert.deepEqual(mine.entries,HAND);assert.equal(mine.by,ids[0],'the owner sees that the host entered it');
 assert.deepEqual(handIn((await c.call(p)).body,ids[1]),{hidden:true,count:3},'others still get the count only');
 assert.equal((await a.call(p+'/hands/'+ids[2],'PUT',{entries:HAND,proxy:true})).status,403,'a member cannot record for someone else');
 assert.equal((await a.call(p+'/hands/'+ids[1],'PUT',{entries:[HAND[0]]})).status,200,'the owner takes the hand back by writing it');
 assert.deepEqual(handIn((await h.call(p)).body,ids[1]),{hidden:true,count:2},'then the host sees the count only');
 assert.equal((await h.call(p+'/hands/'+ids[1],'PUT',{entries:[],proxy:true})).status,409,'the host cannot overwrite a hand its owner wrote');
}finally{await f.close();}});
