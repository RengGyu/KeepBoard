import {useEffect,useMemo,useRef,useState,type PointerEvent} from 'react';
import type {Evidence} from '../shared/types';
import {pinLayer,type PinItem} from '../shared/pinLayer';
import type {PhotoMapPieceInfo} from '../shared/photoMapProjection';
import {artGameId,type ArtMapping} from './artResolver';
import {GameComponentArt} from './GameComponentArt';
import {artNumberFor,artColorFor,artVariantFor} from './simpleBoardParts';
import {standardCatanBoard} from '../shared/standardBoard';
import {StandardBoardView} from './StandardBoardView';
import {CATAN_TOPOLOGY} from '../shared/scene';

type Ref=Pick<PinItem,'assertionId'|'pieceId'>;
/** 확대 범위: 1배(화면 폭에 맞춤) ~ 4배. */
export const BOARD_ZOOM={min:1,max:4} as const;
/** −/＋ 한 번에 다음 단계로: 1·1.5·2·3·4배. 손가락으로 벌린 배율 사이에서도 가까운 다음 단계로 간다. */
export const ZOOM_STEPS=[1,1.5,2,3,4] as const;
export function stepZoom(z:number,dir:1|-1){return dir>0?ZOOM_STEPS.find(s=>s>z+0.01)??BOARD_ZOOM.max:[...ZOOM_STEPS].reverse().find(s=>s<z-0.01)??BOARD_ZOOM.min;}
export const clampZoom=(z:number)=>Math.min(BOARD_ZOOM.max,Math.max(BOARD_ZOOM.min,Math.round(z*100)/100));
/**
 * 고치는 중 자동 확대(첫 버전, 사용자가 써 보고 방식을 정한다). enabled=false면 꺼진다.
 * 좁은 화면(narrowBelow px 미만)에서 조각 칠하기·조각 고치기가 시작되면, 눌리는 조각 중 작은 쪽(하위 25%) 너비가 targetPx 이상이 되는 가장 작은 배율 단계로 확대하고
 * 끝나면 원래 배율로 돌아간다. 그 사이 사용자가 배율을 바꿨으면 그대로 둔다.
 */
export const AUTO_ZOOM={enabled:true,narrowBelow:768,targetPx:44} as const;
/** 1배 기준 조각 너비(px) 목록 → 목표 너비를 넘는 가장 작은 배율 단계(없으면 최대). 조각이 없으면 1(확대 안 함). */
export function autoZoomFor(widthsAt1x:readonly number[],targetPx:number=AUTO_ZOOM.targetPx){
 // 큰 타일이 많아도 작은 말이 눌려야 하므로 중앙값이 아니라 하위 25%를 기준으로 한다.
 const w=widthsAt1x.filter(x=>x>0).sort((a,b)=>a-b);if(!w.length)return BOARD_ZOOM.min;
 const small=w[Math.floor((w.length-1)*0.25)];
 return ZOOM_STEPS.find(s=>small*s>=targetPx-0.01)??BOARD_ZOOM.max;
}
/** 고치기가 끝났을 때 돌아갈 배율: 자동 확대한 그대로일 때만 원래 배율, 사용자가 바꿨으면 null(그대로 둔다). */
export function autoZoomRestore(auto:{saved:number;zoom:number}|null,current:number){return auto&&Math.abs(current-auto.zoom)<0.005?auto.saved:null;}
/** 그림 위 한 부품의 크기(판 폭에 대한 비율): 읽은 상자의 짧은 변. 너무 작거나 크지 않게 4~30%. */
/** 정형 판 칸의 가로세로 비(표준 판 둘레에 바다 여백 1.5칸씩). */
const BOARD_RATIO=(CATAN_TOPOLOGY.bounds.maxX-CATAN_TOPOLOGY.bounds.minX+3)/(CATAN_TOPOLOGY.bounds.maxY-CATAN_TOPOLOGY.bounds.minY+3);
export function pieceSize(box:{width:number;height:number},ratio:number){return Math.min(0.3,Math.max(0.04,Math.min(box.width,box.height/Math.max(ratio,0.01))));}

/**
 * 간단 화면 2차의 보드 칸. 판 그림(게임팩 부품 그림을 읽은 자리에 놓은 것)과 원사진을 오간다.
 * 28회차: 카탄은 지형이 표준 판에 맞으면 정형 판(표준 19칸에 옮겨 그린 것)을 먼저 보여 준다(shared/standardBoard.ts).
 * 확대하지 않으면 화면 폭에 맞고 안쪽 스크롤이 없다. 확대했을 때만 이 칸 안에서 끌어 움직인다(사용자 요청: 드래그는 범위를 알아야 하는 곳만).
 * −/＋와 배율은 보드 밑에 있다. 사진이 여러 장이면 보드 밑에서 넘긴다.
 */
