import type {ObservationRequest,ObservationResult} from './lightweightRecognition';
/** Only exact transport aliases; never search/shift rows or compare values. Coordinates remain input-local. */
export function normalizeObservedReferences(wire:unknown,sourceItems:readonly unknown[],request:ObservationRequest,result:ObservationResult):unknown{
 const copy:any=structuredClone(wire);if(!request.stateTemplate?.observationFirst||!copy||typeof copy!=='object'||Array.isArray(copy)||request.images.length!==1)return copy;
 const canonical=(ref:unknown):unknown=>{if(typeof ref!=='string')return ref;const direct=/^item-([1-9]\d*)$/.exec(ref),m=/^item:(0|[1-9]\d*)$/.exec(ref)??/^\/items\/(0|[1-9]\d*)$/.exec(ref);if(!m&&!direct)return ref;const reject=()=>direct?'unverified:'+ref:ref,index=Number((m??direct)![1])-(direct?1:0);if(!Number.isSafeInteger(index)||index>=sourceItems.length)return reject();const raw=sourceItems[index] as any,o=result.observations.find(o=>o.ref==='item-'+(index+1)),b=raw?.box_1000;
  if(!raw||!o||o.imageIndex!==0||o.panelRef!==null||raw.kind!==o.componentId)return reject();if(direct&&b===null&&o.bbox===null)return o.ref; // Legacy unplaced canonical identity: no alias or geometry is inferred.
  if(!o.bbox||!b||Array.isArray(b)||!['ymin','xmin','ymax','xmax'].every(k=>typeof b[k]==='number'&&Number.isFinite(b[k])&&b[k]>=0&&b[k]<=1000)||b.ymin>=b.ymax||b.xmin>=b.xmax)return reject();
  const box={x:b.xmin/1000,y:b.ymin/1000,width:(b.xmax-b.xmin)/1000,height:(b.ymax-b.ymin)/1000};if(!(['x','y','width','height'] as const).every(k=>Math.abs(box[k]-o.bbox![k])<1e-10))return reject();return o.ref;};
 for(const s of Array.isArray(copy.structures)?copy.structures:[]){if(!s||typeof s!=='object')continue;if(Array.isArray(s.memberRefs))s.memberRefs=s.memberRefs.map(canonical);if(Array.isArray(s.grid?.cells))for(const c of s.grid.cells)if(c&&typeof c==='object')c.observationRef=canonical(c.observationRef);}
 for(const s of Array.isArray(copy.slots)?copy.slots:[])if(s&&Array.isArray(s.observationRefs))s.observationRefs=s.observationRefs.map(canonical);
 for(const s of Array.isArray(copy.instances)?copy.instances:[])if(s&&typeof s==='object')s.literalObservationRef=canonical(s.literalObservationRef);
 for(const s of Array.isArray(copy.relativePlacements)?copy.relativePlacements:[])if(s&&typeof s==='object'){s.observationRef=canonical(s.observationRef);s.anchorObservationRef=canonical(s.anchorObservationRef);}
 return copy;
}
