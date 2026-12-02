// C1: 기본 화면에서 보이는 UI 문구(게임 자료 제외)를 센다. 닫힌 details 내용·숨김 요소 제외. 시험 전용.
async () => {
 scrollTo(0,0); await new Promise(r=>setTimeout(r,300));
 const gameSel='.photo-map-hex, .photo-map-marker, .photo-map-rest button, .photo-map-numbers td, [role=tab]';
 const hiddenByDetails=el=>{for(let d=el.closest('details');d;d=d.parentElement?.closest('details')){if(!d.open&&!el.closest('summary')?.parentElement?.isSameNode(d))return true;}return false;};
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),out=[];let n;
 while(n=w.nextNode()){const t=n.textContent.trim();if(!t)continue;const el=n.parentElement;if(el.closest('script,style,noscript,.skip-link'))continue;
  if(!el.checkVisibility({visibilityProperty:true,opacityProperty:true,contentVisibilityAuto:true}))continue;if(hiddenByDetails(el))continue;
  const r=document.createRange();r.selectNodeContents(n);const rects=[...r.getClientRects()].filter(x=>x.width>0&&x.height>0);if(!rects.length)continue;
  out.push({t,game:!!el.closest(gameSel),cls:typeof el.className==='string'&&el.className?el.className.split(' ')[0]:el.tagName.toLowerCase(),y:Math.round(rects[0].top+scrollY)});}
 const ui=out.filter(o=>!o.game),q=/모름|미확정|미등록|확인 필요|근거|미확인/;
 return {viewport:innerWidth+'x'+innerHeight,docH:document.documentElement.scrollHeight,uiCount:ui.length,ui:ui.map(o=>o.t+' ['+o.cls+'@'+o.y+']'),questionLike:ui.filter(o=>q.test(o.t)).map(o=>o.t),game:out.filter(o=>o.game).map(o=>o.t)};
}
