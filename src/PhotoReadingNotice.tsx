import {useState} from 'react';
import type {PhotoReadingNotice} from './photoReadingNotice';
export interface PhotoReadingNoticesProps {notices:readonly PhotoReadingNotice[];onRetake:(notice:PhotoReadingNotice)=>void;disabled?:boolean}
/** Dismissal is local UI state; retake is an explicit choice and never starts analysis itself. */
export function PhotoReadingNotices({notices,onRetake,disabled=false}:PhotoReadingNoticesProps){
 const [dismissed,setDismissed]=useState<string[]>([]);
 return <>{notices.filter(n=>!dismissed.includes(n.key)).map(n=><aside key={n.key} role="note" aria-label="사진 판독 안내" data-photo-reading-notice data-photo-evidence={n.evidenceId} style={{display:'flex',alignItems:'baseline',gap:6,fontSize:12}}><span>이 사진은 대부분 읽지 못했어요 ·</span><button type="button" className="button text small-button" disabled={disabled} onClick={()=>onRetake(n)}>다시 찍기</button><button type="button" className="button text small-button" aria-label="사진 판독 안내 닫기" onClick={()=>setDismissed(old=>[...old,n.key])}>닫기</button></aside>)}</>;
}
