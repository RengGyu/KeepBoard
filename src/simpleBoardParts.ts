import type {GamePack,Session,Value} from '../shared/types';
import type {PinItem} from '../shared/pinLayer';
import type {PhotoMapPieceInfo} from '../shared/photoMapProjection';
import {artVariantLabel,type ArtMapping} from './artResolver';
import {physicalOnlyField} from '../shared/gameEssentials';
import {readoutColor} from './pieceReadoutArt';
import type {Hands} from './simpleHands';
/**
 * 간단 화면 2차(사용자 요청 2026-12-10): 판 그림·부품 목록·플레이어 정보에 쓰는 계산. 화면 코드와 떼어 두어 시험할 수 있게 한다.
 * 게임 이름을 모른다. 그림은 게임팩 그림 표(public/game-art/games/<id>/mapping.json)에서, 플레이어 항목은 게임팩 필드에서 찾는다.
 */
type Ref=Pick<PinItem,'assertionId'|'pieceId'>;

/** 부품 목록 한 칸: 같은 종류·같은 이름을 한 칸으로 합치고 개수(묶음 줄은 그 개수)를 센다. */
export interface PartTile {key:string;componentId:string|null;name:string;count:number;values:Record<string,unknown>;refs:Ref[]}
export function partTiles(items:readonly Ref[],info:(ref:Ref)=>PhotoMapPieceInfo,labelFor:(ref:Ref)=>string,kindLabel:(componentId:string|null)=>string):PartTile[]{
 const tiles=new Map<string,PartTile>(),order=new Map<string,number>();
 for(const item of items){
  const v=info(item),label=labelFor(item),kind=kindLabel(v.componentId),name=label==='?'||label===kind?kind:readoutColor(label)?`${kind} · ${label}`:label,key=(v.componentId??'')+'\u0000'+name;
  if(!order.has(v.componentId??''))order.set(v.componentId??'',order.size);
  const tile=tiles.get(key)??{key,componentId:v.componentId,name,count:0,values:v.values,refs:[]};tiles.set(key,tile);
  tile.count+=v.quantity&&v.quantity>0?v.quantity:1;tile.refs.push({assertionId:item.assertionId,pieceId:item.pieceId});
 }
 // 종류는 처음 나온 순서대로, 같은 종류 안에서는 많은 것부터.
 return [...tiles.values()].sort((a,b)=>order.get(a.componentId??'')!-order.get(b.componentId??'')!||b.count-a.count);
}

