import type {ReadingInteractionItem,ReadingInteractionView} from '../shared/readingInteraction';

/** The shared policy owns classification and counts. Diagnostics never become a user request here. */
export function ReadingReview({view,onCorrect}:{view:ReadingInteractionView;onCorrect?:(item:ReadingInteractionItem)=>void}){
 return <>
  {view.userQuestions.length>0&&<details className="restoration-template-warnings"><summary>확인할 내용 {view.userQuestions.length}개</summary>{view.userQuestions.map(item=><div key={item.id}><span className="small muted">{item.label}</span>{onCorrect&&(item.bindings.length>0||item.slotIds.length>0)&&<button type="button" className="button text small-button" onClick={()=>onCorrect(item)}>실물 고치기</button>}</div>)}</details>}
  {view.diagnostics.length>0&&<details className="restoration-reading-diagnostics"><summary>판독 상세</summary>{view.diagnostics.map(item=><div key={item.id}><span>{item.label}</span><code>{item.reason}</code></div>)}</details>}
 </>;
}
