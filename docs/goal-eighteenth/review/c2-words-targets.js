// C2 보조 측정(시험 전용): 표시된 모든 텍스트의 단어 중간 끊김(Range.getClientRects)과 맵·시트 버튼 44px 검사.
async () => {
 const hiddenByDetails=el=>{for(let d=el.closest('details');d;d=d.parentElement?.closest('details')){if(!d.open&&!el.closest('summary')?.parentElement?.isSameNode(d))return true;}return false;};
 const shown=el=>el.checkVisibility({visibilityProperty:true,opacityProperty:true})&&!hiddenByDetails(el);
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),splits=[];let n,words=0;
 while(n=w.nextNode()){const s=n.textContent;if(!s.trim())continue;const el=n.parentElement;if(el.closest('script,style,.skip-link')||!shown(el))continue;
  for(const m of s.matchAll(/\S+/g)){words++;const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);const tops=[...new Set([...r.getClientRects()].filter(x=>x.width>0.5).map(x=>Math.round(x.top)))];if(tops.length>1)splits.push({word:m[0],in:(el.className||el.tagName).toString().slice(0,30),tops});}}
 const sel='.photo-map-tile, .photo-map-occupant, .photo-map-marker, .photo-map-original, .photo-map-toolbar button, .photo-map-more > summary, .piece-sheet button, [role=dialog] .modal-close, [role=dialog] header button, .table-save-button, .table-save-status button';
 const small=[];let checked=0;for(const b of document.querySelectorAll(sel)){if(!shown(b))continue;const r=b.getBoundingClientRect();if(!r.width)continue;checked++;if(r.width<44-0.5||r.height<44-0.5)small.push({t:(b.getAttribute('aria-label')||b.textContent).trim().slice(0,30),cls:b.className.toString().split(' ').slice(0,2).join(' '),w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10});}
 return {viewport:innerWidth+'x'+innerHeight,words,midWordBreaks:splits.length,splits:splits.slice(0,30),targetsChecked:checked,under44:small.length,small};
}