/** 부품 목록 묶음(플레이어 말 색별, 숫자 토큰 2..12, 기타, 접히는 정적 판 타일). */
export interface PartGroup {key:string;label:string;count:number;tiles:PartTile[];color?:string;collapsible?:boolean}
const TI4_POOL_ORDER:Record<string,number>={tactic:0,fleet:1,strategy:2};
const STATIC_TILE_KINDS=new Set(['terrain','harbor','systems']);
const NON_PLAYER_COLOR_KINDS=new Set(['robber','trade','cards']);
function tileColourInfo(tile:PartTile){
 if(tile.componentId&&NON_PLAYER_COLOR_KINDS.has(tile.componentId))return null;
 for(const [id,raw] of Object.entries(tile.values)){
  if(!/colou?r|owner/i.test(id)||typeof raw!=='string')continue;
  const found=readoutColor(raw)??readoutColor(raw.trim().split(/\s+/)[0]);
  if(found)return found;
 }
 return null;
}
function poolRank(values:Record<string,unknown>){
 const p=typeof values.pool==='string'?values.pool.trim().toLowerCase():'';
 return TI4_POOL_ORDER[p]??99;
}
/** 고유 시스템 타일(개수 1)은 부품 목록에서 "×1"을 생략한다. */
export function isUniqueSystemTile(tile:Pick<PartTile,'componentId'|'count'>):boolean{
 return tile.componentId==='systems'&&tile.count===1;
}
/** 부품 목록을 종류·색별로 묶고 정렬한다: 플레이어 말(색별) → 숫자 토큰(2..12) → 기타 → 정적 판 타일(지형·성계, 기본 접힘). */
export function partGroups(tiles:readonly PartTile[],playerColours:readonly string[]=[]):PartGroup[]{
 const byColor=new Map<string,{label:string;color:string;tiles:PartTile[]}>();
 const numbers:PartTile[]=[],other:PartTile[]=[],terrains:PartTile[]=[],systems:PartTile[]=[];
 for(const t of tiles){
  if(t.componentId==='systems'){systems.push(t);continue;}
  if(t.componentId==='terrain'||t.componentId==='harbor'){terrains.push(t);continue;}
  if(t.componentId==='number-token'){numbers.push(t);continue;}
  const c=tileColourInfo(t);
  if(c&&!STATIC_TILE_KINDS.has(t.componentId??'')){
   const g=byColor.get(c.name)??{label:c.label,color:c.color,tiles:[]};
   g.tiles.push(t);byColor.set(c.name,g);continue;
  }
  other.push(t);
 }
 const seatOrder=playerColours.map(c=>readoutColor(c)?.name??c.trim().toLowerCase());
 const colorGroups=[...byColor.entries()].sort(([a],[b])=>{
  const ia=seatOrder.indexOf(a),ib=seatOrder.indexOf(b);
  if(ia>=0&&ib>=0)return ia-ib;if(ia>=0)return -1;if(ib>=0)return 1;return 0;
 }).map(([name,g])=>{
  const kindOrder=new Map<string,number>();
  for(const t of g.tiles)if(!kindOrder.has(t.componentId??''))kindOrder.set(t.componentId??'',kindOrder.size);
  const sorted=[...g.tiles].sort((a,b)=>{
   const ka=kindOrder.get(a.componentId??'')!,kb=kindOrder.get(b.componentId??'')!;
   if(ka!==kb)return ka-kb;
   if(a.componentId==='command'&&b.componentId==='command')return poolRank(a.values)-poolRank(b.values)||b.count-a.count;
   return b.count-a.count;
  });
  return {key:'color:'+name,label:g.label,color:g.color,count:sorted.reduce((n,t)=>n+t.count,0),tiles:sorted};
 });
 const out:PartGroup[]=[...colorGroups];
 if(numbers.length){
  const sorted=[...numbers].sort((a,b)=>(artNumberFor(a.values)??999)-(artNumberFor(b.values)??999)||a.name.localeCompare(b.name));
  out.push({key:'numbers',label:'숫자 토큰',count:sorted.reduce((n,t)=>n+t.count,0),tiles:sorted});
 }
 if(other.length)out.push({key:'other',label:'기타',count:other.reduce((n,t)=>n+t.count,0),tiles:other});
 if(terrains.length){
  const hasTerrain=terrains.some(t=>t.componentId==='terrain'),hasHarbor=terrains.some(t=>t.componentId==='harbor');
  out.push({key:'static:terrain',label:hasTerrain&&hasHarbor?'지형 · 항구':hasHarbor?'항구':'지형',count:terrains.reduce((n,t)=>n+t.count,0),tiles:terrains,collapsible:true});
 }
 if(systems.length)out.push({key:'static:systems',label:'성계',count:systems.reduce((n,t)=>n+t.count,0),tiles:systems,collapsible:true});
 return out;
}

const norm=(v:string)=>v.trim().toLowerCase();
/**
 * 읽은 값에 맞는 그림 변형을 고른다. 값이 변형 이름과 같거나 낱말 하나가 같으면 그것, 아니면 기본형(또는 첫 대표형).
 * 대표형은 "이 종류의 그림"이라는 뜻이고 읽은 값을 꾸며 내지 않는다. 종류가 그림 표에 없으면 undefined.
 */
