import test from 'node:test';
import assert from 'node:assert/strict';
import {mountWithHooks} from './helpers/current-board-record';
import {restorationDisplayOrder} from '../src/restorationDisplayOrder';
import {useSavedReadingReveal} from '../src/useSavedReadingReveal';
import type {BoardTemplateDisplay} from '../src/GameBoardRecord';
import type {Assertion} from '../shared/types';

(globalThis as any).window={addEventListener(){},removeEventListener(){}};

const record=(id:string,job='job',ownerId?:string):Assertion=>({
  id:`assertion-${id}`,field:'test.scene',status:'accepted',basis:'observation',
  analysisJobId:job,ownerId,evidenceIds:['photo'],updatedAt:'now',
  value:{version:'game-component-record-v1',pieces:[{
    id,componentId:'test-piece',quantity:1,variant:null,label:'',anchor:'',
    evidenceId:'photo',region:null,
  }]},
} as unknown as Assertion);

class Element {
  dataset:Record<string,string>={};
  rect={left:0,right:300,top:900,bottom:1000,width:300,height:100};
  calls:unknown[]=[];
  surface?:Element;
  input=false;
  children:Element[]=[];
  parentElement?:Element;
  clientLeft=0;clientTop=0;clientWidth=390;clientHeight=780;
  overflowX='visible';overflowY='visible';
  getBoundingClientRect(){return this.rect;}
  closest(){return this.surface??null;}
  scrollIntoView(options:any){
    this.calls.push(options);
    const delta=(options.block==='start'?0:10)-this.rect.top;
    this.rect={...this.rect,left:0,right:this.rect.width,top:this.rect.top+delta,bottom:this.rect.bottom+delta};
    for(const child of this.children)child.rect={...child.rect,top:child.rect.top+delta,bottom:child.rect.bottom+delta};
  }
  matches(){return this.input;}
}

