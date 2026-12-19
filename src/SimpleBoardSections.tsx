import {Fragment,useEffect,useMemo,useRef,useState} from 'react';
import {artGameId} from './artResolver';
import {loadArtMapping} from './artLoader';
import type {Player,SessionView} from '../shared/types';
import type {ArtMapping} from './artResolver';
import {observedColorCSS} from '../shared/playerColors';
import {GameComponentArt} from './GameComponentArt';
import {turnField,turnPlayer,artNumberFor,artColorFor,artVariantFor,partName,partTiles,partSections,isUniqueSystemTile,tallyItems,tallyValue,type PartTile,type PartCell,type PartSection,type ColourRow,type TallyItem} from './simpleBoardParts';
import {SimpleBoardView} from './SimpleBoardView';
import type {PhotoDefinition} from '../shared/lightweightRecognition';
import {colourName} from '../shared/colourWords';
import {colourLabel} from '../shared/valueLabels';
import {readoutColor} from './pieceReadoutArt';
import {addOne,removeOne,setValue,setPieceValue,setKind,setPlace,splitOff,pickedUnknown,type SimpleFixes,type FixValue} from './simpleFixes';
/** 고친 내용 하나: 새 값, 또는 지금 화면 값(저장 줄의 shown)에서 새 값을 만드는 함수(2026-12-18: 빠른 연속 고침이 앞 렌더 값을 덮지 않게). */
export type FixUpdate=SimpleFixes|((current:SimpleFixes)=>SimpleFixes);
import {moveSlotOf,parsePlace,placeText} from './boardPlaces';
import {linkedTargets,linkedValues,linkedSuffix} from './linkedValues';
import {subtypeOptions,matchSubtype} from './subtypeOptions';
import {valueLabel} from '../shared/valueLabels';
import {isLowConfidence,suggestedValues,type PiecePredictions} from './piecePredictions';
import {handKinds,handTotal,stepHand,type Hands,type HandKind,type HandValue} from './simpleHands';
import {simpleChecks,type SimpleCheck} from './simpleChecks';
import {boardLayer,byGroup,compatibleKinds,kindCategory,subtypeChoices} from './simpleKinds';
import {simpleRead} from './simpleBoard';
import './simple-board.css';
/**
 * 간단 화면 2차의 보드 아래 구역들: 차례(말 모양), 플레이어 정보(작은 칸 격자), 부품(그림 + 이름 + 개수).
 * 색은 데이터(플레이어 색, 부품 그림)에만 쓰고 틀은 무채색이다. 어느 구역도 안쪽 스크롤을 만들지 않는다(줄이 넘치면 다음 줄로).
 */

/** 게임팩 그림 표(public/game-art/games/<id>/mapping.json)를 한 번 불러온다. 불러오는 중·실패를 따로 알린다. */
export function useArtMapping(gameId:string|undefined){
 const id=artGameId(gameId),[state,setState]=useState<{id?:string;mapping?:ArtMapping;state:'loading'|'ready'|'failed'}>({state:'loading'});
 useEffect(()=>{let alive=true;if(!id){setState({state:'failed'});return;}setState({id,state:'loading'});loadArtMapping(id).then(mapping=>{if(alive)setState({id,mapping,state:'ready'});},()=>{if(alive)setState({id,state:'failed'});});return()=>{alive=false;};},[id]);
 return state.id===id?state:{state:'loading' as const,mapping:undefined};
}

const hexOf=(color:string)=>{const c=observedColorCSS(color)??color;return /^#[0-9a-f]{6}$/i.test(c)?c:undefined;};
/** 말 위 숫자 색: 밝은 말에는 검정, 어두운 말에는 흰색. */
export function pawnInk(color:string){const hex=hexOf(color);if(!hex)return '#111827';const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);return 0.2126*r+0.7152*g+0.0722*b>0.6?'#111827':'#ffffff';}
/** 보드게임 말 모양. 안에 숫자(또는 "?")가 들어간다. 모르는 말은 회색이다. */
export function Pawn({color,text,size=40}:{color?:string;text:string;size?:number}){
 const fill=color?observedColorCSS(color)??color:'#d1d5db',ink=color?pawnInk(color):'#4b5563';
 return <svg className="sb-pawn" width={size} height={size*1.15} viewBox="0 0 40 46" aria-hidden="true">
  <circle cx="20" cy="10" r="8.5" fill={fill} stroke="#111827" strokeOpacity=".35"/>
  <path d="M7 43c0-9 4-17 9-20h8c5 3 9 11 9 20z" fill={fill} stroke="#111827" strokeOpacity=".35"/>
  <text x="20" y="38" textAnchor="middle" fontSize="13" fontWeight="700" fill={ink} style={{fontVariantNumeric:'tabular-nums'}}>{text}</text>
 </svg>;
}

/** 모르는 값: 흐린 "?"(0과 구분된다). 화면 읽기에는 "모름". */
export const Unknown=()=><span className="sb-unk" aria-label="모름">?</span>;
/** 표 머리 작은 그림(방향 A): 승점·자원 카드·기사·최장 도로·패. 맞는 것이 없으면 이름만. */
const GLYPHS:Record<string,import('react').ReactNode>={
 star:<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" fill="#f2b705" stroke="#b7860b" strokeWidth="1"/>,
 cards:<><rect x="3" y="5" width="11" height="15" rx="2" fill="#fff" stroke="#4b5563" strokeWidth="1.6" transform="rotate(-10 8 12)"/><rect x="9" y="4" width="11" height="15" rx="2" fill="#f3f4f6" stroke="#4b5563" strokeWidth="1.6"/></>,
 knight:<><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="#f3f4f6" stroke="#4b5563" strokeWidth="1.6"/><path d="M9 8l6 7M15 8l-6 7" stroke="#4b5563" strokeWidth="1.6"/></>,
 road:<><path d="M8 21L11 3M16 21L13 3" stroke="#4b5563" strokeWidth="1.8" fill="none"/><path d="M12 6v2M12 11v2M12 16v2" stroke="#f2b705" strokeWidth="1.8"/></>,
 hand:<><rect x="4" y="6" width="9" height="13" rx="1.6" fill="#fff" stroke="#4b5563" strokeWidth="1.6" transform="rotate(-14 8 12)"/><rect x="11" y="5" width="9" height="13" rx="1.6" fill="#fff" stroke="#4b5563" strokeWidth="1.6" transform="rotate(10 15 11)"/></>,
};
export function tallyIcon(item:Pick<TallyItem,'key'|'label'|'field'>):string|undefined{
 const t=`${item.field??item.key} ${item.label}`;
 return /^vp\b|score|prestige|victory|승점|점수|명성/i.test(t)?'star':/resources?\.total|자원 카드/i.test(t)?'cards':/knight|기사/i.test(t)?'knight':/road|도로/i.test(t)?'road':item.key===HAND_COLUMN?'hand':undefined;
}
const Glyph=({name}:{name?:string})=>name&&GLYPHS[name]?<svg className="sb-glyph" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">{GLYPHS[name]}</svg>:null;
const HAND_COLUMN='__hand';
/**
 * 플레이어 표(방향 A, 사용자 결정 2026-12-19): 차례·플레이어 정보·개인 패를 표 하나로 합친다.
 * 차례는 행 강조와 "차례" 꼬리표로 보이고 이름을 누르면 바꾼다. 칸을 누르면 아래 −/＋로 1씩 바꿔 바로 저장한다(예전 흐름 그대로).
 * 자원 카드는 사람마다 값이 하나다: 팩에 자원 카드 총수(player.resources.total)가 있으면 그 칸이 개인 패의 자원 카드 장수와 맞춰지고(handsResourceSync),
 * 그 칸 아래에서 개인 패를 연다. 자원 카드 총수가 없는 팩(루미큐브 등)만 "패" 칸이 따로 있다. 모르는 값은 흐린 "?"다.
 */