export function SimpleBoardView({photos,items,info,game,mapping,artState,highlight,onPhoto,selected,onPiece,pieceLabel,doubtful,disabled,fixing,layerOf}:{
 photos:readonly Evidence[];items:readonly PinItem[];info:(ref:Ref)=>PhotoMapPieceInfo;game:string;mapping?:ArtMapping;artState:'loading'|'ready'|'failed';
 /** 부품 목록에서 고른 칸의 조각들: 판 위에 테두리로 표시한다. */highlight?:readonly Ref[];onPhoto:(photo:Evidence)=>void;
 /** 옵션 1(2026-12-17): 판 위 조각을 하나씩 누른다. 있으면 그림·사진 보기의 조각이 단추가 된다(정형 판 보기는 그대로). */
 onPiece?:(ref:Ref)=>void;/** 고른 조각 하나. */selected?:Ref|null;/** 단추 이름(화면 읽기). */pieceLabel?:(ref:Ref)=>string;/** 확신이 낮은 조각(예측이 있을 때만). */doubtful?:(ref:Ref)=>boolean;disabled?:boolean;
 /** 조각을 고치는 중(칠하기·조각 고치기). true가 되면 좁은 화면에서 자동 확대하고 false가 되면 되돌린다(AUTO_ZOOM). */fixing?:boolean;
 /** 종류의 판 위 층(작을수록 밑, simpleKinds.boardLayer). 없으면 큰 상자부터 깐다. */layerOf?:(componentId:string|null)=>number;
}){
 const layer=pinLayer(items,photos.map(p=>p.id)),drawable=artState!=='failed'&&layer.photos.some(p=>p.pins.length>0);
 const [mode,setMode]=useState<'board'|'art'|'photo'>('board'),[page,setPage]=useState(0),[zoom,setZoom]=useState<number>(BOARD_ZOOM.min);
 const index=Math.min(page,Math.max(0,photos.length-1)),photo=photos[index],pins=layer.photos.find(p=>p.evidenceId===photo?.id)?.pins??[];
 const key=(r:Ref)=>r.assertionId+'\u0000'+r.pieceId;
 // 정형 판: 카탄이고 사진 크기를 알 때만. 못 맞추면 null이고 판 그림(사진 위치)을 쓴다.
 const board=useMemo(()=>{if(artGameId(game)!=='catan'||artState==='failed'||!photo?.width||!photo?.height||!pins.length)return null;
  return standardCatanBoard(pins.map(p=>{const v=info(p);return {ref:key(p),componentId:v.componentId??'',box:p.box,values:v.values};}),{width:photo.width,height:photo.height});},[game,artState,photo?.id,photo?.width,photo?.height,items,info]);
 const view=mode==='board'?(board?'board':drawable?'art':'photo'):mode==='art'&&!drawable?'photo':mode;
 const viewport=useRef<HTMLDivElement>(null),anchor=useRef<{x:number;y:number}|null>(null),pointers=useRef(new Map<number,{x:number;y:number}>()),pinch=useRef<{dist:number;zoom:number}|null>(null);
 // 확대·축소는 보이는 가운데를 기준으로 한다.
 function zoomTo(next:number){const el=viewport.current;if(el&&el.scrollWidth>0)anchor.current={x:(el.scrollLeft+el.clientWidth/2)/el.scrollWidth,y:(el.scrollTop+el.clientHeight/2)/el.scrollHeight};setZoom(clampZoom(next));}
 useEffect(()=>{const el=viewport.current,a=anchor.current;if(!el||!a)return;anchor.current=null;el.scrollLeft=a.x*el.scrollWidth-el.clientWidth/2;el.scrollTop=a.y*el.scrollHeight-el.clientHeight/2;},[zoom]);
 // 고치는 중 자동 확대: 시작할 때 한 번 확대(고른 조각이 있으면 거기가 가운데), 끝나면 사용자가 배율을 안 건드렸을 때만 되돌린다.
 const autoRef=useRef<{saved:number;zoom:number}|null>(null);
 useEffect(()=>{
  if(fixing){const el=viewport.current;if(!AUTO_ZOOM.enabled||autoRef.current||!el||typeof window==='undefined'||window.innerWidth>=AUTO_ZOOM.narrowBelow)return;
   const widths=[...el.querySelectorAll('.sb-piece.is-tappable,.sb-box.is-tappable')].map(n=>n.getBoundingClientRect().width/zoom),next=autoZoomFor(widths);
   if(next<=zoom)return;
   const at=selected&&pins.find(p=>p.assertionId===selected.assertionId&&p.pieceId===selected.pieceId);
   if(at)anchor.current=view==='photo'?{x:at.box.x+at.box.width/2,y:at.box.y+at.box.height/2}:{x:at.x,y:at.y};else if(el.scrollWidth>0)anchor.current={x:(el.scrollLeft+el.clientWidth/2)/el.scrollWidth,y:(el.scrollTop+el.clientHeight/2)/el.scrollHeight};
   autoRef.current={saved:zoom,zoom:next};setZoom(next);return;}
  const back=autoZoomRestore(autoRef.current,zoom);autoRef.current=null;if(back!==null)zoomTo(back);
 },[fixing]);
 function down(e:PointerEvent<HTMLDivElement>){pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.current.size===2){const [a,b]=[...pointers.current.values()];pinch.current={dist:Math.hypot(a.x-b.x,a.y-b.y),zoom};}}
 function move(e:PointerEvent<HTMLDivElement>){if(!pointers.current.has(e.pointerId))return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const p=pinch.current;if(p&&pointers.current.size===2){const [a,b]=[...pointers.current.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(p.dist>0)setZoom(clampZoom(p.zoom*d/p.dist));}}
 function up(e:PointerEvent<HTMLDivElement>){pointers.current.delete(e.pointerId);if(pointers.current.size<2)pinch.current=null;}
 if(!photo)return null;
 const photoRatio=photo.width&&photo.height?photo.width/photo.height:4/3,ratio=view==='board'?BOARD_RATIO:photoRatio,pct=(v:number)=>+(v*100).toFixed(3)+'%';
 const marked=new Set((highlight??[]).map(r=>r.assertionId+'\u0000'+r.pieceId)),isMarked=(p:Ref)=>marked.has(p.assertionId+'\u0000'+p.pieceId);
 const isSelected=(p:Ref)=>!!selected&&selected.assertionId===p.assertionId&&selected.pieceId===p.pieceId;
 const pieceClass=(p:Ref,base:string)=>base+(isMarked(p)?' is-marked':'')+(isSelected(p)?' is-selected':'')+(doubtful?.(p)?' is-doubtful':'');
 const pieceButton=(p:Ref)=>({type:'button' as const,disabled,'aria-pressed':isSelected(p),'aria-label':pieceLabel?.(p)??'부품',onClick:()=>onPiece!({assertionId:p.assertionId,pieceId:p.pieceId})});
 // 쌓는 순서는 DOM 순서 하나로 정한다: 층(타일 → 토큰 → 말), 같은 층은 읽은 순서(안정 정렬). 층을 모르면 큰 상자부터.
 // 고른 조각은 위로 올리지 않는다(사용자 지적 2026-12-17: 고른 타일이 그 위 함선을 덮었다). 고른 표시는 맨 위의 누를 수 없는 테두리(sb-select-ring)가 따로 그린다.
 const unplaced=board?.unplaced.length??0,ordered=layerOf?pins.map(p=>({p,l:layerOf(info(p).componentId)})).sort((a,b)=>a.l-b.l).map(x=>x.p):[...pins].sort((a,b)=>b.box.width*b.box.height-a.box.width*a.box.height);
 const picked=onPiece?ordered.find(isSelected):undefined;
 return <section className="sb-section sb-board" aria-label="보드">
  <div ref={viewport} className={'sb-viewport'+(zoom>BOARD_ZOOM.min?' is-zoomed':'')} style={{aspectRatio:`${ratio} / 1`}} data-board-viewport="" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
   <div className="sb-surface" style={{width:zoom*100+'%',aspectRatio:`${ratio} / 1`}} data-view={view}>
    {view==='board'&&board?<StandardBoardView board={board} items={pins} info={info} game={game} mapping={mapping} highlight={highlight}/>
     :view==='photo'?<img src={photo.url} alt={`사진 ${index+1}`} loading="lazy" draggable={false}/>
     :<div className="sb-art" role="img" aria-label={`판 그림 · 사진 ${index+1}에서 읽은 ${pins.length}개`}>
      {ordered.map(p=>{const v=info(p),variant=mapping?artVariantFor(mapping,v.componentId,v.values):undefined,s=pieceSize(p.box,photoRatio);
       const art=variant&&v.componentId?<GameComponentArt game={game} mapping={mapping} componentId={v.componentId} kind={v.componentId} variant={variant} color={artColorFor(v.values)} number={artNumberFor(v.values)} size={120} label=""/>:null,style={left:pct(p.x),top:pct(p.y),width:pct(s)};
       return onPiece?<button key={p.assertionId+p.pieceId} className={pieceClass(p,'sb-piece is-tappable')+(variant?'':' is-plain')} style={style} {...pieceButton(p)}>{art}</button>
        :<span key={p.assertionId+p.pieceId} className={pieceClass(p,'sb-piece')+(variant?'':' is-plain')} style={style} aria-hidden="true">{art}</span>;})}
      {picked&&<span className="sb-select-ring is-round" aria-hidden="true" style={{left:pct(picked.x),top:pct(picked.y),width:pct(pieceSize(picked.box,photoRatio))}}/>}
      {artState==='loading'&&<p className="sb-art-state" role="status">그림을 불러오고 있어요</p>}
     </div>}
    {view==='photo'&&(onPiece?ordered.map(p=><button key={p.assertionId+p.pieceId} className={pieceClass(p,'sb-box is-tappable')} style={{left:pct(p.box.x),top:pct(p.box.y),width:pct(p.box.width),height:pct(p.box.height)}} {...pieceButton(p)}/>)
     :ordered.filter(isMarked).map(p=><span key={p.assertionId+p.pieceId} className="sb-box" aria-hidden="true" style={{left:pct(p.box.x),top:pct(p.box.y),width:pct(p.box.width),height:pct(p.box.height)}}/>))}
    {view==='photo'&&picked&&<span className="sb-select-ring" aria-hidden="true" style={{left:pct(picked.box.x),top:pct(picked.box.y),width:pct(picked.box.width),height:pct(picked.box.height)}}/>}
   </div>
  </div>
  <div className="sb-board-tools">
   {drawable?<div className="sb-switch" role="radiogroup" aria-label="보기">
    {board&&<button type="button" role="radio" aria-checked={view==='board'} className={view==='board'?'is-on':''} onClick={()=>{setMode('board');setZoom(BOARD_ZOOM.min);}}>판</button>}
    <button type="button" role="radio" aria-checked={view==='art'} className={view==='art'?'is-on':''} onClick={()=>{setMode('art');setZoom(BOARD_ZOOM.min);}}>그림</button>
    <button type="button" role="radio" aria-checked={view==='photo'} className={view==='photo'?'is-on':''} onClick={()=>{setMode('photo');setZoom(BOARD_ZOOM.min);}}>사진</button>
   </div>:<button type="button" className="sb-tool sb-original" onClick={()=>onPhoto(photo)}>원사진</button>}
   <div className="sb-zoom" role="group" aria-label="확대">
    <button type="button" className="sb-tool" aria-label="축소" disabled={zoom<=BOARD_ZOOM.min} onClick={()=>zoomTo(stepZoom(zoom,-1))}>−</button>
    <output className="sb-zoom-value" aria-label="배율">{Math.round(zoom*100)}%</output>
    <button type="button" className="sb-tool" aria-label="확대" disabled={zoom>=BOARD_ZOOM.max} onClick={()=>zoomTo(stepZoom(zoom,1))}>＋</button>
   </div>
  </div>
  {photos.length>1&&<div className="sb-pager" role="group" aria-label="사진 넘기기">
   <button type="button" className="sb-tool" aria-label="앞 사진" disabled={index===0} onClick={()=>{setPage(index-1);setZoom(BOARD_ZOOM.min);}}>‹</button>
   <span className="sb-page">사진 {index+1}/{photos.length}</span>
   <button type="button" className="sb-tool" aria-label="다음 사진" disabled={index>=photos.length-1} onClick={()=>{setPage(index+1);setZoom(BOARD_ZOOM.min);}}>›</button>
  </div>}
  {view==='board'&&unplaced>0&&<p className="sb-caption">판 자리를 찾지 못한 부품 {unplaced}개는 그림·사진에서 볼 수 있어요.</p>}
  {artState==='failed'&&<p className="sb-caption">부품 그림을 불러오지 못해 사진으로 보여 드려요.</p>}
 </section>;
}
