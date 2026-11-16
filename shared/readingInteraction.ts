import type {StateTemplateStructureRef} from './observedStructure';
import {sceneDigest} from './restorationIdentity';
import type {ObservationReceipt} from './lightweightRecognition';

export interface ReadingQuestionConditions {changesStateOrDisplay:boolean;systemCannotDecide:boolean;oneTapAnswerable:boolean}
export type ReadingQuestionCondition=keyof ReadingQuestionConditions;
export interface ReadingInteractionTarget {id:string;kind:'one-tap-answer'|'editor';scopeKey:string}
export type ReadingInteractionSource=Omit<StateTemplateStructureRef,'structureId'|'templateSHA'>&{templateSHA:string|null};
export interface ReadingInteractionItem {
 id:string;reason:string;label:string;slotIds:string[];observationRefs:string[];
 scopeKey:string;source:ReadingInteractionSource|null;
 structureRefs:StateTemplateStructureRef[];bindings:{assertionId:string;pieceId:string}[];
 conditions:ReadingQuestionConditions;blockedBy:(ReadingQuestionCondition|'reason-not-actionable'|'source-unconfirmed')[];
 answerTarget:ReadingInteractionTarget|null;
}
export interface ReadingInteractionView {userQuestions:ReadingInteractionItem[];diagnostics:ReadingInteractionItem[]}
export function readingQuestionAllowed(conditions:ReadingQuestionConditions){return conditions.changesStateOrDisplay&&conditions.systemCannotDecide&&conditions.oneTapAnswerable;}
const actionableReasons=new Set(['observed-axis-unconfirmed','observed-line-direction-both','observed-line-direction-neither','observed-line-direction-unknown','observed-direction-both','observed-direction-neither','observed-direction-unknown','observed-membership-conflict','slot-capacity-exceeded','component-not-allowed','object-in-too-many-slots']);
export function readingInteractionSource(receipt:ObservationReceipt,imageIndex:number):ReadingInteractionSource|null{
 const r=receipt?.request,i=r?.images?.[imageIndex];if(!i||!r.scope||!r.taskId||!i.evidenceId||!i.sha256)return null;
 const t=i.transformId?receipt.transforms?.find(t=>t.transformId===i.transformId&&t.inputSHA===i.sha256):undefined;if(i.transformId&&!t)return null;
 return {templateSHA:r.stateTemplate?.template.templateSHA??null,taskId:r.taskId,imageIndex,evidenceId:i.evidenceId,inputId:i.inputId,inputSHA:i.sha256,sourceSHA:t?.sourceSHA??i.sha256,captureEpoch:r.scope.captureEpoch,partition:r.scope.partition,ownerId:r.scope.ownerId};
}
/** Current targets must explicitly support one-tap answers; opening an editor is not an answer. */
export function classifyReadingInteractions(items:readonly ReadingInteractionItem[]):ReadingInteractionView {
 const grouped=new Map<string,ReadingInteractionItem>();
 for(const item of items){const oneTap=item.conditions.oneTapAnswerable&&item.answerTarget?.kind==='one-tap-answer'&&item.answerTarget.scopeKey===item.scopeKey,conditions={...item.conditions,oneTapAnswerable:!!oneTap},blockedBy:ReadingInteractionItem['blockedBy']=(Object.keys(conditions)as ReadingQuestionCondition[]).filter(k=>!conditions[k]);if(!actionableReasons.has(item.reason))blockedBy.push('reason-not-actionable');if(!item.source||(item.source.ownerId??'public')!==item.scopeKey)blockedBy.push('source-unconfirmed');const key=sceneDigest([item.scopeKey,item.source??{unproven:item.id},item.reason,item.answerTarget,conditions]);
  const old=grouped.get(key);if(old){old.slotIds=[...new Set([...old.slotIds,...item.slotIds])];old.observationRefs=[...new Set([...old.observationRefs,...item.observationRefs])];old.structureRefs=[...new Map([...old.structureRefs,...item.structureRefs].map(r=>[sceneDigest(r),r])).values()];old.bindings=[...new Map([...old.bindings,...item.bindings].map(r=>[sceneDigest(r),r])).values()];continue;}
  grouped.set(key,{...item,id:'reading:'+key,slotIds:[...item.slotIds],observationRefs:[...item.observationRefs],structureRefs:[...item.structureRefs],bindings:[...item.bindings],conditions,blockedBy});
 }
 const values=[...grouped.values()];return {userQuestions:values.filter(i=>!i.blockedBy.length&&readingQuestionAllowed(i.conditions)),diagnostics:values.filter(i=>i.blockedBy.length||!readingQuestionAllowed(i.conditions))};
}
