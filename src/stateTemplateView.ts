import {registeredRouteLaneDisplay,registeredAttachmentsForCell,occupiedCellBounds} from './registeredRelationshipDisplay';
import type {Assertion,GamePack} from '../shared/types';
import type {GenericRecord} from '../shared/genericRecord';
import type {StateTemplateMember,StateTemplateRelativeView,projectStateTemplate} from '../shared/stateTemplateProjection';
import type {BoardTemplateDisplay} from './GameBoardRecord';
import type {ObservedStateStructureView} from '../shared/observedStructure';
import type {RealAssets,RealBoard} from './realBoards';
import {compatibleStateTemplate,validateStoredStateTemplateFilling,type StateTemplateSlot} from '../shared/stateTemplate';
import {expandStateTemplateInstances,type StateTemplateInstanceView} from '../shared/stateTemplateInstances';
import {sceneCanonical} from '../shared/restorationIdentity';
import {requestedFaceProperties} from './pieceFaceValues';
import {readoutColor} from './pieceReadoutArt';

/** Track paint describes the printed board, independently of an observed train. */
export function registeredSlotLabel(slot: Pick<StateTemplateSlot, 'name' | 'registeredAddress'>, board?: RealBoard | null) {
  const address = slot.registeredAddress;
  if (address?.kind !== 'route-segment') return slot.name;

  const cityName = (id: string) => board?.network?.cities.find(city => city.id === id)?.label ?? id;
  const color = readoutColor(address.printedColor)?.label ?? address.printedColor;
  const lane=registeredRouteLaneDisplay(address,board),side=lane?` · ${lane.fromLabel}→${lane.toLabel} 방향 ${lane.side==='left'?'왼쪽':'오른쪽'} 차선 · 노선 ${lane.routeId}`:'';
  return `${cityName(address.fromCityId)}–${cityName(address.toCityId)} · ${color} 노선${side} · ${address.segmentIndex}번째 칸`;
}

