import {useEffect,useState} from 'react';
import {artGameId} from './artResolver';
import {loadArtMapping} from './artLoader';
import type {Player,SessionView} from '../shared/types';
import type {ArtMapping} from './artResolver';
import {observedColorCSS} from '../shared/playerColors';
import {GameComponentArt} from './GameComponentArt';
import {turnField,turnPlayer,artNumberFor,artColorFor,artVariantFor,partName,partTiles,tallyItems,tallyValue,type PartTile,type TallyItem} from './simpleBoardParts';
import {SimpleBoardView} from './SimpleBoardView';
import type {PhotoDefinition} from '../shared/lightweightRecognition';
import {colourName} from '../shared/colourWords';
import {colourLabel} from '../shared/valueLabels';
import {readoutColor} from './pieceReadoutArt';
import {addOne,removeOne,setValue,type SimpleFixes,type FixValue} from './simpleFixes';
import {handKinds,handTotal,stepHand,type Hands,type HandKind,type HandValue} from './simpleHands';
import {simpleChecks,type SimpleCheck} from './simpleChecks';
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

/** 차례: 플레이어 말(자리 순서 숫자)을 한 줄에 둔다. 넘치면 다음 줄로 내려간다(가로 스크롤 없음). 누르면 바로 저장한다. */
export function TurnRow({players,current,disabled,onChange}:{players:readonly Player[];current:string;disabled:boolean;onChange:(id:string|null)=>void}){
 const at=players.findIndex(p=>p.id===current),who=at>=0?players[at]:undefined;
 return <section className="sb-section sb-turn" aria-label="차례">
  <div className="sb-turn-head"><h2>차례</h2><span className="sb-turn-now">{who?<><Pawn color={who.color} text={String(at+1)} size={22}/><span>{who.name||at+1+'번'}</span></>:<><Pawn text="?" size={22}/><span className="sb-muted">모름</span></>}</span></div>
  <div className="sb-pawns" role="radiogroup" aria-label="누구 차례">
   {players.map((p,i)=><button type="button" key={p.id} role="radio" aria-checked={p.id===current} aria-label={`${i+1}번 ${p.name||''} 차례`} className={'sb-pawn-button'+(p.id===current?' is-current':'')} disabled={disabled} onClick={()=>onChange(p.id===current?null:p.id)}><Pawn color={p.color} text={String(i+1)}/><span className="sb-pawn-name">{p.name||i+1+'번'}</span></button>)}
  </div>
 </section>;
}

/**
 * 플레이어별 정보: 플레이어 × 항목의 작은 칸 격자. 칸을 누르면 고르고, 아래 −/＋ 한 번으로 1씩 바꿔 바로 저장한다.
 * 항목은 게임팩의 공개 플레이어 숫자 필드에서 찾고, 점수 항목이 없으면 "승점"을 더한다(simpleBoardParts.tallyItems).
 */
export function PlayerTally({view,disabled,onStep}:{view:SessionView;disabled:boolean;onStep:(item:TallyItem,playerId:string,step:number)=>void}){
 const {session,pack}=view,items=tallyItems(pack),[picked,setPicked]=useState<{item:string;player:string}|null>(null);
 if(!session.players.length||!items.length)return null;
 const item=items.find(i=>i.key===picked?.item),player=session.players.find(p=>p.id===picked?.player);
 const value=item&&player?tallyValue(session,item,player.id):null;
 return <section className="sb-section sb-tally" aria-label="플레이어 정보">
  <h2>플레이어 정보</h2>
  <table className="sb-tally-grid" style={{['--sb-cols' as string]:items.length}}>
   <thead><tr><th scope="col" aria-label="플레이어"/>{items.map(i=><th scope="col" key={i.key}>{i.label}</th>)}</tr></thead>
   <tbody>{session.players.map((p,row)=><tr key={p.id}><th scope="row"><span className="sb-tally-who"><Pawn color={p.color} text={String(row+1)} size={24}/><span className="sb-tally-name">{p.name||row+1+'번'}</span></span></th>
    {items.map(i=>{const v=tallyValue(session,i,p.id),on=picked?.item===i.key&&picked.player===p.id;return <td key={i.key}><button type="button" className={'sb-cell'+(on?' is-picked':'')+(v===null?' is-unknown':'')} aria-pressed={on} aria-label={`${p.name||row+1+'번'} ${i.label} ${v??'모름'}`} onClick={()=>setPicked(on?null:{item:i.key,player:p.id})}>{v??'–'}</button></td>;})}
   </tr>)}</tbody>
  </table>
  {item&&player?<div className="sb-stepper" role="group" aria-label={`${player.name} ${item.label}`}>
   <span className="sb-stepper-label"><Pawn color={player.color} text={String(session.players.indexOf(player)+1)} size={20}/>{item.label}</span>
   <button type="button" className="sb-step" aria-label="1 줄이기" disabled={disabled||value===0} onClick={()=>onStep(item,player.id,-1)}>−</button>
   <output className="sb-step-value">{value??'–'}</output>
   <button type="button" className="sb-step" aria-label="1 늘리기" disabled={disabled} onClick={()=>onStep(item,player.id,1)}>＋</button>
  </div>:null}
 </section>;
}

