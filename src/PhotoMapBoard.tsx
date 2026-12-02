import {useEffect,useRef,useState,type PointerEvent} from 'react';
import type {Evidence} from '../shared/types';
import {projectPhotoMap,groupOccupants,catalogueTileLabel,type CatalogueTile,type PhotoMapDeclaration,type PhotoMapItem,type PhotoMapPieceInfo} from '../shared/photoMapProjection';
import {hexMapPosition} from '../shared/hexLatticeFit';
import type {PhotoLayoutItem} from './PhotoLayoutBoard';
import {readoutColor} from './pieceReadoutArt';
import {Modal} from './ui';
import './photo-map-board.css';

type Ref=Pick<PhotoLayoutItem,'assertionId'|'pieceId'>;
const sameRef=(a:Ref|undefined,b:Ref)=>!!a&&a.assertionId===b.assertionId&&a.pieceId===b.pieceId;
/** PANEL: 사진 판넬 폭, CHIP: 묶음 한 줄 높이(44px 탭 영역+간격), ROWS: 칸 하나에 바로 그리는 줄 수, CELL: 작은 칸의 최소 크기(44px 탭). */
const PANEL=340,ZOOM_MAX=4,CHIP=46,ROWS=4,CELL=44,PAD=0.45;

/** 칩 이름: 시트와 같은 표시 이름(색은 한국어, 종류는 읽은 글자). "?"는 끝에 한 번만 붙인다. */
export function occupantChipText(g:{color:string;kind:string;count:number;unsure:boolean},fallback:string,componentId?:string|null){
 const color=g.color==='?'?'':readoutColor(g.color)?.label??g.color;
 const kind=g.kind==='명령 토큰'?'명령':g.kind==='?'||g.kind===componentId?'':g.kind;
 const name=[color,kind].filter(Boolean).join(' ')||(fallback==='?'?'':fallback.replace(/\s*·\s*/g,' '));
 return (name?name+' ':'')+g.count+(g.unsure||!name?' ?':'');
}
/** 확실하지 않은 이름: "?"는 한 번만. */
export const unsureLabel=(label:string)=>label==='?'||label.endsWith(' ?')?label:label+' ?';
/** 칩 너비 추정(글자 13px): 한글 13px, 그 밖 7.5px, 좌우 여백 22px. 칸 크기를 정할 때만 쓴다. */
const chipWidth=(text:string)=>[...text].reduce((w,c)=>w+(/[ㄱ-힝]/.test(c)?13:7.5),22);

/**
 * 되돌리기 화면의 주인공 맵(18회차). 선언된 판(TI4 은하)은 사진에서 맞춘 반듯한 육각 맵으로,
 * 나머지 사진은 원사진 위 실제 위치로 그린다. 글은 이름표만 두고, 확실하지 않은 것에만 "?"를 붙인다.
 * 탭하면 원관측 조각을 고르고(onSelectRef), 편집은 부모가 여는 시트에서 한다.
 * 라벨은 확대해도 같은 글자 크기를 유지하도록 좌표만 키운다(측정 도구 호환: 실제 DOM 글자, 회전 없음).
 * 칸이 작아 칩이 들어가지 않으면 칸마다 버튼 하나(타일 번호 + 묶음 수)만 두고, 누르면 그 칸의 목록이 열린다.
 */