export function hasStateTemplateReading(assertions:readonly Assertion[]){return assertions.some(a=>a.observationReceipts?.some(r=>!!r.request?.stateTemplate||!!r.result?.stateTemplate)||(a.value as unknown as GenericRecord)?.pieces?.some(p=>!!p.stateTemplatePlacement));}
/** Resolve only live, authorized originals; display geometry never supplies an editable value. */
function liveTemplateMembers(members:readonly StateTemplateMember[],assertions:readonly Assertion[],scopeKey:string):BoardTemplateDisplay['cells'][number]['pieces']{
 return members.filter((m,i)=>members.findIndex(other=>other.assertionId===m.assertionId&&other.pieceId===m.pieceId)===i).flatMap(member=>{const a=assertions.find(a=>a.id===member.assertionId&&a.status==='accepted'&&(a.ownerId??'public')===scopeKey),record=a?.value as unknown as GenericRecord|undefined,piece=record?.version==='game-component-record-v1'?record.pieces.find(p=>p.id===member.pieceId):undefined;return a&&piece?[{ref:{assertionId:a.id,pieceId:piece.id,field:a.field,ownerId:a.ownerId??null},piece,effectiveValues:member.effectiveValues,requestedPropertyIds:requestedFaceProperties(a,piece.id)}]:[];});
}
/** Exact asset identity and declared addresses only. This adapter never uses photo boxes to find a slot. */
export function stateTemplateDisplay(projection:ReturnType<typeof projectStateTemplate>,pack:GamePack,assets:RealAssets|null,assertions:readonly Assertion[],scopeKey:string):BoardTemplateDisplay[]{
 const observed=observedTemplateDisplay(projection.observedStructures??[],assertions,scopeKey),relative=compatibleStateTemplate(pack,projection.template??undefined)?relativeTemplateDisplay(projection,assertions,scopeKey):[],primary=[...observed,...relative],template=projection.template,board=assets?.board;if(!template||!board||template.packId!==pack.id||template.packVersion!==pack.version||template.sourceSHA!==pack.runtime?.source.sha256||template.editionId!==(pack.runtime?.source.editionId??null)||board.gameId!==pack.runtime?.source.gameId||board.assetSHA!==template.asset.sha256||(board.variant??'base')!==template.asset.variant||board.svg!==template.asset.svg||board.viewBox.some((v,i)=>v!==template.asset.viewBox[i]))return primary;
 // Resolve each instance against its immutable receipt, not the latest profile's type catalogue.
 const instanceSlots=new Map<string,{slot:StateTemplateSlot;metadata:{localSlotId:string;instance:StateTemplateInstanceView}}|null>();
 for(const a of assertions.filter(a=>a.status==='accepted'&&(a.ownerId??'public')===scopeKey))for(const r of a.observationReceipts??[]){const original=r.request.stateTemplate?.template;if(!compatibleStateTemplate(pack,original)||sceneCanonical(original.asset)!==sceneCanonical(template.asset)||!r.result.stateTemplate)continue;try{const filling=validateStoredStateTemplateFilling(r.result.stateTemplate,r.request,r.result,r.transforms),expanded=expandStateTemplateInstances(original,filling);for(const slot of expanded.template.slots){const metadata=expanded.metadata.get(slot.id);if(!metadata)continue;const entry={slot,metadata},prior=instanceSlots.get(slot.id);instanceSlots.set(slot.id,prior===null||prior&&sceneCanonical(prior)!==sceneCanonical(entry)?null:entry);}}catch{continue;}}
 const groups=new Map<string,{label:string;printedGrid?:BoardTemplateDisplay['printedGrid'];registered?:BoardTemplateDisplay['registered'];visible:boolean;publicDeclared:boolean;bounds?:[number,number,number,number];cells:BoardTemplateDisplay['cells'][number][]}>();
 for(const view of projection.slots){if(view.observationLabelOnly||view.instance?.addressing?.kind==='relative-map')continue;const s=view.slot,area=board.areas.find(a=>a.id===s.areaId);if(!area)continue;const registered=view.instance?.registration&&s.registeredAddress;if(registered&&(view.state==='unanswered'||view.reason==='existing-manual-placement'&&!view.members.length))continue;const rect=s.container?area.slots.length===0?area.bounds:undefined:area.slots.find(slot=>slot.id===s.assetSlotId);const box=registered?[s.box.x,s.box.y,s.box.width,s.box.height]:Array.isArray(rect)?rect:rect?[rect.x,rect.y,rect.w,rect.h]:undefined;if(!box||box.some((v,i)=>v!==[s.box.x,s.box.y,s.box.width,s.box.height][i]))continue;
  const pieces=[...liveTemplateMembers([...(view.displayMembers??view.members),...view.members],assertions,scopeKey)];
  const instance=view.instance,pinned=instance&&instanceSlots.get(s.id);if(instance&&(!pinned||pinned.metadata.localSlotId!==view.localSlotId||sceneCanonical(pinned.metadata.instance)!==sceneCanonical(instance)||sceneCanonical(pinned.slot)!==sceneCanonical(s)))continue;const key=instance?sceneCanonical(instance.ref):s.boardGroup??'shared',bounds: [number,number,number,number]|undefined=instance?[instance.assetBounds.x,instance.assetBounds.y,instance.assetBounds.width,instance.assetBounds.height]:undefined,group=groups.get(key)??{label:instance?.registration?.label??(key==='shared'?'공용 판':'판'),...(registered?{registered:instance!.registration}:{}),visible:!!instance,publicDeclared:true,bounds,cells:[]};groups.set(key,group);group.publicDeclared&&=s.partition==='common_public';
  const address=s.registeredAddress,segment=address?.kind==='route-segment'?board.network?.routes.find(r=>String(r.id)===address.routeId)?.segments.find(segment=>segment.index===address.segmentIndex):undefined;
  if(address?.kind==='route-segment'&&!segment)continue;
  const attachments=registeredAttachmentsForCell(projection.pieceRelations??[],instance,pieces,member=>liveTemplateMembers([member],assertions,scopeKey)[0]);for(const attachment of attachments)if(!pieces.some(p=>p.ref.assertionId===attachment.member.ref.assertionId&&p.ref.pieceId===attachment.member.ref.pieceId))pieces.push(attachment.member);
  const routeLane=pieces.length?registeredRouteLaneDisplay(address,board):undefined;
  group.cells.push({... (attachments.length?{attachments}:{}),...(routeLane?{routeLane}:{}),id:s.id,areaId:s.areaId,slotId:registered?view.localSlotId??s.assetSlotId:s.assetSlotId,...(registered?{bounds:box as [number,number,number,number],registeredAddress:address,label:registeredSlotLabel(s,board),...(segment?{polygons:[segment.polygon]}:{})}:{}),state:view.state,requested:view.requested,reason:view.reason,...(view.layout==='single-color-column'?{layout:'overlapping-column' as const,columns:(view.ruleGroups??[]).map(g=>({id:g.id,refs:g.members.map(m=>({assertionId:m.assertionId,pieceId:m.pieceId}))}))}:{}),pieces});
 }
 let boardIndex=0;return [...primary,...[...groups].filter(([,group])=>group.cells.length&&(group.visible||group.cells.some(c=>c.state!=='unanswered'||c.pieces.length))).map(([key,group])=>({board,id:key,publicDeclared:group.publicDeclared,bounds:group.bounds,...(group.registered?{registered:group.registered}:{}),label:group.registered?group.label+(group.publicDeclared?'':' '+String.fromCharCode(65+boardIndex++)+(scopeKey==='public'?' · 소유자 미지정':'')):key==='shared'?'공용 판':'판 '+String.fromCharCode(65+boardIndex++)+(scopeKey==='public'?' · 소유자 미지정':''),areaIds:[...new Set(group.cells.map(c=>c.areaId))],cells:group.cells}))];
}

