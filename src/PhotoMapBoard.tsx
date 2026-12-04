import {useEffect,useRef,useState,type PointerEvent} from 'react';
import type {Evidence} from '../shared/types';
import {pinLayer,type PinItem} from '../shared/pinLayer';
import type {PhotoMapDeclaration,PhotoMapPieceInfo} from '../shared/photoMapProjection';
import {readoutColor} from './pieceReadoutArt';
import './photo-map-board.css';

type Ref=Pick<PinItem,'assertionId'|'pieceId'>;
const sameRef=(a:Ref|undefined,b:Ref)=>!!a&&a.assertionId===b.assertionId&&a.pieceId===b.pieceId;
/** PANEL: 배율 1일 때 사진 폭(px). */
const PANEL=340,ZOOM_MAX=4;
/** 확실하지 않은 이름: "?"는 한 번만. */
export const unsureLabel=(label:string)=>label==='?'||label.endsWith(' ?')?label:label+' ?';
/** 묶음 줄(개수 2 이상)의 이름표: 개수가 이미 보이면 그대로, 아니면 "×n"을 붙인다. */
export const countLabel=(label:string,quantity:number|null|undefined)=>quantity&&quantity>=2&&!new RegExp('(^|[^0-9])'+quantity+'([^0-9]|$)').test(label)?label+' ×'+quantity:label;

/**
 * 되돌리기 화면의 맵(19회차 핀 층). 읽은 물건을 사진 속 그 자리(상자 가운데)에 꽂는다. 칸에 배정하지 않는다.
 * 선언은 숫자 목록에만 쓰고, 없어도 똑같이 동작한다. 탭하면 원관측 조각을 고른다(onSelectRef).
 */
