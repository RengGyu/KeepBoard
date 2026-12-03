// 18회차 TI4 브라우저 검수 결함(docs/goal-eighteenth/REVIEW-TI4.md) 고침 시험. 실제 컴포넌트를 훅 제어로 실행한다(브라우저 측정 아님).
import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';import {readFileSync} from 'node:fs';import {register} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {HexPhotoMapBoard:PhotoMapBoard,occupantChipText,unsureLabel}=await import('../src/HexPhotoMapBoard');const {Modal}=await import('../src/ui');
const {PieceSheet}=await import('../src/PieceSheet');const {GameDetailFields}=await import('../src/readouts/GameDetailFields');
const {photoMapUnreadPhotos}=await import('../src/photoReadingNotice');
const {default:SessionWorkspace}=await import('../src/SessionWorkspace');const {api}=await import('../src/api');
const {photoMapFor}=await import('../shared/photoMapProjection');const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');

function mount(component:(props:any)=>any,initial:any){
 const internals=(React as any).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,slots:any[]=[];let props=initial,cursor=0,pending:(()=>void)[]=[],tree:any;
 const dispatcher={
  useState(value:any){const i=cursor++;if(!(i in slots))slots[i]=typeof value==='function'?value():value;return [slots[i],(next:any)=>{slots[i]=typeof next==='function'?next(slots[i]):next;}];},
  useRef(value:any){const i=cursor++;if(!(i in slots))slots[i]={current:value};return slots[i];},
  useEffect(effect:()=>any,deps?:any[]){const i=cursor++,old=slots[i];if(!old||!deps||deps.some((v,j)=>!Object.is(v,old.deps?.[j]))){pending.push(()=>{old?.cleanup?.();slots[i]={deps,cleanup:effect()};});}}
 };
 function render(next=props){props=next;cursor=0;pending=[];const previous=internals.H;internals.H=dispatcher;try{tree=component(props);}finally{internals.H=previous;}for(const effect of pending)effect();return tree;}
 render();return {render,get tree(){return tree;},dispose(){for(const slot of slots)slot?.cleanup?.();}};
}
function nodes(tree:any):any[]{if(!tree||typeof tree!=='object')return [];if(Array.isArray(tree))return tree.flatMap(nodes);return [tree,...nodes(tree.props?.children)];}
const text=(node:any):string=>typeof node==='string'||typeof node==='number'?String(node):Array.isArray(node)?node.map(text).join(''):node?.props?text(node.props.children):'';
const cls=(n:any,c:string)=>String(n?.props?.className??'').split(' ').includes(c);
const visibleText=(html:string)=>html.replace(/<[^>]*>/g,' ');
const css=readFileSync(new URL('../src/photo-map-board.css',import.meta.url),'utf8');

const ti4=photoMapFor('twilight-imperium-4')!;
/** 37칸 은하 + 메카톨 옆 칸(19)에 묶음 6개 + 플레이어 사진 하나. */
function board(){
 const items:any[]=[],info=new Map<string,any>();
 const add=(id:string,ev:string,box:any,v:any)=>{items.push({assertionId:'a',pieceId:id,position:{space:'photo',evidenceId:ev,box}});info.set(id,v);};
 let n=0;for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++){if(Math.abs(q+r)>3)continue;const x=q+r*0.5,y=r*Math.sqrt(3)/2,id=String(18+n++);
  add('t'+id,'g',{x:0.5+0.07*x-0.03,y:0.5+0.07*y-0.03,width:0.06,height:0.06},{componentId:'systems',quantity:1,values:{tileLabel:id}});}
 const t=items.find(i=>i.pieceId==='t19').position.box;
 const kinds:[string,string][]=[['red','dreadnought'],['red','carrier'],['blue','cruiser'],['blue','destroyer'],['yellow','cruiser'],['','war sun']];
 kinds.forEach(([color,unitType],i)=>add('u'+i,'g',{x:t.x+0.005*i+0.01,y:t.y+0.01,width:0.01,height:0.03},{componentId:'units',quantity:1,values:{observedColor:color||null,unitType}}));
 add('p0','player',{x:0.9,y:0.4,width:0.08,height:0.08},{componentId:'cards',quantity:1,values:{printedName:'Leadership'}});
 add('p1','player',{x:0.4,y:0.4,width:0.05,height:0.05},{componentId:'command',quantity:3,values:{observedColor:'red'}});
 const evidence=[{id:'g',kind:'photo',scope:'public',url:'/g.jpg',width:1000,height:1000},{id:'player',kind:'photo',scope:'public',url:'/p.jpg',width:1000,height:750}];
 const selected:any[]=[];
 const props={declaration:ti4,items,evidence,info:(ref:any)=>info.get(ref.pieceId),labelFor:(ref:any)=>ref.pieceId==='p0'?'Leadership':'?',onSelectRef:(ref:any)=>selected.push(ref.pieceId),onEvidence(){}};
 return {props,selected,unitIds:kinds.map((_,i)=>'u'+i)};
}
const hexOf=(tree:any,pieceId:string)=>nodes(tree).find(n=>cls(n,'photo-map-hex')&&nodes(n.props.children).some(c=>c.props?.['data-drawing-piece']===pieceId));
const modal=(tree:any)=>nodes(tree).find(n=>n.type===Modal);

