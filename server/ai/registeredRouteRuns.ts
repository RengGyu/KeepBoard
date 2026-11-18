import type {StateTemplate,StateTemplateSlot} from '../../shared/stateTemplate';
import type {StateTemplateBoardType} from '../../shared/stateTemplateInstances';
import type {RegisteredSlotAddress} from '../../shared/registeredStructures';

type Segment=Extract<RegisteredSlotAddress,{kind:'route-segment'}>;
interface Route {edge:Segment;slots:StateTemplateSlot[]}
function routesOf(type:StateTemplateBoardType) {
 const routes=new Map<string,Route>();
 for(const slot of type.slots) {
  const edge=slot.registeredAddress;
  if(edge?.kind!=='route-segment')continue;
  if(!routes.has(edge.routeId))routes.set(edge.routeId,{edge,slots:[]});
  routes.get(edge.routeId)!.slots.push(slot);
 }
 for(const route of routes.values())route.slots.sort((a,b)=>(a.registeredAddress as Segment).segmentIndex-(b.registeredAddress as Segment).segmentIndex);
 return routes;
}
export function compactRouteType(type:StateTemplateBoardType) {
 if(type.registration?.kind!=='route-map')return undefined;
 const routes=routesOf(type);
 return {id:type.id,name:type.name,assetBounds:type.assetBounds,registration:type.registration,
  routeTable:[...routes.values()].map(({edge,slots})=>({
   routeId:edge.routeId,from:edge.fromCityId,to:edge.toCityId,printedColor:edge.printedColor,parallel:edge.parallelRouteIds,
   componentIds:slots[0].allowedComponentIds,...(edge.parallelLane?{parallelLane:edge.parallelLane}:{}),
   // One row per segment, in the official from→to order. Positions are schematic asset coordinates.
   segments:slots.map(s=>[s.id,s.box.x,s.box.y,s.box.width,s.box.height])
  }))};
}
export function routeRunsSchema(template:StateTemplate) {
 const parallelEvidence=template.boardTypes?.some(t=>t.registration?.pieceRelationships?.parallelRoutes);
 const routeIds=[...new Set(template.boardTypes?.filter(t=>t.registration?.kind==='route-map').flatMap(t=>[...routesOf(t).keys()]))];
 if(!routeIds.length)return undefined;
 return {type:'array',maxItems:512,items:{type:'object',additionalProperties:false,
  properties:{...(parallelEvidence?{parallelSide:{type:['string','null'],enum:['left','right',null]}}:{}),instanceId:{type:'string'},routeId:{type:'string',enum:routeIds},segmentRefs:{type:'array',maxItems:512,items:{type:['string','null']}}},
  required:['instanceId','routeId','segmentRefs',...(parallelEvidence?['parallelSide']:[])]}};
}
export const routeRunInstructions='For each visibly occupied printed route report one routeRuns row for its exact map instance and routeId. Read the routeTable from the visible city marked from toward to; segment rows are [slotId,x,y,width,height] in that order, in schematic board space, not photo coordinates. segmentRefs has exactly one entry per declared segment, using the already observed item-N for a visually assigned car and null for an unconfirmed segment. Null makes no occupancy claim. Use the actual endpoints and visible parallel track; do not choose by car paint. Do not repeat those occupied segments in slots. Use slots for positively empty or unreadable segment states when observed. Include each visually distinct occupied route you can identify across the full image. Preserve unassigned cars in items.';
/** Decode explicit segment addresses only. Older responses retain their exact wire and decoded form. */
export function expandRegisteredRuns(wire:any,t:StateTemplate) {
 const deferred:{slotId:null;reason:string}[]=[];
 if(!wire||!Object.hasOwn(wire,'routeRuns'))return {wire,deferred};
 const registered=t.boardTypes?.filter(b=>b.registration?.kind==='route-map')??[];
 if(!registered.length||!Array.isArray(wire.routeRuns)||!Array.isArray(wire.slots)||!Array.isArray(wire.instances))return {wire,deferred};
 const {routeRuns,...rest}=wire,slots=[...wire.slots],parallelRouteEvidence:any[]=[];
 const parallelEvidence=registered.some(b=>b.registration?.pieceRelationships?.parallelRoutes);
 for(const run of routeRuns) {
  const instance=wire.instances.find((i:any)=>i?.instanceId===run?.instanceId);
  const type=registered.find(b=>b.id===instance?.typeId);
  const route=type&&routesOf(type).get(run?.routeId);
  if(!route||!Array.isArray(run?.segmentRefs)||run.segmentRefs.length!==route.slots.length||
   !run.segmentRefs.every((r:unknown)=>r===null||typeof r==='string'&&/^item-[1-9]\d*$/.test(r))) {
   deferred.push({slotId:null,reason:'invalid-registered-route-run'});continue;
  }
  if(type.registration?.pieceRelationships?.parallelRoutes&&route.edge.parallelRouteIds.length){const lane=route.edge.parallelLane;if(!lane||run.parallelSide!==lane.side){deferred.push({slotId:null,reason:'parallel-route-side-unconfirmed'});continue;}parallelRouteEvidence.push({instanceId:run.instanceId,routeId:run.routeId,...lane});}
  for(const [index,ref] of run.segmentRefs.entries())if(ref!==null)slots.push({instanceId:run.instanceId,slotId:route.slots[index].id,state:'occupied',observationRefs:[ref],reason:null});
 }
 return {wire:{...rest,slots,...(parallelEvidence?{parallelRouteEvidence}:{})},deferred};
}