/** Display only the explicit physical structures. No template count, groupBy or inventory supplies members. */
function observedTemplateDisplay(views:readonly ObservedStateStructureView[],assertions:readonly Assertion[],scopeKey:string):BoardTemplateDisplay[]{
 const byRef=new Map(views.map(view=>[sceneCanonical(view.structure.ref),view]));
 const counts=new Map<string,number>(),numbers=new Map<string,number>();for(const view of views.filter(v=>!v.parentStructureId)){const key=sceneCanonical([view.semanticRegionId??view.name,view.structure.ref.partition,view.structure.ref.ownerId]),n=counts.get(key)??0;numbers.set(sceneCanonical(view.structure.ref),n);counts.set(key,n+1);}
 const labelFor=(view:ObservedStateStructureView)=>observedTemplateLabel(view,numbers.get(sceneCanonical(view.structure.ref))??0);
 const build=(view:ObservedStateStructureView,ancestors:ReadonlySet<string>,nested=false):BoardTemplateDisplay|undefined=>{
  const id=sceneCanonical(view.structure.ref);if(ancestors.has(id))return;
  const path=new Set([...ancestors,id]),parts=view.parts;
  // Old saves have no nesting fields. Leaf nodes still use the exact existing surface adapter.
  if(!parts?.some(part=>part.kind==='structure')){const display=flatObservedTemplateDisplay([view],assertions,scopeKey,nested)[0];return display&&{...display,label:labelFor(view)};}
  const blocks=parts.flatMap<Pick<BoardTemplateDisplay,'bounds'|'cells'|'note'>>(part=>{
   if(part.kind==='member'){
    const pieces=liveTemplateMembers([part.member],assertions,scopeKey);if(!pieces.length)return [];
    return [{bounds:[0,0,1,1] as [number,number,number,number],cells:[{id:id+':'+sceneCanonical(pieces[0].ref),areaId:id,slotId:null,bounds:[0,0,1,1] as [number,number,number,number],label:'실물',state:'occupied' as const,pieces}]}];
   }
   // The shared relation supplies the child ID; follow it only within this pinned source.
   const child=byRef.get(sceneCanonical({...view.structure.ref,structureId:part.structureId}));
   const display=child&&build(child,path,true);return display?[display]:[];
  });
  if(!blocks.length)return;
  const cells:BoardTemplateDisplay['cells'][number][]=[],g=view.structure;
  let width=0,height=0;
  const put=(block:Pick<BoardTemplateDisplay,'cells'|'bounds'>,x:number,y:number)=>{
   for(const cell of block.cells){const b=cell.bounds!;cells.push({...cell,bounds:[b[0]+x,b[1]+y,b[2],b[3]]});}
   width=Math.max(width,x+block.bounds![2]);height=Math.max(height,y+block.bounds![3]);
  };
  if(g.kind==='grid'){
   // Retain declared direct cells; a nested group's grid anchor is not inferred from its members.
   const direct=flatObservedTemplateDisplay([view],assertions,scopeKey)[0];if(direct)put(direct,0,0);
   let x=0;const y=height;
   for(const part of parts)if(part.kind==='structure'){
    const child=byRef.get(sceneCanonical({...g.ref,structureId:part.structureId})),block=child&&build(child,path,true);
    if(block){put(block,x,y);x+=block.bounds![2];}
   }
  }else{
   const vertical=!confirmedObservedLine(view)&&(view.displayOrder?.axis?view.displayOrder.axis==='y':g.kind==='column'||g.kind==='pile');let offset=0;
   for(const block of blocks){put(block,vertical?0:offset,vertical?offset:0);offset+=block.bounds![vertical?3:2];}
  }
  const notes=[observedTemplateNote(view,assertions,scopeKey),...blocks.map(b=>b.note)].filter((s):s is string=>!!s);
  return {id,label:labelFor(view),publicDeclared:view.declaredPartition==='common_public',note:[...new Set(notes)].join(' · '),board:null,observed:{kind:g.kind,order:g.order,line:confirmedObservedLine(view),direction:view.direction,lineDirection:view.lineDirection,displayOrder:view.displayOrder},bounds:[0,0,width,height],areaIds:[],cells};
 };
 return views.filter(view=>!view.parentStructureId).flatMap(view=>{const display=build(view,new Set());return display?[display]:[];});
}

