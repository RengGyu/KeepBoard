import type {GamePack} from '../shared/types';
import {CATAN_TOPOLOGY,harborPoint,type Point} from '../shared/scene';
import type {StandardBoard,PlacedPiece} from '../shared/standardBoard';
import {kindCategory} from './simpleKinds';
/**
 * 정형 판 위 자리 옮기기(2026-12-18 사용자 요청: 종류는 그대로, 도둑·도로·마을·도시의 판 위 자리는 고칠 수 있어야 한다).
 * 자리는 shared/scene의 CATAN_TOPOLOGY(육각 19·꼭짓점 54·변 72) id로 적는다("hex:r3c3"). 사진 위치 그림(그림·사진 보기)은 바꾸지 않는다.
 * 옮길 수 있는 것은 게임팩이 판 위 자리 하나(육각·꼭짓점·변)를 선언한 '말'이다: 카탄 도둑=육각, 도로=변, 마을·도시=꼭짓점.
 * 지형·숫자 토큰·항구는 옮기지 않고 값(종류·숫자)을 고친다.
 */
export type MoveSlot='hex'|'vertex'|'edge';
export interface Place {slot:MoveSlot;id:string}
const SLOTS:readonly MoveSlot[]=['hex','vertex','edge'];
/** 자리 글 → 자리. 판에 없는 id면 null. */
export function parsePlace(text:string|null|undefined):Place|null{
 const m=/^(hex|vertex|edge):(.+)$/.exec(text??'');if(!m)return null;
 const slot=m[1] as MoveSlot;return CATAN_TOPOLOGY.byId[slot].has(m[2])?{slot,id:m[2]}:null;
}
export const placeText=(p:Place)=>p.slot+':'+p.id;
/** 이 종류를 판 위에서 옮길 수 있으면 그 자리 종류. 카탄 정형 판(catan-base)에서, 판 위 자리가 하나뿐인 '말'만. */
export function moveSlotOf(pack:Pick<GamePack,'runtime'|'placement'>|undefined,componentId:string|null|undefined):MoveSlot|null{
 if(!componentId||pack?.placement?.topology!=='catan-base'||kindCategory(pack,componentId)!=='piece')return null;
 const kind=pack.runtime?.components.find(c=>c.id===componentId)?.kind;
 const types=[...new Set(pack.placement.slots.filter(s=>s.kind===componentId||s.kind===kind).flatMap(s=>s.locationTypes).filter(t=>t!=='unplaced'))];
 return types.length===1&&(SLOTS as readonly string[]).includes(types[0])?types[0] as MoveSlot:null;
}
/** 같은 자리를 두 조각이 차지하지 않는다(shared/standardBoard와 같은 열쇠: 육각은 종류마다 하나, 꼭짓점·변은 하나). */
export const slotKey=(p:{slot:string;id:string;componentId:string})=>(p.slot==='hex'?p.componentId:p.slot)+':'+p.id;
export interface Move {ref:string;componentId:string;place:Place}
/**
 * 정형 판에 옮긴 자리를 덮는다. 옮긴 조각은 읽은 자리(또는 자리 못 찾음)에서 빠져 새 자리에 놓인다.
 * 새 자리에 다른 조각이 있었으면 그 조각은 자리 못 찾음으로 간다(빈 자리만 고르게 하므로 보통 없다). 자리 종류가 조각과 다르면 무시한다.
 */
export function applyPlaces(board:StandardBoard,moves:readonly Move[],slotOf:(componentId:string)=>MoveSlot|null):StandardBoard{
 const ok=moves.filter(m=>slotOf(m.componentId)===m.place.slot&&(board.placed.some(p=>p.ref===m.ref)||board.unplaced.includes(m.ref)));
 if(!ok.length)return board;
 const moved=new Set(ok.map(m=>m.ref));let placed:PlacedPiece[]=board.placed.filter(p=>!moved.has(p.ref));const unplaced=board.unplaced.filter(r=>!moved.has(r));
 for(const m of ok){const next:PlacedPiece={ref:m.ref,componentId:m.componentId,slot:m.place.slot,id:m.place.id,distance:0},clash=placed.find(p=>slotKey(p)===slotKey(next));
  if(clash){placed=placed.filter(p=>p!==clash);unplaced.push(clash.ref);}placed.push(next);}
 return {...board,placed,unplaced};
}
/** 판 좌표(칸 간격 단위)에서 자리의 점. */
export function placePoint(slot:PlacedPiece['slot'],id:string):Point|null{
 if(slot==='harbor')return harborPoint(id);
 return CATAN_TOPOLOGY.byId[slot].get(id)??null;
}
/**
 * 손가락이 닿은 판 좌표에서 가장 가까운 빈 자리(shared/scene snapToSlot과 같은 거리 한도). 없으면 null.
 * componentId를 주면 그 조각이 그려지는 점(standardSpot)에서 잰다(2026-12-18 고침: 도둑 자리 점은 육각 가운데가 아니라 오른쪽 위에 그려지는데 거리는 가운데에서 재던 것).
 */