export function PlayerTable({view,disabled,onStep,hands,handKinds:kinds=[],kindLabel=id=>id,onHands,turn}:{view:SessionView;disabled:boolean;onStep:(item:TallyItem,playerId:string,step:number)=>void;
 hands?:Hands;handKinds?:readonly HandKind[];kindLabel?:(id:string)=>string;onHands?:(next:Hands)=>void;turn?:{current:string;onChange:(id:string|null)=>void}}){
 const {session,pack}=view,items=tallyItems(pack),[picked,setPicked]=useState<{item:string;player:string}|null>(null),[handOpen,setHandOpen]=useState<string|null>(null);
 const handsOn=!!(hands&&onHands&&kinds.length),resourceItem=items.find(i=>i.field==='player.resources.total'),handColumn=handsOn&&!resourceItem;
 const players=session.players;
 if(!players.length||!items.length&&!turn&&!handColumn)return null;
 const columns=[...items.map(i=>({key:i.key,label:i.label,icon:tallyIcon(i)})),...(handColumn?[{key:HAND_COLUMN,label:'패',icon:'hand'}]:[])];
 const nameOf=(p:Player,i:number)=>p.name||i+1+'번',now=turn?players.findIndex(p=>p.id===turn.current):-1;
 const item=items.find(i=>i.key===picked?.item),playerIndex=picked?players.findIndex(p=>p.id===picked.player):-1,player=playerIndex>=0?players[playerIndex]:undefined;
 const value=item&&player?tallyValue(session,item,player.id,hands):null,handPlayer=handsOn?players.find(p=>p.id===handOpen):undefined;
 const pick=(key:string,id:string)=>{const on=picked?.item===key&&picked.player===id;setPicked(on?null:{item:key,player:id});if(key===HAND_COLUMN)setHandOpen(on?null:id);else if(handOpen&&handOpen!==id)setHandOpen(null);};
 return <section className="sb-section sb-players" aria-label="플레이어">
  <h2>플레이어{turn&&<span className="sb-sub"> · 차례 {now>=0?nameOf(players[now],now):<Unknown/>}</span>}</h2>
  <table className="sb-ptable" style={{['--sb-cols' as string]:columns.length}}>
   <thead><tr><th scope="col">플레이어</th>{columns.map(c=><th scope="col" key={c.key}><Glyph name={c.icon}/><span>{c.label}</span></th>)}</tr></thead>
   <tbody role={turn?'radiogroup':undefined} aria-label={turn?'누구 차례':undefined}>{players.map((p,row)=>{const name=nameOf(p,row),isNow=row===now;
    return <tr key={p.id} className={isNow?'is-now':undefined}>
     <th scope="row">{turn?<button type="button" role="radio" aria-checked={isNow} aria-label={`${row+1}번 ${name} 차례`} className="sb-who" disabled={disabled} onClick={()=>{if(!isNow)turn.onChange(p.id);}}>
       <Pawn color={p.color} text={String(row+1)} size={22}/><span className="sb-who-name">{name}</span>{isNow&&<span className="sb-turn-tag">차례</span>}</button>
      :<span className="sb-who"><Pawn color={p.color} text={String(row+1)} size={22}/><span className="sb-who-name">{name}</span></span>}</th>
     {columns.map(c=>{const on=picked?.item===c.key&&picked.player===p.id;
      const v=c.key===HAND_COLUMN?((hands?.[p.id]?.length?handTotal(hands,p.id):null)):tallyValue(session,items.find(i=>i.key===c.key)!,p.id,hands);
      return <td key={c.key}><button type="button" className={'sb-cell'+(on?' is-picked':'')+(v===null?' is-unknown':'')} aria-pressed={on} aria-label={`${name} ${c.label} ${v??'모름'}${c.key===HAND_COLUMN&&v!==null?'장':''}`} onClick={()=>pick(c.key,p.id)}>
       {v===null?<Unknown/>:c.key===HAND_COLUMN?<>{v}<small>장</small></>:v}</button></td>;})}
    </tr>;})}</tbody>
  </table>
  {item&&player?<div className="sb-stepper" role="group" aria-label={`${nameOf(player,playerIndex)} ${item.label}`}>
   <span className="sb-stepper-label"><Pawn color={player.color} text={String(playerIndex+1)} size={20}/><span className="sb-stepper-text">{nameOf(player,playerIndex)} · {item.label}</span></span>
   <button type="button" className="sb-step" aria-label="1 줄이기" disabled={disabled||value===0} onClick={()=>onStep(item,player.id,-1)}>−</button>
   <output className={'sb-step-value'+(value===null?' is-unknown':'')}>{value??<Unknown/>}</output>
   <button type="button" className="sb-step" aria-label="1 늘리기" disabled={disabled} onClick={()=>onStep(item,player.id,1)}>＋</button>
  </div>:null}
  {item&&player&&item===resourceItem&&handsOn&&<button type="button" className="button text small-button sb-hand-open" aria-expanded={handOpen===player.id} onClick={()=>setHandOpen(handOpen===player.id?null:player.id)}>{handOpen===player.id?'개인 패 접기':'개인 패 적기'}</button>}
  {handPlayer&&hands&&onHands&&<HandPanel key={handPlayer.id} player={handPlayer} kinds={kinds} entries={hands[handPlayer.id]??[]} kindLabel={kindLabel} disabled={disabled} onEntries={next=>onHands({...hands,[handPlayer.id]:next})} onClose={()=>{setHandOpen(null);if(picked?.item===HAND_COLUMN)setPicked(null);}}/>}
  <p className="sb-caption">{turn?'이름을 누르면 차례, ':''}칸을 누르면 값을 바꿔요. <Unknown/> = 아직 모름</p>
 </section>;
}

/** 규칙 개수 대비 표시: 맞으면 "✓ n/m", 어긋나면 "n/m", 규칙이 없으면 "n개". */
function CountBadge({count,expected}:{count:number;expected?:number}){
 if(expected===undefined)return <span className="sb-count">{count}개</span>;
 return count===expected?<span className="sb-ok" aria-label={`규칙 개수 ${expected}개와 맞음`}>✓ {count}/{expected}</span>:<span className="sb-bad" aria-label={`읽은 ${count}개, 규칙 ${expected}개`}>{count}/{expected}</span>;
}
const WARN=<svg className="sb-warn-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z" fill="#d97706"/><path d="M12 10v5M12 17.5v.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"/></svg>;
/**
 * 부품(방향 A, 사용자 결정 2026-12-19): 종류별 묶음. 카탄은 지형 칩, 숫자 토큰 한 판, 색 × 말 표. TI4는 시스템 타일 이름 칩, 색별 유닛, 지휘 토큰 표, 기타.
 * 묶음마다 게임팩 개수 규칙 대비 "✓ n/m"(규칙이 있을 때만). 칸을 누르면 예전과 같은 고치기 칸이 그 묶음 바로 아래에 열린다.
 * 경고(개수 규칙)는 해당 색 행에 ⚠로 붙고, 플레이어에 연결되지 않은 색에는 안내가 붙는다.
 */
