import {useEffect,useRef,useState} from 'react';
import type {Assertion} from '../shared/types';
import type {SaveIntent} from '../shared/saveIntent';
import {componentRecord} from '../shared/componentLinking';

interface RevealScope {screenKey:string;scopeKey:string;enabled:boolean}
interface Waiting {intentId?:string;opening?:boolean;shownStage?:string}

/** Follow a saved result only while the user is still waiting, never while editing or navigating. */
export function useSavedReadingReveal(intent:SaveIntent|undefined,assertions:Assertion[],scope:RevealScope){
  const workspace=useRef<HTMLDivElement>(null);
  const screen=useRef({key:scope.screenKey,enabled:scope.enabled});
  const [revision,setRevision]=useState(0);
  const waiting=useRef<Waiting|null>(scope.enabled?{opening:true}:null);
  if(screen.current.key!==scope.screenKey||screen.current.enabled!==scope.enabled){
    screen.current={key:scope.screenKey,enabled:scope.enabled};
    waiting.current=scope.enabled?{opening:true}:null;
  }
  useEffect(()=>{
    const cancel=()=>{waiting.current=null;};
    const events=['pointerdown','wheel','touchmove','keydown','input'];
    for(const event of events)window.addEventListener(event,cancel,{capture:true,passive:true});
    return ()=>{for(const event of events)window.removeEventListener(event,cancel,true);};
  },[]);
  useEffect(()=>{
    const root=workspace.current,pending=waiting.current;
    if(!scope.enabled||!root||!pending)return;
    const stage=intent?.staged?.final??intent?.staged?.provisional;
    const jobId=stage?.jobId??intent?.jobId;
    if(!pending.opening&&(!intent||pending.intentId!==intent.id||!jobId))return;
    const phase=intent?.staged?.final?'final':intent?.staged?.provisional?'provisional':'complete';
    const stageKey=pending.opening?'opening':`${intent!.id}:${jobId}:${phase}`;
    if(pending.shownStage===stageKey)return;
    const ids=new Map<string,Set<string>>();
    for(const assertion of assertions){
      if(assertion.status!=='accepted'||(assertion.ownerId??'public')!==scope.scopeKey)continue;
      if(!pending.opening&&assertion.analysisJobId!==jobId)continue;
      for(const piece of componentRecord(assertion)?.pieces??[]){
        const sources=ids.get(piece.id)??new Set<string>();
        sources.add(assertion.id);
        ids.set(piece.id,sources);
      }
    }
    if(!ids.size)return;
    const show=()=>{
      if(waiting.current!==pending){observer.disconnect();return;}
      if(document.hidden||document.querySelector('[aria-modal="true"],dialog[open]'))return;
      const focused=document.activeElement;
      if(focused instanceof HTMLElement&&focused.matches('input,textarea,select,[contenteditable="true"]'))return;
      const pieces=[...root.querySelectorAll<HTMLElement>('[data-drawing-piece]')].filter(element=>{
        const rect=element.getBoundingClientRect();
        const sources=ids.get(element.dataset.drawingPiece!);
        return !!sources&&(!element.dataset.assertionId||sources.has(element.dataset.assertionId))&&rect.width>0&&rect.height>0&&getComputedStyle(element).visibility==='visible';
      });
      if(!pieces.length)return;
      // DOM order already puts occupied boards ahead of auxiliary containers.
      const piece=pieces[0];
      const surface=piece.closest<HTMLElement>('[data-restoration-target],.restoration-scene');
      const target=surface&&root.contains(surface)?surface:piece;
      const rect=target.getBoundingClientRect();
      const bottom=Math.min(innerHeight,root.querySelector('footer.quick-save')?.getBoundingClientRect().top??innerHeight);
      const visible=rect.top>=0&&rect.top<bottom&&pieceVisible(piece,bottom);
      pending.shownStage=stageKey;
      if(pending.opening||!intent?.staged||intent.staged.final)waiting.current=null;
      observer.disconnect();
      if(!visible){
        target.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
        // A large surface or an existing pan offset can still hide its first actual member.
        if(!pieceVisible(piece,bottom)){
          piece.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
          const after=piece.getBoundingClientRect();
          if(after.bottom>bottom)window.scrollBy({top:after.bottom-bottom,behavior:'instant'});
        }
        // A surface that declares a top margin (the photo map's −/전체/＋) keeps it below the fixed app bar.
        const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0,top=target.getBoundingClientRect().top;
        if(margin>0&&top<margin)window.scrollBy({top:top-margin,behavior:'instant'});
      }
    };
    // Both lazy board assets and the final stage can replace an earlier surface.
    const observer=new MutationObserver(show);
    observer.observe(root,{childList:true,subtree:true});
    const frame=requestAnimationFrame(show);
    document.addEventListener('visibilitychange',show);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener('visibilitychange',show);};
  },[intent,assertions,scope.screenKey,scope.scopeKey,scope.enabled,revision]);
  function waitForSavedReading(){
    const pending:Waiting={};
    waiting.current=scope.enabled?pending:null;
    return (id?:string)=>{
      if(waiting.current!==pending)return;
      pending.intentId=id;
      pending.opening=!id;
      setRevision(value=>value+1);
    };
  }
  return {workspace,waitForSavedReading};
}

/** Include local scroll/clip ancestors, not only the document viewport. */
function pieceVisible(piece:HTMLElement,bottom:number){
  const bounds={left:0,right:innerWidth,top:0,bottom};
  for(let ancestor=piece.parentElement;ancestor;ancestor=ancestor.parentElement){
    const style=getComputedStyle(ancestor),rect=ancestor.getBoundingClientRect();
    if(/auto|scroll|hidden|clip/.test(style.overflowX)){
      bounds.left=Math.max(bounds.left,rect.left+ancestor.clientLeft);
      bounds.right=Math.min(bounds.right,rect.left+ancestor.clientLeft+ancestor.clientWidth);
    }
    if(/auto|scroll|hidden|clip/.test(style.overflowY)){
      bounds.top=Math.max(bounds.top,rect.top+ancestor.clientTop);
      bounds.bottom=Math.min(bounds.bottom,rect.top+ancestor.clientTop+ancestor.clientHeight);
    }
  }
  const rect=piece.getBoundingClientRect();
  return rect.left>=bounds.left&&rect.right<=bounds.right&&rect.top>=bounds.top&&rect.bottom<=bounds.bottom;
}