test('defect 2: a hex with 6 groups keeps every group reachable; "+N" opens the full cell list',()=>{
 const {props,selected,unitIds}=board(),ui=mount(PhotoMapBoard,props);
 const hex=hexOf(ui.tree,'t19');assert(hex,'hex 19');
 const chips=nodes(hex).filter(n=>cls(n,'photo-map-occupant')),more=chips.find(n=>cls(n,'photo-map-more-chip'));
 assert(more,'"+N" chip');assert.equal(text(more),'+3');assert(chips.length-1+3===6,'3 chips + "+3" cover 6 groups');
 more.props.onClick();ui.render();
 const list=modal(ui.tree);assert(list,'cell list opens');const buttons=nodes(list).filter(n=>n.type==='button');
 assert.equal(buttons.length,7,'tile + all 6 groups');
 for(const b of buttons)b.props.onClick();
 assert.deepEqual(selected.slice(1).sort(),unitIds.sort(),'every group can be opened');
 assert.match(css,/\.photo-map-occupant\{[^}]*min-height:44px;min-width:44px/,'"+N" is at least 44x44');
});

test('defect 6: chips use the sheet display naming (Korean colour + read kind) and never show "?" twice',()=>{
 assert.equal(occupantChipText({color:'red',kind:'dreadnought',count:2,unsure:false},'?','units'),'빨강 dreadnought 2');
 assert.equal(occupantChipText({color:'blue',kind:'명령 토큰',count:1,unsure:false},'?','command'),'파랑 명령 1');
 assert.equal(occupantChipText({color:'?',kind:'war sun',count:1,unsure:true},'?','units'),'war sun 1 ?');
 assert.equal(occupantChipText({color:'?',kind:'units',count:1,unsure:true},'?','units'),'1 ?');
 assert.equal(unsureLabel('?'),'?');assert.equal(unsureLabel('Leadership'),'Leadership ?');
 const {props}=board(),ui=mount(PhotoMapBoard,props),labels=nodes(ui.tree).filter(n=>n.type==='button').map(text);
 for(const label of labels)assert.ok((label.match(/\?/g)??[]).length<=1,'one "?" at most: '+label);
 assert(labels.includes('war sun 1 ?')||labels.includes('+3'),'unknown-colour group is a single-"?" chip or behind "+N"');
 assert(!labels.some(l=>/^(red|blue|yellow) /.test(l)),'raw colour words are not shown');
});