function environment(){
  const keys=['window','document','HTMLElement','MutationObserver','requestAnimationFrame','cancelAnimationFrame','getComputedStyle','innerWidth','innerHeight'] as const;
  const originals=new Map(keys.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  const events=new Map<string,Set<()=>void>>(),frames=new Map<number,()=>void>();
  let frameId=0;
  const listeners={addEventListener:(name:string,fn:()=>void)=>{const set=events.get(name)??new Set();set.add(fn);events.set(name,set);},removeEventListener:(name:string,fn:()=>void)=>events.get(name)?.delete(fn)};
  const document={...listeners,hidden:false,activeElement:null as Element|null,modal:false,querySelector(){return this.modal?{}:null;}};
  const observers:{callback:()=>void;active:boolean}[]=[];
  const root={pieces:[] as Element[],contains:()=>true,querySelectorAll(){return this.pieces;},querySelector(){return {getBoundingClientRect:()=>({top:780})};}};
  const scrolls:unknown[]=[];
  const globals={window:{...listeners,scrollBy:(options:unknown)=>scrolls.push(options)},document,HTMLElement:Element,innerWidth:390,innerHeight:844,
    getComputedStyle:(element:Element)=>({visibility:'visible',overflowX:element.overflowX??'visible',overflowY:element.overflowY??'visible'}),
    MutationObserver:class{entry:{callback:()=>void;active:boolean};constructor(callback:()=>void){this.entry={callback,active:true};observers.push(this.entry);}observe(){}disconnect(){this.entry.active=false;}},
    requestAnimationFrame:(callback:()=>void)=>{const id=++frameId;frames.set(id,callback);return id;},cancelAnimationFrame:(id:number)=>frames.delete(id),
  };
  for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
  return {root,document,scrolls,
    piece(id:string,assertionId=`assertion-${id}`,surface?:Element){const element=new Element();element.dataset={drawingPiece:id,assertionId};element.surface=surface;surface?.children.push(element);return element;},
    frame(){for(const [id,callback]of [...frames]){frames.delete(id);callback();}},
    mutate(){for(const observer of observers)if(observer.active)observer.callback();},
    event(name:string){for(const fn of events.get(name)??[])fn();},
    restore(){for(const key of keys){const descriptor=originals.get(key);if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}},
  };
}
function reveal(env:ReturnType<typeof environment>,props:any){
  const ui=mountWithHooks((p:any)=>{
    const hook=useSavedReadingReveal(p.intent,p.assertions,p.scope);
    hook.workspace.current=env.root as unknown as HTMLDivElement;
    return hook;
  },props);
  return ui;
}
const scope=()=>({screenKey:'session:public:epoch',scopeKey:'public',enabled:true});

test('occupied boards precede containers and empty boards; ties and source bytes stay unchanged',()=>{
  const surface=(id:string,kind:string,count:number)=>({id,board:null,areaIds:[],registered:{kind},cells:[{pieces:Array.from({length:count},()=>({}))}]} as unknown as BoardTemplateDisplay);
  const displays=[surface('container','container',1),surface('empty','fixed-grid',0),surface('personal','habitat-mat',1),surface('map','route-map',1),surface('grid','relative-grid',1)];
  const before=JSON.stringify(displays),ordered=restorationDisplayOrder(displays);
  assert.deepEqual(ordered.map(display=>display.id),['personal','map','grid','container','empty']);
  assert.equal(JSON.stringify(displays),before);
  assert.equal(ordered[0],displays[2],'original display/member identities are retained');
});

test('opening/reopening a generic record reveals its actual first surface, scoped by native assertion identity',()=>{
  const env=environment(),props={scope:scope(),assertions:[record('actual'),record('private','job','p1')],intent:undefined};
  const board=new Element(),actual=env.piece('actual',undefined,board),unrelated=env.piece('actual','unrelated');
  env.root.pieces=[env.piece('private'),unrelated,actual];
  const ui=reveal(env,props);
  try{
    ui.render();env.frame();assert.equal(board.calls.length,1);assert.equal(unrelated.calls.length,0);
    props.assertions=[...props.assertions];ui.render();env.frame();assert.equal(board.calls.length,1,'polling does not keep pulling the reader back');
    board.rect={...board.rect,top:-100,bottom:0};
    props.scope={...scope(),screenKey:'session:public:restored'};ui.render();env.frame();assert.equal(board.calls.length,2,'explicit resume opens the retained original');
    assert.equal(actual.calls.length,0,'scroll target is the board, not its individual member');
  }finally{ui.dispose();env.restore();}
});

test('single-stage Save and staged provisional/final results each reveal only their completed job',()=>{
  const env=environment(),props:any={scope:scope(),assertions:[],intent:undefined},ui=reveal(env,props);
  try{
    let hook=ui.render();env.event('pointerdown');hook.waitForSavedReading()('single');
    props.intent={id:'single',jobId:'one'};props.assertions=[record('old','old'),record('one','one')];
    const old=env.piece('old'),one=env.piece('one');env.root.pieces=[old,one];ui.render();env.frame();
    assert.equal(old.calls.length,0);assert.equal(one.calls.length,1);
    hook=ui.render();hook.waitForSavedReading()('staged');props.intent={id:'staged',staged:{provisional:{jobId:'low'}}};props.assertions=[record('low','low')];
    const low=env.piece('low');env.root.pieces=[low];ui.render();env.frame();assert.equal(low.calls.length,1);
    props.intent={id:'staged',staged:{final:{jobId:'low'}}};props.assertions=[record('high','low')];
    const high=env.piece('high');env.root.pieces=[high];ui.render();env.frame();assert.equal(high.calls.length,1,'same-job final replacement is a separate phase and is revealed if the user is still waiting');
  }finally{ui.dispose();env.restore();}
});

test('reading, editing and modal interaction protect the user from a late scroll',()=>{
  for(const interaction of ['wheel','pointerdown','keydown','input','modal','focused-input']){
    const env=environment(),props:any={scope:scope(),assertions:[],intent:undefined},ui=reveal(env,props);
    try{
      const hook=ui.render();hook.waitForSavedReading()('save');
      if(interaction==='modal')env.document.modal=true;
      else if(interaction==='focused-input'){const input=new Element();input.input=true;env.document.activeElement=input;}
      else env.event(interaction);
      props.intent={id:'save',jobId:'done'};props.assertions=[record('done','done')];
      const piece=env.piece('done');env.root.pieces=[piece];ui.render();env.frame();assert.equal(piece.calls.length,0,interaction);
    }finally{ui.dispose();env.restore();}
  }
});

test('visible surfaces stay put; delayed assets reveal once; disabled/private-locked screens never move',()=>{
  const env=environment(),props:any={scope:scope(),assertions:[record('one')],intent:undefined},ui=reveal(env,props);
  try{
    ui.render();env.frame();const piece=env.piece('one');env.root.pieces=[piece];env.mutate();assert.equal(piece.calls.length,1,'lazy board mounts after receipt');
    props.scope={...scope(),screenKey:'visible'};piece.rect={...piece.rect,top:200,bottom:300};ui.render();env.frame();assert.equal(piece.calls.length,1);
    props.scope={...scope(),screenKey:'locked',enabled:false};piece.rect={...piece.rect,top:900,bottom:1000};ui.render();env.frame();assert.equal(piece.calls.length,1);
    props.scope={...props.scope,enabled:true};ui.render();env.frame();assert.equal(piece.calls.length,2,'unlock permits opening the authorized scope');
  }finally{ui.dispose();env.restore();}
});

test('real registered projection with feeder first opens the occupied personal mat first and keeps native selection after JSON reopen',async()=>{
  const {prepared,decode,item,instance,occupied}=await import('./fixtures/registered-ui');
  const {stateTemplateDisplay}=await import('../src/stateTemplateView');
  const {GameEssentials}=await import('../src/GameEssentials');
  const {loadRealAssets}=await import('../src/realBoards');
  const {projectStateTemplate}=await import('../shared/stateTemplateProjection');
  const {readFile}=await import('node:fs/promises');
  const {nodes}=await import('./helpers/current-board-record');
  const f=await prepared('wingspan');
  const result=decode(f,[item(f,'food',{foodSymbol:'rodent',itemType:'food die'},'shared'),item(f,'birds',{printedName:'Observed card'},'habitats',1)],
    [instance('registered-feeder','F'),instance('registered-habitat-mat','M')],
    [occupied('F','members','item-1'),occupied('M','forest-1','item-2')]);
  const session:any={id:'registered-order',gamePackId:f.pack.id,gamePackVersion:f.pack.version,stage:'restore',captureEpoch:'epoch',turnInstanceId:'turn',players:[],assertions:result.assertions,evidence:[f.evidence],preservations:[],snapshots:[],notes:{},activity:[]};
  const before=JSON.stringify(session),oldFetch=globalThis.fetch,oldWindow=globalThis.window;
  globalThis.fetch=async(input:any)=>{
    const path=String(input);
    if(path==='/game-art/boards/mapping.json')return new Response('{"games":[]}');
    if(path.startsWith('/game-art/real-boards/wingspan/')){
      try{return new Response(await readFile('public'+path));}catch{return new Response('',{status:404});}
    }
    return new Response('',{status:404});
  };
  globalThis.window={addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false})} as any;
  const mounted:ReturnType<typeof mountWithHooks>[]=[];
  try{
    const assets=await loadRealAssets('wingspan','base',true);assert(assets);
    const native=stateTemplateDisplay(result.projection(),f.pack,assets,result.assertions,'public');
    assert.equal(native[0].registered?.kind,'container','fixture reproduces the original native order');
    const reordered=restorationDisplayOrder(native);
    assert.equal(reordered[0].registered?.kind,'habitat-mat');
    assert.equal(reordered[1].registered?.kind,'container');
    const qualified=reordered[0].cells.flatMap(cell=>cell.pieces)[0].ref;
    for(const saved of [session,JSON.parse(JSON.stringify(session))]){
      const ui=mountWithHooks(GameEssentials,{view:{pack:f.pack,session:saved,questions:[],missing:[]},busy:false,onEvidence(){},mutate:async()=>{throw Error('viewing never writes');}});mounted.push(ui);
      ui.render();await new Promise(resolve=>setImmediate(resolve));
      const tree=ui.render(),boards=nodes(tree).filter(node=>node.type?.name==='GameBoardRecord'&&node.props.templateDisplay);
      assert.deepEqual(boards.map(board=>board.props.templateDisplay.registered?.kind),['habitat-mat','container']);
      assert.equal(nodes(tree).filter(node=>node.props?.['data-restoration-target']!==undefined).length,2);
      boards[0].props.onTemplateSelect(qualified);await new Promise(resolve=>setImmediate(resolve));
      const selected=nodes(ui.render()).find(node=>node.type?.name==='GenericComponents'&&node.props.externalSelection);
      assert(selected);assert.equal(selected.props.externalSelection.pieceId,qualified.pieceId);assert.equal(selected.props.sourceAssertion.id,qualified.assertionId);
      const projected=projectStateTemplate({pack:f.pack,assertions:saved.assertions,evidence:saved.evidence});
      assert.equal(restorationDisplayOrder(stateTemplateDisplay(projected,f.pack,assets,saved.assertions,'public'))[0].cells.flatMap(cell=>cell.pieces)[0].ref.pieceId,qualified.pieceId);
    }
    assert.equal(JSON.stringify(session),before);
  }finally{mounted.reverse().forEach(ui=>ui.dispose());globalThis.fetch=oldFetch;globalThis.window=oldWindow;}
});