export function artVariantFor(mapping:ArtMapping,componentId:string|null,values:Record<string,unknown>):string|undefined{
 const component=componentId?mapping.components.find(c=>c.component_id===componentId):undefined;if(!component)return;
 const usable=component.variants.filter(v=>!v.unresolved);if(!usable.length)return;
 const read=Object.values(values).filter((v):v is string=>typeof v==='string'&&!!v.trim()).map(norm);
 const names=(v:typeof usable[number])=>[v.name,v.label,v.adapter?.props.variant].filter((n):n is string=>typeof n==='string').map(norm);
 const exact=usable.find(v=>names(v).some(n=>read.includes(n)));if(exact)return exact.name;
 const words=new Set(read.flatMap(r=>r.split(/[^a-z0-9가-힣]+/).filter(w=>w.length>=3)));
 const word=usable.find(v=>names(v).some(n=>words.has(n)));if(word)return word.name;
 return (usable.find(v=>v.name==='default')??usable[0]).name;
}
/** 부품 칸 이름: 이름이 읽은 영어 값 그대로이고 그 값이 그림 변형 이름과 같으면 그림 표의 우리말 이름(예: forest → 숲). 아니면 그대로. */
export function partName(mapping:ArtMapping|undefined,tile:Pick<PartTile,'componentId'|'name'>){
 if(!mapping||!/^[a-z][a-z -]*$/i.test(tile.name))return tile.name;
 const component=mapping.components.find(c=>c.component_id===tile.componentId),at=component?.variants.findIndex(v=>!v.unresolved&&[v.name,v.adapter?.props.variant].some(n=>typeof n==='string'&&norm(n)===norm(tile.name)))??-1;
 return at>=0?artVariantLabel(component!.variants[at],at):tile.name;
}
/** 그림에 쓸 숫자(숫자 토큰 등): 읽은 값 중 1~99 정수 글자가 하나 있으면 그것. */
export function artNumberFor(values:Record<string,unknown>):number|undefined{
 for(const v of Object.values(values)){const n=typeof v==='number'?v:typeof v==='string'&&/^\d{1,2}$/.test(v.trim())?Number(v):NaN;if(Number.isInteger(n)&&n>0)return n;}
}
/** 읽은 색 값(예: "blue", "blue metallic")을 그림 색으로. 모르면 undefined(그림 표의 기본색을 쓴다). */
export function artColorFor(values:Record<string,unknown>):string|undefined{
 for(const [id,raw] of Object.entries(values)){
  if(!/colou?r|owner/i.test(id)||typeof raw!=='string')continue;
  const found=readoutColor(raw)??readoutColor(raw.trim().split(/\s+/)[0]);if(found)return found.color;
 }
}