test('defect 4: zooming out reaches one 44px button per hex (tile number + count) with no chips; the button opens that cell',()=>{
 const {props,selected}=board(),ui=mount(PhotoMapBoard,props);
 const minus=()=>nodes(ui.tree).find(n=>n.type==='button'&&n.props['aria-label']==='축소');
 for(let i=0;i<30;i++){minus().props.onClick();ui.render();}
 const galaxy=nodes(ui.tree).find(n=>cls(n,'photo-map-galaxy'));assert(cls(galaxy,'is-compact'));
 assert(!nodes(galaxy).some(n=>cls(n,'photo-map-occupant')),'no overlapping chips in compact cells');
 const hexes=nodes(galaxy).filter(n=>cls(n,'photo-map-hex'));assert.equal(hexes.length,37);
 for(const h of hexes)assert.ok(Math.abs(h.props.style.width-44*1.04)<0.5,'hex is the 44px minimum at full zoom-out');
 // 7칸 폭 은하: 축 단위 7 × 44px = 308px. 390 화면 맵 창(322px, 안쪽 여백 16)에 들어간다.
 assert.ok(galaxy.props.style.width<=322-16,'whole galaxy fits a 390px map window: '+galaxy.props.style.width);
 for(let i=0;i<hexes.length;i++)for(let j=i+1;j<hexes.length;j++){const a=hexes[i].props.style,b=hexes[j].props.style;assert.ok(Math.abs(a.left-b.left)>=44-1e-6||Math.abs(a.top-b.top)>=44-1e-6,'44px cell buttons never overlap');}
 const cell=nodes(hexOf(ui.tree,'t19')).find(n=>cls(n,'photo-map-cell'));assert.equal(text(nodes(cell).find(n=>cls(n,'photo-map-cell-count'))),'6');
 cell.props.onClick();ui.render();assert.equal(nodes(modal(ui.tree)).filter(n=>n.type==='button').length,7);
 const empty=nodes(hexOf(ui.tree,'t18')).find(n=>cls(n,'photo-map-cell'));empty.props.onClick();assert.equal(selected.at(-1),'t18','empty cell selects the tile directly');
 const plus=nodes(ui.tree).find(n=>n.type==='button'&&n.props['aria-label']==='확대');plus.props.onClick();ui.render();
 assert(!cls(nodes(ui.tree).find(n=>cls(n,'photo-map-galaxy')),'is-compact'),'one ＋ returns to named chips');assert(nodes(ui.tree).some(n=>cls(n,'photo-map-occupant')));
 assert.match(css,/\.photo-map-cell\{[^}]*min-width:44px;height:44px;min-height:44px/);
});

test('defect 3/5/9: labels are not clipped by the photo, "원사진" sits under the photo, integer tile line-heights, toolbar clears the app bar',()=>{
 assert.doesNotMatch(css,/\.photo-map-photo\{[^}]*overflow:hidden/,'photo container does not clip labels');
 assert.match(css,/\.photo-map-photo img\{[^}]*border-radius:8px/,'photo itself stays rounded');
 assert.doesNotMatch(css,/\.photo-map-original\{[^}]*position:absolute/,'원사진 is not overlaid on the photo');
 const {props}=board(),ui=mount(PhotoMapBoard,props);
 const panel=nodes(ui.tree).find(n=>cls(n,'photo-map-panel'));const photo=nodes(panel).find(n=>cls(n,'photo-map-photo'));
 assert(!nodes(photo).some(n=>cls(n,'photo-map-original')),'원사진 is outside the photo');assert(nodes(panel).some(n=>cls(n,'photo-map-original')));
 const edge=nodes(panel).find(n=>n.props?.['data-drawing-piece']==='p0');assert(cls(edge,'at-right'),'edge label anchors inside the photo');
 assert.match(css,/\.photo-map-tile-number\{[^}]*line-height:18px/);assert.match(css,/\.photo-map-tile-part\{[^}]*line-height:14px/);
 assert.equal(ui.tree.props['data-restoration-target'],'','reveal scrolls the whole map (toolbar included)');
 assert.match(css,/\.photo-map\{[^}]*scroll-margin-top:84px/);
 assert.match(css,/@media \(max-height:500px\)\{\.photo-map-viewport\{max-height:calc\(100dvh - 140px\)\}\}\s*$/,'short landscape keeps toolbar and map window in one screen');
});