export function PhotoMapBoard({declaration,items,unlocated=[],evidence,info,labelFor,selectedRef,onSelectRef,onEvidence}:{
 declaration:PhotoMapDeclaration;items:readonly PhotoLayoutItem[];unlocated?:readonly Ref[];evidence:readonly Evidence[];
 info:(ref:Ref)=>PhotoMapPieceInfo;labelFor:(ref:Ref)=>string;selectedRef?:Ref;onSelectRef:(ref:Ref)=>void;
 onEvidence?:(photo:Evidence,box?:PhotoLayoutItem['position']['box'])=>void;
}){
 const viewport=useRef<HTMLDivElement>(null);
 const [zoom,setZoom]=useState(1),[cell,setCell]=useState<{title:string;entries:{key:string;label:string;ref:Ref}[]}|null>(null);
 const pointers=useRef(new Map<number,{x:number;y:number}>()),pinch=useRef<{dist:number;zoom:number}|null>(null),centred=useRef(false),anchor=useRef<{x:number;y:number}|null>(null);
 const photos=new Map(evidence.map(e=>[e.id,e]));
 const mapItems:PhotoMapItem[]=items.filter(i=>!!i.position.box&&photos.has(i.position.evidenceId)).map(i=>({assertionId:i.assertionId,pieceId:i.pieceId,evidenceId:i.position.evidenceId,box:i.position.box!}));
 const shown=new Set(mapItems.map(i=>i.assertionId+'\u0000'+i.pieceId));
 const rest=[...items.filter(i=>!shown.has(i.assertionId+'\u0000'+i.pieceId)),...unlocated.filter(r=>!shown.has(r.assertionId+'\u0000'+r.pieceId))];
 const aspect=(id:string)=>{const e=photos.get(id);return e?.width&&e?.height?e.width/e.height:1;};
 const map=projectPhotoMap(declaration,mapItems,info,aspect);
 const select=(ref:Ref)=>onSelectRef({assertionId:ref.assertionId,pieceId:ref.pieceId});

 // 짧은 숫자 목록: 플레이어 사진에서 색별 명령 토큰·교역품 개수. 은하 위 명령 토큰(활성화 표시)은 세지 않는다.
 const counts=new Map<string,{command:number;trade:number}>();
 for(const panel of map.panels)for(const i of panel.items){const v=info(i),kind=v.componentId==='command'?'command':v.componentId==='trade'?'trade':null;if(!kind)continue;
  const raw=String(v.values.observedColor??'').trim(),color=raw?readoutColor(raw)?.label??raw:'?',row=counts.get(color)??{command:0,trade:0};row[kind]+=v.quantity&&v.quantity>0?v.quantity:1;counts.set(color,row);}

 const galaxy=map.galaxy,groups=galaxy?groupOccupants(galaxy.occupants,info):[];
 const chipText=(g:typeof groups[number])=>occupantChipText(g,labelFor(g.items[0]),info(g.items[0]).componentId);
 // 칸 크기: 칸마다 내용 상자(타일 이름 + 칩 줄, 칩마다 44px 탭)를 어림하고, 이웃한 두 칸의 상자가
 // 가로 또는 세로로 겹치지 않는 가장 작은 간격을 고른다(붐비는 칸끼리만 크게 벌어진다).
 const content=new Map((galaxy?.tiles??[]).map(t=>{const here=groups.filter(g=>g.q===t.q&&g.r===t.r),shown=here.length>ROWS?here.slice(0,ROWS-1):here,parts=t.tile?catalogueTileLabel(t.tile).slice(t.tile.id.length+1).split('·'):[labelFor(t.item)];
  const h=Math.max(44,22+14*parts.length)+CHIP*Math.min(here.length,ROWS),w=Math.max(60,...parts.map(p=>[...p].length*6.5+8),...shown.map(g=>chipWidth(chipText(g))),here.length>ROWS?44:0);
  return [t.q+','+t.r,{w,h}];}));
 let base=112;
 if(galaxy){for(const t of galaxy.tiles){const c=content.get(t.q+','+t.r)!,p=hexMapPosition(galaxy.fit,t.q,t.r);base=Math.max(base,c.w/1.04,c.h/1.04);
  for(const [dq,dr] of [[1,0],[0,1],[-1,1]]){const o=content.get((t.q+dq)+','+(t.r+dr));if(!o)continue;const n=hexMapPosition(galaxy.fit,t.q+dq,t.r+dr),dx=Math.abs(n.x-p.x),dy=Math.abs(n.y-p.y);
   base=Math.max(base,Math.min(dx>1e-6?(c.w+o.w)/2/dx+8:Infinity,dy>1e-6?(c.h+o.h)/2/dy+4:Infinity));}}}
 base=Math.ceil(base);
 // 작은 칸(전체 보기)은 육각 격자를 가장 가까운 반듯한 방향(60° 단위)으로 돌려 놓는다. 그래야 44px 버튼이
 // 이웃과 겹치지 않으면서 은하 전체가 휴대폰 폭에 들어간다(행 간격만 44px로 늘림).
 const snapped=galaxy?{...galaxy.fit,renderAngle:Math.round(galaxy.fit.renderAngle/(Math.PI/3))*(Math.PI/3)}:null;
 const unitsOf=(fit:typeof snapped)=>{if(!galaxy||!fit)return null;const pts=galaxy.tiles.map(t=>hexMapPosition(fit,t.q,t.r)),minX=Math.min(...pts.map(p=>p.x)),minY=Math.min(...pts.map(p=>p.y));
  return {w:Math.max(...pts.map(p=>p.x))-minX+PAD*2,h:Math.max(...pts.map(p=>p.y))-minY+PAD*2,minX,minY};};
 // 가장 작게는 칸 하나가 44px(작은 칸 버튼)이다. 은하 전체가 한 화면 폭에 들어오는 배율까지 줄일 수 있다.
 const zoomMin=CELL/base,clamp=(z:number)=>Math.min(ZOOM_MAX,Math.max(zoomMin,z));
 const size=base*clamp(zoom),compact=size<base-0.5,layoutFit=compact?snapped:galaxy?.fit??null,units=unitsOf(layoutFit),compactUnits=unitsOf(snapped);
 // 작은 칸의 44px 버튼이 비스듬한 이웃과도 겹치지 않도록 필요한 축만 칸 간격을 늘린다.
 let sx=size,sy=size;
 if(compact&&layoutFit)for(const [dq,dr] of [[1,0],[0,1],[-1,1]]){const a=hexMapPosition(layoutFit,0,0),b=hexMapPosition(layoutFit,dq,dr),dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y);
  if(dx*sx>=CELL-1e-6||dy*sy>=CELL-1e-6)continue;if(dy>=dx)sy=CELL/dy;else sx=CELL/dx;}
 const place=(q:number,r:number)=>{const p=hexMapPosition(layoutFit!,q,r);return {left:(p.x-units!.minX+PAD)*sx,top:(p.y-units!.minY+PAD)*sy};};
 const fitZoom=()=>{const el=viewport.current;if(!compactUnits)return 1;if(!el)return zoomMin;const w=el.clientWidth-16,h=(parseFloat(getComputedStyle(el).maxHeight)||Infinity)-16;return clamp(Math.min(w/compactUnits.w,h/compactUnits.h)/base);};

 // 확대·축소는 화면 가운데를 기준으로 한다.
 function zoomTo(next:number){const el=viewport.current;if(el&&el.scrollWidth>0)anchor.current={x:(el.scrollLeft+el.clientWidth/2)/el.scrollWidth,y:(el.scrollTop+el.clientHeight/2)/el.scrollHeight};setZoom(clamp(next));}
 useEffect(()=>{const el=viewport.current;if(!el)return;
  if(anchor.current){const a=anchor.current;anchor.current=null;el.scrollLeft=a.x*el.scrollWidth-el.clientWidth/2;el.scrollTop=a.y*el.scrollHeight-el.clientHeight/2;return;}
  // 처음 열면 은하 전체(작은 칸: 타일 번호 + 묶음 수)를 보여 준다. 칸을 누르거나 ＋로 키우면 이름표가 보인다.
  if(!centred.current&&galaxy&&units){centred.current=true;const next=fitZoom();if(Math.abs(next-zoom)>1e-6){anchor.current={x:0,y:0};setZoom(next);}}
 },[zoom,!!galaxy]);
 function down(e:PointerEvent<HTMLDivElement>){pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.current.size===2){const [a,b]=[...pointers.current.values()];pinch.current={dist:Math.hypot(a.x-b.x,a.y-b.y),zoom:clamp(zoom)};}}
 function move(e:PointerEvent<HTMLDivElement>){if(!pointers.current.has(e.pointerId))return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const p=pinch.current;if(p&&pointers.current.size===2){const [a,b]=[...pointers.current.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(p.dist>0)setZoom(clamp(p.zoom*d/p.dist));}}
 function up(e:PointerEvent<HTMLDivElement>){pointers.current.delete(e.pointerId);if(pointers.current.size<2)pinch.current=null;}

 const tileTitle=(t:NonNullable<typeof galaxy>['tiles'][number])=>t.tile?catalogueTileLabel(t.tile).replace(/·/g,' · '):unsureLabel(labelFor(t.item));
 const openCell=(t:NonNullable<typeof galaxy>['tiles'][number],here:typeof groups)=>setCell({title:tileTitle(t),entries:[{key:'tile',label:tileTitle(t),ref:t.item},...here.map(g=>({key:g.key,label:chipText(g),ref:g.items[0]}))]});
 const galaxyPhoto=galaxy?photos.get(galaxy.evidenceId):undefined;

 const photoPanel=(evidenceId:string,list:readonly PhotoMapItem[],key:string)=>{const photo=photos.get(evidenceId);if(!photo)return null;
  return <section className="photo-map-panel" key={key} style={{width:PANEL*Math.max(1,clamp(zoom))}}>
   <div className="photo-map-photo" style={{aspectRatio:`${aspect(evidenceId)} / 1`}}>
    <img src={photo.thumbnailUrl??photo.url} alt="" loading="lazy"/>
    {list.map(i=>{const cx=i.box.x+i.box.width/2,edge=cx<0.25?' at-left':cx>0.75?' at-right':'';
     return <button type="button" key={i.assertionId+i.pieceId} data-drawing-piece={i.pieceId} data-assertion-id={i.assertionId} className={'photo-map-marker'+edge+(sameRef(selectedRef,i)?' selected':'')} style={{left:(edge===' at-left'?i.box.x:edge===' at-right'?i.box.x+i.box.width:cx)*100+'%',top:(i.box.y+i.box.height/2)*100+'%'}} onClick={()=>select(i)}><span>{labelFor(i)}</span></button>;})}
   </div>
   {onEvidence&&<button type="button" className="photo-map-original" onClick={()=>onEvidence(photo)}>원사진</button>}
  </section>;};

 return <div className="photo-map" data-restoration-target="">
  <div className="photo-map-toolbar" role="group" aria-label="확대">
   {galaxyPhoto&&onEvidence&&<button type="button" className="button secondary photo-map-galaxy-original" onClick={()=>onEvidence(galaxyPhoto)}>원사진</button>}
   <button type="button" className="button secondary" aria-label="축소" onClick={()=>{const z=clamp(zoom)/1.25;if(z<1-1e-6&&!compact){anchor.current={x:0,y:0};setZoom(fitZoom());}else zoomTo(z);}}>−</button>
   <button type="button" className="button secondary" onClick={()=>{anchor.current={x:0,y:0};setZoom(fitZoom());}}>전체</button>
   <button type="button" className="button secondary" aria-label="확대" onClick={()=>zoomTo(compact?1:clamp(zoom)*1.25)}>＋</button>
  </div>
  <div className="photo-map-body">
   <div ref={viewport} className="photo-map-viewport" data-board-viewport onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    {galaxy&&units&&<section className={'photo-map-galaxy'+(compact?' is-compact':'')} style={{width:units.w*sx,height:units.h*sy}} aria-label="은하">
     {galaxy.tiles.map(t=>{const {left,top}=place(t.q,t.r),here=groups.filter(g=>g.q===t.q&&g.r===t.r),selected=sameRef(selectedRef,t.item)||here.some(g=>g.items.some(i=>sameRef(selectedRef,i)));
      const hex={left,top,width:sx*1.04,height:sy*1.04};
      // 작은 칸: 버튼 하나. 놓인 것이 없으면 타일을 바로 고르고, 있으면 그 칸의 목록을 연다.
      if(compact)return <div key={t.item.assertionId+t.item.pieceId} className="photo-map-hex" style={hex}>
       <button type="button" data-drawing-piece={t.item.pieceId} data-assertion-id={t.item.assertionId} aria-label={here.length?tileTitle(t)+' · '+here.length:tileTitle(t)} className={'photo-map-cell'+(selected?' selected':'')} onClick={()=>here.length?openCell(t,here):select(t.item)}>
        <span className="photo-map-tile-number">{t.tile?.id??'?'}</span>{here.length>0&&<span className="photo-map-cell-count">{here.length}</span>}
       </button></div>;
      const overflow=here.length>ROWS,chips=overflow?here.slice(0,ROWS-1):here;
      return <div key={t.item.assertionId+t.item.pieceId} className="photo-map-hex" style={hex}>
       <button type="button" data-drawing-piece={t.item.pieceId} data-assertion-id={t.item.assertionId} className={'photo-map-tile'+(sameRef(selectedRef,t.item)?' selected':'')} onClick={()=>select(t.item)}>{t.tile?<TileName tile={t.tile}/>:<span>{unsureLabel(labelFor(t.item))}</span>}</button>
       {chips.map(g=><button type="button" key={g.key} data-drawing-piece={g.items[0].pieceId} data-assertion-id={g.items[0].assertionId} className={'photo-map-occupant'+(g.items.some(i=>sameRef(selectedRef,i))?' selected':'')} onClick={()=>select(g.items[0])}>{chipText(g)}</button>)}
       {overflow&&<button type="button" className="photo-map-occupant photo-map-more-chip" aria-label={tileTitle(t)+' · '+here.length} onClick={()=>openCell(t,here)}>+{here.length-chips.length}</button>}
      </div>;})}
    </section>}
    <div className="photo-map-panels">
     {galaxy&&galaxy.offMap.length>0&&photoPanel(galaxy.evidenceId,galaxy.offMap,'galaxy-off')}
     {map.panels.map(p=>photoPanel(p.evidenceId,p.items,p.evidenceId))}
     {rest.length>0&&<section className="photo-map-rest" aria-label="위치 ?">{rest.map(r=><button type="button" key={r.assertionId+r.pieceId} data-drawing-piece={r.pieceId} data-assertion-id={r.assertionId} className={'photo-map-occupant'+(sameRef(selectedRef,r)?' selected':'')} onClick={()=>select(r)}>{unsureLabel(labelFor(r))}</button>)}</section>}
    </div>
   </div>
   {counts.size>0&&<aside className="photo-map-numbers" aria-label="숫자">
    <table><thead><tr><th aria-label="색"/><th>명령</th><th>교역품</th></tr></thead>
     <tbody>{[...counts.entries()].map(([color,row])=><tr key={color}><td>{color}</td><td>{row.command}</td><td>{row.trade}</td></tr>)}</tbody></table>
   </aside>}
  </div>
  {cell&&<Modal title={cell.title} onClose={()=>setCell(null)}><div className="modal-body photo-map-cell-list">
   {cell.entries.map(e=><button type="button" key={e.key} className={'button secondary'+(sameRef(selectedRef,e.ref)?' selected':'')} onClick={()=>{setCell(null);select(e.ref);}}>{e.label}</button>)}
  </div></Modal>}
 </div>;
}