/** 부품: 그림 + 이름 + 개수의 작은 칸 격자. 그림 표가 없거나 그 종류가 없으면 이름만. 칸을 누르면 판에서 그 자리를 표시한다. */
export function PartsGrid({tiles,game,mapping,state,picked,onPick,fixer,adder}:{tiles:readonly PartTile[];game:string;mapping?:ArtMapping;state:'loading'|'ready'|'failed';picked?:string;onPick:(key:string|null)=>void;
 /** 고른 칸 아래에 붙는 고치기 칸. */fixer?:(tile:PartTile,name:string)=>import('react').ReactNode;/** 목록 끝의 부품 추가. */adder?:import('react').ReactNode}){
 if(!tiles.length&&!adder)return null;
 const total=tiles.reduce((n,t)=>n+t.count,0);
 return <section className="sb-section sb-parts" aria-label="부품">
  <h2>부품 <span className="sb-count">{total}</span></h2>
  <ul className="sb-part-grid">{tiles.map(t=>{const variant=mapping?artVariantFor(mapping,t.componentId,t.values):undefined,on=picked===t.key;
   return <li key={t.key}><button type="button" className={'sb-part'+(on?' is-picked':'')} aria-pressed={on} onClick={()=>onPick(on?null:t.key)}>
    {variant&&t.componentId?<span className="sb-part-art"><GameComponentArt game={game} mapping={mapping} componentId={t.componentId} kind={t.componentId} variant={variant} color={artColorFor(t.values)} number={artNumberFor(t.values)} size={40} label={partName(mapping,t)}/></span>:state==='loading'&&mapping===undefined?<span className="sb-part-art is-loading" aria-hidden="true"/>:null}
    <span className="sb-part-name">{partName(mapping,t)}</span><span className="sb-part-count">×{t.count}</span>
   </button></li>;})}</ul>
  {(()=>{const t=tiles.find(x=>x.key===picked);return t&&fixer?fixer(t,partName(mapping,t)):null;})()}
  {adder}
 </section>;
}

/**
 * 확인 필요(28회차): 읽은 부품 수가 게임팩 개수 규칙과 어긋난 곳. 값은 바꾸지 않고 알리기만 한다.
 * 줄을 누르면 그 부품 칸을 골라 판에 표시하고 아래 부품 목록에서 고칠 수 있게 한다.
 */
export function CheckList({checks,picked,onPick}:{checks:readonly SimpleCheck[];picked?:string;onPick:(key:string|null)=>void}){
 if(!checks.length)return null;
 return <section className="sb-section sb-checks" aria-label="확인 필요">
  <h2>확인 필요 <span className="sb-count">{checks.length}</span></h2>
  <p className="sb-caption">게임 규칙과 개수가 맞지 않아요. 판이 실제로 그렇다면 그대로 두세요.</p>
  <ul className="sb-check-list">{checks.map((c,i)=><li key={i}>{c.tileKey?<button type="button" className={'sb-check'+(picked===c.tileKey?' is-picked':'')} aria-pressed={picked===c.tileKey} onClick={()=>onPick(picked===c.tileKey?null:c.tileKey!)}>{c.text}</button>:<span className="sb-check">{c.text}</span>}</li>)}</ul>
 </section>;
}