const LIMIT:Record<MoveSlot,number>={hex:0.95,vertex:0.45,edge:0.45};
export function nearestFree(slot:MoveSlot,point:Point,taken:ReadonlySet<string>,componentId?:string):string|null{
 let best:{id:string;d:number}|null=null;
 for(const s of CATAN_TOPOLOGY.byId[slot].values()){if(taken.has(s.id))continue;const at=componentId?standardSpot({slot,id:s.id,componentId})??s:s,d=Math.hypot(at.x-point.x,at.y-point.y);if(d<=LIMIT[slot]&&(!best||d<best.d))best={id:s.id,d};}
 return best?.id??null;
}
/** 이 조각을 놓을 수 없는 자리(다른 조각이 이미 있는 자리). 자기 자리는 빼지 않는다(그 자리를 누르면 그대로다). */
export function takenFor(board:StandardBoard,ref:string,componentId:string,slot:MoveSlot):Set<string>{
 return new Set(board.placed.filter(p=>p.ref!==ref&&p.slot===slot&&slotKey(p)===slotKey({slot,id:p.id,componentId})).map(p=>p.id));
}
/**
 * 정형 판 그림(src/StandardBoardView.tsx)에서 한 조각이 그려지는 자리와 크기(칸 간격 단위). 그 파일의 at·SIZE와 같은 값이다(바꾸면 함께 바꾼다).
 * 간단 화면이 그 위에 누르는 단추·고른 표시·옮길 자리 표시를 겹쳐 그릴 때 쓴다.
 */
export const STANDARD_SIZE:Record<string,number>={terrain:2,'number-token':.64,robber:.7,road:.92,settlement:.54,city:.66,harbor:.8};
export const STANDARD_ORDER=['terrain','harbor','road','settlement','city','number-token','robber'];
export function standardSpot(p:Pick<PlacedPiece,'slot'|'id'|'componentId'>):{x:number;y:number;rotate:number}|null{
 const at=placePoint(p.slot,p.id);if(!at)return null;
 if(p.slot==='hex'&&p.componentId==='robber')return {x:at.x+.42,y:at.y-.3,rotate:0};
 return {x:at.x,y:at.y,rotate:p.slot==='edge'?CATAN_TOPOLOGY.byId.edge.get(p.id)!.angle:0};
}
/** 정형 판 보기 상자(StandardBoardView의 viewBox, 칸 간격 100 + 둘레 1.5칸). 판 좌표 ↔ 상자 안 비율(0~1). */
const U=100,PAD=150,{minX,minY,maxX,maxY}=CATAN_TOPOLOGY.bounds;
export const STANDARD_VIEW=[minX*U-PAD,minY*U-PAD,(maxX-minX)*U+PAD*2,(maxY-minY)*U+PAD*2] as const;
export const toFraction=(p:Point)=>({x:(p.x*U-STANDARD_VIEW[0])/STANDARD_VIEW[2],y:(p.y*U-STANDARD_VIEW[1])/STANDARD_VIEW[3]});
export const fromFraction=(fx:number,fy:number):Point=>({x:(STANDARD_VIEW[0]+fx*STANDARD_VIEW[2])/U,y:(STANDARD_VIEW[1]+fy*STANDARD_VIEW[3])/U});
/** 판 좌표 길이(칸 간격 단위) → 상자 폭·높이에 대한 비율. */
export const widthFraction=(units:number)=>units*U/STANDARD_VIEW[2],heightFraction=(units:number)=>units*U/STANDARD_VIEW[3];
