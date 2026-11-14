import type {Assertion} from './types';
import type {RegionRecipe} from './restorationProfile';
import {sceneClaim,selectedClaim,type ScenePartitionState,type SceneGroup,type SceneEntity,type SceneTileNeighbor,type RoleStructure,type StructureGap,type Claim,type Support,roleStructureMembers} from './restorationScene';
import {sceneDigest,sceneCanonical} from './restorationIdentity';
import {frameFromCorners,manualFrameCells,type BoardCorners} from './estimatedGeometry';
export type {RoleStructure,StructureGap} from './restorationScene';
const supports=(es:SceneEntity[]):Support[]=>es.flatMap(e=>e.observations.map(ref=>({kind:'observation' as const,ref})));
const pair=(a:string,b:string)=>sceneCanonical([a,b].sort());
/** Exact source intersection, independent of task order, screen axes, color or name. */
export function compatibleStructureMembers(es:readonly SceneEntity[]):boolean{
 if(!es.length||es.some(e=>e.removed))return false;
 const sources=(e:SceneEntity)=>e.observations.length?e.observations.map(o=>sceneCanonical([o.evidenceId,o.sourceSHA,o.captureEpoch,o.definitionSHA])):e.geometry?.map(g=>sceneCanonical([g.evidenceId,g.sourceSHA]))??[];
 const first=sources(es[0]);if(first.length)return first.some(key=>es.every(e=>sources(e).includes(key)));
 return es.every(e=>!sources(e).length&&e.bindings.some(b=>es[0].bindings.some(a=>a.assertionId===b.assertionId&&a.ownerId===b.ownerId)));
}
/** Relative display graph. A connected component never supplies a relation to another one. */
export function planTileNetwork(es:SceneEntity[],input:SceneTileNeighbor[]):Extract<RoleStructure,{kind:'tile-network'}>{
 const ids=new Set(es.map(e=>e.id)),manual=new Set(input.filter(n=>n.claim.status==='selected'&&n.claim.chosen.basis==='manual').map(n=>pair(n.fromEntityId,n.toEntityId))),edges=input.filter(n=>ids.has(n.fromEntityId)&&ids.has(n.toEntityId)&&n.claim.status==='selected'&&(n.claim.chosen.basis==='manual'||!manual.has(pair(n.fromEntityId,n.toEntityId))));
 const usableEdges=edges.filter(n=>n.direction!==null&&(n.axisEntityId!==null||n.claim.status==='selected'&&n.claim.chosen.basis==='manual'));
 const remaining=new Set(ids),components:Extract<RoleStructure,{kind:'tile-network'}>['components']=[],unresolved=new Set<string>();
 const delta={right:[1,0],left:[-1,0],down:[0,1],up:[0,-1]} as const;
 while(remaining.size){const start=[...remaining].sort()[0],members=[start];remaining.delete(start);for(let i=0;i<members.length;i++)for(const n of usableEdges){const other=n.fromEntityId===members[i]?n.toEntityId:n.toEntityId===members[i]?n.fromEntityId:undefined;if(other&&remaining.delete(other))members.push(other);}
  const links=usableEdges.filter(n=>members.includes(n.fromEntityId)&&members.includes(n.toEntityId)),nodes=es.filter(e=>members.includes(e.id)),axes=new Set(links.map(n=>n.axisEntityId)),positions=new Map<string,{x:number;y:number}>([[start,{x:0,y:0}]]);let bad=!links.length||axes.size!==1||nodes.some(e=>!e.observations.length&&!e.geometry?.some(g=>g.coordinateSpace==='normalized-original'))||!compatibleStructureMembers(nodes)||nodes.some(e=>e.physicalUnit!=='single');
  for(const n of links){if(n.direction===null||n.axisEntityId===null&&!(n.claim.status==='selected'&&n.claim.chosen.basis==='manual'))bad=true;if(n.axisEntityId!==null&&!es.some(e=>e.id===n.axisEntityId))bad=true;}
  const queue=[start];for(let i=0;i<queue.length&&!bad;i++)for(const n of links){const forward=n.fromEntityId===queue[i],reverse=n.toEntityId===queue[i];if(!forward&&!reverse)continue;const other=forward?n.toEntityId:n.fromEntityId,d=delta[n.direction!],at=positions.get(queue[i])!,next={x:at.x+d[0]*(forward?1:-1),y:at.y+d[1]*(forward?1:-1)},old=positions.get(other);if(old&&(old.x!==next.x||old.y!==next.y)){bad=true;break;}if(!old){positions.set(other,next);queue.push(other);}}
  if(new Set([...positions.values()].map(p=>sceneCanonical(p))).size!==positions.size)bad=true;
  if(bad||positions.size!==members.length){members.forEach(id=>unresolved.add(id));continue;}
  components.push({id:'tile-component:'+sceneDigest([...members].sort()).slice(0,24),nodes:[...positions].map(([entityId,p])=>({entityId,...p,rotationDegrees:selectedClaim(es.find(e=>e.id===entityId)!.orientation??sceneClaim('unknown',undefined))??null}))});
 }
 return {kind:'tile-network',meaning:'relative-display',components,unresolvedEntityIds:[...unresolved].sort()};
}
export function planRoleStructure(input:{scene:ScenePartitionState;group:SceneGroup;recipe?:RegionRecipe;assertions:readonly Assertion[]}):{structure?:Claim<RoleStructure>;missing:StructureGap[]}{
 const {scene,group,recipe,assertions}=input,es=scene.entities.filter(e=>group.entityIds.includes(e.id)&&!e.removed),missing:StructureGap[]=[];
 const gap=(dimension:StructureGap['dimension'],ids=es.map(e=>e.id),providerRequired=false)=>{if(ids.length)missing.push({groupId:group.id,entityIds:ids,dimension,evidenceIds:[...new Set(es.filter(e=>ids.includes(e.id)).flatMap(e=>e.observations.map(o=>o.evidenceId)))],providerRequired});};
 if(recipe&&selectedClaim(group.role)===recipe.id){for(const need of recipe.restoreNeeds??[])if(need==='checkpoint')gap(need);else if(need==='partial-order'&&es.length>1){const known=new Set([...group.physicalOrder.flatMap(r=>[r.before,r.after]),...scene.relations.filter(r=>r.kind==='precedes').flatMap(r=>[r.from,r.to])]);gap(need,es.filter(e=>!known.has(e.id)||group.presentation?.orderUnresolved?.includes(e.id)).map(e=>e.id));}}
 if(scene.plan.panels.some(p=>p.displayGroupOrder.includes(group.id)&&['native-catan','native-rummikub'].includes(p.renderer)))return {missing};
 const existing=group.structure,chosen=existing&&selectedClaim(existing);if(chosen&&(existing!.status==='selected'&&(existing!.chosen.basis==='manual'||chosen.kind==='visible-pile'&&existing!.chosen.basis==='observation'))&&roleStructureMembers(chosen).every(id=>group.entityIds.includes(id))){if(!recipe||selectedClaim(group.role)!==recipe.id)gap('role');return {structure:existing,missing};}
 if(!recipe||selectedClaim(group.role)!==recipe.id){gap('role');return {missing};}
 const make=(v:RoleStructure,basis:'inference'|'observation'='inference',extra:Support[]=[])=>sceneClaim(group.id+':structure',v,basis,[...supports(es),...extra]);
 if(recipe.topology?.kind==='tile-network'){
  const tileIds=recipe.structure?.networkComponentIds,tiles=tileIds?es.filter(e=>tileIds.includes(e.componentId??'')):es;const network=planTileNetwork(tiles,[...(scene.tileNeighbors??[]),...(group.structureLinks??[])]);network.unresolvedEntityIds=[...new Set([...network.unresolvedEntityIds,...es.filter(e=>!tiles.includes(e)).map(e=>e.id)])];gap('adjacency',network.unresolvedEntityIds);return {structure:make(network,'inference',[...(scene.tileNeighbors??[]),...(group.structureLinks??[])].flatMap(n=>n.claim.status==='selected'?[{kind:'claim' as const,claimId:n.claim.id},...n.claim.chosen.supports]:[])),missing};
 }
 const property=recipe.structure?.lanePropertyId;
 if(property){const lanes=new Map<string|null,string[]>(),order=scene.plan.displayEntityOrder[group.id]??group.entityIds;for(const e of [...es].sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))){const values=e.bindings.flatMap(b=>{const a=assertions.find(a=>a.id===b.assertionId),p=(a?.value as any)?.pieces?.find((p:any)=>p.id===b.pieceId),v=p?.readout?.values?.[property],source=p?.readout?.sources?.[property];return v!==null&&v!==undefined&&['observation','manual'].includes(source)&&['string','number','boolean'].includes(typeof v)?[String(v)]:[];}),unique=[...new Set(values)],key=unique.length===1?unique[0]:null;lanes.set(key,[...(lanes.get(key)??[]),e.id]);}return {structure:make({kind:'semantic-lanes',meaning:'display-only',lanes:[...lanes].map(([key,memberIds])=>({key,memberIds}))}),missing};}
 if(['canonical-grid','display-grid'].includes(recipe.topology?.kind??'')||recipe.topology?.rowCapacities?.length){
  const rows=recipe.topology?.rows??recipe.topology?.rowCapacities?.length,columns=recipe.topology?.columns??(recipe.topology?.rowCapacities?.length?Math.max(...recipe.topology.rowCapacities):undefined),region=scene.regions.find(r=>r.groupIds.includes(group.id)),board=selectedClaim(group.boardMembership),frames=scene.frames.filter(f=>f.regionId===region?.id&&(!board||f.boardEntityId===board)),frame=frames.find(f=>f.geometry.status==='selected'&&f.geometry.chosen.basis==='manual')??(frames.length===1?frames[0]:undefined),geo=frame&&selectedClaim(frame.geometry),up=frame&&selectedClaim(frame.localUp);
  if(rows&&columns&&frame&&geo?.shape.kind==='quad'&&up&&geo.extent==='full-visible-object'&&frame.geometry.status==='selected'&&(!frame.roleId||frame.roleId===recipe.id)&&(frame.geometry.chosen.basis==='manual'||!!board&&scene.profile.regions.filter(r=>r.allowedComponentIds.includes(scene.entities.find(e=>e.id===board)?.componentId??'')).length===1)){
   const offset=['top','right','bottom','left'].indexOf(up),corners=Array.from({length:4},(_,i)=>geo.shape.kind==='quad'?geo.shape.points[(i+offset)%4]:{x:NaN,y:NaN}) as unknown as BoardCorners,m=frameFromCorners(corners),targets=es.filter(e=>!e.boardSource&&e.physicalUnit==='single'&&e.presentation?.status!=='retained'&&!e.presentation?.cell),footprints=targets.flatMap(e=>{const g=e.geometry?.find(g=>g.shape.kind==='box'&&g.evidenceId===geo.evidenceId&&g.sourceSHA===geo.sourceSHA&&g.quality==='usable');return g?.shape.kind==='box'?[{id:e.id,x:g.shape.x+g.shape.width/2,y:g.shape.y+g.shape.height/2,width:g.shape.width,height:g.shape.height}]:[];}),cells=m?manualFrameCells(footprints,m,rows,columns):new Map<string,{row:number;column:number}>(),positions=[...cells].flatMap(([entityId,c])=>{const cap=recipe.topology?.rowCapacities?.[c.row-1]??columns;const offset=recipe.topology?.rowAlignment==='right'?columns-cap:0;if(c.column<=offset||c.column>offset+cap)return [];const index=(recipe.topology?.rowCapacities?.slice(0,c.row-1).reduce((a,b)=>a+b,0)??(c.row-1)*columns)+c.column-offset-1;return [{entityId,...c,slotId:recipe.topology?.slotIds?.[index]??`r${c.row}c${c.column}`}];}),collisions=new Set(positions.filter(p=>positions.some(q=>p.entityId!==q.entityId&&p.row===q.row&&p.column===q.column)).map(p=>p.entityId)),unique=positions.filter(p=>!collisions.has(p.entityId));gap('cell',targets.filter(e=>!unique.some(p=>p.entityId===e.id)).map(e=>e.id));
   return {structure:make({kind:'template-positions',rows,columns,positions:unique,...(recipe.topology?.rowCapacities?{rowCapacities:[...recipe.topology.rowCapacities]}:{}),...(recipe.topology?.rowAlignment?{rowAlignment:recipe.topology.rowAlignment}:{}),frameId:frame.id,frameSHA:sceneDigest(geo),basis:frame.geometry.chosen.basis==='manual'?'manual':'estimated'},'inference',[{kind:'claim',claimId:frame.geometry.id}]),missing};
  }gap('cell',es.filter(e=>!e.boardSource&&e.presentation?.status!=='retained'&&!e.presentation?.cell).map(e=>e.id));
 }
 if(recipe.topology?.kind==='pile-collection')gap('membership');
 return {missing};
}
/** Recomputed from current live records after role/frame/membership commands; never touches literal values. */
export function planSceneRoleStructures(scene:ScenePartitionState,input:{assertions:readonly Assertion[]}){
 scene.structureGaps=[];
 for(const group of scene.groups){const recipe=scene.profile.regions.find(r=>r.id===selectedClaim(group.role)),planned=planRoleStructure({scene,group,recipe,assertions:input.assertions});if(planned.structure)group.structure=planned.structure;else delete group.structure;scene.structureGaps.push(...planned.missing);}
 return scene;
}
