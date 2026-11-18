import {useLayoutEffect,useRef,useState} from 'react';
import type {BoardTemplateDisplay} from './GameBoardRecord';
import type {LivePieceRef} from '../shared/restorationScene';

export interface BoardLandmark {id:string;label:string;x:number;y:number;priority:number;kind?:'lane'}
const selectedMember=(cell:BoardTemplateDisplay['cells'][number],selected?:LivePieceRef)=>cell.pieces.some(m=>m.ref.assertionId===selected?.assertionId&&m.ref.pieceId===selected.pieceId);
/** Names and anchors come only from the already registered display and pinned board. */
export function registeredBoardLandmarks(display:BoardTemplateDisplay,selected?:LivePieceRef):BoardLandmark[]{
 const priority=(id:string,kind:'city'|'node')=>Math.max(0,...display.cells.filter(c=>c.pieces.length&&(kind==='city'?c.registeredAddress?.kind==='route-segment'&&[c.registeredAddress.fromCityId,c.registeredAddress.toCityId].includes(id):c.registeredAddress?.kind==='map-node'&&c.registeredAddress.nodeId===id)).map(c=>selectedMember(c,selected)?2:1));
 if(display.registered?.kind==='route-map'){
  const places=display.board?.network?.cities.map(c=>({id:c.id,label:c.label,x:c.x,y:c.y,priority:priority(c.id,'city')}))??[],lanes:BoardLandmark[]=[],seen=new Set<string>();
  for(const c of display.cells){const lane=c.routeLane;if(!lane||!c.pieces.length||!c.bounds||c.registeredAddress?.kind!=='route-segment'||c.registeredAddress.routeId!==lane.routeId||seen.has(lane.routeId))continue;seen.add(lane.routeId);lanes.push({id:'lane:'+lane.routeId,label:lane.side==='left'?'왼쪽 차선':'오른쪽 차선',x:c.bounds[0]+c.bounds[2]/2,y:c.bounds[1]+c.bounds[3]/2,priority:selectedMember(c,selected)?2:1,kind:'lane'});}
  return [...places,...lanes];
 }
 if(display.registered?.kind==='node-map'){
  const source=display.registered.sourcePointers.flatMap(pointer=>{
   const value=pointer.split('/').slice(1).reduce<any>((v,key)=>v?.[key.replace(/~1/g,'/').replace(/~0/g,'~')],display.board);
   return Array.isArray(value)?value:[];
  });
  return source.filter(c=>typeof c.id==='string'&&typeof c.label==='string'&&Number.isFinite(c.x)&&Number.isFinite(c.y)).map(c=>({id:c.id,label:c.label,x:c.x,y:c.y,priority:priority(c.id,'node')}));
 }
 if(display.registered?.kind==='fixed-track')return display.cells.flatMap(c=>c.bounds&&c.registeredAddress?.kind==='track-stage'?[{id:c.id,label:String(c.registeredAddress.stageIndex),x:c.bounds[0]+c.bounds[2]/2,y:c.bounds[1],priority:c.pieces.length?selectedMember(c,selected)?2:1:0}]:[]);
 if(display.registered?.kind==='habitat-mat'){
  const rows=new Map<string,BoardTemplateDisplay['cells'][number][]>();
  for(const c of display.cells)if(c.bounds&&c.registeredAddress?.kind==='habitat-position')rows.set(c.registeredAddress.habitatId,[...(rows.get(c.registeredAddress.habitatId)??[]),c]);
  const named:BoardLandmark[]=[],[vx,vy,vw,vh]=display.bounds??[0,0,0,0],slots=display.board?.areas.flatMap(a=>a.slots)??[];
  for(const pointer of display.registered.sourcePointers){const value=pointer.split('/').slice(1).reduce<any>((v,key)=>v?.[key.replace(/~1/g,'/').replace(/~0/g,'~')],display.board);if(!Array.isArray(value))continue;
   for(const mat of value)for(const row of mat.rows??[]){const slot=slots.find(s=>s.id===row.cardSlotIds?.[0]);if(typeof row.habitat!=='string'||!slot||slot.x<vx||slot.x>vx+vw||slot.y<vy||slot.y>vy+vh)continue;const cells=rows.get(row.habitat)??[];named.push({id:String(mat.seatId??'mat')+':'+row.habitat,label:row.habitat,x:slot.x,y:slot.y,priority:cells.some(c=>selectedMember(c,selected))?2:cells.some(c=>c.pieces.length)?1:0});}
  }
  return named;
 }
 return [];
}
interface Box {x:number;y:number;width:number;height:number}
export function layoutLandmarkLabels(items:(BoardLandmark&{width:number;height:number})[],width:number,height:number,obstacles:Box[]=[],occupiedContext=true){
 const placed:Box[]=[],result=new Map<string,Box&{visible:boolean;hiddenReason?:'collision'|'occupied-context'}>(),overlaps=(a:Box,b:Box)=>a.x<b.x+b.width+2&&a.x+a.width+2>b.x&&a.y<b.y+b.height+2&&a.y+a.height+2>b.y;
 for(const a of [...items].sort((a,b)=>b.priority-a.priority||Number(a.kind==='lane')-Number(b.kind==='lane')||a.id.localeCompare(b.id))){
  const own=obstacles.filter(b=>a.x>=b.x&&a.x<=b.x+b.width&&a.y>=b.y&&a.y<=b.y+b.height),left=5+Math.max(0,...own.map(b=>a.x-b.x)),right=5+Math.max(0,...own.map(b=>b.x+b.width-a.x)),above=5+Math.max(0,...own.map(b=>a.y-b.y)),below=5+Math.max(0,...own.map(b=>b.y+b.height-a.y));
  const candidates=[[-a.width/2,-a.height-above],[right,-a.height/2],[-a.width/2,below],[-a.width-left,-a.height/2],[right,-a.height-above],[-a.width-left,-a.height-above],[right,below],[-a.width-left,below]].map(([dx,dy])=>({x:Math.max(1,Math.min(width-a.width-1,a.x+dx)),y:Math.max(1,Math.min(height-a.height-1,a.y+dy)),width:a.width,height:a.height}));
  const chosen=candidates.find(c=>c.width<=width-2&&c.height<=height-2&&![...placed,...obstacles].some(b=>overlaps(c,b)));
  if(chosen)placed.push(chosen);
  result.set(a.id,{...(chosen??candidates[0]),visible:!!chosen,...(!chosen?{hiddenReason:'collision' as const}:{})});
 }
 if(occupiedContext&&items.some(a=>a.priority>0)&&items.some(a=>a.priority===0&&!result.get(a.id)?.visible)){for(const a of items)if(a.priority===0){const p=result.get(a.id)!;result.set(a.id,{...p,visible:false,hiddenReason:'occupied-context'});}}
 return result;
}
export function RegisteredBoardLandmarks({display,selected}:{display:BoardTemplateDisplay;selected?:LivePieceRef}){
 const landmarks=registeredBoardLandmarks(display,selected),host=useRef<HTMLDivElement>(null),[layout,setLayout]=useState<Record<string,{left:number;top:number;visible:boolean;hiddenReason?:'collision'|'occupied-context'}>>({});
 const signature=JSON.stringify([landmarks,display.bounds,display.cells.filter(c=>c.pieces.length).map(c=>c.bounds)]);
 useLayoutEffect(()=>{
  const element=host.current;if(!element||!display.bounds)return;const [vx,vy,vw,vh]=display.bounds;
  const update=()=>{const box=element.getBoundingClientRect();if(!box.width||!box.height)return;
   const items=landmarks.map(a=>{const label=[...element.querySelectorAll<HTMLElement>('[data-landmark-id]')].find(e=>e.dataset.landmarkId===a.id)!,r=label.getBoundingClientRect();return {...a,x:(a.x-vx)/vw*box.width,y:(a.y-vy)/vh*box.height,width:r.width,height:r.height};});
   const obstacles=display.cells.flatMap(c=>c.pieces.length&&c.bounds?[{x:(c.bounds[0]-vx)/vw*box.width,y:(c.bounds[1]-vy)/vh*box.height,width:c.bounds[2]/vw*box.width,height:c.bounds[3]/vh*box.height}]:[]);
   const next=Object.fromEntries([...layoutLandmarkLabels(items,box.width,box.height,obstacles,display.registered?.kind==='route-map'||display.registered?.kind==='node-map')].map(([id,p])=>[id,{left:p.x/box.width*100,top:p.y/box.height*100,visible:p.visible,hiddenReason:p.hiddenReason}]));setLayout(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
  };update();const observer=new ResizeObserver(update);observer.observe(element);element.querySelectorAll('[data-landmark-id]').forEach(e=>observer.observe(e));window.addEventListener('resize',update);document.fonts.ready.then(update);return()=>{observer.disconnect();window.removeEventListener('resize',update);};
 },[signature]);
 return <div ref={host} className="gb-registered-landmarks" aria-hidden="true">{landmarks.map(a=>{const p=layout[a.id];return <span key={a.id} data-board-landmark-label data-landmark-id={a.id} data-landmark-priority={a.priority} data-landmark-kind={a.kind} data-landmark-hidden={p?.hiddenReason} className="gb-landmark-label" style={{left:p?p.left+'%':0,top:p?p.top+'%':0,visibility:p?.visible?'visible':'hidden'}}>{a.label}</span>;})}</div>;
}