test('a tall surface, offscreen x position and clipping pan each reveal the actual member after surface alignment',()=>{
  for(const mode of ['tall','horizontal','local-pan']){
    const env=environment(),props={scope:scope(),assertions:[record('actual')],intent:undefined};
    const board=new Element(),piece=env.piece('actual',undefined,board);
    if(mode==='tall')piece.rect={...piece.rect,top:1900,bottom:2000};
    if(mode==='horizontal')piece.rect={...piece.rect,left:500,right:800};
    if(mode==='local-pan'){
      const pan=new Element();pan.rect={left:0,right:100,top:0,bottom:780,width:100,height:780};pan.clientWidth=100;pan.overflowX='auto';
      piece.parentElement=pan;piece.rect={...piece.rect,left:150,right:200,width:50};
    }
    env.root.pieces=[piece];const ui=reveal(env,props);
    try{
      ui.render();env.frame();
      assert.equal(board.calls.length,1,mode);
      assert.equal(piece.calls.length,1,mode);
      assert.deepEqual(piece.calls[0],{block:'nearest',inline:'nearest',behavior:'instant'});
      assert(piece.rect.left>=0&&piece.rect.right<=390,mode);
      assert(piece.rect.top>=0&&piece.rect.bottom<=780,mode);
    }finally{ui.dispose();env.restore();}
  }
});

