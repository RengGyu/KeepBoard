import './rummikub-workspace.css';
import type {CSSProperties,ReactNode} from 'react';
import type {Assertion,Evidence} from '../shared/types';
import {PhotoLayoutBoard,visiblePhotoItems,photoFallbackReference,type PhotoLayoutItem} from './PhotoLayoutBoard';
import {PhotoReference} from './PhotoReference';
import {RUMMIKUB_COLORS,visibleRummikubFace,projectRummikubRules,rummikubRuleInteractions,type RummikubColor,type RummikubGroup,type RummikubScene,type RummikubTile,type RummikubRuleGroup} from '../shared/rummikub';

// Classic set colors offered for new choices. Older records may still hold 'green'; it is shown as-is and flagged, never rewritten.
export const CLASSIC_COLORS=RUMMIKUB_COLORS;
export const colorNames:Record<RummikubColor,string>={red:'빨강',blue:'파랑',black:'검정',orange:'주황',green:'초록'};
export const colors:Record<RummikubColor,string>={red:'#be443a',blue:'#286eb6',black:'#303844',orange:'#ce7525',green:'#36864b'};
export const isLegacyColor=(color:RummikubColor|null)=>!!color&&!(CLASSIC_COLORS as readonly string[]).includes(color);

// Existing art assets, cropped to the tile body so tiles sit side by side like on a real table.
const NUMBER_TILE='/game-art/games/rummikub/numbers.number-tile.svg#ga--rummikub--numbers--number-tile';
const JOKER_TILE='/game-art/games/rummikub/jokers.joker-tile.svg#ga--rummikub--jokers--joker-tile';
const RACK='/game-art/common/rack.svg#ga--common--rack';

export {pickRummikubSource,boardStyle} from './rummikubViewModel';
export function tileName(tile:RummikubTile){
 const face=visibleRummikubFace(tile);
 if(face.kind==='back')return '뒤집힌 타일';
 if(face.kind==='unknown')return '정체·앞뒤 모름';
 if(face.kind==='joker')return '조커';
 const color=face.color?`${colorNames[face.color]}${isLegacyColor(face.color)?'(색 확인 필요)':''}`:'색 모름';
 return `${color} ${face.number??'숫자 모름'}`;
}
export function groupName(group:RummikubGroup|undefined,index:number,rack:boolean){return group?.label||(rack?`${index+1}번째 줄`:`묶음 ${index+1}`);}

/** One tile drawn from the existing number/joker asset with the number laid over the asset's centre mark. */
export function TileFace({tile,representation}:{tile:RummikubTile;representation?:NonNullable<RummikubRuleGroup['representation']>[string]}){
 const face=visibleRummikubFace(tile),hidden=tile.face!=='front';
 const number=face.kind==='number'?face.number:null,color=face.kind==='number'&&face.color?colors[face.color]:'#64706c';
 return <svg className="rt-face" viewBox="20 8 79 105" aria-hidden="true">
  <use href={face.kind==='joker'&&!hidden?JOKER_TILE:NUMBER_TILE}/>
  {hidden?<rect x="27" y="16" width="62" height="86" rx="3" className="rt-face-back"/>
   :number!=null&&<><rect x="27" y="22" width="62" height="64" fill="#fff9e9"/><text x="58" y="75" textAnchor="middle" fontFamily="Georgia,serif" fontWeight="700" fontSize={number>9?46:54} fill={color}>{number}</text></>}
  {!hidden&&representation&&<g data-rule-representation={tile.id}><title>규칙상 {colorNames[representation.color]} {representation.number}</title><rect x="23" y="89" width="72" height="20" rx="3" fill="#fff9e9" stroke="#16305c"/><text x="59" y="103" textAnchor="middle" fill="#16305c" fontSize="11" fontWeight="700">규칙 {colorNames[representation.color]} {representation.number}</text></g>}
  {!hidden&&face.kind==='number'&&isLegacyColor(face.color)&&<circle cx="86" cy="22" r="9" className="rt-face-flag"/>}
 </svg>;
}

function Meld({tiles,label,onOpen,onTile,disabled,dashed=false,renderTile,inferred=false,representation}:{tiles:RummikubTile[];label:string;onOpen?:()=>void;onTile?:(id:string)=>void;disabled:boolean;dashed?:boolean;renderTile?:(id:string)=>ReactNode;inferred?:boolean;representation?:RummikubRuleGroup['representation']}){
 const labelFor=(tile:RummikubTile)=>tileName(tile)+(representation?.[tile.id]?` · 규칙상 ${colorNames[representation[tile.id].color]} ${representation[tile.id].number}`:'');
 const content=<>{tiles.map(tile=><span className="rt-board-tile" key={tile.id} data-drawing-piece={inferred?tile.id:undefined}>{renderTile?renderTile(tile.id):<TileFace tile={tile} representation={representation?.[tile.id]}/>}</span>)}{!tiles.length&&<span className="rt-board-gap" aria-hidden="true"/>}</>;
 const aria=`${label}: ${tiles.length?tiles.map(labelFor).join(', '):'비어 있음'}`;
 // Each tile is its own tap target (fix it in one more tap); the trailing button edits the whole meld.
 if(onTile)return <span className={`rt-meld is-tappable${dashed?' is-aside':''}`} role="group" aria-label={aria}>{tiles.map((tile,i)=><button type="button" className="rt-board-tile" key={tile.id} data-drawing-piece={inferred?tile.id:undefined} aria-label={`${labelFor(tile)}, ${i+1}번째 타일 고치기`} disabled={disabled} onClick={()=>onTile(tile.id)}>{renderTile?renderTile(tile.id):<TileFace tile={tile} representation={representation?.[tile.id]}/>}</button>)}{onOpen&&<button type="button" className="rt-meld-edit" aria-label={`${label} 편집`} disabled={disabled} onClick={onOpen}><span aria-hidden="true">⋯</span></button>}</span>;
 return onOpen?<button type="button" className={`rt-meld${dashed?' is-aside':''}`} aria-label={aria} disabled={disabled} onClick={onOpen}>{content}</button>:<span className={`rt-meld${dashed?' is-aside':''}`} role="img" aria-label={aria}>{content}</span>;
}

