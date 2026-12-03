/**
 * 사진 맵: 손으로 그린 칸 자산 없이 사진에서 바로 맵을 만든다(18회차, docs/goal-eighteenth/PLAN-TI4.md).
 * - 선언(gamepacks/policies/photo-map.json)이 있는 영역은 타일 상자로 격자를 맞춰 반듯한 육각 맵을 만든다.
 * - 그 밖의 사진은 원사진 위 실제 위치 그대로 판넬로 보여 준다.
 * 위치는 모두 추정이며 저장된 원관측(조각 ID·값·원사진 상자)은 바꾸지 않는다. 표시 전용이다.
 */
import declarations from '../gamepacks/policies/photo-map.json';
import {fitHexLattice,locateInHexLattice,hexMapPosition,type HexLatticeFit} from './hexLatticeFit';
import type {ObservationBox} from './lightweightRecognition';

export interface PhotoMapItem {assertionId:string;pieceId:string;evidenceId:string;box:ObservationBox}
export interface PhotoMapPieceInfo {componentId:string|null;quantity:number|null;values:Record<string,unknown>}
export interface CatalogueTile {id:string;type:string;planets:string[];anomaly?:string[];wormhole?:string[];faction?:string}
export interface PhotoMapDeclaration {gameId:string;areaId:string;lattice:'hex';tileComponentId:string;occupantComponentIds:string[];standingComponentIds?:string[];/** 자리마다 색·종류별 한 줄(개수)로 읽는 구성물. 없으면 낱개로 읽는다. */groupedComponentIds?:string[];/** 옆 숫자 목록에 색별로 세는 구성물. */countColumns?:{componentId:string;label:string}[];origin:{tileId:string;label:string};catalogue:{assetPath:string;assetSHA:string;pointer:string;tiles:CatalogueTile[]}}
export interface HexMapTile {item:PhotoMapItem;q:number;r:number;x:number;y:number;tile:CatalogueTile|null}
export interface HexMapOccupant {item:PhotoMapItem;q:number;r:number;residual:number}
export interface HexMap {evidenceId:string;fit:HexLatticeFit;tiles:HexMapTile[];occupants:HexMapOccupant[];
 /** 같은 사진에서 읽었지만 타일 위에 놓이지 않은 것(카드·교역품, 은하 밖 유닛 등). 원사진 위치로 보여 준다. */
 offMap:PhotoMapItem[]}
export interface PhotoPanel {evidenceId:string;items:PhotoMapItem[]}
export interface PhotoMap {galaxy:HexMap|null;panels:PhotoPanel[]}

export const photoMapDeclarations=(declarations as {maps:PhotoMapDeclaration[]}).maps;
export const photoMapFor=(gameId:string)=>photoMapDeclarations.find(d=>d.gameId===gameId)??null;

const norm=(s:string)=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const text=(v:unknown):string=>Array.isArray(v)?v.map(text).join(' '):v==null?'':typeof v==='object'?Object.values(v as object).map(text).join(' '):String(v);

/** 읽은 타일 번호·이름·행성 글자를 인쇄된 타일 목록과 맞춘다. 하나로 정해지지 않으면 null. */
export function matchCatalogueTile(tiles:readonly CatalogueTile[],values:Record<string,unknown>):CatalogueTile|null{
 const label=text(values.tileLabel);
 for(const n of label.match(/\d+/g)??[]){const t=tiles.find(t=>t.id===String(Number(n)));if(t)return t;}
 const words=norm([values.printedName,values.planets,values.tileLabel].map(text).join(' '));
 if(!words)return null;
 const scored=tiles.filter(t=>t.planets.length).map(t=>({t,hit:t.planets.filter(p=>words.includes(norm(p))).length})).filter(x=>x.hit>0).sort((a,b)=>b.hit-a.hit);
 if(!scored.length||scored.length>1&&scored[0].hit===scored[1].hit)return null;
 return scored[0].t;
}
/** 맵에 쓰는 짧은 타일 이름: "18 Mecatol Rex", 행성이 없으면 "41 중력 균열"처럼 특수 지형. */
export function catalogueTileLabel(t:CatalogueTile){
 const special:Record<string,string>={'gravity-rift':'중력 균열',nebula:'성운',supernova:'초신성','asteroid-field':'소행성대',alpha:'알파 웜홀',beta:'베타 웜홀',delta:'델타 웜홀'};
 const tail=t.planets.length?t.planets.join('·'):[...(t.anomaly??[]),...(t.wormhole??[])].map(k=>special[k]??k).join('·')||'빈 우주';
 return t.id+' '+tail;
}