const ti4Pack=()=>effectiveRecognitionPack(withRestoration(structuredClone(catalogPacks.find(p=>p.id==='twilight-imperium-4')!)));
test('defect 7: sheet actions stay on screen and the photo-map sheet shows no status words',()=>{
 assert.match(css,/\.piece-sheet-actions\{position:sticky;bottom:0/);
 const pack=ti4Pack(),piece={id:'u',componentId:'units',variant:null,quantity:null,label:'',anchor:'',evidenceId:'g',region:null,readout:{schema:'twilight-imperium-4-v1',kind:'units',values:{observedColor:null,unitType:'destroyer',owner:null,location:null},sources:{observedColor:null,unitType:'observation',owner:null,location:null}}} as any;
 const record={version:'game-component-record-v1' as const,pieces:[piece]},players=[{id:'p1',name:'시험',color:'red'}] as any;
 const previous=globalThis.document;(globalThis as any).document=undefined;
 try{
  const html=renderToStaticMarkup(React.createElement(PieceSheet,{pack,record,piece,players,title:'destroyer',busy:false,onSave:async()=>{},onClose(){}}));
  assert.doesNotMatch(visibleText(html),/미확인|모름|직접 확인/);
  const order=['개수','삭제','완료'].map(w=>html.indexOf(w));assert(order.every(i=>i>=0));
  // 다른 게임(같은 컴포넌트) 화면은 그대로 상태 문구를 보인다.
  const plain=renderToStaticMarkup(React.createElement(GameDetailFields,{pack,piece,record,players,disabled:false,onPatch(){}}));assert.match(visibleText(plain),/미확인|모름|직접 확인/);
 }finally{(globalThis as any).document=previous;}
});

test('defect 8: "못 읽음" counts only failed reads or photos that left no piece, never empty properties',()=>{
 const photo=(id:string)=>({id,kind:'photo',scope:'public',captureEpoch:'e',url:'/'+id}) as any;
 const evidence=[photo('galaxy'),photo('red'),photo('blue'),photo('fresh'),{...photo('crop'),sourceEvidenceId:'red'}];
 const pieces=[{id:'t',componentId:'systems',evidenceId:'galaxy',readout:{values:{planets:null,printedName:null}}}];
 const assertions=[{id:'a',field:'galaxy',status:'accepted',value:{version:'game-component-record-v1',pieces},evidenceIds:['galaxy','red'],observationReceipts:[{request:{images:[{evidenceId:'galaxy'},{evidenceId:'red'}]}}]}] as any;
 const unread=photoMapUnreadPhotos({assertions,evidence,attemptedEvidenceIds:['blue'],failedEvidenceIds:[]}).map(e=>e.id);
 assert.deepEqual(unread,['red','blue'],'galaxy with empty properties is fine; read photos with no pieces are flagged; unread/crop photos are not');
 assert.deepEqual(photoMapUnreadPhotos({assertions,evidence,failedEvidenceIds:['galaxy']}).map(e=>e.id),['galaxy','red']);
});

test('defect 10: the TI4 resume header drops the duplicate title, mode badge, player count, "개인" and the footer; other games keep them',async()=>{
 const old={jobs:api.analysisJobs,readers:api.recognitionReaders};api.analysisJobs=async()=>({jobs:[]});api.recognitionReaders=async()=>({readers:[]} as any);
 const tick=async()=>{for(let i=0;i<3;i++)await new Promise(r=>setTimeout(r,0));};
 const make=(pack:any)=>({pack,session:{id:'s',name:'트와일라잇 임페리움 4판 이어하기',players:[{id:'p1',name:'시험',color:'red'},{id:'p2',name:'둘',color:'blue'}],stage:'capture',captureEpoch:'epoch',turnInstanceId:'turn',assertions:[],evidence:[{id:'g',kind:'photo',scope:'public',captureEpoch:'epoch',url:'/g.jpg',label:'g',capturedAt:'now'}],preservations:[],snapshots:[],notes:{}},questions:[],privacy:{protectedOwnerIds:[],unlockedOwnerIds:[]}} as any);
 const strings=(tree:any)=>nodes(tree).filter(n=>n.type==='header'||n.type==='footer'||cls(n,'owner-tabs-divider')).map(text).join('|');
 try{
  for(const [pack,photoMap] of [[ti4Pack(),true],[{...effectiveRecognitionPack(withRestoration(structuredClone(catalogPacks.find(p=>p.id==='splendor')!))),releaseTier:'drawing'},false]] as const){
   const ui=mount(SessionWorkspace,{view:make(pack),busy:false,status:{configured:false},mutate:async(t:any)=>t(),onBack(){},setOwnerId:async()=>{},onToast(){}});
   try{await tick();ui.render();const s=strings(ui.tree);
    if(photoMap){assert.doesNotMatch(s,new RegExp(pack.title+'\\||그림 복원|2명|개인'));assert(!nodes(ui.tree).some(n=>n.type==='footer'),'no duplicate saved footer');assert.match(s,/사진 저장됨/);}
    else{assert.match(s,/2명/);assert.match(s,/개인/);assert(nodes(ui.tree).some(n=>n.type==='footer'));}
   }finally{ui.dispose();}
  }
 }finally{api.analysisJobs=old.jobs;api.recognitionReaders=old.readers;}
});