/** Ordered overview: groups/rows and their order only; not photo coordinates. */
export function RummikubBoardView({scene,rack,manual=false,disabled=false,onOpenGroup,onOpenTile,onAddGroup,compact=false,tileSize=56,drawingItems=[],referenceItems=[],evidence=[],onEvidence}:{scene:RummikubScene;rack:boolean;manual?:boolean;disabled?:boolean;onOpenGroup?:(id:string|'loose')=>void;onOpenTile?:(id:string)=>void;onAddGroup?:()=>void;compact?:boolean;tileSize?:number;drawingItems?:readonly PhotoLayoutItem[];referenceItems?:readonly PhotoLayoutItem[];evidence?:readonly Evidence[];onEvidence?:(photo:Evidence)=>void}){
 const rules=projectRummikubRules(scene,{manual});
 const interactions=rummikubRuleInteractions(rules.gaps);
 const ruleNotices=<>
  {interactions.userQuestions.length>0&&<details className="rt-rule-gaps"><summary>확인할 내용 {interactions.userQuestions.length}개</summary>{interactions.userQuestions.map(q=><p className="small muted" key={q.id}>{q.label}</p>)}</details>}
  {interactions.diagnostics.length>0&&<details className="restoration-reading-diagnostics"><summary>판독 상세</summary>{interactions.diagnostics.map(q=><p key={q.id}>{q.label} · {q.reason}</p>)}{onOpenGroup&&rules.gaps.map((gap,i)=><button type="button" className="button text small-button" key={i} disabled={disabled} onClick={()=>onOpenGroup(gap.groupId??'loose')}>원래 묶음 고치기</button>)}</details>}
 </>;
 const ruleLabel=(group:RummikubRuleGroup,index:number)=>group.sourceGroupId===null?`사진 이웃 묶음 ${index+1}`:groupName(scene.groups.find(g=>g.id===group.sourceGroupId),index,rack);
 const open=(id:string|'loose')=>onOpenGroup?()=>onOpenGroup(id):undefined;
 const photoItems=visiblePhotoItems(drawingItems.filter(i=>rules.loose.some(t=>t.id===i.pieceId)&&!scene.groups.some(g=>g.tiles.some(t=>t.id===i.pieceId))),evidence),pictured=new Set(photoItems.map(i=>i.pieceId)),loose=rules.loose.filter(t=>!pictured.has(t.id));
 const renderPhotoTile=(id:string)=>{const tile=rules.loose.find(t=>t.id===id)!,face=visibleRummikubFace(tile),position=photoItems.find(i=>i.pieceId===id)!.position;return face.kind==='unknown'||face.kind==='number'&&(face.number===null||face.color===null)?<PhotoReference photo={evidence.find(e=>e.id===position.evidenceId)} region={position.box}/>:<TileFace tile={tile}/>;};
 const arrangement=<PhotoLayoutBoard tileSize={{width:tileSize,height:tileSize*76/56}} items={photoItems} referenceItems={photoFallbackReference(referenceItems,photoItems,new Set(rules.groups.flatMap(g=>g.tiles.map(t=>t.id))))} evidence={evidence} disabled={disabled} onSelect={onOpenTile} onEvidence={onEvidence} labelFor={id=>tileName(rules.loose.find(t=>t.id===id)!)} renderItem={renderPhotoTile} renderGroup={(ids,select)=><Meld tiles={ids.map(id=>rules.loose.find(t=>t.id===id)!)} label="사진 이웃 배열 · 추정" onTile={select} disabled={disabled} renderTile={renderPhotoTile} inferred/>}/>;
 if(rack)return <div className="rt-rack">
  {arrangement}{ruleNotices}
  {rules.groups.map((group,i)=><div data-rule-kind={group.kind} data-rule-basis={group.basis} className="rt-rack-row" key={group.id}><svg className="rt-ledge" viewBox="8 34 102 78" preserveAspectRatio="none" aria-hidden="true"><use href={RACK}/></svg><Meld representation={group.representation} tiles={group.tiles} label={ruleLabel(group,i)} onOpen={open(group.sourceGroupId??'loose')} onTile={onOpenTile} disabled={disabled}/></div>)}
  {(loose.length>0)&&<div className="rt-aside"><Meld tiles={loose} label="따로 둔 타일" onOpen={open('loose')} onTile={onOpenTile} disabled={disabled} dashed/><span>따로 둔 타일</span></div>}
  {onAddGroup&&<button type="button" className="rt-add-group" disabled={disabled} onClick={onAddGroup}>+ 새 줄</button>}
 </div>;
 return <div className={`rt-table${compact?' is-compact':''}`}>
  {arrangement}{ruleNotices}
  {rules.groups.map((group,i)=><Meld key={group.id} representation={group.representation} tiles={group.tiles} label={ruleLabel(group,i)} onOpen={open(group.sourceGroupId??'loose')} onTile={onOpenTile} disabled={disabled}/>)}
  {(loose.length>0||!compact&&!!onOpenGroup)&&<Meld tiles={loose} label="따로 둔 타일" onOpen={open('loose')} onTile={onOpenTile} disabled={disabled} dashed/>}
  {onAddGroup&&<button type="button" className="rt-add-group" disabled={disabled} onClick={onAddGroup}>+ 묶음</button>}
 </div>;
}