test('an empty generic board exposes camera and gallery before optional tools, then hands the page back to stored restoration',async()=>{
  const {default:Workspace}=await import('../src/SessionWorkspace');
  const {catalogPacks}=await import('../gamepacks/catalog');
  const {api}=await import('../src/api');
  const {nodes}=await import('./helpers/current-board-record');
  const oldReaders=api.recognitionReaders,oldJobs=api.analysisJobs,oldFetch=globalThis.fetch;
  api.recognitionReaders=async()=>({readers:[]}) as any;
  api.analysisJobs=async()=>({jobs:[]});
  globalThis.fetch=async()=>{throw Error('external call forbidden');};
  const session:any={id:'first-capture',name:'Empty record',players:[],assertions:[{id:'turn',status:'accepted',field:'turn',value:1}],evidence:[],preservations:[],snapshots:[],notes:{},activity:[],stage:'capture',captureEpoch:'epoch',turnInstanceId:'turn'};
  const view:any={pack:catalogPacks.find(pack=>pack.id==='codenames'),session,questions:[],briefing:[]};
  const ui=mountWithHooks(Workspace,{view,busy:false,status:{configured:false},mutate:async(task:any)=>task(),onBack(){},setOwnerId:async()=>{},onToast(){}});
  const settle=async()=>{for(let i=0;i<4;i++){await new Promise(resolve=>setImmediate(resolve));ui.render();}};
  try{
    await settle();let tree=ui.render();
    const first=nodes(tree).find(node=>node.props?.className==='cw-photo-bar cw-first-photo');assert(first);
    const actions=nodes(first).filter(node=>node.type==='button');
    assert.deepEqual(actions.map(button=>button.props['aria-label']),['판 찍기','사진 추가']);
    assert(actions.every(button=>button.props.disabled===false));
    assert(!nodes(first).some(node=>node.type?.name==='LightweightReaderControls'),'settings stay in their existing optional location');
    assert(nodes(tree).indexOf(first)<nodes(tree).findIndex(node=>node.type?.name==='PhotoRecordPanel'));
    let galleryClicks=0;const upload=nodes(tree).find(node=>node.type==='input'&&node.props.type==='file');
    upload.props.ref.current={click(){galleryClicks++;}};actions[1].props.onClick();assert.equal(galleryClicks,1);
    actions[0].props.onClick();await settle();tree=ui.render();
    const camera=nodes(tree).find(node=>node.type?.name==='CameraDialog');assert(camera,'same real camera flow opens without optional panels');
    await camera.props.onClose();await settle();
    session.evidence=[{id:'source',kind:'photo',scope:'public',captureEpoch:'epoch',url:'/synthetic.png'}];session.assertions=[record('saved')];
    tree=ui.render();assert(!nodes(tree).some(node=>node.props?.className==='cw-photo-bar cw-first-photo'));
    const essentials=nodes(tree).find(node=>node.type?.name==='GameEssentials');assert(essentials);
    assert(nodes(essentials.props.organization).some(node=>node.type?.name==='LightweightReaderControls'));
    assert(nodes(tree).indexOf(essentials)<nodes(tree).findIndex(node=>node.props?.className==='restoration-original-photos'));
  }finally{ui.dispose();api.recognitionReaders=oldReaders;api.analysisJobs=oldJobs;globalThis.fetch=oldFetch;}
});