/** 플레이어별 정보 한 항목. field가 있으면 게임팩 필드(answers로 저장), 없으면 공용 "승점"(보드 메모의 tally 칸에 저장). */
export interface TallyItem {key:string;label:string;field?:string}
export const TALLY_NOTE_KEY='simple-board.tally';
const SCORE=/score|prestige|victory|승점|점수|명성/i;
/** 게임팩 필드 이름을 칸 머리글로 줄인다. 뜻은 바꾸지 않고 "내", "확인한" 같은 앞말과 "수"·"총수" 같은 끝말만 뗀다. */
export function shortTallyLabel(label:string){
 const s=label.replace(/^(내가 공개 사용한|내가 사용한|내|확인한|확인|현재|보유|남은)\s+/,'').replace(/\s+(총수|수)$/,'').replace(/^최장 연속 도로 길이$/,'최장 도로').replace(/^미사용 개발 카드$/,'개발 카드');
 return s.trim()||label;
}
/** 게임팩의 공개 플레이어 숫자 필드(이번 턴에만 쓰는 것·비밀 제외). 점수 항목이 없으면 맨 앞에 "승점"을 둔다. 최대 4개. */
export function tallyItems(pack:GamePack,limit=4):TallyItem[]{
 const fields=pack.fields.filter(f=>f.scope==='player'&&f.type==='number'&&(f.visibility??'public')==='public'&&f.lifetime!=='turn'&&!physicalOnlyField(pack,f.key));
 const score=fields.filter(f=>SCORE.test(f.key)||SCORE.test(f.label)),rest=fields.filter(f=>!score.includes(f));
 const items:TallyItem[]=[...(score.length?[]:[{key:'vp',label:'승점'}]),...[...score,...rest].map(f=>({key:f.key,label:shortTallyLabel(f.label),field:f.key}))];
 return items.slice(0,limit);
}
/** 보드 메모 tally 칸(JSON 글)을 읽는다. 깨졌으면 빈 값. */
export function tallyNotes(session:Pick<Session,'notes'>):Record<string,Record<string,number>>{
 try{const v=JSON.parse(session.notes?.[TALLY_NOTE_KEY]??'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}
}
/** 개인 패에 적힌 자원 카드 장수(개발 카드 제외). */
export function resourceHandCount(hands:Hands|undefined,playerId:string):number{
 return (hands?.[playerId]??[]).filter(e=>e.componentId==='resource-card').reduce((n,e)=>n+e.count,0);
}
/** 개인 패의 자원 카드 장수가 바뀌면 플레이어 정보의 자원 카드 총수(player.resources.total)도 함께 맞춘다. */
export function handsResourceSync(pack:GamePack,prev:Hands,next:Hands):{field:string;ownerId:string;value:Value}[]{
 if(!pack.fields.some(f=>f.key==='player.resources.total'))return [];
 const ids=new Set([...Object.keys(prev),...Object.keys(next)]),answers:{field:string;ownerId:string;value:Value}[]=[];
 for(const id of ids){
  const before=resourceHandCount(prev,id),after=resourceHandCount(next,id);
  if(before!==after)answers.push({field:'player.resources.total',ownerId:id,value:after});
 }
 return answers;
}
/** 한 칸의 지금 값. 모르면 null. 카탄 자원 카드 총수가 비어 있고 개인 패에 자원 카드가 적혀 있으면 그 장수를 보여 준다. */
export function tallyValue(session:Session,item:TallyItem,playerId:string,hands?:Hands):number|null{
 if(item.field){
  const a=session.assertions.filter(x=>x.field===item.field&&x.ownerId===playerId&&x.status==='accepted').at(-1);
  if(typeof a?.value==='number'&&Number.isFinite(a.value))return a.value;
  if(item.field==='player.resources.total'&&hands){const n=resourceHandCount(hands,playerId);if(n>0)return n;}
  return null;
 }
 const v=tallyNotes(session)[playerId]?.[item.key];return typeof v==='number'&&Number.isFinite(v)?v:null;
}
/** 한 칸을 바꾸는 저장 본문(api.update에 그대로 넘긴다). 0 아래로는 내려가지 않는다. 모르는 값에서 −는 0, ＋는 1. */
export function tallyUpdate(session:Session,item:TallyItem,playerId:string,step:number,hands?:Hands):{answers?:{field:string;ownerId:string;value:Value}[];notes?:Record<string,string>}{
 const old=tallyValue(session,item,playerId,hands),value=Math.max(0,old===null?(step>0?step:0):old+step);
 if(item.field)return {answers:[{field:item.field,ownerId:playerId,value}]};
 const all=tallyNotes(session);return {notes:{[TALLY_NOTE_KEY]:JSON.stringify({...all,[playerId]:{...all[playerId],[item.key]:value}})}};
}

/** 차례를 적는 게임팩 필드: currentPlayer(플레이어 id)가 있으면 그것, 없으면 공용 turn 글 필드(플레이어 이름을 적는다). 둘 다 없으면 undefined. */
export function turnField(pack:GamePack):{key:string;stores:'id'|'name'}|undefined{
 if(pack.fields.some(f=>f.key==='currentPlayer'))return {key:'currentPlayer',stores:'id'};
 if(pack.fields.some(f=>f.key==='turn'&&f.scope==='public'&&f.type==='text'))return {key:'turn',stores:'name'};
}
/** 지금 차례인 플레이어 id(모르면 ''). 이름으로 적힌 값은 이름이 같은 플레이어로 찾는다. */
export function turnPlayer(session:Session,field:{key:string;stores:'id'|'name'}):string{
 const v=session.assertions.filter(a=>a.field===field.key&&!a.ownerId&&a.status==='accepted').at(-1)?.value,text=typeof v==='string'?v.trim():'';
 return session.players.find(p=>p.id===text||field.stores==='name'&&!!text&&p.name===text)?.id??'';
}
/** 차례 저장 본문. 이름 필드에는 플레이어 이름을 적는다. */
export function turnUpdate(session:Session,field:{key:string;stores:'id'|'name'},playerId:string|null){
 const p=session.players.find(x=>x.id===playerId);return {answers:[{field:field.key,value:(p?field.stores==='id'?p.id:p.name||p.id:null) as Value}]};
}
