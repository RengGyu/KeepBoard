// 방 초대와 개인 패의 화면(사용자 요청 2026-12-14). 정적 렌더로 무엇이 보이는지만 본다. 브라우저 클릭 주장은 아니다(5단계 캡처가 따로 있다).
import test from 'node:test';import assert from 'node:assert/strict';
import {register} from 'node:module';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {InviteSection,QrCode,inviteAllowed}=await import('../src/RoomInviteSection');
const players=[{id:'p1',name:'하나',color:'#cf6656'},{id:'p2',name:'둘',color:'#5c83a8'}];
const html=(el:any)=>renderToStaticMarkup(el);
const invite={code:'ABCD2345',token:'t'.repeat(48),joinUrl:'http://127.0.0.1:4317/#join='+'t'.repeat(48),handPrivacy:'secret' as const};

test('stage 1: "초대하기" and its privacy options appear only after the board is saved',()=>{
 const props={players,onCreate:async()=>invite};
 assert.equal(html(React.createElement(InviteSection,{...props,saved:false,canInvite:true,initialOpen:true})),'','nothing before save');
 assert.equal(html(React.createElement(InviteSection,{...props,saved:true,canInvite:false,initialOpen:true})),'','a member does not invite');
 const closed=html(React.createElement(InviteSection,{...props,saved:true,canInvite:true}));assert.match(closed,/초대하기/);assert.doesNotMatch(closed,/<svg/);
 const form=html(React.createElement(InviteSection,{...props,saved:true,canInvite:true,initialOpen:true}));
 assert.match(form,/패는 본인만 봐요/);assert.match(form,/모두 함께 봐요/);assert.match(form,/내 자리/);assert.doesNotMatch(form,/초대 QR 코드/,'no QR before the room exists');
});
test('stage 1: the invite shows a QR code (SVG), the link and the code',()=>{
 const shown=html(React.createElement(InviteSection,{players,onCreate:async()=>invite,saved:true,canInvite:true,initialOpen:true,initialInvite:invite}));
 assert.match(shown,/<svg[^>]*role="img"[^>]*aria-label="초대 QR 코드"/);assert.match(shown,/<path d="M/);assert.match(shown,/ABCD-2345/);assert.match(shown,/#join=t{48}/);assert.match(shown,/패는 본인만 봐요/);
 const qr=html(React.createElement(QrCode,{text:invite.joinUrl}));const n=Number(qr.match(/viewBox="0 0 (\d+) /)![1]);assert(n>=25+8,'a real QR matrix with a quiet zone');
 assert.equal(html(React.createElement(QrCode,{text:invite.joinUrl})),qr,'same text, same code');
});
test('stage 1: who may invite: a saved board without a room, or the host of its room',()=>{
 const base={players,snapshots:[{id:'s'}],evidence:[]} as any;
 assert.equal(inviteAllowed({session:{...base,snapshots:[]}} as any),false);
 assert.equal(inviteAllowed({session:base} as any),true);
 assert.equal(inviteAllowed({session:{...base,room:{handPrivacy:'secret'}},roomAccess:{role:'host'}} as any),true);
 assert.equal(inviteAllowed({session:{...base,room:{handPrivacy:'secret'}},roomAccess:{role:'member'}} as any),false);
 assert.equal(inviteAllowed({session:{...base,room:{}},roomAccess:{role:'host'}} as any),false,'an older room keeps its old invite button');
});
test('stage 2: the join screen lists the seats and a taken seat cannot be pressed',async()=>{
 const {SeatPicker}=await import('../src/RoomInviteSection');
 const out=html(React.createElement(SeatPicker,{seats:[{id:'p1',name:'하나',color:'#cf6656',taken:true},{id:'p2',name:'둘',color:'#5c83a8',taken:false}],busy:false,onPick(){}}));
 assert.match(out,/내 자리를 골라 주세요/);const buttons=out.match(/<button[^>]*>/g)!;assert.equal(buttons.length,2);assert.match(buttons[0],/disabled/);assert.doesNotMatch(buttons[1],/disabled/);assert.match(out,/하나[^<]*<\/span><span[^>]*>다른 사람이 골랐어요/);
});

const kinds=[{componentId:'resource-card',properties:[{id:'variant',label:'자원',options:[{value:'ore',label:'광석'},{value:'wool',label:'양모'}]}]}];
const three=[...players,{id:'p3',name:'셋',color:'#d5a44d'}];
const note=(entries:any[],by:string)=>JSON.stringify({entries,by,at:'2026-12-14T00:00:00Z'});
const hiddenNote=(count:number)=>JSON.stringify({hidden:true,count});
const roomHands=async(props:any)=>{const {RoomHandsSection}=await import('../src/RoomHands');return html(React.createElement(RoomHandsSection,{players:three,kinds,kindLabel:(id:string)=>id==='resource-card'?'자원 카드':id,disabled:false,onSave(){},...props}));};

test('stage 3: in a secret room my own hand opens for writing; others show the card count and "비밀" only',async()=>{
 const notes={'simple-board.hand:p2':note([{componentId:'resource-card',values:{variant:'ore'},count:2}],'p2'),'simple-board.hand:p1':hiddenNote(4)};
 const mine=await roomHands({notes,me:'p2',role:'member',privacy:'secret',initialOpen:'p2'});
 assert.match(mine,/＋ 패에 더하기/);assert.match(mine,/광석/);assert.match(mine,/4장/);assert.match(mine,/비밀/);assert.match(mine,/패는 본인만 봐요/);
 const other=await roomHands({notes,me:'p2',role:'member',privacy:'secret',initialOpen:'p1'});
 assert.doesNotMatch(other,/＋ 패에 더하기/,'nothing to open for a secret hand');assert.doesNotMatch(other,/광석/);
});
test('stage 3: in an open room another player\'s hand can be read but not written',async()=>{
 const notes={'simple-board.hand:p1':note([{componentId:'resource-card',values:{variant:'wool'},count:3}],'p1')};
 const out=await roomHands({notes,me:'p2',role:'member',privacy:'open',initialOpen:'p1'});
 assert.match(out,/양모/);assert.match(out,/×3/);assert.doesNotMatch(out,/＋ 패에 더하기/);assert.doesNotMatch(out,/하나 더/);
});
test('stage 3: what was read from my own hand photo becomes hand lines (hand kinds and known values only)',async()=>{
 const {handFromRead}=await import('../src/RoomHands');
 const items=[{id:1,c:'resource-card',v:{variant:'ore',observedColor:'grey'},q:2},{id:2,c:'resource-card',v:{variant:'ore'},q:1},{id:3,c:'resource-card',v:{variant:'gold'},q:1},{id:4,c:'road',v:{},q:1}].map(x=>({assertionId:'a',pieceId:String(x.id),evidenceId:'e',box:null,x}));
 const read={items,info:(r:any)=>({componentId:r.x.c,values:r.x.v,quantity:r.x.q})} as any;
 assert.deepEqual(handFromRead(read,kinds),[{componentId:'resource-card',values:{variant:'ore'},count:3},{componentId:'resource-card',values:{},count:1}]);
});

test('stage 4: the host taps a player and sees a "대신 찍기" check; ticked, it says plainly that the host then sees the hand',async()=>{
 const notes={'simple-board.hand:p3':hiddenNote(2)};
 const tap=await roomHands({notes,me:'p1',role:'host',privacy:'secret',initialOpen:'p2'});
 assert.match(tap,/대신 찍기/);assert.match(tap,/type="checkbox"/);assert.doesNotMatch(tap,/＋ 패에 더하기/,'nothing to write until ticked');
 const ticked=await roomHands({notes,me:'p1',role:'host',privacy:'secret',initialOpen:'p2',initialProxy:true});
 assert.match(ticked,/＋ 패에 더하기/);assert.match(ticked,/방장이 대신 적으면 방장도 이 패를 봐요/);
 const owned=await roomHands({notes,me:'p1',role:'host',privacy:'secret',initialOpen:'p3'});assert.doesNotMatch(owned,/type="checkbox"/,'a hand its owner wrote cannot be taken over');assert.match(owned,/본인이 적은 패예요/);
 const member=await roomHands({notes:{},me:'p2',role:'member',privacy:'secret',initialOpen:'p1'});assert.doesNotMatch(member,/대신 찍기/,'members have no such check');
 const byHost=await roomHands({notes:{'simple-board.hand:p2':note([{componentId:'resource-card',values:{variant:'ore'},count:1}],'p1')},me:'p2',role:'member',privacy:'secret',initialOpen:'p2'});assert.match(byHost,/방장이 대신 적었어요/);
});