export function PhotoMapBoard({declaration,items,evidence,info,labelFor,selectedRef,onSelectRef,onEvidence}:{
 declaration:PhotoMapDeclaration|null;items:readonly PinItem[];evidence:readonly Evidence[];
 info:(ref:Ref)=>PhotoMapPieceInfo;labelFor:(ref:Ref)=>string;selectedRef?:Ref;onSelectRef:(ref:Ref)=>void;
 onEvidence?:(photo:Evidence)=>void;
}){
 const viewport=useRef<HTMLDivElement>(null),[zoom,setZoom]=useState(1);
 const pointers=useRef(new Map<number,{x:number;y:number}>()),pinch=useRef<{dist:number;zoom:number}|null>(null),anchor=useRef<{x:number;y:number}|null>(null);
 const photos=new Map(evidence.map(e=>[e.id,e])),layer=pinLayer(items,[...photos.keys()]);
 const select=(ref:Ref)=>onSelectRef({assertionId:ref.assertionId,pieceId:ref.pieceId});

 // 짧은 숫자 목록: 선언된 종류를 색별로 센다. 맵 사진(타일이 놓인 사진) 위의 표시는 세지 않는다.
 const columns=declaration?.countColumns??[],counts=new Map<string,number[]>();
 const onMap=new Set(layer.photos.filter(p=>p.pins.filter(i=>info(i).componentId===declaration?.tileComponentId).length>=3).map(p=>p.evidenceId));
 for(const p of layer.photos)if(!onMap.has(p.evidenceId))for(const i of p.pins){const v=info(i),at=columns.findIndex(c=>c.componentId===v.componentId);if(at<0)continue;
  const raw=String(v.values.observedColor??'').trim(),color=raw?readoutColor(raw)?.label??raw:'?',row=counts.get(color)??columns.map(()=>0);row[at]+=v.quantity&&v.quantity>0?v.quantity:1;counts.set(color,row);}

 const clamp=(z:number)=>Math.min(ZOOM_MAX,Math.max(1,z));
 // 확대·축소는 화면 가운데를 기준으로 한다.
 function zoomTo(next:number){const el=viewport.current;if(el&&el.scrollWidth>0)anchor.current={x:(el.scrollLeft+el.clientWidth/2)/el.scrollWidth,y:(el.scrollTop+el.clientHeight/2)/el.scrollHeight};setZoom(clamp(next));}
 useEffect(()=>{const el=viewport.current,a=anchor.current;if(!el||!a)return;anchor.current=null;el.scrollLeft=a.x*el.scrollWidth-el.clientWidth/2;el.scrollTop=a.y*el.scrollHeight-el.clientHeight/2;},[zoom]);
 function down(e:PointerEvent<HTMLDivElement>){pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.current.size===2){const [a,b]=[...pointers.current.values()];pinch.current={dist:Math.hypot(a.x-b.x,a.y-b.y),zoom};}}
 function move(e:PointerEvent<HTMLDivElement>){if(!pointers.current.has(e.pointerId))return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const p=pinch.current;if(p&&pointers.current.size===2){const [a,b]=[...pointers.current.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(p.dist>0)setZoom(clamp(p.zoom*d/p.dist));}}
 function up(e:PointerEvent<HTMLDivElement>){pointers.current.delete(e.pointerId);if(pointers.current.size<2)pinch.current=null;}

 return <div className="photo-map" data-restoration-target="">
  <div className="photo-map-toolbar" role="group" aria-label="확대">
   <button type="button" className="button secondary" aria-label="축소" onClick={()=>zoomTo(zoom/1.25)}>−</button>
   <button type="button" className="button secondary" onClick={()=>{anchor.current={x:0,y:0};setZoom(1);}}>전체</button>
   <button type="button" className="button secondary" aria-label="확대" onClick={()=>zoomTo(zoom*1.25)}>＋</button>
  </div>
  <div className="photo-map-body">
   <div ref={viewport} className="photo-map-viewport" data-board-viewport onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <div className="photo-map-panels">
     {layer.photos.map(({evidenceId,pins})=>{const photo=photos.get(evidenceId)!,ratio=photo.width&&photo.height?photo.width/photo.height:1;
      return <section className="photo-map-panel" key={evidenceId} data-photo-panel={evidenceId} style={{width:PANEL*zoom}}>
       <div className="photo-map-photo" style={{aspectRatio:`${ratio} / 1`}}>
        <img src={photo.url} alt="" loading="lazy"/>
        {pins.map(p=>{const n=info(p).quantity,text=countLabel(labelFor(p),n);return <button type="button" key={p.assertionId+p.pieceId} data-pin="" data-drawing-piece={p.pieceId} data-assertion-id={p.assertionId} data-count={n&&n>=2?n:undefined} aria-label={text} className={'photo-map-marker'+(sameRef(selectedRef,p)?' selected':'')} style={{left:+(p.x*100).toFixed(3)+'%',top:+(p.y*100).toFixed(3)+'%'}} onClick={()=>select(p)}><span>{text}</span></button>;})}
       </div>
       {onEvidence&&<button type="button" className="photo-map-original" onClick={()=>onEvidence(photo)}>원사진</button>}
      </section>;})}
     {layer.unplaced.length>0&&<section className="photo-map-rest" aria-label="위치 ?">{layer.unplaced.map(r=><button type="button" key={r.assertionId+r.pieceId} data-drawing-piece={r.pieceId} data-assertion-id={r.assertionId} className={'photo-map-occupant'+(sameRef(selectedRef,r)?' selected':'')} onClick={()=>select(r)}>{unsureLabel(labelFor(r))}</button>)}</section>}
    </div>
   </div>
   {counts.size>0&&<aside className="photo-map-numbers" aria-label="숫자">
    <table><thead><tr><th aria-label="색"/>{columns.map(c=><th key={c.componentId}>{c.label}</th>)}</tr></thead>
     <tbody>{[...counts].map(([color,row])=><tr key={color}><td>{color}</td>{row.map((n,i)=><td key={columns[i].componentId}>{n}</td>)}</tr>)}</tbody></table>
   </aside>}
  </div>
 </div>;
}

/** 고른 조각 주변을 원사진에서 잘라 보여 준다(상자 2배, 최소 사진의 24%). 브라우저 전용 모듈에 기대지 않는다. */
export function PhotoCrop({photo,box,label}:{photo:Evidence;box:{x:number;y:number;width:number;height:number};label:string}){
 const w=Math.min(1,Math.max(0.24,box.width*2)),h=Math.min(1,Math.max(0.24,box.height*2));
 const x=Math.max(0,Math.min(1-w,box.x+box.width/2-w/2)),y=Math.max(0,Math.min(1-h,box.y+box.height/2-h/2));
 const ratio=(photo.width&&photo.height?photo.width/photo.height:4/3)*w/h;
 return <div className="photo-map-crop" style={{aspectRatio:`${ratio} / 1`}}>
  <img src={photo.url} alt={label} style={{width:100/w+'%',height:100/h+'%',left:-x/w*100+'%',top:-y/h*100+'%'}}/>
  <span className="photo-map-crop-outline" style={{left:(box.x-x)/w*100+'%',top:(box.y-y)/h*100+'%',width:box.width/w*100+'%',height:box.height/h*100+'%'}}/>
 </div>;
}
