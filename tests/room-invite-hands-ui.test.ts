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
