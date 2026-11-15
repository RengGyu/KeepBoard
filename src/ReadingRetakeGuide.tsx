import {useState} from 'react';
import type {AreaReadingGap} from './areaReadingGaps';

/** Optional actions only. Dismissal does not edit the record or block saving. */
export function ReadingRetakeGuide({gaps,disabled,onPhoto,onCorrect}:{gaps:readonly AreaReadingGap[];disabled:boolean;onPhoto:(gap:AreaReadingGap)=>void;onCorrect:(gap:AreaReadingGap)=>void}){
 const [dismissed,setDismissed]=useState<string[]>([]);
 return <>{gaps.filter(g=>!dismissed.includes(JSON.stringify([g.key,g.unread,g.total]))).map(g=><section key={g.key} className="lightweight-reader is-result" aria-label={g.label+' · 추가 사진 안내'}><p><b>{g.label}</b> · 필요한 값 {g.total}개 중 {g.unread}개를 확인하지 못했어요. 그 영역 가까이 한 장 더 찍거나 직접 고쳐 주세요.</p><div className="button-row"><button type="button" className="button secondary small-button" disabled={disabled} onClick={()=>onPhoto(g)}>다른 사진 추가</button><button type="button" className="button text small-button" disabled={disabled} onClick={()=>onCorrect(g)}>빠른 정정</button><button type="button" className="button text small-button" disabled={disabled} onClick={()=>setDismissed(old=>[...old,JSON.stringify([g.key,g.unread,g.total])])}>지금은 건너뛰기</button></div></section>)}</>;
}
