import {useEffect,useRef} from 'react';
import type {Assertion} from '../shared/types';
import type {SaveIntent} from '../shared/saveIntent';

/** Follow the first result of an explicit Save while the user is still waiting for it. */
export function useSavedReadingReveal(intent:SaveIntent|undefined,assertions:Assertion[]){
 const workspace=useRef<HTMLDivElement>(null);
 const waiting=useRef<{intentId?:string}|null>(null);
 useEffect(()=>{
  const cancel=()=>{waiting.current=null;};
  const events=['pointerdown','wheel','touchmove','keydown'];
  for(const event of events)window.addEventListener(event,cancel,{capture:true,passive:true});
  return ()=>{for(const event of events)window.removeEventListener(event,cancel,true);};
 },[]);
 useEffect(()=>{
  const root=workspace.current,stage=intent?.staged?.final??intent?.staged?.provisional;
  if(!root||!intent||!stage||waiting.current?.intentId!==intent.id)return;
  const ids=new Set<string>(),known=new Set<string>();
  for(const a of assertions.filter(a=>a.status==='accepted'&&a.analysisJobId===stage.jobId)){
   for(const receipt of a.observationReceipts??[])for(const observation of receipt.result.observations){
    const id=receipt.componentRefs[observation.ref];
    if(!id)continue;
    ids.add(id);
    if(Object.values(observation.properties).some(p=>p.state==='observed'&&p.value!=null))known.add(id);
   }
  }
  if(!ids.size)return;
  const show=()=>{
   if(waiting.current?.intentId!==intent.id){observer.disconnect();return;}
   if(document.hidden||document.querySelector('[aria-modal="true"],dialog[open]'))return;
   const pieces=[...root.querySelectorAll<HTMLElement>('[data-drawing-piece]')].filter(e=>{
    const r=e.getBoundingClientRect();
    return ids.has(e.dataset.drawingPiece!)&&r.width>0&&r.height>0&&getComputedStyle(e).visibility==='visible';
   });
   const withValues=pieces.filter(e=>known.has(e.dataset.drawingPiece!));
   const targets=withValues.length?withValues:pieces;
   if(!targets.length)return;
   const bottom=Math.min(innerHeight,root.querySelector('footer.quick-save')?.getBoundingClientRect().top??innerHeight);
   const visible=targets.some(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=bottom&&r.left>=0&&r.right<=innerWidth;});
   waiting.current=null;
   observer.disconnect();
   if(!visible)targets[0].scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  };
  // The renderer can load a game board after the receipt reaches the workspace.
  const observer=new MutationObserver(show);
  observer.observe(root,{childList:true,subtree:true});
  const frame=requestAnimationFrame(show);
  document.addEventListener('visibilitychange',show);
  return ()=>{cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener('visibilitychange',show);};
 },[intent,assertions]);
 function waitForSavedReading(){
  const pending:{intentId?:string}={};
  waiting.current=pending;
  return (id:string)=>{pending.intentId=id;};
 }
 return {workspace,waitForSavedReading};
}
