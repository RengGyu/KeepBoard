import {useEffect,useState} from 'react';
import {artGameId} from './artResolver';
import {loadArtMapping} from './artLoader';
import type {Player,SessionView} from '../shared/types';
import type {ArtMapping} from './artResolver';
import {observedColorCSS} from '../shared/playerColors';
import {GameComponentArt} from './GameComponentArt';
import {turnField,turnPlayer,artNumberFor,artColorFor,artVariantFor,partName,partTiles,tallyItems,tallyValue,type PartTile,type TallyItem} from './simpleBoardParts';
import {SimpleBoardView} from './SimpleBoardView';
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
export function PartsGrid({tiles,game,mapping,state,picked,onPick}:{tiles:readonly PartTile[];game:string;mapping?:ArtMapping;state:'loading'|'ready'|'failed';picked?:string;onPick:(key:string|null)=>void}){
 if(!tiles.length)return null;
 const total=tiles.reduce((n,t)=>n+t.count,0);
 return <section className="sb-section sb-parts" aria-label="부품">
  <h2>부품 <span className="sb-count">{total}</span></h2>
  <ul className="sb-part-grid">{tiles.map(t=>{const variant=mapping?artVariantFor(mapping,t.componentId,t.values):undefined,on=picked===t.key;
   return <li key={t.key}><button type="button" className={'sb-part'+(on?' is-picked':'')} aria-pressed={on} onClick={()=>onPick(on?null:t.key)}>
    {variant&&t.componentId?<span className="sb-part-art"><GameComponentArt game={game} mapping={mapping} componentId={t.componentId} kind={t.componentId} variant={variant} color={artColorFor(t.values)} number={artNumberFor(t.values)} size={40} label={partName(mapping,t)}/></span>:state==='loading'&&mapping===undefined?<span className="sb-part-art is-loading" aria-hidden="true"/>:null}
    <span className="sb-part-name">{partName(mapping,t)}</span><span className="sb-part-count">×{t.count}</span>
   </button></li>;})}</ul>
 </section>;
}

/**
 * 간단 화면 본문: 보드 → 차례 → 플레이어 정보 → 부품. 각 구역은 화면 폭 전체를 쓰는 최상위 구역이다(서로 겹쳐 담지 않는다).
 * 보드가 아직 없을 때(저장 전·읽는 중·못 읽음)는 보드 자리에 그 상태를 보여 준다.
 */
export function SimpleBoardContent({view,photos,read,boardState,disabled,onTurn,onStep,onPhoto}:{
 view:SessionView;photos:readonly import('../shared/types').Evidence[];read:import('./simpleBoard').SimpleRead;
 /** 보드 자리에 대신 보여 줄 상태(저장 전 안내, 읽는 중, 못 읽음). 보드가 있으면 보드 아래에 붙는다. */boardState?:import('react').ReactNode;
 disabled:boolean;onTurn:(id:string|null)=>void;onStep:(item:TallyItem,playerId:string,step:number)=>void;onPhoto:(photo:import('../shared/types').Evidence)=>void;
}){
 const {session,pack}=view,game=pack.runtime?.source.gameId??pack.id,art=useArtMapping(game),[picked,setPicked]=useState<string|null>(null);
 const tiles=partTiles(read.items,read.info,read.labelFor,read.kindLabel),highlight=tiles.find(t=>t.key===picked)?.refs;
 const withItems=photos.filter(p=>read.items.some(i=>i.evidenceId===p.id)),shown=withItems.length?withItems:photos;
 const turn=turnField(pack),current=turn?turnPlayer(session,turn):'';
 return <>
  {shown.length>0?<SimpleBoardView key={session.id} photos={shown} items={read.items} info={read.info} game={game} mapping={art.mapping} artState={art.state} highlight={highlight} onPhoto={onPhoto}/>:null}
  {boardState&&<div className={'sb-section sb-board-state'+(shown.length?'':' is-empty')}>{boardState}</div>}
  {turn&&session.players.length>0&&<TurnRow players={session.players} current={current} disabled={disabled} onChange={onTurn}/>}
  <PlayerTally view={view} disabled={disabled} onStep={onStep}/>
  <PartsGrid tiles={tiles} game={game} mapping={art.mapping} state={art.state} picked={picked??undefined} onPick={setPicked}/>
 </>;
}
