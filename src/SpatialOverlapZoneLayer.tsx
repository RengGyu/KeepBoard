import type {GenericPiece} from '../shared/genericRecord';
import type {GamePack} from '../shared/types';
import type {SpatialOverlapZone} from '../shared/spatialOverlapZones';
import {gameReadoutView} from '../shared/readouts/registry';
import {CompactName} from './CompactName';
import './spatial-overlap-zones.css';

export interface SpatialOverlapMember {
 assertionId?:string;piece:GenericPiece;instanceKey:string;zone:SpatialOverlapZone;
}
/** Each button remains one original saved object. Rows are a display collection,
 * explicitly not a guessed physical stacking order or a finite inventory.
 */
export function SpatialOverlapZoneLayer({members,bounds,pack,busy,selected,onSelect}:{
 members:readonly SpatialOverlapMember[];bounds:readonly[number,number,number,number];
 pack:GamePack;busy:boolean;selected?:string;onSelect:(pieceId:string)=>void;
}) {
 const groups=new Map<string,SpatialOverlapMember[]>();
 for(const member of members){const key=JSON.stringify([member.instanceKey,member.zone.id]);groups.set(key,[...(groups.get(key)??[]),member]);}
 const [vx,vy,vw,vh]=bounds;
 return <>{[...groups].map(([key,all])=>{
  const zone=all[0].zone,[x,y,w,h]=zone.bounds;
  return <section key={key} className="spatial-overlap-zone" data-overlap-zone={zone.id}
   data-source-anchor={zone.sourceAnchorAddress} data-overlap-cardinality={zone.cardinality}
   aria-label={zone.label+' · 겹침 순서 미확인'}
   style={{left:(x-vx)/vw*100+'%',top:(y-vy)/vh*100+'%',width:w/vw*100+'%',height:h/vh*100+'%'}}>
   <span className="spatial-overlap-zone-label">{zone.shortLabel}</span>
   <span className="spatial-overlap-direction">{zone.rotationDegrees}°</span>
   <div className="spatial-overlap-zone-members">{all.map(({piece,assertionId,zone:memberZone})=>{
    const readout=gameReadoutView(pack,piece).readout;
    const rows=zone.displayPropertyIds.flatMap(id=>{
     const value=readout?.values[id],source=readout?.sources?.[id];return value!==null&&value!==undefined&&(source==='observation'||source==='user')?[{id,value}]:[];
    });
    return <button type="button" key={piece.id} className="spatial-overlap-member"
     data-drawing-piece={piece.id} data-assertion-id={assertionId} data-overlap-zone={zone.id}
     data-source-rotation={zone.rotationDegrees} data-source-observation={memberZone.source.observationRef}
     aria-pressed={selected===piece.id} aria-label={zone.label+' · 보이는 실물 · '+rows.map(row=>String(row.value)).join(' · ')}
     disabled={busy} onClick={()=>onSelect(piece.id)}>
     {rows.length?rows.map(row=><CompactName key={row.id} data-compact-property={row.id}>{typeof row.value==='string'?row.value:JSON.stringify(row.value)}</CompactName>):<span>보이는 값 미확인</span>}
    </button>;
   })}</div>
  </section>;
 })}</>;
}

export function SpatialOverlapLegend({members}:{members:readonly SpatialOverlapMember[]}){
 return members.length?<p className="spatial-overlap-legend">겹침 자리 · 보이는 실물 {members.length}개 · 앞뒤 순서 미확인</p>:null;
}
