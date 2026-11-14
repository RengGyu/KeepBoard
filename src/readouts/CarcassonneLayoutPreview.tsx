import React from 'react';
import type {ReactNode} from 'react';
import type {GamePack} from '../../shared/types';
import type {GenericPiece,GenericRecord} from '../../shared/genericRecord';
import {carcassonneLayout,type TileView} from '../../shared/readouts/carcassonneLayout';
import './game-detail-readout.css';
const gridBounds=(tiles:readonly TileView[])=>{const xs=tiles.map(t=>t.x),ys=tiles.map(t=>t.y),minX=Math.min(...xs),minY=Math.min(...ys),w=Math.max(...xs)-minX+1,h=Math.max(...ys)-minY+1;return {minX,minY,w,h,safe:tiles.length>0&&w<=50&&h<=50};};
/** Validated planner coordinates are display inputs; they never become manual readout values. */
export interface CarcassonneDisplayTile {assertionId:string;piece:GenericPiece;x:number;y:number;rotationDegrees:number|null}
/** Only handled coordinates take precedence over the existing source-photo fallback. */
export function carcassonnePreviewIds(pack:GamePack,record:GenericRecord){const {tiles}=carcassonneLayout(pack,record);return gridBounds(tiles).safe?tiles.map(t=>t.piece.id):[];}
/** The outline is a coordinate index, NOT a reconstructed printed Carcassonne tile face. */
export function CarcassonneLayoutPreview({pack,record,renderArt,onSelect,disabled=false,displayTiles,onSelectRef}:{pack:GamePack;record:GenericRecord;renderArt?:(p:GenericPiece)=>ReactNode;onSelect?:(id:string)=>void;disabled?:boolean;displayTiles?:readonly CarcassonneDisplayTile[];onSelectRef?:(ref:{assertionId:string;pieceId:string})=>void}){
 const sourceModel=carcassonneLayout(pack,record),tiles:(TileView&Partial<Pick<CarcassonneDisplayTile,'assertionId'|'rotationDegrees'>>)[]=displayTiles?.map(t=>({...t,features:[],followers:[]}))??sourceModel.tiles,model={...sourceModel,tiles};if(!model.tiles.length)return null;
 const {minX,minY,w,h,safe}=gridBounds(model.tiles);
 // Sparse coordinates cannot allocate unbounded CSS columns or unreadably huge SVGs.
 if(!safe)return <p className="gdr-help">좌표 범위가 넓어 목록으로 표시해요. 원본과 좌표값은 유지됩니다.</p>;
 return <section className="gdr-layout" aria-label={displayTiles?'관계 기준 상대 지도':'카르카손 기록 좌표'}><h4>{displayTiles?'상대 지도':'타일·미플 연결'}</h4><p className="gdr-help">{displayTiles?'관계로 연결한 상대 지도 · 정식 칸 주소와 구별해요.':'직접 확인한 칸 좌표 · 지형의 실제 모양은 원본 사진에서 확인해요.'}</p>
 {!displayTiles&&model.collisions.length>0&&<p role="alert">같은 칸에 기록한 별개 타일이 있어요. 어느 타일도 자동 삭제하지 않았어요.</p>}
 <div className="gdr-grid-scroll"><div className="gdr-grid" style={{gridTemplateColumns:`repeat(${w},112px)`,gridTemplateRows:`repeat(${h},auto)`}}>
 {model.tiles.map(t=>{const ref=t.assertionId?{assertionId:t.assertionId,pieceId:t.piece.id}:undefined;return <button type="button" key={JSON.stringify([ref?.assertionId,t.piece.id])} className="gdr-grid-tile" disabled={disabled} data-drawing-piece={ref?.pieceId} data-assertion-id={ref?.assertionId} data-source-rotation={t.rotationDegrees??undefined} style={{gridColumn:t.x-minX+1,gridRow:t.y-minY+1}} onClick={()=>ref&&onSelectRef?onSelectRef(ref):onSelect?.(t.piece.id)} aria-label={`${t.piece.label||(displayTiles?pack.runtime?.components.find(c=>c.id===t.piece.componentId)?.name??'실물':'타일')} · ${t.x}, ${t.y}`}>
 <small>{t.x}, {t.y}</small>{displayTiles&&<small>{t.rotationDegrees===null?'회전 ?':`관측 회전 ${t.rotationDegrees}°`}</small>}{renderArt?.(t.piece)}<strong>{t.piece.label||(displayTiles?pack.runtime?.components.find(c=>c.id===t.piece.componentId)?.name??'실물':'지형 타일')}</strong>
 {t.followers.map(f=><span key={f.piece.id}>{f.piece.label||'미플'} → {f.feature?.label||'내부 위치 모름'}</span>)}
 </button>;})}
 </div></div>{!displayTiles&&model.unmappedIds.length>0&&<p className="gdr-help">정확한 칸 좌표가 없는 타일 {model.unmappedIds.length}개는 기존 배치와 원본에 남아 있어요.</p>}
 </section>;
}