function confirmedObservedLine(view:ObservedStateStructureView){return ['row','column','pile'].includes(view.structure.kind);}
function observedTemplateLabel(view:ObservedStateStructureView,index:number){const names={row:'줄',column:'줄',grid:'격자',cluster:'무리',pile:'더미'};return `${view.name?view.name+' ':''}${names[view.structure.kind]} ${index+1}`;}
function observedTemplateNote(view:ObservedStateStructureView,_assertions:readonly Assertion[],_scopeKey:string){
 return (view.userQuestions??[]).map(question=>question.label).join(' · ');
}

/** Nesting is already validated by the shared projection. This helper only sizes the existing flat body. */
function flatObservedTemplateDisplay(views:readonly ObservedStateStructureView[],assertions:readonly Assertion[],scopeKey:string,nested=false):BoardTemplateDisplay[]{
 return views.flatMap((view,index)=>{
  const g=view.structure,pieces=liveTemplateMembers([...view.displayMembers,...view.members],assertions,scopeKey);if(!pieces.length)return [];
  const id=sceneCanonical(g.ref),cells:BoardTemplateDisplay['cells'][number][]=[],cell=(key:string,bounds:[number,number,number,number],members:typeof pieces,label:string,layout?:'overlapping-column')=>cells.push({id:id+':'+key,areaId:id,slotId:key,bounds,label,state:'occupied',pieces:members,...(layout?{layout}:{})});
  let width=1,height=1;
  if(g.kind==='grid'&&g.grid){
   width=g.grid.columns;height=g.grid.rows;
   const located=new Set<string>();
   for(const member of pieces){const ref=view.members.find(m=>m.assertionId===member.ref.assertionId&&m.pieceId===member.ref.pieceId)?.observationRef,at=g.grid.cells.find(c=>c.observationRef===ref);if(!at)continue;located.add(sceneCanonical(member.ref));const direction=view.direction,line=direction?.status==='resolved'?direction.lines.findIndex(refs=>refs.includes(ref??'')):-1;cell(sceneCanonical(member.ref),[at.column-1,at.row-1,1,1],[member],`격자 ${at.row}행 ${at.column}열`+(line>=0?` · 규칙으로 확인한 ${direction!.axis==='rows'?'행':'열'} ${line+1}`:''));}
   const unlocated=pieces.filter(m=>!located.has(sceneCanonical(m.ref)));if(unlocated.length){cell('unlocated',[0,height,Math.max(width,1),Math.ceil(unlocated.length/Math.max(width,1))],unlocated,'격자 안 위치 미확인');cells[cells.length-1].slotId=null;height+=Math.ceil(unlocated.length/Math.max(width,1));}
  }else if(g.kind==='pile'){
   width=1;height=1;cell('pile',[0,0,width,height],pieces,'더미','overlapping-column');cells[cells.length-1].pile=true;cells[cells.length-1].pileOrder=g.order;
  }else if(confirmedObservedLine(view)){
   width=pieces.length;pieces.forEach((p,i)=>cell(sceneCanonical(p.ref),[i,0,1,1],[p],`줄 · ${i+1}번째 표시`));
  }else{
   width=Math.min(4,pieces.length);height=Math.ceil(pieces.length/width);cells.push({id:id+':members',areaId:id,slotId:null,bounds:[0,0,width,height],label:'실물 · 게임상 순서 미확정',state:'occupied',pieces});
  }
  const note=observedTemplateNote(view,assertions,scopeKey);
  return [{id,label:observedTemplateLabel(view,index),publicDeclared:view.declaredPartition==='common_public',note,board:null,observed:{kind:g.kind,order:g.order,line:confirmedObservedLine(view),direction:view.direction,lineDirection:view.lineDirection,displayOrder:view.displayOrder},bounds:[0,0,width,height],areaIds:[],cells}];
 });
}