export function PartsGrid({tiles,game,mapping,state,picked,onPick,fixer,adder,scrollBlock='nearest',playerColours,packId=game,kindLabel=id=>id??'',checks=[],players=[]}:{tiles:readonly PartTile[];game:string;mapping?:ArtMapping;state:'loading'|'ready'|'failed';picked?:string;onPick:(key:string|null)=>void;
 /** 고른 칸 아래에 붙는 고치기 칸. */fixer?:(tile:PartTile,name:string)=>import('react').ReactNode;/** 목록 끝의 부품 추가. */adder?:import('react').ReactNode;/** 고치기 칸이 열릴 때 스크롤 위치. */scrollBlock?:'nearest'|'center';/** 플레이어 색 순서(색별 묶음 정렬). */playerColours?:readonly string[];
 /** 개수 규칙의 게임팩 id. */packId?:string;kindLabel?:(id:string|null)=>string;/** 색 행에 붙일 경고. */checks?:readonly SimpleCheck[];/** 색 → 플레이어 이름. */players?:readonly Player[]}){
 const fixerRef=useRef<HTMLDivElement>(null);
 const pickedTile=picked?tiles.find(x=>x.key===picked):undefined;
 const hasFixer=!!(pickedTile&&fixer);
 useEffect(()=>{if(hasFixer)fixerRef.current?.scrollIntoView?.({block:scrollBlock,behavior:'smooth'});},[picked,hasFixer]);
 if(!tiles.length&&!adder)return null;
 const total=tiles.reduce((n,t)=>n+t.count,0);
 const sections=partSections(tiles,{packId,kindLabel,playerColours,valueName:(componentId,value)=>partName(mapping,{componentId,name:value})});
 const art=(componentId:string|null,values:Record<string,unknown>,size:number,label='')=>{const variant=mapping&&componentId?artVariantFor(mapping,componentId,values):undefined;
  return variant&&componentId?<GameComponentArt game={game} mapping={mapping} componentId={componentId} kind={componentId} variant={variant} color={artColorFor(values)} number={artNumberFor(values)} size={size} label={label}/>:state==='loading'&&mapping===undefined?<span className="sb-art-wait" aria-hidden="true"/>:null;};
 const valuesOf=(c:PartCell,componentId:string|null):Record<string,unknown>=>c.tile?.values??(c.value!==undefined&&componentId?{[componentId==='number-token'?'number':'variant']:c.value}:{});
 const fixerFor=(keys:readonly string[])=>pickedTile&&fixer&&keys.includes(pickedTile.key)?<div ref={fixerRef} className="sb-group-fixer">{fixer(pickedTile,partName(mapping,pickedTile))}</div>:null;
 const button=(c:PartCell,className:string,body:import('react').ReactNode,label:string)=>c.tile?<button type="button" key={c.key} className={className+(picked===c.tile.key?' is-picked':'')+(c.bad?' is-bad':'')} aria-pressed={picked===c.tile.key} aria-label={label} onClick={()=>onPick(picked===c.tile!.key?null:c.tile!.key)}>{body}</button>
  :<span key={c.key} className={className+' is-zero'+(c.bad?' is-bad':'')} aria-label={label}>{body}</span>;
 const colourWarn=new Set<string>(),ownerOf=(name:string)=>players.find(p=>{const f=colourFamily(p.color);return !!f&&(readoutColor(f)?.name??f)===name;});
 const warnsFor=(name:string)=>{if(colourWarn.has(name))return [];colourWarn.add(name);return checks.filter(c=>c.check.colour&&(readoutColor(c.check.colour)?.name??c.check.colour)===name);};
 const colourCell=(row:ColourRow,warns:readonly SimpleCheck[])=>{const owner=ownerOf(row.name);
  return <th scope="row" className="sb-colour"><span className="sb-colour-name"><span className="sb-swatch" style={{background:row.color}} aria-hidden="true"/>{row.label}{warns.length>0&&WARN}</span><small>{owner?owner.name:'주인 없음'}</small></th>;};
 const notes=(row:ColourRow,warns:readonly SimpleCheck[],span:number)=>{const owner=ownerOf(row.name);if(owner&&!warns.length)return null;
  return <tr className="sb-row-note"><td colSpan={span}>{!owner&&<p>플레이어에 연결하거나 색을 고쳐 주세요</p>}{warns.map((w,i)=><p key={i} className="is-warn">{WARN}{w.text}</p>)}</td></tr>;};
 const allKeys=(cells:readonly PartCell[])=>cells.flatMap(c=>c.tile?[c.tile.key]:[]);
 const keysOf=(sec:PartSection)=>'cells' in sec?allKeys(sec.cells):sec.type==='table'?sec.rows.flatMap(r=>allKeys(Object.values(r.cells))):sec.rows.flatMap(r=>allKeys(r.list));
 const body=sections.map(sec=>{
  const head=(badge:import('react').ReactNode)=><h3 className="sb-group-title"><span>{sec.label}</span>{badge}</h3>;
  let inner:import('react').ReactNode;
  if(sec.type==='chips'||sec.type==='list')inner=<>{head(<CountBadge count={sec.count} expected={sec.expected}/>)}
   <div className="sb-chips3">{sec.cells.map(c=>{const name=c.tile?partName(mapping,c.tile):c.name,id=c.tile?.componentId??(sec.type==='chips'?sec.componentId:null);
    return button(c,'sb-part',<><span className="sb-part-art">{art(id,valuesOf(c,id),40)}</span><span className="sb-part-text"><span className="sb-part-name">{name}</span><span className="sb-part-count">{c.count}</span></span></>,`${name} ${c.count}개${c.expected!==undefined&&c.bad?` · 규칙 ${c.expected}개`:''}`);})}</div></>;
  else if(sec.type==='tokens')inner=<>{head(<CountBadge count={sec.count} expected={sec.expected}/>)}
   <div className="sb-tokens">{sec.cells.map(c=>{const n=c.value??(c.tile?artNumberFor(c.tile.values):undefined),name=c.tile?partName(mapping,c.tile):`${sec.label} · ${c.name}`;
    return button(c,'sb-token',<><span className="sb-token-art">{n!==undefined?art(sec.componentId,valuesOf(c,sec.componentId),44):<span className="sb-unk">?</span>}</span><span className="sb-token-count">{c.count}개</span></>,`${name} ${c.count}개`);})}</div></>;
  else if(sec.type==='names')inner=<details className="sb-fold" open={!!picked&&allKeys(sec.cells).includes(picked)||undefined}><summary>{head(<CountBadge count={sec.count} expected={sec.expected}/>)}</summary>
   <div className="sb-names">{sec.cells.map(c=>{const name=partName(mapping,c.tile!);return button(c,'sb-name-chip',<>{name}{!isUniqueSystemTile(c.tile!)&&<b>×{c.count}</b>}</>,`${name} ${c.count}개`);})}</div></details>;
  else if(sec.type==='table'){const span=sec.columns.length+1;
   inner=<>{head(<span className="sb-count">{sec.count}개</span>)}
    <table className="sb-ctable"><thead><tr><th scope="col">색 · 주인</th>{sec.columns.map(c=><th scope="col" key={c.id}>{c.label}</th>)}</tr></thead>
     <tbody>{sec.rows.map(row=>{const warns=warnsFor(row.name);return <Fragment key={row.name}><tr>{colourCell(row,warns)}
      {sec.columns.map(col=>{const c=row.cells[col.id],label=`${row.label} ${col.label} ${c?.count??0}개`,pic=art(col.componentId,c?.tile?.values??{observedColor:row.name},26);
       return <td key={col.id}>{c?button(c,'sb-ccell',<>{pic}<span>{c.count}</span></>,label):<span className="sb-ccell is-zero" aria-label={label}>{pic}<span>0</span></span>}</td>;})}</tr>
      {notes(row,warns,span)}</Fragment>;})}</tbody></table></>;}
  else if(sec.type==='colourChips')inner=<>{head(<span className="sb-count">{sec.count}개</span>)}
   <table className="sb-ctable is-list"><tbody>{sec.rows.map(row=>{const warns=warnsFor(row.name);return <Fragment key={row.name}><tr>{colourCell(row,warns)}
    <td><div className="sb-onboard">{row.list.map(c=>button(c,'sb-pc',<>{art(c.tile!.componentId,c.tile!.values,28)}<span>{c.name}</span><b>{c.count}</b></>,`${row.label} ${c.name} ${c.count}개`))}</div></td></tr>
    {notes(row,warns,2)}</Fragment>;})}</tbody></table></>;
  return <div key={sec.key} className="sb-group" data-group={sec.key}>{inner}{fixerFor(keysOf(sec))}</div>;
 });
 const placed=new Set(sections.flatMap(keysOf));
 return <section className="sb-section sb-parts" aria-label="부품">
  <h2>판 구성 <span className="sb-count">{total}개 읽음</span></h2>
  {pickedTile&&fixer&&!placed.has(pickedTile.key)?<div ref={fixerRef}>{fixer(pickedTile,partName(mapping,pickedTile))}</div>:null}
  {body}
  {adder}
 </section>;
}

/**
 * 확인(28회차 개수 규칙, 방향 A 2026-12-19): 한 줄 띠. "⚠ 확인 N · 첫 줄 글 · 보기"만 보이고, 누르면 목록이 펼쳐진다. 값은 바꾸지 않고 알리기만 한다.
 * 줄을 누르면 그 부품 칸을 골라 판에 표시하고 아래 부품 목록에서 고칠 수 있게 한다. 색에 걸린 경고는 부품의 그 색 행에도 ⚠로 붙는다.
 */
export function CheckList({checks,picked,onPick,defaultOpen=false}:{checks:readonly SimpleCheck[];picked?:string;onPick:(key:string|null)=>void;/** 시험용: 펼친 채로 시작. */defaultOpen?:boolean}){
 const [open,setOpen]=useState(defaultOpen);
 if(!checks.length)return null;
 return <section className="sb-section sb-checks" aria-label="확인">
  <button type="button" className={'sb-warnbar'+(open?' is-open':'')} aria-expanded={open} aria-controls={open?'sb-checks-panel':undefined} onClick={()=>setOpen(!open)}>
   {WARN}<b className="sb-warnbar-n">확인 {checks.length}</b><span className="sb-warnbar-text">{checks[0].text}</span><span className="sb-warnbar-more">{open?'접기':'보기'}</span></button>
  {open&&<div id="sb-checks-panel" className="sb-checks-panel">
   <p className="sb-caption">게임 규칙과 개수가 맞지 않아요. 판이 실제로 그렇다면 그대로 두세요.</p>
   <ul className="sb-check-list">{checks.map((c,i)=><li key={i}>{c.tileKey?<button type="button" className={'sb-check'+(picked===c.tileKey?' is-picked':'')} aria-pressed={picked===c.tileKey} onClick={()=>onPick(picked===c.tileKey?null:c.tileKey!)}>{c.text}</button>:<span className="sb-check">{c.text}</span>}</li>)}</ul>
  </div>}
 </section>;
}

/** 고를 수 있는 값의 보이는 이름: 촬영 정의의 이름표. 이름표가 값 그대로(영어 색 등)면 우리말 색 이름. */
function optionLabel(o:{value:unknown;label?:string}){const v=String(o.value),l=o.label??v;return l!==v?l:readoutColor(v)?.label??colourLabel(v)??v;}
/** 한 종류에서 사람이 고를 수 있는 속성: 촬영 정의의 값 목록이 있는 것(보이는 면 제외). */
/** 공용 영역(사진으로 읽는 곳)의 종류들. */
export function publicComponentIds(definition:PhotoDefinition|undefined){return [...new Set((definition?.areas??[]).filter(a=>a.partition==='common_public').flatMap(a=>a.componentIds))];}
/**
 * 한 종류에서 사람이 고를 수 있는 속성: 촬영 정의의 값 목록이 있는 것(보이는 면 제외).
 * 옵션 1(2026-12-17): 글 속성이라도 하위 종류 닫힌 목록(gamepacks/policies/subtype-options.json)이 있으면 그 목록을 쓴다. 이때 closed=true이고 화면은 "모름"을 늘 둔다.
 */