const centre=(b:ObservationBox)=>({x:b.x+b.width/2,y:b.y+b.height/2});
/** 서 있는 유닛은 사진에서 위로 솟아 보이므로 바닥(아래쪽)에 가까운 점으로 칸을 정한다. */
const footprint=(b:ObservationBox)=>({x:b.x+b.width/2,y:b.y+b.height*0.85});

/**
 * 사진 조각들을 은하 육각 맵과 사진 판넬로 나눈다.
 * aspect: 사진별 가로/세로 비(모르면 1). 상자는 0..1 정규화 좌표라 비율을 곱해 실제 모양으로 맞춘다.
 */
export function projectPhotoMap(declaration:PhotoMapDeclaration|null,items:readonly PhotoMapItem[],info:(item:PhotoMapItem)=>PhotoMapPieceInfo,aspect:(evidenceId:string)=>number=()=>1,maxResidual=0.6):PhotoMap{
 const byPhoto=new Map<string,PhotoMapItem[]>();
 for(const i of items){const list=byPhoto.get(i.evidenceId)??[];list.push(i);byPhoto.set(i.evidenceId,list);}
 let galaxy:HexMap|null=null;
 if(declaration){
  const candidates=[...byPhoto.entries()].map(([evidenceId,list])=>({evidenceId,list,tiles:list.filter(i=>info(i).componentId===declaration.tileComponentId)})).filter(c=>c.tiles.length>=3).sort((a,b)=>b.tiles.length-a.tiles.length);
  for(const c of candidates){
   const k=aspect(c.evidenceId)||1,scaled=(p:{x:number;y:number})=>({x:p.x*k,y:p.y});
   const matched=new Map(c.tiles.map(i=>[i,matchCatalogueTile(declaration.catalogue.tiles,info(i).values)]));
   const originItem=c.tiles.find(i=>matched.get(i)?.id===declaration.origin.tileId);
   const fit=fitHexLattice(c.tiles.map(i=>({id:i.pieceId+'\u0000'+i.assertionId,...scaled(centre(i.box))})),{originId:originItem?originItem.pieceId+'\u0000'+originItem.assertionId:null});
   if(!fit)continue;
   const cellOf=new Map(fit.cells.map(cell=>[cell.id,cell])),tiles:HexMapTile[]=[];
   for(const i of c.tiles){const cell=cellOf.get(i.pieceId+'\u0000'+i.assertionId);if(!cell)continue;const p=hexMapPosition(fit,cell.q,cell.r);tiles.push({item:i,q:cell.q,r:cell.r,x:p.x,y:p.y,tile:matched.get(i)??null});}
   const occupied=new Set(tiles.map(t=>t.q+','+t.r)),occupants:HexMapOccupant[]=[],offMap:PhotoMapItem[]=[];
   for(const i of c.list){
    if(tiles.some(t=>t.item===i))continue;
    const id=info(i).componentId;
    if(id&&declaration.occupantComponentIds.includes(id)){
     const at=locateInHexLattice(fit,scaled(declaration.standingComponentIds?.includes(id)?footprint(i.box):centre(i.box)));
     if(at&&at.residual<=maxResidual&&occupied.has(at.q+','+at.r)){occupants.push({item:i,q:at.q,r:at.r,residual:at.residual});continue;}
    }
    offMap.push(i);
   }
   galaxy={evidenceId:c.evidenceId,fit,tiles,occupants,offMap};break;
  }
 }
 const panels=[...byPhoto.entries()].filter(([evidenceId])=>evidenceId!==galaxy?.evidenceId).map(([evidenceId,list])=>({evidenceId,items:list}));
 return {galaxy,panels};
}

/** 칸 중심에서 이만큼(칸 간격 단위) 떨어지면 어느 칸인지 확실하지 않다고 보고 "?"를 붙인다. */
export const UNSURE_RESIDUAL=0.35;
/** 칸 하나에 놓인 것들을 "빨강 전함 2"처럼 같은 색·종류끼리 묶는다. */
export function groupOccupants(occupants:readonly HexMapOccupant[],info:(item:PhotoMapItem)=>PhotoMapPieceInfo){
 const groups=new Map<string,{key:string;q:number;r:number;color:string;kind:string;count:number;items:PhotoMapItem[];unsure:boolean}>();
 for(const o of occupants){
  const v=info(o.item),color=text(v.values.observedColor)||'?',kind=text(v.values.unitType)||(v.componentId==='command'?'명령 토큰':v.componentId??'?');
  const key=o.q+','+o.r+'|'+color+'|'+kind,g=groups.get(key)??{key,q:o.q,r:o.r,color,kind,count:0,items:[],unsure:false};
  g.count+=v.quantity&&v.quantity>0?v.quantity:1;g.items.push(o.item);if(o.residual>UNSURE_RESIDUAL||color==='?'||kind==='?')g.unsure=true;groups.set(key,g);
 }
 return [...groups.values()];
}
