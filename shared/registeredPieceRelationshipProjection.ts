import type {Assertion} from './types';
import type {ObservationReceipt} from './lightweightRecognition';
import type {StateTemplate} from './stateTemplate';
import type {StateTemplateMember} from './stateTemplateProjection';
import type {RegisteredPieceRelationView} from './registeredPieceRelationships';
import {sceneCanonical} from './restorationIdentity';

const pieces=(a:Assertion):any[]=>{const v=a.value as any;return v?.pieces??v?.components??[];};
/** This projection is a view, not an automatic update of the manual target property or original receipt. */
export function projectRegisteredPieceRelations(contexts:readonly {rows:ObservationReceipt[];original:StateTemplate}[],assertions:readonly Assertion[],protectedIds:ReadonlySet<string>):RegisteredPieceRelationView[]{
 const out:RegisteredPieceRelationView[]=[];
 for(const context of contexts){const r=context.rows[0];
  for(const relation of r.result.stateTemplate?.pieceRelations??[]){
   const instance=r.result.stateTemplate!.instances?.find(i=>i.instanceId===relation.instanceId),type=context.original.boardTypes?.find(t=>t.id===instance?.typeId),rule=type?.registration?.pieceRelationships?.attachments?.find(rule=>rule.id===relation.relationId);
   if(!instance?.sourceRegion||!type||!rule)continue;
   const find=(ref:string)=>{const o=r.result.observations.find(o=>o.ref===ref),ids=new Set(context.rows.map(row=>row.componentRefs[ref]).filter(Boolean));if(!o||ids.size!==1||o.imageIndex!==instance.imageIndex)return [];
    return assertions.flatMap(a=>pieces(a).flatMap(p=>ids.has(p.id)&&p.evidenceId===instance.ref.evidenceId&&a.evidenceIds.includes(instance.ref.evidenceId)?[{a,p,member:{assertionId:a.id,pieceId:p.id,componentId:p.componentId??null,taskId:r.request.taskId,observationRef:ref} as StateTemplateMember}]:[]));};
   const sources=find(relation.fromObservationRef),targets=find(relation.toObservationRef);if(sources.length!==1||targets.length!==1)continue;
   const from=sources[0],to=targets[0];
   if([from,to].some(({a,p})=>protectedIds.has(sceneCanonical([a.id,p.id])))||(rule.manualPropertyIds??[]).some(id=>from.p.readout?.sources?.[id]==='user'||Object.hasOwn(from.p.readout?.values??{},id)&&(from.p.readout.values[id]!==null||from.a.basis==='user')))continue;
   out.push({instance:{...instance,registration:type.registration,assetBounds:type.assetBounds,...(type.addressing?{addressing:type.addressing}:{})},relationId:relation.relationId,kind:rule.kind,label:rule.label,from:from.member,to:to.member,basis:'observation'});
  }
 }
 // Never combine competing captures into a new representative parent.
 const claims=new Map<string,number>();for(const relation of out){const key=sceneCanonical([relation.from.assertionId,relation.from.pieceId]);claims.set(key,(claims.get(key)??0)+1);}
 return out.filter(relation=>claims.get(sceneCanonical([relation.from.assertionId,relation.from.pieceId]))===1);
}
