import type {Assertion} from './types';
import type {ObservationReceipt} from './lightweightRecognition';
import type {ObservedStateStructureView} from './observedStructure';
import type {StateTemplateSlotView,StateTemplateMember} from './stateTemplateProjection';
import type {StateTemplateViolation} from './stateTemplate';
import {observationGapInteractions} from './observationGaps';
import {classifyReadingInteractions,readingInteractionSource,type ReadingInteractionItem,type ReadingInteractionSource} from './readingInteraction';
import {sceneDigest} from './restorationIdentity';

type Input={slots:StateTemplateSlotView[];structures:ObservedStateStructureView[];issues:StateTemplateViolation[];receipts:ObservationReceipt[];assertions:readonly Assertion[];scopeKey:string};
/** Display-only classification. Original issues, receipts and physical membership stay untouched. */
export function applyStateTemplateInteractions(input:Input){
 const {scopeKey}=input,all:ReadingInteractionItem[]=[];
 const sourceFor=(members:StateTemplateMember[]):ReadingInteractionSource|null=>{
  const sources=members.flatMap(m=>{const r=input.receipts.find(r=>r.request.taskId===m.taskId),o=r?.result.observations.find(o=>o.ref===m.observationRef),source=r&&o?readingInteractionSource(r,o.imageIndex):null;return source?[source]:[];});
  return sources.length===members.length&&sources.length>0&&new Set(sources.map(s=>sceneDigest(s))).size===1?sources[0]:null;
 };
 const item=(reason:string,id:string,source:ReadingInteractionSource|null,members:StateTemplateMember[],slotIds:string[]=[],resolved=false):ReadingInteractionItem=>({id,reason,label:'사진·기록 상세',slotIds,observationRefs:members.flatMap(m=>m.observationRef?[m.observationRef]:[]),scopeKey,source,structureRefs:[],bindings:members.map(m=>({assertionId:m.assertionId,pieceId:m.pieceId})),conditions:{changesStateOrDisplay:!resolved,systemCannotDecide:!resolved,oneTapAnswerable:false},blockedBy:[],answerTarget:{kind:'editor',id,scopeKey}});
 for(const slot of input.slots){
  const source=sourceFor(slot.members)??(slot.instance?(({instanceId:_,typeId:__,...ref})=>ref)(slot.instance.ref):null),id='slot:'+slot.slot.id;
  const candidates=slot.issues.map(i=>({...item(i.reason,id,source,slot.members,i.slotIds),observationRefs:[...i.observationRefs]}));
  if(slot.state==='unknown'||slot.requested&&slot.state==='unanswered')candidates.push(item(slot.reason??'slot-'+slot.state,id,source,slot.members,[slot.slot.id]));
  const view=classifyReadingInteractions(candidates);slot.userQuestions=view.userQuestions;slot.diagnostics=view.diagnostics;all.push(...view.userQuestions,...view.diagnostics);
 }
 for(const structure of input.structures){
  const {structureId:_,...source}=structure.structure.ref,id='structure:'+sceneDigest(structure.structure.ref),members=structure.allMembers??structure.members;
  const resolvedIssue=(reason:string)=>reason==='observed-kind-axis-mismatch'&&structure.displayOrder?.axisEvidence?.status==='resolved'||reason.startsWith('observed-line-direction-')&&structure.lineDirection?.status==='resolved'||reason.startsWith('observed-direction-')&&structure.direction?.status==='resolved';
  const candidates=structure.issues.map(i=>({...item(i.reason,id,source,members,i.slotIds,resolvedIssue(i.reason)),observationRefs:[...i.observationRefs],structureRefs:[structure.structure.ref]}));
  if(structure.displayOrder?.reason==='kind-axis-mismatch'&&structure.displayOrder.axisEvidence?.status==='resolved')candidates.push({...item('observed-kind-axis-mismatch-resolved',id,source,members,[],true),structureRefs:[structure.structure.ref]});
  if(structure.lineDirection?.status==='resolved'||structure.direction?.status==='resolved')candidates.push({...item('observed-rule-direction-resolved',id,source,members,[],true),structureRefs:[structure.structure.ref]});
  if(structure.displayOrder?.status==='observed'&&structure.displayOrder.axisEvidence?.status==='resolved'&&!structure.issues.some(i=>i.reason==='observed-order-geometry-conflict'||i.reason==='observed-kind-axis-mismatch'))candidates.push({...item('observed-input-model-agreement',id,source,members,[],true),structureRefs:[structure.structure.ref]});
  const view=classifyReadingInteractions(candidates);structure.userQuestions=view.userQuestions;structure.diagnostics=view.diagnostics;all.push(...view.userQuestions,...view.diagnostics);
 }
 // Unattached deferrals keep their own identity. No source or target is invented to promote them.
 const attached=new Set(all.map(i=>sceneDigest([i.reason,i.slotIds,i.observationRefs])));
 for(const issue of input.issues)if(!attached.has(sceneDigest([issue.reason,issue.slotIds,issue.observationRefs])))all.push({...item(issue.reason,'issue:'+sceneDigest(issue),null,[],issue.slotIds),observationRefs:[...issue.observationRefs],answerTarget:null});
 for(const a of input.assertions)all.push(...observationGapInteractions(a).diagnostics);
 return classifyReadingInteractions(all);
}
