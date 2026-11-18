import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {BoardWorkbench,GameBoardTemplateSurface}=await import('../src/GameBoardRecord');
const {mountWithHooks,nodes}=await import('./helpers/current-board-record');

test('explicit fitting uses the measured viewport, exposes reversible zoom and does not reset a user pan on resize',()=>{
 const oldWindow=globalThis.window,oldObserver=globalThis.ResizeObserver;const resizeListeners=new Set<()=>void>();globalThis.window={innerHeight:844,addEventListener(_k:string,fn:()=>void){resizeListeners.add(fn);},removeEventListener(_k:string,fn:()=>void){resizeListeners.delete(fn);}} as any;globalThis.ResizeObserver=undefined as any;
 const child={type:'button',props:{'data-drawing-piece':'same-original','data-assertion-id':'same-source'}},props={width:800,fit:{height:400},children:child},ui=mountWithHooks(BoardWorkbench,props),moves:any[]=[],pan={clientWidth:320,clientHeight:160,scrollWidth:320,scrollLeft:0,scrollTop:0,firstElementChild:null,querySelectorAll:()=>[],scrollTo(v:any){moves.push(v);this.scrollLeft=Math.max(0,v.left);this.scrollTop=Math.max(0,v.top);}};
 try{let tree=ui.render();nodes(tree).find(n=>n.props?.className==='gb-workbench')!.props.ref.current=pan;props.width=801;ui.render();tree=ui.render();assert.equal(tree.props['data-board-scale'],320/801);let layout=nodes(tree).find(n=>n.props?.className==='gb-fit-layout')!;assert.equal(layout.props.style.width,320);assert.equal(nodes(tree).find(n=>n.props?.['data-board-geometry'])!.props.children,child);assert.equal(moves.length,0,'fitting never auto-centers away from the complete initial board');nodes(tree).find(n=>n.props?.['aria-label']==='판 확대')!.props.onClick();tree=ui.render();assert.equal(tree.props['data-board-scale'],640/801);assert.equal(nodes(tree).find(n=>n.props?.className==='gb-fit-layout')!.props.style.width,640);pan.scrollLeft=77;const count=moves.length;for(const resize of resizeListeners)resize();ui.render();assert.equal(pan.scrollLeft,77);assert.equal(moves.length,count);nodes(tree).find(n=>n.props?.['aria-label']==='판 전체 맞추기')!.props.onClick();tree=ui.render();assert.equal(tree.props['data-board-scale'],320/801);assert.equal(pan.scrollLeft,0);assert.equal(pan.scrollTop,0);assert.equal(nodes(tree).filter(n=>n.props?.['data-drawing-piece']).length,1);
 }finally{ui.dispose();globalThis.window=oldWindow;globalThis.ResizeObserver=oldObserver;}
});

test('positioned registered surfaces fit the viewport, including the printed habitat rows',()=>{
 const pack:any={id:'synthetic',runtime:{components:[]}},base:any={board:null,bounds:[-1,-1,4,3],areaIds:[],cells:[]};
 for(const kind of ['route-map','relative-grid','fixed-grid','habitat-mat','fixed-track']){const tree=GameBoardTemplateSurface({display:{...base,registered:{kind,label:'source',sourcePointers:[]}},pack,busy:false,onSelect(){}});assert.equal(tree?.type,BoardWorkbench);assert.deepEqual(tree?.props.fit,{height:390});}
 const historic=GameBoardTemplateSurface({display:base,pack,busy:false,onSelect(){}});assert.equal(historic?.props.fit,undefined);const container=GameBoardTemplateSurface({display:{...base,registered:{kind:'container',label:'source',sourcePointers:[]}},pack,busy:false,onSelect(){}});assert.notEqual(container?.type,BoardWorkbench);
});