/** Display coordinate conversion only. Positions, occupancy and origin are supplied by the shared projection. */
function relativeCellGeometry(view:Pick<StateTemplateRelativeView,'unit'|'x'|'y'|'occupiedCells'>){
 const hex=view.unit==='hex-axial',point=(x:number,y:number):[number,number]=>hex?[Math.sqrt(3)*(x+y/2),1.5*y]:[x,y],at=point(view.x,view.y),bounds:[number,number,number,number]=hex?[at[0]-Math.sqrt(3)/2,at[1]-1,Math.sqrt(3),2]:[at[0],at[1],1,1];
 const cells=view.occupiedCells??[],footprint:[number,number,number,number][]=hex?[]:cells.map(c=>[c.x,c.y,1,1]),polygons:[number,number][][]=hex?cells.map(c=>{const [x,y]=point(c.x,c.y);return Array.from({length:6},(_,i)=>{const angle=(30+60*i)*Math.PI/180;return [x+Math.cos(angle),y+Math.sin(angle)] as [number,number];});}):[];
 return {bounds,footprint,polygons};
}
/** A declared printed grid supplies the coordinate frame. Only observed originals supply occupancy. */
function relativeTemplateDisplay(projection:ReturnType<typeof projectStateTemplate>,assertions:readonly Assertion[],scopeKey:string):BoardTemplateDisplay[]{
 const groups=new Map<string,{label:string;printedGrid?:BoardTemplateDisplay['printedGrid'];registered?:BoardTemplateDisplay['registered'];publicDeclared:boolean;cells:BoardTemplateDisplay['cells'][number][]}>();
 for(const view of projection.relativePlacements??[]){if(view.observationLabelOnly)continue;const pieces=liveTemplateMembers([view.member],assertions,scopeKey);if(!pieces.length)continue;const anchor=view.anchor&&liveTemplateMembers([view.anchor],assertions,scopeKey)[0];if(view.origin==='observed-reference'&&!anchor)continue;
  const key=sceneCanonical([view.instance.ref,view.unit,view.origin,view.anchor&&[view.anchor.assertionId,view.anchor.pieceId]]),group=groups.get(key)??{printedGrid:undefined,label:view.instance.registration?.label??(view.origin==='observed-reference'?'기준 실물 중심 상대 위치':'지도무리 안 상대 위치 · 시작 기준물 미확정'),...(view.instance.registration?{registered:view.instance.registration}:{}),publicDeclared:true,cells:[]};groups.set(key,group);group.publicDeclared&&=projection.slots.some(s=>s.slot.id===view.slotId&&s.slot.partition==='common_public');
  if(anchor&&!group.cells.some(c=>c.pieces.some(p=>p.ref.assertionId===anchor.ref.assertionId&&p.ref.pieceId===anchor.ref.pieceId))){group.cells.push({id:key+':origin',areaId:'relative-map',slotId:'origin',label:'기준 실물 · 원점',state:'occupied',pieces:[anchor],...relativeCellGeometry({...view,x:0,y:0,occupiedCells:null})});}
  const identity=sceneCanonical([view.member.assertionId,view.member.pieceId]),parts=view.instance.addressing?.objectFootprints?.[view.member.componentId??'']?.parts,registeredParts=parts&&view.occupiedCells?.length===parts.length?parts.map((part,index)=>({index,bounds:[view.occupiedCells![index].x,view.occupiedCells![index].y,1,1] as [number,number,number,number],propertyIds:part.propertyIds})):undefined,geometry=relativeCellGeometry(view);
  const declaredShape=view.instance.addressing?.observedFootprints?.[view.member.componentId??''];
  if(declaredShape?.grid?.origin==='visible-top-left'&&view.anchorObservationRef===null)group.printedGrid=declaredShape.grid;
  const observedFootprint=!!declaredShape;if(observedFootprint&&view.occupiedCells?.length)geometry.bounds=occupiedCellBounds(view.occupiedCells)!;
  if(registeredParts?.length){const boxes=registeredParts.map(p=>p.bounds),x=Math.min(...boxes.map(b=>b[0])),y=Math.min(...boxes.map(b=>b[1]));geometry.bounds=[x,y,Math.max(...boxes.map(b=>b[0]+b[2]))-x,Math.max(...boxes.map(b=>b[1]+b[3]))-y];}
  group.cells=group.cells.filter(c=>!c.pieces.some(p=>sceneCanonical([p.ref.assertionId,p.ref.pieceId])===identity));group.cells.push({id:key+':'+identity,areaId:'relative-map',slotId:view.slotId,label:`상대 위치 ${view.x}, ${view.y}`+(view.occupiedCells===null?' · 점유 범위 미확정':''),state:'occupied',rotationDegrees:view.rotationDegrees,pieces,...geometry,...(observedFootprint?{observedFootprint:true as const}:{}),...(registeredParts?{registeredParts}:{})});
 }
 return [...groups].map(([id,g],index)=>{const boxes=g.cells.flatMap(c=>[c.bounds!,...(c.footprint??[]),...(c.polygons??[]).map(ps=>{const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)] as [number,number,number,number];})]),x=Math.min(...boxes.map(b=>b[0]))-.25,y=Math.min(...boxes.map(b=>b[1]))-.25,right=Math.max(...boxes.map(b=>b[0]+b[2]))+.25,bottom=Math.max(...boxes.map(b=>b[1]+b[3]))+.25;return {id,publicDeclared:g.publicDeclared,...(g.registered?{registered:g.registered}:{}),label:`지도 ${index+1} · ${g.label}`,board:null,relative:true,...(g.printedGrid?{printedGrid:g.printedGrid}:{}),bounds:g.printedGrid?[0,0,g.printedGrid.columns,g.printedGrid.rows]:[x,y,right-x,bottom-y],areaIds:[],cells:g.cells};});
}

/** Existing explicit move dialog only receives live members of this authorized view. */
export function stateTemplateLinkSources(display:BoardTemplateDisplay,assertions:readonly Assertion[],scopeKey:string){
 if(display.publicDeclared)return [];
 const sources=new Map<string,{source:Assertion;ids:string[]}>();
 for(const cell of display.cells)for(const {ref}of cell.pieces){const source=assertions.find(a=>a.id===ref.assertionId&&a.status==='accepted'&&(a.ownerId??'public')===scopeKey),record=source?.value as unknown as GenericRecord|undefined;if(!source||record?.version!=='game-component-record-v1'||!record.pieces.some(p=>p.id===ref.pieceId))continue;const entry=sources.get(source.id)??{source,ids:[]};if(!entry.ids.includes(ref.pieceId))entry.ids.push(ref.pieceId);sources.set(source.id,entry);}
 return [...sources.values()];
}