/** 타일 이름: 번호 한 줄, 행성·특수 지형은 한 줄에 하나씩. 단어 중간에서 끊지 않는다. */
function TileName({tile}:{tile:CatalogueTile}){
 const parts=catalogueTileLabel(tile).slice(tile.id.length+1).split('·');
 return <><span className="photo-map-tile-number">{tile.id}</span>{parts.map(p=><span key={p} className="photo-map-tile-part">{p}</span>)}</>;
}

/** 고른 조각 주변을 원사진에서 잘라 보여 준다(상자 2배, 최소 사진의 24%). 브라우저 전용 모듈에 기대지 않는다. */
export function PhotoCrop({photo,box,label}:{photo:Evidence;box:{x:number;y:number;width:number;height:number};label:string}){
 const w=Math.min(1,Math.max(0.24,box.width*2)),h=Math.min(1,Math.max(0.24,box.height*2));
 const x=Math.max(0,Math.min(1-w,box.x+box.width/2-w/2)),y=Math.max(0,Math.min(1-h,box.y+box.height/2-h/2));
 const ratio=(photo.width&&photo.height?photo.width/photo.height:4/3)*w/h;
 return <div className="photo-map-crop" style={{aspectRatio:`${ratio} / 1`}}>
  <img src={photo.url} alt={label} style={{width:100/w+'%',height:100/h+'%',left:-x/w*100+'%',top:-y/h*100+'%'}}/>
  <span className="photo-map-crop-outline" style={{left:(box.x-x)/w*100+'%',top:(box.y-y)/h*100+'%',width:box.width/w*100+'%',height:box.height/h*100+'%'}}/>
 </div>;
}
