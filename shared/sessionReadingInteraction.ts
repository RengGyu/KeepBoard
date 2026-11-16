import type {GamePack,PlannedAction,Session} from './types';
import {projectStateTemplate} from './stateTemplateProjection';
import {projectRummikubRules,RUMMIKUB_VERSION,rummikubRuleInteractions,type RummikubScene} from './rummikub';
import {classifyReadingInteractions,type ReadingInteractionItem,type ReadingInteractionView} from './readingInteraction';

/** Legacy field questions stay available to the explicit editor. Reading prompts use this derived policy. */
export function sessionReadingInteractions(session:Session,pack:GamePack,automaticReviews:readonly PlannedAction[]=[]):ReadingInteractionView {
 const items:ReadingInteractionItem[]=[];
 for(const key of new Set(session.assertions.filter(a=>a.status==='accepted').map(a=>a.ownerId??'public'))){const v=projectStateTemplate({pack,assertions:session.assertions,evidence:session.evidence,scopeKey:key});items.push(...v.userQuestions??[],...v.diagnostics??[]);}
 const native=session.assertions.filter(a=>a.status==='accepted'&&a.field==='table.scene'&&!a.ownerId).at(-1);
 if(native&&(native.value as any)?.version===RUMMIKUB_VERSION)items.push(...rummikubRuleInteractions(projectRummikubRules(native.value as unknown as RummikubScene,{manual:native.basis==='user'}).gaps,native).diagnostics);
 for(const action of automaticReviews){const scopeKey=action.ownerId??'public';items.push({id:action.id,reason:action.scene?.reason??'reading-review-unconfirmed',label:action.label,slotIds:[],observationRefs:[],scopeKey,source:null,structureRefs:[],bindings:[],conditions:{changesStateOrDisplay:true,systemCannotDecide:true,oneTapAnswerable:false},blockedBy:[],answerTarget:{kind:'editor',id:action.id,scopeKey}});}
 return classifyReadingInteractions(items);
}
export function readingInteractionActions(view:ReadingInteractionView,session:Session):PlannedAction[]{return view.userQuestions.map(q=>({id:q.id,kind:'inspectEvidence',ownerId:q.scopeKey==='public'?undefined:q.scopeKey,label:q.label,description:'선택한 항목만 확인합니다.',fields:[...new Set(q.bindings.flatMap(b=>session.assertions.find(a=>a.id===b.assertionId)?.field??[]))],evidenceIds:q.source?[q.source.evidenceId]:[],priority:0}));}
