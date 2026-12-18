import {useEffect,useMemo,useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import type {Evidence} from '../shared/types';
import {pinLayer,type PinItem} from '../shared/pinLayer';
import type {PhotoMapPieceInfo} from '../shared/photoMapProjection';
import {artGameId,type ArtMapping} from './artResolver';
import {GameComponentArt} from './GameComponentArt';
import {artNumberFor,artColorFor,artVariantFor} from './simpleBoardParts';
import {standardCatanBoard} from '../shared/standardBoard';
import {StandardBoardView} from './StandardBoardView';
import {CATAN_TOPOLOGY} from '../shared/scene';
import {applyPlaces,nearestFree,takenFor,standardSpot,toFraction,fromFraction,widthFraction,heightFraction,STANDARD_SIZE,STANDARD_ORDER,STANDARD_VIEW,type MoveSlot,type Place} from './boardPlaces';
import type {PlacedPiece} from '../shared/standardBoard';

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
export const AUTO_ZOOM={enabled:true,narrowBelow:768,targetPx:44,strength:0.5} as const;
/**
 * 자동 확대 세기(사용자 결정 2026-12-18: 지금의 반으로). 1배를 넘는 만큼만 strength배로 줄이고 가까운 위 단계로 올린다.
 * 4→3, 3→2, 2→1.5, 1.5→1.5, 1→1.
 */
export function softenZoom(z:number,strength:number=AUTO_ZOOM.strength){const t=BOARD_ZOOM.min+(z-BOARD_ZOOM.min)*strength;return ZOOM_STEPS.find(s=>s>=t-0.01)??BOARD_ZOOM.max;}
/** 고치는 중 자동 확대 배율: 조각 너비로 구한 배율(autoZoomFor)을 반으로 줄인 것. */
export const fixingZoomFor=(widthsAt1x:readonly number[])=>softenZoom(autoZoomFor(widthsAt1x));
/** 자리 옮기기 배율: 전 2배 → 반으로 줄여 1.5배. */
export const MOVE_ZOOM=softenZoom(2);
type Spot={x:number;y:number};
/**
 * 누른 조각의 가운데(보기 표면에 대한 0~1 비율). 판 보기는 표준 판 좌표(standardSpot)를 표면 비율로 바꾸고,
 * 그림·사진 보기는 사진 비율 좌표(상자 가운데) 그대로다. 판 보기에서 자리를 모르면 null.
 */
export function pieceAnchor(view:'board'|'art'|'photo',pin:{box:{x:number;y:number;width:number;height:number}},boardSpot:Spot|null|undefined):Spot|null{
 if(view==='board')return boardSpot?toFraction(boardSpot):null;
 return {x:pin.box.x+pin.box.width/2,y:pin.box.y+pin.box.height/2};
}
/** 비율 좌표 a가 보기 칸 가운데에 오도록 하는 스크롤 위치(가장자리에서는 갈 수 있는 끝까지). */
export function centerScroll(a:Spot,el:{scrollWidth:number;scrollHeight:number;clientWidth:number;clientHeight:number}){
 const clamp=(v:number,max:number)=>Math.max(0,Math.min(Math.max(0,max),v));
 return {left:clamp(a.x*el.scrollWidth-el.clientWidth/2,el.scrollWidth-el.clientWidth),top:clamp(a.y*el.scrollHeight-el.clientHeight/2,el.scrollHeight-el.clientHeight)};
}
/** 1배 기준 조각 너비(px) 목록 → 목표 너비를 넘는 가장 작은 배율 단계(없으면 최대). 조각이 없으면 1(확대 안 함). */
export function autoZoomFor(widthsAt1x:readonly number[],targetPx:number=AUTO_ZOOM.targetPx){
 // 큰 타일이 많아도 작은 말이 눌려야 하므로 중앙값이 아니라 하위 25%를 기준으로 한다.
 const w=widthsAt1x.filter(x=>x>0).sort((a,b)=>a-b);if(!w.length)return BOARD_ZOOM.min;
 const small=w[Math.floor((w.length-1)*0.25)];
 return ZOOM_STEPS.find(s=>small*s>=targetPx-0.01)??BOARD_ZOOM.max;
}
/** 고치기가 끝났을 때 돌아갈 배율: 자동 확대한 그대로일 때만 원래 배율, 사용자가 바꿨으면 null(그대로 둔다). */
export function autoZoomRestore(auto:{saved:number;zoom:number}|null,current:number){return auto&&Math.abs(current-auto.zoom)<0.005?auto.saved:null;}
/** 그림↔사진 전환은 같은 사진 비율·좌표라 배율과 스크롤 위치를 유지한다. 판 보기와 오갈 때는 초기화한다. */
export function keepsViewAnchor(from:'board'|'art'|'photo',to:'board'|'art'|'photo'){return from===to||(from==='art'&&to==='photo')||(from==='photo'&&to==='art');}
/** 현재 보여 줄 보기: 자리 옮기기 중이면 판, 정형 판에 미배치 0개여서 그림 탭이 숨겨지면 그림에서 판으로 돌아간다. */
export function resolveBoardView(mode:'board'|'art'|'photo',opts:{board:boolean;drawable:boolean;unplaced:number;moving:boolean}):'board'|'art'|'photo'{
 const {board,drawable,unplaced,moving}=opts;
 if(moving&&board)return 'board';
 const showArt=drawable&&(!board||unplaced>0);
 if(mode==='board')return board?'board':showArt?'art':'photo';
 if(mode==='art')return showArt?'art':board?'board':'photo';
 return 'photo';
}
/** 옮길 빈 자리 점 반지름(정형 판 SVG 좌표): 육각(도둑) 24, 꼭짓점·변(마을·도시·도로) 16. */
export const DROP_DOT_RADIUS={hex:24,other:16} as const;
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
export function SimpleBoardView({photos,items,info,game,mapping,artState,highlight,onPhoto,selected,onPiece,pieceLabel,doubtful,disabled,fixing,layerOf,moveSlot,placeOf,moving,onPlace,onMoveCancel}:{
 photos:readonly Evidence[];items:readonly PinItem[];info:(ref:Ref)=>PhotoMapPieceInfo;game:string;mapping?:ArtMapping;artState:'loading'|'ready'|'failed';
 /** 부품 목록에서 고른 칸의 조각들: 판 위에 테두리로 표시한다. */highlight?:readonly Ref[];onPhoto:(photo:Evidence)=>void;
 /** 옵션 1(2026-12-17): 판 위 조각을 하나씩 누른다. 있으면 그림·사진 보기의 조각이 단추가 된다(정형 판 보기는 그대로). */
 onPiece?:(ref:Ref)=>void;/** 고른 조각 하나. */selected?:Ref|null;/** 단추 이름(화면 읽기). */pieceLabel?:(ref:Ref)=>string;/** 확신이 낮은 조각(예측이 있을 때만). */doubtful?:(ref:Ref)=>boolean;disabled?:boolean;
 /** 조각을 고치는 중(칠하기·조각 고치기). true가 되면 좁은 화면에서 자동 확대하고 false가 되면 되돌린다(AUTO_ZOOM). */fixing?:boolean;
 /** 종류의 판 위 층(작을수록 밑, simpleKinds.boardLayer). 없으면 큰 상자부터 깐다. */layerOf?:(componentId:string|null)=>number;
 /**
  * 2026-12-18 판 위 자리 옮기기(정형 판 보기만): moveSlot은 종류가 놓이는 자리(boardPlaces.moveSlotOf), placeOf는 사람이 옮긴 자리.
  * onPlace가 있으면 옮길 수 있는 조각을 끌어 놓거나, moving(옮기는 조각)일 때 판을 눌러 빈 자리에 놓는다. 그림·사진 보기는 사진 위치 그대로다.
  */
 moveSlot?:(componentId:string)=>MoveSlot|null;placeOf?:(ref:Ref)=>Place|null;moving?:Ref|null;onPlace?:(ref:Ref,place:Place)=>void;onMoveCancel?:()=>void;
}){
 const layer=pinLayer(items,photos.map(p=>p.id)),drawable=artState!=='failed'&&layer.photos.some(p=>p.pins.length>0);
 const [mode,setMode]=useState<'board'|'art'|'photo'>('board'),[page,setPage]=useState(0),[zoom,setZoom]=useState<number>(BOARD_ZOOM.min);
 const index=Math.min(page,Math.max(0,photos.length-1)),photo=photos[index],pins=layer.photos.find(p=>p.evidenceId===photo?.id)?.pins??[];
 const key=(r:Ref)=>r.assertionId+'\u0000'+r.pieceId;
 // 정형 판: 카탄이고 사진 크기를 알 때만. 못 맞추면 null이고 판 그림(사진 위치)을 쓴다.
 const fitted=useMemo(()=>{if(artGameId(game)!=='catan'||artState==='failed'||!photo?.width||!photo?.height||!pins.length)return null;
  return standardCatanBoard(pins.map(p=>{const v=info(p);return {ref:key(p),componentId:v.componentId??'',box:p.box,values:v.values};}),{width:photo.width,height:photo.height});},[game,artState,photo?.id,photo?.width,photo?.height,items,info]);
 // 사람이 옮긴 자리를 덮는다(값 계산만, 판 맞추기는 다시 하지 않는다).
 const board=fitted&&moveSlot&&placeOf?applyPlaces(fitted,pins.flatMap(p=>{const place=placeOf(p),c=info(p).componentId;return place&&c?[{ref:key(p),componentId:c,place}]:[];}),moveSlot):fitted;
 const unplaced=board?.unplaced.length??0,showArt=drawable&&(!board||unplaced>0);
 const view=resolveBoardView(mode,{board:!!board,drawable,unplaced,moving:!!moving});
 const surfaceRef=useRef<HTMLDivElement>(null),drag=useRef<{ref:Ref;componentId:string;slot:MoveSlot;x:number;y:number;on:boolean;pointerId:number}|null>(null),dragged=useRef(false);
 const [ghost,setGhost]=useState<{ref:string;x:number;y:number;slot:MoveSlot;target:string|null}|null>(null),[moveNote,setMoveNote]=useState('');
 const viewport=useRef<HTMLDivElement>(null),anchor=useRef<{x:number;y:number}|null>(null),pointers=useRef(new Map<number,{x:number;y:number}>()),pinch=useRef<{dist:number;zoom:number}|null>(null);
 // 확대·축소와 그림↔사진 전환은 보이는 가운데를 기준으로 한다.
 const saveAnchor=()=>{const el=viewport.current;if(el&&el.scrollWidth>0&&el.scrollHeight>0)anchor.current={x:(el.scrollLeft+el.clientWidth/2)/el.scrollWidth,y:(el.scrollTop+el.clientHeight/2)/el.scrollHeight};};
 function zoomTo(next:number){const clamped=clampZoom(next);if(clamped!==zoom)saveAnchor();setZoom(clamped);}
 useEffect(()=>{const el=viewport.current,a=anchor.current;if(!el||!a)return;anchor.current=null;const c=centerScroll(a,el);el.scrollLeft=c.left;el.scrollTop=c.top;},[zoom,view]);
 // 고른 조각의 가운데(보기 표면 비율). 판 보기는 표준 판 좌표, 그림·사진은 사진 좌표.
 const selectedKey=selected?key(selected):'';
 const anchorOf=(r:Ref|null|undefined)=>{if(!r)return null;const pin=pins.find(p=>p.assertionId===r.assertionId&&p.pieceId===r.pieceId);if(!pin)return null;
  const spot=view==='board'?board?.placed.find(p=>p.ref===key(r)):undefined;return pieceAnchor(view,pin,spot?standardSpot(spot):null);};
 // 이미 확대한 채로 다른 조각을 누르면 배율은 그대로 두고 그 조각을 가운데로 옮긴다.
 const centerOn=(a:Spot|null)=>{const el=viewport.current;if(!el||!a||zoom<=BOARD_ZOOM.min)return;const c=centerScroll(a,el);el.scrollLeft=c.left;el.scrollTop=c.top;};
 // 고치는 중 자동 확대: 시작할 때 한 번 확대하고 누른 조각을 가운데에 둔다(없으면 보이는 가운데). 끝나면 사용자가 배율을 안 건드렸을 때만 되돌린다.
 // 2026-12-18 수정: 판 보기에서 사진 좌표로 가운데를 잡던 것(엉뚱한 자리 확대)과, 확대된 채 다른 조각을 눌러도 화면이 그대로이던 것.
 const autoRef=useRef<{saved:number;zoom:number}|null>(null);
 useEffect(()=>{
  if(!fixing){const back=autoZoomRestore(autoRef.current,zoom);autoRef.current=null;if(back!==null)zoomTo(back);return;}
  const el=viewport.current,a=anchorOf(selected);if(!el)return;
  if(AUTO_ZOOM.enabled&&!autoRef.current&&typeof window!=='undefined'&&window.innerWidth<AUTO_ZOOM.narrowBelow){
   // 너비는 회전 전 상자 너비(계산된 CSS 너비): 돌린 도로의 겉테두리 너비(세로 도로는 약 9px)로 재면 배율이 과하게 커진다.
   const widths=[...el.querySelectorAll<HTMLElement>('.sb-piece.is-tappable,.sb-box.is-tappable')].map(n=>(parseFloat(getComputedStyle(n).width)||n.getBoundingClientRect().width)/zoom),next=fixingZoomFor(widths);
   if(next>zoom){anchor.current=a??(el.scrollWidth>0?{x:(el.scrollLeft+el.clientWidth/2)/el.scrollWidth,y:(el.scrollTop+el.clientHeight/2)/el.scrollHeight}:null);autoRef.current={saved:zoom,zoom:next};setZoom(next);return;}
  }
  centerOn(a);
 },[fixing,selectedKey]);
 // 2026-12-18 자리 옮기기를 시작하면 판을 화면에 보이고, 좁은 화면에서 꼭짓점·변은 MOVE_ZOOM(1.5배)으로 키우고 옮길 조각을 가운데에 둔다. 끝나면 그 배율 그대로일 때만 되돌린다.
 const movingKey=moving?key(moving):'',moveAuto=useRef<{saved:number;zoom:number}|null>(null);
 useEffect(()=>{
  if(movingKey){const el=viewport.current;el?.scrollIntoView?.({block:'nearest',behavior:'smooth'});
   const c=info(moving!).componentId,slot=c?moveSlot?.(c):null,spot=board?.placed.find(p=>p.ref===movingKey),at=spot?standardSpot(spot):null,a=at?toFraction(at):null;
   if(!el||moveAuto.current||slot==='hex'||!slot||typeof window==='undefined'||window.innerWidth>=AUTO_ZOOM.narrowBelow)return;
   if(zoom>=MOVE_ZOOM){centerOn(a);return;}
   anchor.current=a;moveAuto.current={saved:zoom,zoom:MOVE_ZOOM};setZoom(MOVE_ZOOM);return;}
  const back=autoZoomRestore(moveAuto.current,zoom);moveAuto.current=null;if(back!==null)zoomTo(back);
 },[movingKey]);
 // 판 보기 전환·사진 넘김에서는 1배로 돌아가고 자동 확대 기록도 지운다(다음에 조각을 누르면 새 보기에서 다시 자동 확대).
 const resetZoom=()=>{anchor.current=null;autoRef.current=null;moveAuto.current=null;setZoom(BOARD_ZOOM.min);};
 // 그림↔사진은 같은 비율이라 배율과 스크롤 위치를 유지한다. 판 보기와 오갈 때만 초기화한다.
 function switchMode(next:'board'|'art'|'photo'){
  if(next===view){setMode(next);return;}
  if(keepsViewAnchor(view,next)){saveAnchor();setMode(next);return;}
  setMode(next);resetZoom();
 }
 // 그림 탭이 숨겨졌을 때(카탄 정형 판에 미배치 0개) 그림이 선택돼 있었다면 판으로 돌아간다.
 useEffect(()=>{if(mode==='art'&&!showArt&&board){setMode('board');resetZoom();}},[mode,showArt,!!board]);
 // 두 번째 손가락이 닿으면(손가락 확대) 끌던 조각을 놓지 않고 그만둔다(2026-12-18).
 const cancelDrag=()=>{if(drag.current){drag.current=null;setGhost(null);}};
 function down(e:PointerEvent<HTMLDivElement>){pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.current.size>=2)cancelDrag();if(pointers.current.size===2){const [a,b]=[...pointers.current.values()];pinch.current={dist:Math.hypot(a.x-b.x,a.y-b.y),zoom};}}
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
 const ordered=layerOf?pins.map(p=>({p,l:layerOf(info(p).componentId)})).sort((a,b)=>a.l-b.l).map(x=>x.p):[...pins].sort((a,b)=>b.box.width*b.box.height-a.box.width*a.box.height);
 const picked=onPiece?ordered.find(isSelected):undefined;
 // 2026-12-18 정형 판 보기의 누르는 단추·옮기기. 단추는 그림(StandardBoardView) 위에 같은 자리로 겹친다(지형 → 항구 → 도로 → 건물 → 숫자 → 도둑 순서로 위).
 const boardPoint=(cx:number,cy:number)=>{const r=surfaceRef.current?.getBoundingClientRect();return r&&r.width>0?fromFraction((cx-r.left)/r.width,(cy-r.top)/r.height):null;};
 const targetFor=(ref:string,componentId:string,slot:MoveSlot,cx:number,cy:number)=>{const pt=boardPoint(cx,cy);return pt&&board?nearestFree(slot,pt,takenFor(board,ref,componentId,slot),componentId):null;};
 const place=(r:Ref,slot:MoveSlot,id:string|null)=>{if(!id){setMoveNote('놓을 수 있는 빈 자리가 아니에요. 표시된 자리를 눌러 주세요.');return;}setMoveNote('');onPlace?.(r,{slot,id});};
 const pinByRef=new Map(pins.map(p=>[key(p),p])),onBoard=view==='board'&&!!board&&!!onPiece;
 const movingInfo=onBoard&&moving&&onPlace?(()=>{const c=info(moving).componentId,slot=c?moveSlot?.(c):null;return c&&slot?{ref:key(moving),componentId:c,slot}:null;})():null;
 const spots=onBoard?[...board!.placed].sort((a,b)=>STANDARD_ORDER.indexOf(a.componentId)-STANDARD_ORDER.indexOf(b.componentId)):[];
 // 2026-12-18 사용자 승인: 끌기는 이미 고른 조각만. 고르지 않은 조각을 쓸어 넘기면 판·화면이 움직이고 조각은 그대로다(touch-action 기본값).
 // 처음 누르면 고르고(고치기 칸이 열림), 고른 그 조각을 다시 끌면 옮긴다. 주 포인터만 받고, 두 번째 손가락이 닿으면 그만둔다.
 const boardButton=(s:PlacedPiece)=>{
  const pin=pinByRef.get(s.ref),at=standardSpot(s);if(!pin||!at)return null;
  const c=toFraction(at),size=STANDARD_SIZE[s.componentId]??.5,hex=s.componentId==='terrain',road=s.slot==='edge'&&s.componentId!=='harbor',slot=onPlace&&isSelected(pin)?moveSlot?.(s.componentId)??null:null,b=pieceButton(pin);
  const style:CSSProperties={left:pct(c.x),top:pct(c.y),width:pct(widthFraction(hex?1.68:size)),...(hex?{aspectRatio:'auto',height:pct(heightFraction(1.94)),clipPath:'polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)'}
   :road?{aspectRatio:'auto',height:pct(heightFraction(.3)),transform:`translate(-50%,-50%) rotate(${at.rotate}deg)`}:{borderRadius:'50%'}),...(slot?{touchAction:'none'}:{})};
  const mine=(e:PointerEvent<HTMLButtonElement>)=>!!drag.current&&drag.current.pointerId===e.pointerId;
  return <button key={'b'+s.ref} className={pieceClass(pin,'sb-piece is-tappable')} style={style} {...b} data-draggable={slot?'':undefined} onClick={()=>{if(dragged.current){dragged.current=false;return;}b.onClick();}}
   onPointerDown={slot?e=>{if(disabled||!e.isPrimary)return;drag.current={ref:pin,componentId:s.componentId,slot,x:e.clientX,y:e.clientY,on:false,pointerId:e.pointerId};e.currentTarget.setPointerCapture?.(e.pointerId);}:undefined}
   onPointerMove={slot?e=>{const d=drag.current;if(!d||!mine(e))return;if(pointers.current.size>1){cancelDrag();return;}if(!d.on&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;d.on=true;const pt=boardPoint(e.clientX,e.clientY);if(!pt)return;const f=toFraction(pt);
    setGhost({ref:s.ref,x:f.x,y:f.y,slot:d.slot,target:targetFor(s.ref,d.componentId,d.slot,e.clientX,e.clientY)});}:undefined}
   onPointerUp={slot?e=>{const d=drag.current;if(!d||!mine(e))return;drag.current=null;if(!d.on)return;dragged.current=true;setGhost(null);place(d.ref,d.slot,targetFor(s.ref,d.componentId,d.slot,e.clientX,e.clientY));}:undefined}
   onPointerCancel={slot?e=>{if(mine(e))cancelDrag();}:undefined}/>;
 };
 // 고른 표시·옮길 자리 표시(누를 수 없는 겹그림, 판 좌표 그대로). 옮길 수 있는 조각을 고르면 바로 흐린 빈 자리 점을 보인다.
 const marks=(()=>{if(!onBoard)return null;const V=STANDARD_VIEW,U=100,sel=selected?board!.placed.find(p=>p.ref===key(selected)):undefined,selAt=sel&&standardSpot(sel);
  const selSlot=sel&&onPlace?moveSlot?.(sel.componentId)??null:null;
  const gPin=ghost?pinByRef.get(ghost.ref):undefined;
  const activeDrag=!!movingInfo||!!(ghost&&gPin);
  const target=movingInfo??(ghost&&gPin?{ref:ghost.ref,componentId:info(gPin).componentId??'',slot:ghost.slot}:sel&&selSlot?{ref:sel.ref,componentId:sel.componentId,slot:selSlot}:null);
  const free=target?(()=>{const taken=takenFor(board!,target.ref,target.componentId,target.slot);return (target.slot==='hex'?CATAN_TOPOLOGY.hexes:target.slot==='vertex'?CATAN_TOPOLOGY.vertices:CATAN_TOPOLOGY.edges).filter(x=>!taken.has(x.id)&&(activeDrag||x.id!==sel?.id));})():[];
  return <svg className="sb-standard" viewBox={V.join(' ')} aria-hidden="true" style={{pointerEvents:'none',zIndex:2}}>
   {free.map(x=>{const on=ghost?.target===x.id,at=standardSpot({slot:target!.slot,id:x.id,componentId:target!.componentId})??x,baseR=target!.slot==='hex'?DROP_DOT_RADIUS.hex:DROP_DOT_RADIUS.other;
    return <circle key={x.id} data-drop-dot="" cx={at.x*U} cy={at.y*U} r={baseR*(on?1.6:1)} fill={on?'#2563eb':'#ffffff'} fillOpacity={on?.9:activeDrag?.65:.35} stroke="#2563eb" strokeOpacity={on?1:activeDrag?.75:.45} strokeWidth={activeDrag?4:3}/>;})}
   {sel&&selAt&&(sel.componentId==='terrain'?<polygon points={[0,1,2,3,4,5].map(i=>{const a=(-90+60*i)*Math.PI/180;return `${selAt.x*U+Math.cos(a)*90},${selAt.y*U+Math.sin(a)*90}`;}).join(' ')} fill="none" stroke="#2563eb" strokeWidth={10}/>
    :<circle cx={selAt.x*U} cy={selAt.y*U} r={(STANDARD_SIZE[sel.componentId]??.5)*U*.6} fill="none" stroke="#2563eb" strokeWidth={8}/>)}
   {ghost&&<circle cx={ghost.x*V[2]+V[0]} cy={ghost.y*V[3]+V[1]} r={30} fill="#2563eb" fillOpacity={.45}/>}
  </svg>;})();
 return <section className="sb-section sb-board" aria-label="보드">
  <div ref={viewport} className={'sb-viewport'+(zoom>BOARD_ZOOM.min?' is-zoomed':'')} style={{aspectRatio:`${ratio} / 1`}} data-board-viewport="" onPointerDownCapture={()=>{dragged.current=false;}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
   <div ref={surfaceRef} className="sb-surface" style={{width:zoom*100+'%',aspectRatio:`${ratio} / 1`}} data-view={view}>
    {view==='board'&&board?<><StandardBoardView board={board} items={pins} info={info} game={game} mapping={mapping} highlight={highlight}/>{spots.map(boardButton)}{marks}
     {movingInfo&&<button type="button" aria-label={`${pieceLabel?.(moving!)??'조각'} 옮길 자리`} style={{position:'absolute',inset:0,zIndex:3,margin:0,padding:0,border:0,background:'transparent',cursor:'crosshair',touchAction:'manipulation'}}
      onClick={e=>place(moving!,movingInfo.slot,targetFor(movingInfo.ref,movingInfo.componentId,movingInfo.slot,e.clientX,e.clientY))}/>}</>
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
    {board&&<button type="button" role="radio" aria-checked={view==='board'} className={view==='board'?'is-on':''} onClick={()=>switchMode('board')}>판</button>}
    {showArt&&<button type="button" role="radio" aria-checked={view==='art'} className={view==='art'?'is-on':''} onClick={()=>switchMode('art')}>그림</button>}
    <button type="button" role="radio" aria-checked={view==='photo'} className={view==='photo'?'is-on':''} onClick={()=>switchMode('photo')}>사진</button>
   </div>:<button type="button" className="sb-tool sb-original" onClick={()=>onPhoto(photo)}>원사진</button>}
   <div className="sb-zoom" role="group" aria-label="확대">
    <button type="button" className="sb-tool" aria-label="축소" disabled={zoom<=BOARD_ZOOM.min} onClick={()=>zoomTo(stepZoom(zoom,-1))}>−</button>
    <output className="sb-zoom-value" aria-label="배율">{Math.round(zoom*100)}%</output>
    <button type="button" className="sb-tool" aria-label="확대" disabled={zoom>=BOARD_ZOOM.max} onClick={()=>zoomTo(stepZoom(zoom,1))}>＋</button>
   </div>
  </div>
  {photos.length>1&&<div className="sb-pager" role="group" aria-label="사진 넘기기">
   <button type="button" className="sb-tool" aria-label="앞 사진" disabled={index===0} onClick={()=>{setPage(index-1);resetZoom();}}>‹</button>
   <span className="sb-page">사진 {index+1}/{photos.length}</span>
   <button type="button" className="sb-tool" aria-label="다음 사진" disabled={index>=photos.length-1} onClick={()=>{setPage(index+1);resetZoom();}}>›</button>
  </div>}
  {moving&&<div role="status" style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}><p className="sb-caption" style={{margin:0,flex:1}}>{!board?'판 보기를 만들지 못해 자리를 옮길 수 없어요.':!movingInfo?'이 조각은 판 위에서 옮길 수 없어요.':moveNote||`${pieceLabel?.(moving)??'조각'}: 옮길 빈 자리(파란 점)를 판에서 누르세요.`}</p>
   {onMoveCancel&&<button type="button" className="button text small-button" onClick={()=>{setMoveNote('');onMoveCancel();}}>취소</button>}</div>}
  {!moving&&moveNote&&<p className="sb-caption" role="status">{moveNote}</p>}
  {view==='board'&&unplaced>0&&<p className="sb-caption">판 자리를 찾지 못한 부품 {unplaced}개는 그림·사진에서 볼 수 있어요.</p>}
  {artState==='failed'&&<p className="sb-caption">부품 그림을 불러오지 못해 사진으로 보여 드려요.</p>}
 </section>;
}