/** 고를 수 있는 값의 보이는 이름: 촬영 정의의 이름표. 이름표가 값 그대로(영어 색 등)면 우리말 색 이름. */
function optionLabel(o:{value:unknown;label?:string}){const v=String(o.value),l=o.label??v;return l!==v?l:readoutColor(v)?.label??colourLabel(v)??v;}
/** 한 종류에서 사람이 고를 수 있는 속성: 촬영 정의의 값 목록이 있는 것(보이는 면 제외). */
/** 공용 영역(사진으로 읽는 곳)의 종류들. */
export function publicComponentIds(definition:PhotoDefinition|undefined){return [...new Set((definition?.areas??[]).filter(a=>a.partition==='common_public').flatMap(a=>a.componentIds))];}
export function choosableProperties(definition:PhotoDefinition|undefined,componentId:string|null){
 const c=definition?.components.find(x=>x.id===componentId);
 return (c?.properties??[]).flatMap(p=>(p as any).type==='enum'&&p.id!=='face'&&Array.isArray((p as any).options)?[{id:p.id,label:p.label,options:(p as any).options as {value:string|number;label?:string}[]}]:[]);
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

/** 고른 부품 칸 고치기: 값 바꾸기(촬영 정의의 값 목록), 색 바꾸기(플레이어 색), 하나 빼기, 하나 더. 누르면 바로 저장한다. */
export function PartFixer({tile,keys,definition,players,fixes,disabled,onFix,name}:{tile:PartTile;keys:readonly string[];definition?:PhotoDefinition;players:readonly Player[];fixes:SimpleFixes;disabled:boolean;onFix:(next:SimpleFixes)=>void;name:string}){
 const props=choosableProperties(definition,tile.componentId),colour=playerColourChoice(players,tile.values);
 const set=(id:string,raw:string,options:{value:FixValue}[])=>{const o=options.find(x=>String(x.value)===raw);if(o)onFix(setValue(fixes,keys,id,o.value));};
 return <div className="sb-fixer" role="group" aria-label={`${name} 고치기`}>
  <p className="sb-fixer-title"><b>{name}</b> ×{tile.count}</p>
  {props.map(p=>{const now=tile.values[p.id];return <label key={p.id} className="sb-fixer-field"><span>{p.label}</span>
   <select disabled={disabled} value={now===undefined?'':String(now)} onChange={e=>set(p.id,e.target.value,p.options)}>{now===undefined&&<option value="">모름</option>}{p.options.map(o=><option key={String(o.value)} value={String(o.value)}>{optionLabel(o)}</option>)}</select></label>;})}
  {colour&&<label className="sb-fixer-field"><span>색</span><select disabled={disabled} value={colour.now} onChange={e=>onFix(setValue(fixes,keys,'observedColor',e.target.value))}>{colour.choices.map(c=><option key={c} value={c}>{readoutColor(c)?.label??colourLabel(c)??c}</option>)}</select></label>}
  <div className="sb-stepper" role="group" aria-label={`${name} 개수`}>
   <span className="sb-stepper-label">개수</span>
   <button type="button" className="sb-step" aria-label="하나 빼기" disabled={disabled||tile.count<1} onClick={()=>onFix(removeOne(fixes,keys))}>−</button>
   <output className="sb-step-value">{tile.count}</output>
   <button type="button" className="sb-step" aria-label="하나 더" disabled={disabled||!tile.componentId} onClick={()=>tile.componentId&&onFix(addOne(fixes,tile.componentId,tile.values,newFixId))}>＋</button>
  </div>
 </div>;
}
/** 사진에서 놓친 종류를 더한다: 종류를 고르면 값 없이 하나가 생기고, 그 칸을 눌러 값을 고른다. 플레이어 색이 있으면 색도 고를 수 있다. */
export function PartAdder({definition,players,areaComponentIds,kindLabel,fixes,disabled,onFix}:{definition?:PhotoDefinition;players:readonly Player[];areaComponentIds:readonly string[];kindLabel:(id:string)=>string;fixes:SimpleFixes;disabled:boolean;onFix:(next:SimpleFixes)=>void}){
 const [open,setOpen]=useState(false),[kind,setKind]=useState(''),[colour,setColour]=useState('');
 const kinds=areaComponentIds.filter(id=>definition?.components.some(c=>c.id===id&&c.properties.length>0));
 if(!kinds.length)return null;
 const hasColour=!!definition?.components.find(c=>c.id===kind)?.properties.some(p=>p.id==='observedColor')&&players.length>0;
 if(!open)return <button type="button" className="button text small-button sb-add-part" disabled={disabled} onClick={()=>setOpen(true)}>＋ 부품 추가</button>;
 return <div className="sb-fixer" role="group" aria-label="부품 추가">
  <label className="sb-fixer-field"><span>종류</span><select value={kind} onChange={e=>setKind(e.target.value)}><option value="">고르기</option>{kinds.map(id=><option key={id} value={id}>{kindLabel(id)}</option>)}</select></label>
  {hasColour&&<label className="sb-fixer-field"><span>색</span><select value={colour} onChange={e=>setColour(e.target.value)}><option value="">없음</option>{[...new Set(players.map(p=>colourFamily(p.color)).filter((c):c is string=>!!c))].map(c=><option key={c} value={c}>{readoutColor(c)?.label??colourLabel(c)??c}</option>)}</select></label>}
  <div className="button-row"><button type="button" className="button secondary" onClick={()=>{setOpen(false);setKind('');setColour('');}}>닫기</button>
   <button type="button" className="button primary" disabled={disabled||!kind} onClick={()=>{onFix(addOne(fixes,kind,hasColour&&colour?{observedColor:colour}:{},newFixId));setOpen(false);setKind('');setColour('');}}>더하기</button></div>
 </div>;
}

/** 손패 한 줄의 이름: 종류 이름 + 값 이름(촬영 정의의 이름표, 영어 색이면 우리말). */
export function handEntryLabel(kind:HandKind|undefined,kindName:string,values:Record<string,HandValue>){
 const parts=(kind?.properties??[]).flatMap(p=>{const v=values[p.id];if(v===undefined)return [];const o=p.options.find(x=>x.value===v);return [o?optionLabel(o):String(v)];});
 return parts.length?(kind&&kind.properties.length===1&&kind.properties[0].options.some(o=>o.label!==String(o.value))?parts.join(' · '):`${kindName} · ${parts.join(' · ')}`):kindName;
}
/**
 * 개인 패(사용자 결정 2026-12-14): 플레이어마다 손에 든 것을 적는다. 평소에는 장수만 보이고, 누르면 그 사람 것만 펼쳐진다.
 * 적을 수 있는 것은 촬영 정의의 개인 영역에서 온다(카탄 자원·개발 카드, 루미큐브 받침대 타일). 누르면 바로 저장한다.
 */
export function HandsSection({players,kinds,hands,kindLabel,disabled,onHands}:{players:readonly Player[];kinds:readonly HandKind[];hands:Hands;kindLabel:(id:string)=>string;disabled:boolean;onHands:(next:Hands)=>void}){
 const [open,setOpen]=useState<string|null>(null);
 if(!players.length||!kinds.length)return null;
 const player=players.find(p=>p.id===open);
 return <section className="sb-section sb-hands" aria-label="개인 패">
  <h2>개인 패</h2>
  <ul className="sb-hand-list">{players.map((p,i)=><li key={p.id}><button type="button" className={'sb-hand-who'+(open===p.id?' is-picked':'')} aria-expanded={open===p.id} onClick={()=>setOpen(open===p.id?null:p.id)}>
   <Pawn color={p.color} text={String(i+1)} size={24}/><span className="sb-tally-name">{p.name||i+1+'번'}</span><span className="sb-hand-total">{handTotal(hands,p.id)}장</span></button></li>)}</ul>
  {player&&<HandPanel player={player} kinds={kinds} entries={hands[player.id]??[]} kindLabel={kindLabel} disabled={disabled} onEntries={next=>onHands({...hands,[player.id]:next})} onClose={()=>setOpen(null)}/>}
 </section>;
}
/** 한 사람의 패 적기(줄마다 −/＋, 종류·값을 골라 더하기). 간단 화면의 개인 패와 초대 방의 패(src/RoomHands.tsx)가 함께 쓴다. */
export function HandPanel({player,kinds,entries,kindLabel,disabled,onEntries,onClose,title,children}:{player:Player;kinds:readonly HandKind[];entries:readonly import('./simpleHands').HandEntry[];kindLabel:(id:string)=>string;disabled:boolean;onEntries:(next:import('./simpleHands').HandEntry[])=>void;onClose:()=>void;
 /** 제목 줄을 바꾼다(없으면 "누구의 패 · 다른 사람이 보지 않을 때 적어 주세요"). */title?:import('react').ReactNode;/** 제목 아래에 붙는 것(대신 찍기 안내 등). */children?:import('react').ReactNode}){
 const [kindId,setKindId]=useState(''),[draft,setDraft]=useState<Record<string,string>>({});
 const kind=kinds.find(k=>k.componentId===(kindId||kinds[0]?.componentId));if(!kind)return null;
 const chosen=Object.fromEntries(kind.properties.map(p=>{const o=p.options.find(x=>String(x.value)===(draft[p.id]??''));return [p.id,o?.value];}).filter(([,v])=>v!==undefined)) as Record<string,HandValue>;
 const ready=kind.properties.every(p=>chosen[p.id]!==undefined),step=(componentId:string,values:Record<string,HandValue>,by:1|-1)=>onEntries(stepHand({[player.id]:[...entries]},player.id,componentId,values,by)[player.id]??[]);
 return <div className="sb-fixer" role="group" aria-label={`${player.name} 개인 패`}>
   <p className="sb-fixer-title">{title??<><b>{player.name}</b>의 패 · 다른 사람이 보지 않을 때 적어 주세요</>}</p>
   {children}
   {entries.length?<ul className="sb-hand-entries">{entries.map((e,i)=>{const k=kinds.find(x=>x.componentId===e.componentId),label=handEntryLabel(k,kindLabel(e.componentId),e.values);
    return <li key={i} className="sb-stepper"><span className="sb-stepper-label">{label}</span>
     <button type="button" className="sb-step" aria-label={`${label} 하나 빼기`} disabled={disabled} onClick={()=>step(e.componentId,e.values,-1)}>−</button>
     <output className="sb-step-value">{e.count}</output>
     <button type="button" className="sb-step" aria-label={`${label} 하나 더`} disabled={disabled} onClick={()=>step(e.componentId,e.values,1)}>＋</button></li>;})}</ul>:<p className="sb-muted">아직 적은 패가 없어요</p>}
   {kinds.length>1&&<label className="sb-fixer-field"><span>종류</span><select value={kind.componentId} onChange={e=>{setKindId(e.target.value);setDraft({});}}>{kinds.map(k=><option key={k.componentId} value={k.componentId}>{kindLabel(k.componentId)}</option>)}</select></label>}
   {kind.properties.map(p=><label key={p.id} className="sb-fixer-field"><span>{p.label}</span><select value={draft[p.id]??''} onChange={e=>setDraft({...draft,[p.id]:e.target.value})}><option value="">고르기</option>{p.options.map(o=><option key={String(o.value)} value={String(o.value)}>{optionLabel(o)}</option>)}</select></label>)}
   <div className="button-row"><button type="button" className="button secondary" onClick={onClose}>접기</button><button type="button" className="button primary" disabled={disabled||!ready} onClick={()=>step(kind.componentId,chosen,1)}>＋ 패에 더하기</button></div>
  </div>;
}

/**
 * 간단 화면 본문: 보드 → 확인 필요 → 차례 → 플레이어 정보 → 부품. 각 구역은 화면 폭 전체를 쓰는 최상위 구역이다(서로 겹쳐 담지 않는다).
 * 보드가 아직 없을 때(저장 전·읽는 중·못 읽음)는 보드 자리에 그 상태를 보여 준다.
 */
export function SimpleBoardContent({view,photos,read,boardState,disabled,onTurn,onStep,onPhoto,definition,fixes,onFix,hands,onHands,handsSlot}:{
 /** 개인 패 자리에 대신 놓을 것(초대 방의 패, src/RoomHands.tsx). */handsSlot?:import('react').ReactNode;
 view:SessionView;photos:readonly import('../shared/types').Evidence[];read:import('./simpleBoard').SimpleRead;
 /** 보드 자리에 대신 보여 줄 상태(저장 전 안내, 읽는 중, 못 읽음). 보드가 있으면 보드 아래에 붙는다. */boardState?:import('react').ReactNode;
 disabled:boolean;onTurn:(id:string|null)=>void;onStep:(item:TallyItem,playerId:string,step:number)=>void;onPhoto:(photo:import('../shared/types').Evidence)=>void;
 /** 고치기(사용자 결정 2026-12-14). 없으면 부품 칸은 자리만 보여 준다. */definition?:PhotoDefinition;fixes?:SimpleFixes;onFix?:(next:SimpleFixes)=>void;
 /** 개인 패 기록(사용자 결정 2026-12-14). 없으면 보이지 않는다. */hands?:Hands;onHands?:(next:Hands)=>void;
}){
 const {session,pack}=view,game=pack.runtime?.source.gameId??pack.id,art=useArtMapping(game),[picked,setPicked]=useState<string|null>(null);
 const tiles=partTiles(read.items,read.info,read.labelFor,read.kindLabel),highlight=tiles.find(t=>t.key===picked)?.refs;
 const checks=simpleChecks(pack.id,tiles,id=>read.kindLabel(id),definition,session.players.flatMap(p=>{const c=colourFamily(p.color);return c?[c]:[];}));
 const withItems=photos.filter(p=>read.items.some(i=>i.evidenceId===p.id)),shown=withItems.length?withItems:photos;
 const turn=turnField(pack),current=turn?turnPlayer(session,turn):'';
 return <>
  {shown.length>0?<SimpleBoardView key={session.id} photos={shown} items={read.items} info={read.info} game={game} mapping={art.mapping} artState={art.state} highlight={highlight} onPhoto={onPhoto}/>:null}
  {boardState&&<div className={'sb-section sb-board-state'+(shown.length?'':' is-empty')}>{boardState}</div>}
  <CheckList checks={checks} picked={picked??undefined} onPick={setPicked}/>
  {turn&&session.players.length>0&&<TurnRow players={session.players} current={current} disabled={disabled} onChange={onTurn}/>}
  <PlayerTally view={view} disabled={disabled} onStep={onStep}/>
  {handsSlot}
  {hands&&onHands&&<HandsSection players={session.players} kinds={handKinds(definition)} hands={hands} kindLabel={id=>read.kindLabel(id)} disabled={disabled} onHands={onHands}/>}
  <PartsGrid tiles={tiles} game={game} mapping={art.mapping} state={art.state} picked={picked??undefined} onPick={setPicked}
   fixer={fixes&&onFix&&read.items.length+tiles.length>0?(t,name)=>{const keys=t.refs.map(read.keyFor).filter(Boolean);return <PartFixer key={t.key} tile={t} keys={keys} name={name} definition={definition} players={session.players} fixes={fixes} disabled={disabled} onFix={next=>{onFix(next);}}/>;}:undefined}
   adder={fixes&&onFix&&tiles.length>0?<PartAdder definition={definition} players={session.players} areaComponentIds={publicComponentIds(definition)} kindLabel={id=>read.kindLabel(id)} fixes={fixes} disabled={disabled} onFix={next=>{onFix(next);}}/>:undefined}/>
 </>;
}