export interface ChoosableProperty {id:string;label:string;options:{value:string|number;label?:string;group?:string}[];closed?:boolean}
export function choosableProperties(definition:PhotoDefinition|undefined,componentId:string|null):ChoosableProperty[]{
 const c=definition?.components.find(x=>x.id===componentId);
 return (c?.properties??[]).flatMap((p):ChoosableProperty[]=>{
  if((p as any).type==='enum'&&p.id!=='face'&&Array.isArray((p as any).options))return [{id:p.id,label:p.label,options:(p as any).options as {value:string|number;label?:string}[]}];
  const sub=p.type==='text'?subtypeOptions(definition?.gameId,componentId,p.id):undefined;
  return sub?[{id:p.id,label:p.label,options:byGroup(sub.map(o=>({...o}))),closed:true}]:[];
 });
}
/**
 * 규격대로 고치기(2026-12-17): 닫힌 목록에 묶음(group)이 있으면 읽은 하위 종류의 묶음 안 값만 남긴다(simpleKinds.subtypeChoices).
 * reads는 조각들의 읽은 값(사람이 고치기 전), now는 지금 값(묶음 밖이어도 고르기 칸에 남긴다).
 */
export function narrowProperty(p:ChoosableProperty,reads:readonly unknown[],now?:unknown):ChoosableProperty{
 if(!p.closed)return p;
 const chosen=chosenValue(p,now),base=subtypeChoices(p.options,reads.map(r=>chosenValue(p,r)),chosen);
 // 2026-12-18 고침: 사람이 "모름"을 거쳐 읽은 묶음 밖 값을 골랐으면(보병 → 모름 → 전투기) 그 값의 묶음도 연다. 아니면 모름이 풀리자마자 다시 읽은 묶음으로 잠긴다.
 const group=chosen?p.options.find(o=>String(o.value)===chosen)?.group:undefined;
 return {...p,options:group?p.options.filter(o=>base.includes(o)||o.group===group):base};
}
/** 고르기 칸의 지금 값: 닫힌 목록이면 읽은 글에 맞는 목록 값(맞는 것이 없으면 ''=모름), 아니면 값 그대로. */
export function chosenValue(p:ChoosableProperty,now:unknown):string{
 if(p.closed)return matchSubtype(p.options as {value:string;label:string}[],now)?.value??'';
 return now===undefined||now===null?'':String(now);
}
/** 닫힌 목록의 "모름" 줄 이름: 목록 밖 글을 읽었으면 그 글도 보인다(예: 모름 · 읽은 값 함선). */
function unknownLabel(gameId:string|undefined,componentId:string|null,p:ChoosableProperty,now:unknown){
 if(typeof now!=='string'||!now.trim()||chosenValue(p,now))return '모름';
 return `모름 · 읽은 값 ${valueLabel(gameId,componentId,p.id,now)??now}`;
}
/** 값 고르기 칸 하나(닫힌 목록이면 "모름"이 맨 앞). 고르면 onPick(값). "모름"은 ''. */
function PropertySelect({p,now,gameId,componentId,disabled,onPick}:{p:ChoosableProperty;now:unknown;gameId?:string;componentId:string|null;disabled:boolean;onPick:(value:FixValue)=>void}){
 const value=chosenValue(p,now);
 return <label className="sb-fixer-field"><span>{p.label}</span>
  <select disabled={disabled} value={value} onChange={e=>{const raw=e.target.value;if(raw===''){if(p.closed)onPick('');return;}const o=p.options.find(x=>String(x.value)===raw);if(o)onPick(o.value);}}>
   {(p.closed||value==='')&&<option value="">{p.closed?unknownLabel(gameId,componentId,p,now):'모름'}</option>}
   {p.options.map(o=>{const v=String(o.value);return <option key={v} value={v}>{optionLabel(o)}</option>;})}
  </select></label>;
}
/** 조각 고치기에서 1탭 칩으로 그릴 최대 선택지 수(이보다 많으면 <select> 유지). */
export const CHIP_LIMIT=10;
function PropertyPicker({p,now,gameId,componentId,disabled,onPick}:{p:ChoosableProperty;now:unknown;gameId?:string;componentId:string|null;disabled:boolean;onPick:(value:FixValue)=>void}){
 const value=chosenValue(p,now);
 if(p.options.length<=CHIP_LIMIT){
  const items:{key:string;value:FixValue;label:string;selected:boolean}[]=[
   ...(p.closed?[{key:'',value:'',label:unknownLabel(gameId,componentId,p,now),selected:value===''}]:[]),
   ...p.options.map(o=>{const v=String(o.value);return {key:v,value:o.value,label:optionLabel(o),selected:value===v};}),
  ];
  return <div className="sb-fixer-chips"><span className="sb-fixer-label">{p.label}</span>
   <div className="sb-chips" role="radiogroup" aria-label={p.label}>{items.map(item=>
    <button type="button" key={item.key} role="radio" aria-checked={item.selected} data-value={item.key} className={'sb-chip'+(item.selected?' is-on':'')} disabled={disabled} onClick={()=>{if(!item.selected)onPick(item.value);}}>{item.label}</button>
   )}</div></div>;
 }
 return <PropertySelect p={p} now={now} gameId={gameId} componentId={componentId} disabled={disabled} onPick={onPick}/>;
}
const FAMILIES=['red','blue','white','orange','green','yellow','black','purple','brown','gray'];
/** 색 글(이름 또는 #RRGGBB)을 색 이름 하나로: 이름이면 그대로, 플레이어 색처럼 #RRGGBB면 가장 가까운 이름. */
export function colourFamily(value:string){
 const named=colourName(value);if(named&&FAMILIES.includes(named))return named;
 const hex=observedColorCSS(value);if(!hex||!/^#[0-9a-f]{6}$/i.test(hex))return named;
 const rgb=(h:string)=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),[r,g,b]=rgb(hex);
 return FAMILIES.flatMap(f=>{const css=observedColorCSS(f);if(!css||!/^#[0-9a-f]{6}$/i.test(css))return [];const [x,y,z]=rgb(css);return [[f,(x-r)**2+(y-g)**2+(z-b)**2] as const];}).sort((a,b)=>a[1]-b[1])[0]?.[0]??named;
}
/** 부품 색으로 고를 수 있는 것: 플레이어 색(색 이름으로 적는다). 이 칸의 색이 플레이어 색 중 하나일 때만 보인다(지형 그림의 초록 같은 색은 바꾸지 않는다). */
export function playerColourChoice(players:readonly Player[],values:Record<string,unknown>){
 const now=typeof values.observedColor==='string'?colourFamily(values.observedColor):null,choices=[...new Set(players.map(p=>colourFamily(p.color)).filter((c):c is string=>!!c))];
 return now&&choices.includes(now)?{now,choices}:undefined;
}
let fixSeq=0;const newFixId=()=>Date.now().toString(36)+'-'+(fixSeq++).toString(36);

/**
 * 고치기 칸에 보일 속성(2026-12-18): 다른 속성이 정하는 속성(카탄 항구 교환 비율)은 빼고, 정하는 속성의 이름에 덧붙인다("일반 항구 3:1").
 * 묶음 제한은 읽은 값 기준이지만, 사람이 "모름"을 골랐으면(lifted) 제한을 푼다(사용자 승인 2026-12-18: 전투기를 보병으로 잘못 읽은 것도 모름을 거쳐 고친다).
 */
function fixerProps(definition:PhotoDefinition|undefined,componentId:string|null,narrow:(p:ChoosableProperty)=>ChoosableProperty,lifted:(id:string)=>boolean):ChoosableProperty[]{
 const gameId=definition?.gameId,hidden=linkedTargets(gameId,componentId);
 return choosableProperties(definition,componentId).filter(p=>!hidden.has(p.id)).map(p=>{const q=lifted(p.id)?p:narrow(p);
  return {...q,options:q.options.map(o=>{const s=linkedSuffix(gameId,componentId,p.id,o.value);return s?{...o,label:`${optionLabel(o)} ${s}`}:o;})};});
}
/** 한 속성을 고르면 따라 바뀌는 값까지 함께 적는다(linkedValues). */
export function withLinked(fixes:SimpleFixes,keys:readonly string[],gameId:string|undefined,componentId:string|null,property:string,value:FixValue):SimpleFixes{
 let next=setValue(fixes,keys,property,value);for(const [t,v] of Object.entries(linkedValues(gameId,componentId,property,value)))next=setValue(next,keys,t,v);return next;
}
/** 고른 부품 칸 고치기: 값 바꾸기(촬영 정의의 값 목록), 색 바꾸기(플레이어 색), 하나 빼기, 하나 더. 누르면 바로 저장한다. */
export function PartFixer({tile,keys,definition,players,fixes,disabled,onFix,name,parts,onPaint,reads}:{tile:PartTile;keys:readonly string[];definition?:PhotoDefinition;players:readonly Player[];fixes:SimpleFixes;disabled:boolean;onFix:(next:FixUpdate)=>void;name:string;
 /** 규격대로 고치기: 칸 조각들의 읽은 값(사람이 고치기 전). 없으면 칸의 지금 값이 기준이다. */reads?:readonly Record<string,unknown>[];
 /** 옵션 1: 나누기에 쓰는 조각별 키·개수(칸의 조각 순서). 없으면 나누기 줄이 없다. */parts?:readonly {key:string;count:number}[];
 /** 옵션 1: 이 칸의 값으로 칠하기를 켠다. */onPaint?:(paint:Paint)=>void}){
 const props=fixerProps(definition,tile.componentId,p=>narrowProperty(p,(reads?.length?reads:[tile.values]).map(r=>r[p.id]),tile.values[p.id]),id=>pickedUnknown(fixes,keys,id)),colour=playerColourChoice(players,tile.values);
 return <div className="sb-fixer" role="group" aria-label={`${name} 고치기`}>
  <p className="sb-fixer-title"><b>{name}</b> ×{tile.count}</p>
  {props.map(p=><PropertySelect key={p.id} p={p} now={tile.values[p.id]} gameId={definition?.gameId} componentId={tile.componentId} disabled={disabled} onPick={v=>onFix(c=>withLinked(c,keys,definition?.gameId,tile.componentId,p.id,v))}/>)}
  {colour&&<label className="sb-fixer-field"><span>색</span><select disabled={disabled} value={colour.now} onChange={e=>{const v=e.target.value;onFix(c=>setValue(c,keys,'observedColor',v));}}>{colour.choices.map(c=><option key={c} value={c}>{readoutColor(c)?.label??colourLabel(c)??c}</option>)}</select></label>}
  <div className="sb-stepper" role="group" aria-label={`${name} 개수`}>
   <span className="sb-stepper-label">개수</span>
   <button type="button" className="sb-step" aria-label="하나 빼기" disabled={disabled||tile.count<1} onClick={()=>onFix(c=>removeOne(c,keys,parts))}>−</button>
   <output className="sb-step-value">{tile.count}</output>
   <button type="button" className="sb-step" aria-label="하나 더" disabled={disabled||!tile.componentId} onClick={()=>{const id=tile.componentId;if(id)onFix(c=>addOne(c,id,tile.values,newFixId));}}>＋</button>
  </div>
  {parts&&tile.componentId&&tile.count>=2&&props.length>0&&<SplitRow tile={tile} parts={parts} prop={props.find(p=>p.closed)??props[0]} gameId={definition?.gameId} fixes={fixes} disabled={disabled} onFix={onFix}/>}
  {onPaint&&tile.componentId&&props.some(p=>p.closed)&&<button type="button" className="button text small-button sb-paint-start" disabled={disabled} onClick={()=>{const p=props.find(x=>x.closed)!;onPaint({componentId:tile.componentId!,property:p.id,value:chosenValue(p,tile.values[p.id])||String(p.options[0].value)});}}>판에서 하나씩 칠하기</button>}
 </div>;
}
/** 칠하기(옵션 1): 한 종류의 한 속성을 한 값으로 정해 두고, 판에서 누르는 조각마다 그 값을 적는다. */
export interface Paint {componentId:string;property:string;value:FixValue}
/** 칠하는 값이 이 조각에 맞는가(종류가 같은지는 부르는 곳이 먼저 본다): 묶음이 있으면 조각의 읽은 하위 종류와 같은 묶음(예: 순양함은 함선으로 읽힌 조각에만). "모름"과 읽은 값을 모르는 조각은 늘 맞다. */
export function paintFits(definition:PhotoDefinition|undefined,paint:Paint,readValues:Record<string,unknown>,now?:unknown){
 const p=choosableProperties(definition,paint.componentId).find(x=>x.id===paint.property);
 return !p||paint.value===''||narrowProperty(p,[readValues[paint.property]],now).options.some(o=>o.value===paint.value);
}
/** 칸 나누기 줄: n개를 다른 값으로 떼어 낸다(simpleFixes.splitOff). 어느 조각이 떼어졌는지는 판에 표시되고, 자리가 중요하면 칠하기로 고친다. */
/** 나눌 값: 고른 값이 아직 고를 수 있는 값(지금 값이 아닌 것)이면 그것, 아니면 첫 값. 지금 값이 바뀌어 고른 값과 같아지면 아무것도 안 바뀌는 나누기가 되던 것(2026-12-18 고침). */
export function splitTarget(others:readonly {value:string|number}[],picked:string){return others.some(o=>String(o.value)===picked)?picked:String(others[0]?.value??'');}
/** 칸 나누기에 따라 바뀌는 값까지 함께 적는다(2026-12-18 고침: 카탄 일반 항구 3:1을 광석 항구로 나누면 비율도 2:1). */
export function splitWithLinked(fixes:SimpleFixes,parts:readonly {key:string;count:number}[],take:number,componentId:string,values:Record<string,unknown>,gameId:string|undefined,property:string,value:FixValue,newId:()=>string){
 return splitOff(fixes,parts,take,componentId,values,property,value,newId,linkedValues(gameId,componentId,property,value));
}
function SplitRow({tile,parts,prop,gameId,disabled,onFix}:{tile:PartTile;parts:readonly {key:string;count:number}[];prop:ChoosableProperty;gameId?:string;fixes:SimpleFixes;disabled:boolean;onFix:(next:FixUpdate)=>void}){
 const now=chosenValue(prop,tile.values[prop.id]),others=prop.options.filter(o=>String(o.value)!==now);
 const [take,setTake]=useState(1),[value,setValue_]=useState('');const n=Math.min(Math.max(1,take),tile.count-1),target=splitTarget(others,value);
 if(!others.length)return null;
 return <div className="sb-split" role="group" aria-label={`${tile.name} 나누기`}>
  <div className="sb-stepper"><span className="sb-stepper-label">나누기</span>
   <button type="button" className="sb-step" aria-label="나눌 개수 줄이기" disabled={disabled||n<=1} onClick={()=>setTake(n-1)}>−</button>
   <output className="sb-step-value" aria-label="나눌 개수">{n}</output>
   <button type="button" className="sb-step" aria-label="나눌 개수 늘리기" disabled={disabled||n>=tile.count-1} onClick={()=>setTake(n+1)}>＋</button></div>
  <label className="sb-fixer-field"><span>{n}개를</span><select disabled={disabled} value={target} onChange={e=>setValue_(e.target.value)}>{others.map(o=><option key={String(o.value)} value={String(o.value)}>{optionLabel(o)}</option>)}</select></label>
  <button type="button" className="button secondary sb-split-go" disabled={disabled||!target} onClick={()=>{const o=prop.options.find(x=>String(x.value)===target);if(o&&tile.componentId){const componentId=tile.componentId;onFix(c=>splitWithLinked(c,parts,n,componentId,tile.values,gameId,prop.id,o.value,newFixId));};setTake(1);}}>{n}개 나누기</button>
 </div>;
}
/** 칠하기 막대(판 바로 아래): 지금 칠하는 값, 값 바꾸기(단추 줄, 넘치면 다음 줄), 끝내기. */
export function PaintBar({paint,definition,kindLabel,note,disabled,onPaint,onStop}:{paint:Paint;definition?:PhotoDefinition;kindLabel:(id:string)=>string;note?:string;disabled:boolean;onPaint:(paint:Paint)=>void;onStop:()=>void}){
 const p=choosableProperties(definition,paint.componentId).find(x=>x.id===paint.property);if(!p)return null;
 const choices=[...(p.closed?[{value:'',label:'모름'}]:[]),...p.options];
 return <section className="sb-section sb-paint" aria-label="칠하기">
  <div className="sb-paint-head"><h2>칠하기 · {kindLabel(paint.componentId)}</h2><button type="button" className="button text small-button" onClick={onStop}>끝내기</button></div>
  <p className="sb-caption">값을 고른 뒤 판에서 조각을 누르면 그 값으로 바뀌어요.</p>
  <div className="sb-chips" role="radiogroup" aria-label={p.label}>{choices.map(o=>{const v=String(o.value),on=String(paint.value)===v;
   return <button type="button" key={v} role="radio" aria-checked={on} className={'sb-chip'+(on?' is-on':'')} disabled={disabled} onClick={()=>onPaint({...paint,value:o.value})}>{optionLabel(o)}</button>;})}</div>
  {note&&<p className="sb-caption" role="status">{note}</p>}
 </section>;
}
/**
 * 판에서 고른 조각 하나 고치기(옵션 1): 하위 종류·색·종류(componentId)를 바꾸고, 빼고, 칠하기를 켠다. 누르면 바로 저장한다.
 * kinds는 이 조각이 될 수 있는 종류만 받는다(부르는 곳이 simpleKinds.compatibleKinds로 거른다). anyKinds(공용 종류 전부)가 더 많으면 종류 칸에 "모름 · 다른 종류 보기"가 있고,
 * 고르면 제한을 풀어 전부 보인다(사용자 승인 2026-12-18). 하위 종류도 "모름"을 골라 두면 묶음 제한이 풀린다(fixerProps).
 * onMove가 있으면 판 위 자리를 옮긴다(2026-12-18, 정형 판에서 도둑=육각, 도로=변, 마을·도시=꼭짓점). moved면 읽은 자리로 되돌리기가 있다.
 * 예측(piecePredictions)이 있으면 대안을 "추천" 단추로 먼저 보인다(지금은 넘겨주는 곳이 없다).
 */
const ALL_KINDS='*all*';
/**
 * 새 종류가 이 값을 받는가(2026-12-18, 종류 바꾸기에서 맞지 않는 값 덮기): 촬영 정의에 그 속성이 있고, 값 목록이 있으면 그 안의 값이어야 한다.
 * 예: 카탄 지형 "숲"(variant: forest)은 항구의 종류 목록에 없어 항구로 넘어가지 않는다.
 */
export function kindAccepts(definition:PhotoDefinition|undefined,componentId:string,property:string,value:unknown){
 if(!definition?.components.some(c=>c.id===componentId))return true;
 const prop=definition.components.find(c=>c.id===componentId)!.properties.find(x=>x.id===property);if(!prop)return false;
 const choosable=choosableProperties(definition,componentId).find(x=>x.id===property);if(!choosable)return true;
 return choosable.closed?!!matchSubtype(choosable.options as {value:string;label:string}[],value):choosable.options.some(o=>String(o.value)===String(value));
}
export function PieceFixer({pieceKey,name,componentId,readKind,values,readValues,definition,players,kinds,anyKinds,kindLabel,fixes,prediction,disabled,onFix,onPaint,onClose,onMove,moved,onResetPlace,slotOf}:{
 pieceKey:string;name:string;componentId:string|null;readKind:string|null;values:Record<string,unknown>;/** 규격대로 고치기: 사람이 고치기 전의 읽은 값. 없으면 지금 값이 기준이다. */readValues?:Record<string,unknown>;definition?:PhotoDefinition;players:readonly Player[];kinds:readonly string[];
 /** "모름"으로 제한을 풀었을 때 고를 수 있는 종류 전부. 없으면 "모름" 줄이 없다. */anyKinds?:readonly string[];kindLabel:(id:string)=>string;fixes:SimpleFixes;
 prediction?:import('./piecePredictions').PiecePrediction;disabled:boolean;onFix:(next:FixUpdate)=>void;onPaint?:(paint:Paint)=>void;onClose:()=>void;
 /** 판 위 자리 옮기기를 시작한다(정형 판 보기로 바뀐다). */onMove?:()=>void;/** 종류의 판 위 자리 종류(boardPlaces.moveSlotOf). 종류를 바꿔도 같은 자리 종류면 옮긴 자리를 남긴다. */slotOf?:(componentId:string)=>string|null;/** 사람이 자리를 옮겼다. */moved?:boolean;onResetPlace?:()=>void}){
 const gameId=definition?.gameId,[allKinds,setAllKinds]=useState(false);
 const props=fixerProps(definition,componentId,p=>narrowProperty(p,[(readValues??values)[p.id]],values[p.id]),id=>pickedUnknown(fixes,[pieceKey],id)),colour=playerColourChoice(players,values),closed=props.find(p=>p.closed);
 const narrow=[...new Set([...(componentId?[componentId]:[]),...kinds])],wide=[...new Set([...narrow,...(anyKinds??[])])],kindChoices=allKinds?wide:narrow,canLift=!allKinds&&wide.length>narrow.length;
 const hints=closed?suggestedValues(prediction,closed.id,closed.options.map(o=>o.value)).filter(v=>String(v.value)!==chosenValue(closed,values[closed.id])):[];
 const pick=(id:string,v:FixValue)=>onFix(c=>withLinked(c,[pieceKey],gameId,componentId,id,v));
 const pickKind=(v:string)=>onFix(c=>setKind(c,pieceKey,v,readKind,{accepts:(k,id,x)=>kindAccepts(definition,k,id,x),shown:values,slotOf}));
 const kindAsSelect=kindChoices.length>CHIP_LIMIT;
 return <div className="sb-section sb-fixer sb-piece-fixer" role="group" aria-label={`${name} 조각 고치기`}>
  <p className="sb-fixer-title"><b>{name}</b> · 고른 조각 1개</p>
  {closed&&hints.length>0&&<div className="sb-chips" role="group" aria-label="추천">{hints.map(h=>{const o=closed.options.find(x=>x.value===h.value)!;
   return <button type="button" key={String(h.value)} className="sb-chip" disabled={disabled} onClick={()=>pick(closed.id,h.value)}>{optionLabel(o)} {Math.round(h.p*100)}%</button>;})}</div>}
  {props.map(p=><PropertyPicker key={p.id} p={p} now={values[p.id]} gameId={gameId} componentId={componentId} disabled={disabled} onPick={v=>pick(p.id,v)}/>)}
  {colour&&(colour.choices.length<=CHIP_LIMIT
   ?<div className="sb-fixer-chips"><span className="sb-fixer-label">색</span>
    <div className="sb-chips" role="radiogroup" aria-label="색">{colour.choices.map(c=>{const on=colour.now===c;
     return <button type="button" key={c} role="radio" aria-checked={on} data-value={c} className={'sb-chip'+(on?' is-on':'')} disabled={disabled} onClick={()=>{if(!on)onFix(x=>setPieceValue(x,pieceKey,'observedColor',c));}}>{readoutColor(c)?.label??colourLabel(c)??c}</button>;})}</div></div>
   :<label className="sb-fixer-field"><span>색</span><select disabled={disabled} value={colour.now} onChange={e=>{const v=e.target.value;onFix(c=>setPieceValue(c,pieceKey,'observedColor',v));}}>{colour.choices.map(c=><option key={c} value={c}>{readoutColor(c)?.label??colourLabel(c)??c}</option>)}</select></label>)}
  {kindChoices.length>1&&(kindAsSelect
   ?<label className="sb-fixer-field"><span>종류</span><select disabled={disabled} value={componentId??''} onChange={e=>{const v=e.target.value;if(v===ALL_KINDS){setAllKinds(true);return;}if(v)pickKind(v);}}>
    {componentId===null&&<option value="">종류 미확인</option>}{kindChoices.map(id=><option key={id} value={id}>{kindLabel(id)}</option>)}{canLift&&<option value={ALL_KINDS}>모름 · 다른 종류 보기</option>}</select></label>
   :<div className="sb-fixer-chips"><span className="sb-fixer-label">종류</span>
    <div className="sb-chips" role="radiogroup" aria-label="종류">{kindChoices.map(id=>{const on=componentId===id;
     return <button type="button" key={id} role="radio" aria-checked={on} data-value={id} className={'sb-chip'+(on?' is-on':'')} disabled={disabled} onClick={()=>{if(!on)pickKind(id);}}>{kindLabel(id)}</button>;})}</div></div>)}
  <div className="button-row sb-piece-actions">
   {onMove&&<button type="button" className="button secondary" disabled={disabled} onClick={onMove}>판에서 자리 옮기기</button>}
   {onMove&&moved&&onResetPlace&&<button type="button" className="button text small-button" disabled={disabled} onClick={onResetPlace}>읽은 자리로</button>}
   <button type="button" className="button secondary" disabled={disabled} onClick={()=>{onFix(c=>({...c,removed:[...c.removed,pieceKey]}));onClose();}}>이 조각 빼기</button>
   {onPaint&&componentId&&closed&&<button type="button" className="button secondary" disabled={disabled} onClick={()=>onPaint({componentId,property:closed.id,value:chosenValue(closed,values[closed.id])||String(closed.options[0].value)})}>칠하기</button>}
   {canLift&&!kindAsSelect&&<button type="button" className="button text small-button" disabled={disabled} onClick={()=>setAllKinds(true)}>다른 종류</button>}
   <button type="button" className="button text small-button" onClick={onClose}>닫기</button>
  </div>
 </div>;
}
/** 사진에서 놓친 종류를 더한다: 종류를 고르면 값 없이 하나가 생기고, 그 칸을 눌러 값을 고른다. 플레이어 색이 있으면 색도 고를 수 있다. */
export function PartAdder({definition,players,areaComponentIds,kindLabel,fixes,disabled,onFix}:{definition?:PhotoDefinition;players:readonly Player[];areaComponentIds:readonly string[];kindLabel:(id:string)=>string;fixes:SimpleFixes;disabled:boolean;onFix:(next:FixUpdate)=>void}){
 const [open,setOpen]=useState(false),[kind,setKind]=useState(''),[colour,setColour]=useState('');
 const kinds=areaComponentIds.filter(id=>definition?.components.some(c=>c.id===id&&c.properties.length>0));
 if(!kinds.length)return null;
 const hasColour=!!definition?.components.find(c=>c.id===kind)?.properties.some(p=>p.id==='observedColor')&&players.length>0;
 if(!open)return <button type="button" className="button text small-button sb-add-part" disabled={disabled} onClick={()=>setOpen(true)}>＋ 부품 추가</button>;
 return <div className="sb-fixer" role="group" aria-label="부품 추가">
  <label className="sb-fixer-field"><span>종류</span><select value={kind} onChange={e=>setKind(e.target.value)}><option value="">고르기</option>{kinds.map(id=><option key={id} value={id}>{kindLabel(id)}</option>)}</select></label>
  {hasColour&&<label className="sb-fixer-field"><span>색</span><select value={colour} onChange={e=>setColour(e.target.value)}><option value="">없음</option>{[...new Set(players.map(p=>colourFamily(p.color)).filter((c):c is string=>!!c))].map(c=><option key={c} value={c}>{readoutColor(c)?.label??colourLabel(c)??c}</option>)}</select></label>}
  <div className="button-row"><button type="button" className="button secondary" onClick={()=>{setOpen(false);setKind('');setColour('');}}>닫기</button>
   <button type="button" className="button primary" disabled={disabled||!kind} onClick={()=>{onFix(c=>addOne(c,kind,hasColour&&colour?{observedColor:colour}:{},newFixId));setOpen(false);setKind('');setColour('');}}>더하기</button></div>
 </div>;
}

/** 손패 한 줄의 이름: 종류 이름 + 값 이름(촬영 정의의 이름표, 영어 색이면 우리말). */
export function handEntryLabel(kind:HandKind|undefined,kindName:string,values:Record<string,HandValue>){
 const parts=(kind?.properties??[]).flatMap(p=>{const v=values[p.id];if(v===undefined)return [];const o=p.options.find(x=>x.value===v);return [o?optionLabel(o):String(v)];});
 return parts.length?(kind&&kind.properties.length===1&&kind.properties[0].options.some(o=>o.label!==String(o.value))?parts.join(' · '):`${kindName} · ${parts.join(' · ')}`):kindName;
}
/**
 * 개인 패에서 고른 값(draft)은 어느 종류에서 골랐는지를 함께 들고 있다(2026-12-18). 종류를 바꾸면 이전 종류의 값은 쓰이지 않는다.
 * 자원 카드와 개발 카드는 같은 속성 id(variant)를 쓰므로, 종류 없이 id로만 들고 있으면 한 종류의 값이 다른 종류에 남아 보인다.
 */
export interface HandDraft {kind:string;values:Record<string,string>}
export const EMPTY_DRAFT:HandDraft={kind:'',values:{}};
/** 지금 종류에서 고른 값(목록에 있는 것만). 다른 종류에서 고른 값은 비어 있는 것으로 본다. */
export function handChosen(kind:HandKind,draft:HandDraft):Record<string,HandValue>{
 if(draft.kind!==kind.componentId)return {};
 return Object.fromEntries(kind.properties.flatMap(p=>{const o=p.options.find(x=>String(x.value)===(draft.values[p.id]??''));return o?[[p.id,o.value] as const]:[];}));
}
/** 속성 하나를 고른 새 draft. 종류가 다르면 이전 값은 버린다. */
export const handPick=(kind:HandKind,draft:HandDraft,property:string,value:string):HandDraft=>({kind:kind.componentId,values:{...(draft.kind===kind.componentId?draft.values:{}),[property]:value}});
/** 한 사람의 패 적기(줄마다 −/＋, 종류·값을 골라 더하기). 간단 화면의 개인 패와 초대 방의 패(src/RoomHands.tsx)가 함께 쓴다. */
export function HandPanel({player,kinds,entries,kindLabel,disabled,onEntries,onClose,title,children}:{player:Player;kinds:readonly HandKind[];entries:readonly import('./simpleHands').HandEntry[];kindLabel:(id:string)=>string;disabled:boolean;onEntries:(next:import('./simpleHands').HandEntry[])=>void;onClose:()=>void;
 /** 제목 줄을 바꾼다(없으면 "누구의 패 · 다른 사람이 보지 않을 때 적어 주세요"). */title?:import('react').ReactNode;/** 제목 아래에 붙는 것(대신 찍기 안내 등). */children?:import('react').ReactNode}){
 const [kindId,setKindId]=useState(''),[draft,setDraft]=useState<HandDraft>(EMPTY_DRAFT);
 const kind=kinds.find(k=>k.componentId===(kindId||kinds[0]?.componentId));if(!kind)return null;
 const chosen=handChosen(kind,draft);
 const ready=kind.properties.every(p=>chosen[p.id]!==undefined),step=(componentId:string,values:Record<string,HandValue>,by:1|-1)=>onEntries(stepHand({[player.id]:[...entries]},player.id,componentId,values,by)[player.id]??[]);
 return <div className="sb-fixer" role="group" aria-label={`${player.name} 개인 패`}>
   <p className="sb-fixer-title">{title??<><b>{player.name}</b>의 패 · 다른 사람이 보지 않을 때 적어 주세요</>}</p>
   {children}
   {entries.length?<ul className="sb-hand-entries">{entries.map((e,i)=>{const k=kinds.find(x=>x.componentId===e.componentId),label=handEntryLabel(k,kindLabel(e.componentId),e.values);
    return <li key={i} className="sb-stepper"><span className="sb-stepper-label">{label}</span>
     <button type="button" className="sb-step" aria-label={`${label} 하나 빼기`} disabled={disabled} onClick={()=>step(e.componentId,e.values,-1)}>−</button>
     <output className="sb-step-value">{e.count}</output>
     <button type="button" className="sb-step" aria-label={`${label} 하나 더`} disabled={disabled} onClick={()=>step(e.componentId,e.values,1)}>＋</button></li>;})}</ul>:<p className="sb-muted">아직 적은 패가 없어요</p>}
   {kinds.length>1&&<label className="sb-fixer-field"><span>종류</span><select key="kind" value={kind.componentId} onChange={e=>{setKindId(e.target.value);setDraft(EMPTY_DRAFT);}}>{kinds.map(k=><option key={k.componentId} value={k.componentId}>{kindLabel(k.componentId)}</option>)}</select></label>}
   {kind.properties.map(p=>{const at=kind.componentId+':'+p.id;
    // 종류가 바뀌면 같은 속성 id라도 새 칸으로 만든다(iOS Safari가 이전 종류의 고른 글자를 그대로 보여 주던 것).
    return <label key={at} className="sb-fixer-field"><span>{p.label}</span><select key={at} value={String(chosen[p.id]??'')} onChange={e=>setDraft(handPick(kind,draft,p.id,e.target.value))}><option value="">고르기</option>{p.options.map(o=><option key={String(o.value)} value={String(o.value)}>{optionLabel(o)}</option>)}</select></label>;})}
   <div className="button-row"><button type="button" className="button secondary" onClick={onClose}>접기</button><button type="button" className="button primary" disabled={disabled||!ready} onClick={()=>step(kind.componentId,chosen,1)}>＋ 패에 더하기</button></div>
  </div>;
}

/**
 * 간단 화면 본문: 보드 → 확인(한 줄 띠) → 플레이어 표(차례·정보·개인 패) → 판 구성(방향 A, 2026-12-19). 각 구역은 화면 폭 전체를 쓰는 최상위 구역이다(서로 겹쳐 담지 않는다).
 * 보드가 아직 없을 때(저장 전·읽는 중·못 읽음)는 보드 자리에 그 상태를 보여 준다.
 */
export function SimpleBoardContent({view,photos,read,readStarted,boardState,afterBoard,disabled,onTurn,onStep,onPhoto,definition,fixes,onFix,hands,onHands,handsSlot,predictions}:{
 /** 옵션 1: 조각별 예측(조각 키 → 확률·대안). 지금은 넘겨주는 곳이 없다(src/piecePredictions.ts). */predictions?:PiecePredictions;
 /** 개인 패 자리에 대신 놓을 것(초대 방의 패, src/RoomHands.tsx). */handsSlot?:import('react').ReactNode;
 view:SessionView;photos:readonly import('../shared/types').Evidence[];read:import('./simpleBoard').SimpleRead;
 /** 사진 판독을 마친 보드인지(읽기 전이면 개수 검사를 돌리지 않는다. 없으면 표시할 사진·부품 여부로 판단). */readStarted?:boolean;
 /** 보드 자리에 대신 보여 줄 상태(저장 전 안내, 읽는 중, 못 읽음). 보드가 있으면 보드 아래에 붙는다. */boardState?:import('react').ReactNode;
 /** 보드/안내 바로 아래, 차례·플레이어 정보 위에 놓을 구역(저장 전 사진 추가·저장). */afterBoard?:import('react').ReactNode;
 disabled:boolean;onTurn:(id:string|null)=>void;onStep:(item:TallyItem,playerId:string,step:number)=>void;onPhoto:(photo:import('../shared/types').Evidence)=>void;
 /** 고치기(사용자 결정 2026-12-14). 없으면 부품 칸은 자리만 보여 준다. */definition?:PhotoDefinition;fixes?:SimpleFixes;onFix?:(next:FixUpdate)=>void;
 /** 개인 패 기록(사용자 결정 2026-12-14). 없으면 보이지 않는다. */hands?:Hands;onHands?:(next:Hands)=>void;
}){
 const {session,pack}=view,game=pack.runtime?.source.gameId??pack.id,art=useArtMapping(game),[picked,setPickedTile]=useState<string|null>(null),[pickBlock,setPickBlock]=useState<'nearest'|'center'>('nearest');
 // 옵션 1: 판에서 고른 조각 하나와 칠하기. 칸을 고르면 조각 고르기는 풀린다(둘 중 하나만).
 const [piece,setPiece]=useState<{assertionId:string;pieceId:string}|null>(null),[paint,setPaint]=useState<Paint|null>(null),[paintNote,setPaintNote]=useState('');
 // 2026-12-18: 판 위 자리 옮기기(정형 판). moving은 옮기는 조각, 고른 조각이 바뀌거나 닫히면 풀린다.
 const [moving,setMoving]=useState<{assertionId:string;pieceId:string}|null>(null);
 const setPicked=(key:string|null,block:'nearest'|'center'='nearest')=>{setPickBlock(block);setPickedTile(key);if(key)setPiece(null);};
 // 하위 종류 묶음의 기준(2026-12-17): 사람이 고치기 전의 읽은 값(종류 기준과 같다). 사람이 더한 부품이나 종류를 바꾼 조각은 지금 값이 기준이다.
 const readInfo=useMemo(()=>{const r=simpleRead(pack,session.assertions??[]);return new Map(r.items.map(i=>[r.keyFor(i),r.info(i)]));},[pack,session.assertions]);
 const readValuesOf=(key:string,componentId:string|null,now:Record<string,unknown>)=>{const r=readInfo.get(key);return r&&r.componentId===componentId?r.values:now;};
 const tiles=partTiles(read.items,read.info,read.labelFor,read.kindLabel),highlight=tiles.find(t=>t.key===picked)?.refs;
 const editing=!!(fixes&&onFix),same=(a:{assertionId:string;pieceId:string},b:{assertionId:string;pieceId:string})=>a.assertionId===b.assertionId&&a.pieceId===b.pieceId;
 const shownPiece=piece&&read.items.some(i=>same(i,piece))?piece:null,publicKinds=publicComponentIds(definition);
 const order=new Map(read.items.map((item,i)=>[item.assertionId+'\u0000'+item.pieceId,i+1]));
 const pieceLabel=(ref:{assertionId:string;pieceId:string})=>`${read.labelFor(ref)}, 조각 ${order.get(ref.assertionId+'\u0000'+ref.pieceId)??''}`;
 function onPiece(ref:{assertionId:string;pieceId:string}){
  if(paint&&fixes&&onFix){const v=read.info(ref);
   if(v.componentId!==paint.componentId){setPaintNote(`칠하는 종류가 아니에요: ${read.kindLabel(v.componentId)}`);return;}
   if(!pickedUnknown(fixes,[read.keyFor(ref)],paint.property)&&!paintFits(definition,paint,readValuesOf(read.keyFor(ref),v.componentId,v.values),v.values[paint.property])){setPaintNote(`칠하는 종류가 아니에요: ${read.labelFor(ref)}`);return;}
   setPaintNote('');setPiece(ref);onFix(c=>setPieceValue(c,read.keyFor(ref),paint.property,paint.value));return;}
  setPickedTile(null);setMoving(null);setPiece(shownPiece&&same(shownPiece,ref)?null:ref);
 }
 const moveSlot=(id:string|null)=>editing?moveSlotOf(pack,id):null,placeOf=(ref:{assertionId:string;pieceId:string})=>parsePlace(fixes?.places?.[read.keyFor(ref)]);
 const onPlace=(ref:{assertionId:string;pieceId:string},place:import('./boardPlaces').Place)=>{setMoving(null);setPiece(ref);if(fixes&&onFix)onFix(c=>setPlace(c,read.keyFor(ref),placeText(place)));};
 const startPaint=(next:Paint)=>{setPaint(next);setPaintNote('');setPickedTile(null);if(typeof document!=='undefined')requestAnimationFrame(()=>document.querySelector('.simple-board .sb-board')?.scrollIntoView({block:'start',behavior:'smooth'}));};
 const withItems=photos.filter(p=>read.items.some(i=>i.evidenceId===p.id)),shown=withItems.length?withItems:photos;
 const playerColours=session.players.flatMap(p=>{const c=colourFamily(p.color);return c?[c]:[];});
 const checked=readStarted??(shown.length>0||read.items.length>0);
 const checks=checked?simpleChecks(pack.id,tiles,id=>read.kindLabel(id),definition,playerColours,(componentId,_property,value)=>{const n=partName(art.mapping,{componentId,name:value});return n!==value?n:undefined;}):[];
 const turn=turnField(pack),current=turn?turnPlayer(session,turn):'';
 return <>
  {shown.length>0?<SimpleBoardView key={session.id} photos={shown} items={read.items} info={read.info} game={game} mapping={art.mapping} artState={art.state} highlight={highlight} onPhoto={onPhoto}
   layerOf={id=>boardLayer(kindCategory(pack,id))} onPiece={editing?onPiece:undefined} fixing={editing&&(!!paint||!!shownPiece)}
   moveSlot={id=>moveSlotOf(pack,id)} placeOf={placeOf} moving={!paint&&shownPiece&&moving&&same(moving,shownPiece)?moving:null} onPlace={editing&&!paint?onPlace:undefined} onMoveCancel={()=>setMoving(null)} selected={shownPiece} pieceLabel={pieceLabel} disabled={disabled} doubtful={predictions?ref=>isLowConfidence(predictions.get(read.keyFor(ref))):undefined}/>:null}
  {editing&&paint&&<PaintBar paint={paint} definition={definition} kindLabel={id=>read.kindLabel(id)} note={paintNote} disabled={disabled} onPaint={startPaint} onStop={()=>{setPaint(null);setPaintNote('');setPiece(null);}}/>}
  {editing&&!paint&&shownPiece&&(()=>{const v=read.info(shownPiece),key=read.keyFor(shownPiece),readKind=read.readKindFor?read.readKindFor(shownPiece):v.componentId;
   // 종류는 읽은 종류와 같은 물리 분류·같은 영역 안에서만 바꾼다(simpleKinds.compatibleKinds). 읽은 종류를 모르면 공용 종류 전부.
   const kinds=compatibleKinds({pack,definition,readKind,candidates:publicKinds});
   const movable=!!moveSlot(v.componentId)&&!key.startsWith('fix:'),moved=!!fixes?.places?.[key];
   return <PieceFixer key={key} pieceKey={key} name={read.labelFor(shownPiece)} componentId={v.componentId} readKind={readKind??v.componentId} values={v.values} readValues={readValuesOf(key,v.componentId,v.values)} definition={definition} players={session.players} kinds={kinds} anyKinds={publicKinds} kindLabel={id=>read.kindLabel(id)}
    fixes={fixes!} prediction={predictions?.get(key)} disabled={disabled} onFix={next=>onFix!(next)} onPaint={startPaint} onClose={()=>{setPiece(null);setMoving(null);}}
    onMove={movable?()=>setMoving(shownPiece):undefined} slotOf={id=>moveSlotOf(pack,id)} moved={moved} onResetPlace={()=>onFix!(c=>setPlace(c,key,null))}/>;})()}
  {boardState&&<div className={'sb-section sb-board-state'+(shown.length?'':' is-empty')}>{boardState}</div>}
  {afterBoard}
  <CheckList checks={checks} picked={picked??undefined} onPick={key=>setPicked(key,'center')}/>
  <PlayerTable view={view} hands={hands} handKinds={hands&&onHands?handKinds(definition):undefined} kindLabel={id=>read.kindLabel(id)} onHands={onHands} turn={turn?{current,onChange:onTurn}:undefined} disabled={disabled} onStep={onStep}/>
  {handsSlot}
  <PartsGrid tiles={tiles} game={game} packId={pack.id} kindLabel={id=>read.kindLabel(id)} checks={checks} players={session.players} mapping={art.mapping} state={art.state} picked={picked??undefined} scrollBlock={pickBlock} playerColours={playerColours} onPick={key=>setPicked(key,'nearest')}
   fixer={fixes&&onFix&&read.items.length+tiles.length>0?(t,name)=>{const keys=t.refs.map(read.keyFor).filter(Boolean),parts=t.refs.map(r=>{const q=read.info(r).quantity;return {key:read.keyFor(r),count:q&&q>0?q:1};}).filter(p=>p.key);
    const reads=t.refs.map(r=>{const v=read.info(r);return readValuesOf(read.keyFor(r),v.componentId,v.values);});
    return <PartFixer key={t.key} tile={t} keys={keys} parts={parts} reads={reads} name={name} definition={definition} players={session.players} fixes={fixes} disabled={disabled} onFix={next=>{onFix(next);}} onPaint={next=>{startPaint(next);setPickedTile(t.key);}}/>;}:undefined}
   adder={fixes&&onFix&&tiles.length>0?<PartAdder definition={definition} players={session.players} areaComponentIds={publicComponentIds(definition)} kindLabel={id=>read.kindLabel(id)} fixes={fixes} disabled={disabled} onFix={next=>{onFix(next);}}/>:undefined}/>
 </>;
}
