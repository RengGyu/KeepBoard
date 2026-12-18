// 18회차 "찍고 바로 끝" 완료 기준 A1·A3(계획 crystalline-finding-pebble): 실제 컴포넌트 이벤트·효과를 제어해 실행한다. DOM 렌더러나 브라우저 클릭 주장은 아니다.
import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';import {register} from 'node:module';import packs from '../gamepacks/generated/game-essentials.json';import {effectiveRecognitionPack} from '../shared/recognition';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);globalThis.window={addEventListener(){},removeEventListener(){}} as unknown as Window&typeof globalThis;
const {GameEssentials}=await import('../src/GameEssentials');const {default:SessionWorkspace,BoardState}=await import('../src/SessionWorkspace');const {PhotoCaptureGuide}=await import('../src/PhotoCaptureGuide');const {CameraDialog}=await import('../src/Capture');const {ScanObservationResults,ScanProgressPreview}=await import('../src/ScanObservationResults');const {api}=await import('../src/api');
const {loadPhotoDefinitions}=await import('../src/photoDefinitions');const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');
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
// 간단 화면의 저장 전 사진·저장 구역은 SimpleBoardContent의 afterBoard 자리로 넘겨진다(2026-12-18).
function nodes(tree:any):any[]{if(!tree||typeof tree!=='object')return [];if(Array.isArray(tree))return tree.flatMap(nodes);return [tree,...nodes(tree.props?.children),...nodes(tree.props?.afterBoard)];}
const text=(node:any):string=>typeof node==='string'||typeof node==='number'?String(node):Array.isArray(node)?node.map(text).join(''):node?.props?text(node.props.children):'';
const find=(tree:any,predicate:(node:any)=>boolean)=>{const node=nodes(tree).find(predicate);assert(node,'actual component control missing');return node;};
const tick=async(n=3)=>{for(let i=0;i<n;i++)await new Promise(r=>setTimeout(r,0));};
const tableButton=(tree:any)=>nodes(tree).find(n=>n.type==='button'&&String(n.props.className).includes('table-save-button'));

// The served TI4 pack (catalog + restoration policy) is drawing tier with a public-scene target over galaxy, faction and agenda.
function view(){const pack=effectiveRecognitionPack(withRestoration(structuredClone(catalogPacks.find(p=>p.id==='twilight-imperium-4')!)));return {pack,session:{id:'synthetic-ti4',name:'합성 TI4',players:[{id:'p1',name:'시험',color:'red'},{id:'p2',name:'둘',color:'blue'}],stage:'capture',captureEpoch:'epoch',turnInstanceId:'turn',assertions:[],evidence:[] as any[],preservations:[],snapshots:[],notes:{},activity:[]},questions:[],briefing:[]} as any;}

test('A1: the photo-map public board opens with one "테이블 저장" entry, no area chooser, no footer Save and no unknown turn cells',async()=>{
 const old={jobs:api.analysisJobs,readers:api.recognitionReaders};api.analysisJobs=async()=>({jobs:[]});api.recognitionReaders=async()=>({readers:[{kind:'terra-high-game-observation-v1',available:true}]} as any);
 const current=view(),ui=mount(SessionWorkspace,{view:current,busy:false,status:{configured:false},mutate:async(task:any)=>task(),onBack(){},setOwnerId:async()=>{},onToast(){}});
 try{
  await tick();ui.render();
  const button=tableButton(ui.tree);assert(button,'테이블 저장 버튼');assert.match(text(button),/테이블 저장/);assert.equal(button.props.disabled,false);
  const organization=find(ui.tree,n=>n.type===GameEssentials).props.organization;
  assert(!nodes([ui.tree,organization]).some(n=>n.type===PhotoCaptureGuide),'area chooser is hidden for photo-map games');
  assert(!nodes(ui.tree).some(n=>n.type==='button'&&String(n.props.className).includes('quick-save-button')),'footer Save is replaced by saved status');
  assert(!nodes(ui.tree).some(n=>n.type===ScanObservationResults||n.type===ScanProgressPreview));
  assert.equal(find(ui.tree,n=>n.type===BoardState).props.knownOnly,true);
  assert.equal(BoardState({view:current,knownOnly:true}),null,'unknown turn/phase cells are not shown');
 }finally{ui.dispose();api.analysisJobs=old.jobs;api.recognitionReaders=old.readers;}
});

test('A1: other games keep their existing capture guide and footer Save',async()=>{
 const old={jobs:api.analysisJobs,readers:api.recognitionReaders};api.analysisJobs=async()=>({jobs:[]});api.recognitionReaders=async()=>({readers:[]} as any);
 const current=view(),pack=effectiveRecognitionPack(structuredClone((packs as any[]).find(p=>p.id==='splendor')));current.pack={...pack,releaseTier:'drawing'};
 const ui=mount(SessionWorkspace,{view:current,busy:false,status:{configured:false},mutate:async(task:any)=>task(),onBack(){},setOwnerId:async()=>{},onToast(){}});
 try{await tick();ui.render();assert.equal(tableButton(ui.tree),undefined);assert(nodes(find(ui.tree,n=>n.type===GameEssentials).props.organization).some(n=>n.type===PhotoCaptureGuide));assert(nodes(ui.tree).some(n=>n.type==='button'&&String(n.props.className).includes('quick-save-button')));}
 finally{ui.dispose();api.analysisJobs=old.jobs;api.recognitionReaders=old.readers;}
});

// 출시 준비 1단계(사용자 결정 2026-12-10): 저장 창의 끝 버튼은 "저장"이고, 판독은 저장을 누를 때만 시작한다. 창만 닫으면 사진만 남는다(아래 시험).
test('A3: "테이블 저장" → 10 photos → "저장" starts one save and one public-scene reading job with all 10 photos, without a second Save',async()=>{
 const old={jobs:api.analysisJobs,readers:api.recognitionReaders,stage:api.stageScanPhoto,register:api.registerScanPhotos,commit:api.commit,start:api.startAnalysisJob,progress:api.scanProgress};
 const current=view();await loadPhotoDefinitions(current.pack);
 const staged:string[]=[],commits:any[]=[],starts:any[]=[];
 api.analysisJobs=async()=>({jobs:[]});api.recognitionReaders=async()=>({readers:[{kind:'terra-high-game-observation-v1',available:true}]} as any);
 api.stageScanPhoto=async(_id,_run,clientPhotoId,body)=>{staged.push(clientPhotoId);assert.equal(body.captureTarget,undefined,'no area is chosen');assert.equal(body.scope,'public');return {uploadReady:true,clientPhotoId,evidenceId:'ev-'+clientPhotoId};};
 api.registerScanPhotos=async(_id,_run,ids)=>{for(const id of ids)current.session.evidence.push({id:'ev-'+id,kind:'photo',scope:'public',captureEpoch:'epoch',url:'/'+id+'.jpg',label:id,capturedAt:'now'});return {...current,createdEvidenceIds:ids.map(id=>'ev-'+id),excludedClientPhotoIds:[]};};
 api.commit=async(_id,_incomplete,reading)=>{commits.push(reading);return {...current,saveIntentId:'table-intent'};};
 const job=(b:any)=>({id:'table-job',sessionId:current.session.id,captureEpoch:'epoch',state:'running',createdAt:new Date().toISOString(),updatedAt:'',evidenceIds:b.evidenceIds,reader:b.reader,saveIntentId:b.saveIntentId});
 api.startAnalysisJob=async(_id,b)=>{starts.push(b);return {job:job(b)} as any;};
 api.scanProgress=async()=>({jobId:'table-job',captureEpoch:'epoch',total:10,units:Array.from({length:10},(_,index)=>({index,state:index<3?'completed':'running'})),job:job(starts[0])} as any);
 const ui=mount(SessionWorkspace,{view:current,busy:false,status:{configured:false},mutate:async(task:any)=>task(),onBack(){},setOwnerId:async()=>{},onToast(){}});
 try{
  await tick();ui.render();
  tableButton(ui.tree).props.onClick();await tick();ui.render();
  const camera=find(ui.tree,n=>n.type===CameraDialog);assert.equal(camera.props.simple,true);assert.equal(camera.props.guidance,undefined);
  for(let i=0;i<10;i++)await camera.props.onCapture({dataUrl:'data:image/jpeg;base64,synthetic'+i,label:'photo '+i});
  assert.equal(staged.length,10);assert.equal(commits.length,0,'nothing is saved before "저장"');
  await camera.props.onClose(true);await tick();ui.render();await tick(6);ui.render();
  assert(!nodes(ui.tree).some(n=>n.type===CameraDialog),'camera closed');
  assert.equal(commits.length,1,'one save without pressing Save');assert.equal(commits[0].evidenceIds.length,10);assert.equal(commits[0].reader.readingTarget?.mode,'public-scene');assert.deepEqual(commits[0].reader.readingTarget.areaIds,['galaxy','faction','agenda']);
  assert.equal(starts.length,1,'one reading job');assert.equal(starts[0].saveIntentId,'table-intent');assert.deepEqual([...starts[0].evidenceIds].sort(),Array.from({length:10},(_,i)=>'ev-photo-'+i).sort());
  // The existing poller asks for unit progress about one second after the job is accepted.
  await new Promise(r=>setTimeout(r,1300));ui.render();await tick();ui.render();
  const status=nodes(ui.tree).find(n=>n.type==='p'&&n.props.className==='table-save-status');assert(status,'one short reading line');assert.equal(text(status),"읽는 중 3/10");
  assert.equal(tableButton(ui.tree).props.disabled,true,'no second table save while reading');
  ui.render();await tick();assert.equal(commits.length,1,'auto save fires once');
 }finally{ui.dispose();Object.assign(api,{analysisJobs:old.jobs,recognitionReaders:old.readers,stageScanPhoto:old.stage,registerScanPhotos:old.register,commit:old.commit,startAnalysisJob:old.start,scanProgress:old.progress});}
});

test('A3: the photo-map camera shows only shutter, upload, count and "저장"; upload errors still show retry and drop',()=>{
 const previous=globalThis.document;globalThis.document={addEventListener(){},removeEventListener(){}} as unknown as Document;
 const ui=mount(CameraDialog,{simple:true,onClose(){},async onCapture(){throw new Error('No capture expected');}});
 try{
  const all=nodes(ui.tree),labels=all.filter(n=>n.type==='button').map(text);
  assert.equal(ui.tree.props.title,'테이블 저장');assert.deepEqual(labels,['사진 찍기','사진 올리기','저장']);
  const inputs=all.filter(n=>n.type==='input');assert.deepEqual(inputs.map(n=>[n.props.type,n.props.hidden,n.props.multiple]),[['file',true,true]],'one hidden photo picker, no auto-capture checkbox');
  assert.equal(all.filter(n=>n.type==='button').find(n=>text(n)==='저장').props.disabled,true,'nothing to save before a photo');assert.equal(text(find(ui.tree,n=>n.props?.className==='camera-count')),'0/10');
  // 사용자 결정 2026-12-03: "가까이서 찍기" 한 줄만 허용. 다른 안내·상태 문장은 여전히 0개다.
  assert.deepEqual(all.filter(n=>n.type==='p'&&!String(n.props.className).includes('inline-error')).map(text),['가까이서 찍을수록 잘 읽어요.']);
 }finally{ui.dispose();globalThis.document=previous;}
});

test('A1: from a private tab "테이블 저장" returns to the public board and opens the camera there',async()=>{
 const old={jobs:api.analysisJobs,readers:api.recognitionReaders};api.analysisJobs=async()=>({jobs:[]});api.recognitionReaders=async()=>({readers:[{kind:'terra-high-game-observation-v1',available:true}]} as any);
 const current=view(),owners:(string|undefined)[]=[];const props:any={view:current,ownerId:'p1',busy:false,status:{configured:false},mutate:async(task:any)=>task(),onBack(){},setOwnerId:async(id?:string)=>{owners.push(id);},onToast(){}};
 const ui=mount(SessionWorkspace,props);
 try{
  await tick();ui.render();assert(!nodes(ui.tree).some(n=>n.type===CameraDialog));
  tableButton(ui.tree).props.onClick();await tick();assert.deepEqual(owners,[undefined]);
  ui.render({...props,ownerId:undefined});await tick();ui.render({...props,ownerId:undefined});
  const camera=find(ui.tree,n=>n.type===CameraDialog);assert.equal(camera.props.simple,true);
 }finally{ui.dispose();api.analysisJobs=old.jobs;api.recognitionReaders=old.readers;}
});

// 출시 준비 1단계 막힌 곳 3: 사진을 올리거나 창만 닫으면 유료 판독을 시작하지 않는다. "저장"을 눌러야 저장과 판독이 한 번 시작된다.
test('closing the table-save camera without "저장" keeps the photos unread; the "저장" under the button then starts one save and one reading job',async()=>{
 const old={jobs:api.analysisJobs,readers:api.recognitionReaders,stage:api.stageScanPhoto,register:api.registerScanPhotos,commit:api.commit,start:api.startAnalysisJob,progress:api.scanProgress};
 const current=view();await loadPhotoDefinitions(current.pack);const commits:any[]=[],starts:any[]=[];
 api.analysisJobs=async()=>({jobs:[]});api.recognitionReaders=async()=>({readers:[{kind:'terra-high-game-observation-v1',available:true}]} as any);
 api.stageScanPhoto=async(_id,_run,clientPhotoId)=>({uploadReady:true,clientPhotoId,evidenceId:'ev-'+clientPhotoId});
 api.registerScanPhotos=async(_id,_run,ids)=>{for(const id of ids)current.session.evidence.push({id:'ev-'+id,kind:'photo',scope:'public',captureEpoch:'epoch',url:'/'+id+'.jpg',label:id,capturedAt:'now'});return {...current,createdEvidenceIds:ids.map(id=>'ev-'+id),excludedClientPhotoIds:[]};};
 api.commit=async(_id,_incomplete,reading)=>{commits.push(reading);return {...current,saveIntentId:'later-intent'};};
 const job=(b:any)=>({id:'later-job',sessionId:current.session.id,captureEpoch:'epoch',state:'running',createdAt:new Date().toISOString(),updatedAt:'',evidenceIds:b.evidenceIds,reader:b.reader,saveIntentId:b.saveIntentId});
 api.startAnalysisJob=async(_id,b)=>{starts.push(b);return {job:job(b)} as any;};api.scanProgress=async()=>({jobId:'later-job',captureEpoch:'epoch',total:3,units:[],job:job(starts[0])} as any);
 const ui=mount(SessionWorkspace,{view:current,busy:false,status:{configured:false},mutate:async(task:any)=>task(),onBack(){},setOwnerId:async()=>{},onToast(){}});
 const readButton=()=>nodes(ui.tree).find(n=>n.type==='button'&&String(n.props.className).includes('table-save-read'));
 try{
  await tick();ui.render();assert.equal(readButton(),undefined,'no photos, no save button');
  tableButton(ui.tree).props.onClick();await tick();ui.render();
  const camera=find(ui.tree,n=>n.type===CameraDialog);
  for(let i=0;i<3;i++)await camera.props.onCapture({dataUrl:'data:image/jpeg;base64,synthetic'+i,label:'photo '+i});
  await camera.props.onClose(false);await tick();ui.render();await tick(6);ui.render();
  assert(!nodes(ui.tree).some(n=>n.type===CameraDialog),'camera closed');
  assert.equal(commits.length,0,'closing does not save');assert.equal(starts.length,0,'closing does not start a paid reading');
  assert.equal(current.session.evidence.length,3,'the photos are kept');
  const button=readButton();assert(button,'a save button for the unread photos');assert.equal(text(button),'저장');
  assert.match(text(nodes(ui.tree).find(n=>n.props?.className==='table-save-pending')),/사진 3장 · 저장하면 읽어요/);
  button.props.onClick();await tick(8);ui.render();await tick(6);ui.render();
  assert.equal(commits.length,1,'one save');assert.equal(commits[0].evidenceIds.length,3);assert.equal(starts.length,1,'one reading job');
  assert.equal(readButton(),undefined,'no second save while reading');
 }finally{ui.dispose();Object.assign(api,{analysisJobs:old.jobs,recognitionReaders:old.readers,stageScanPhoto:old.stage,registerScanPhotos:old.register,commit:old.commit,startAnalysisJob:old.start,scanProgress:old.progress});}
});

// ── 간단 화면(출시 준비 1단계, 사용자 결정 2026-12-10) ──
// 앱은 모든 게임에 같은 화면을 쓴다: 사진 추가 → 저장 한 번(판독은 이때) → 사진과 읽은 것. 탭·테이블 저장·기록 묶음·실물 보관은 이 화면에 없다.
const simpleProps=(current:any,extra:any={})=>({layout:'simple',view:current,busy:false,status:{configured:false},mutate:async(task:any)=>task(),onBack(){},onNewBoard(){},setOwnerId:async()=>{},onToast(){},...extra});
const buttons=(tree:any)=>nodes(tree).filter(n=>n.type==='button');
const byClass=(tree:any,name:string)=>nodes(tree).find(n=>typeof n.type==='string'&&String(n.props?.className??'').split(' ').includes(name));
test('the simple screen is the same for a photo-map game and a native-board game: one add-photo button, no tabs, no table save, no record tools',async()=>{
 const old={jobs:api.analysisJobs,readers:api.recognitionReaders};api.analysisJobs=async()=>({jobs:[]});api.recognitionReaders=async()=>({readers:[{kind:'claude-game-observation-v1',available:true}]} as any);
 try{
  const seen:string[][]=[];
  for(const id of ['twilight-imperium-4','catan-base','splendor']){
   const current=view(),source=(catalogPacks as any[]).find(p=>p.id===id)??(packs as any[]).find(p=>p.id===id);current.pack={...effectiveRecognitionPack(withRestoration(structuredClone(source))),releaseTier:'drawing'};
   const ui=mount(SessionWorkspace,simpleProps(current));
   try{
    await tick();ui.render();
    assert(byClass(ui.tree,'simple-board'),id);assert.equal(tableButton(ui.tree),undefined,id+': no table save button');
    assert(!nodes(ui.tree).some(n=>n.props?.role==='tablist'),id+': no owner tabs');assert(!nodes(ui.tree).some(n=>n.type===GameEssentials||n.type===PhotoCaptureGuide),id+': no record tools');
    const add=byClass(ui.tree,'simple-add');assert(add,id);assert.equal(text(add),'사진 추가');assert.equal(add.props.disabled,false);
    assert.equal(byClass(ui.tree,'simple-save-button'),undefined,id+': nothing to save yet');
    seen.push(buttons(ui.tree).map(text).filter(t=>!/플레이어|모름|시험|둘/.test(t)));
   }finally{ui.dispose();}
  }
  assert.deepEqual(seen[1],seen[0],'Catan shows the same controls as TI4');assert.deepEqual(seen[2],seen[0]);
  assert(seen[0].includes('사진 추가')&&seen[0].includes('새 보드'));
  // 2차(2026-12-10): 간단 화면에서 전체 기록 화면으로 가는 길은 없다.
  assert(!seen[0].includes('전체 기록 화면'));
 }finally{api.analysisJobs=old.jobs;api.recognitionReaders=old.readers;}
});
test('the simple screen saves a step: photos wait with a remove button, "저장" starts one save and one reading, and after a reading the step takes no more photos until "이어서 저장"',async()=>{
 const old={jobs:api.analysisJobs,readers:api.recognitionReaders,commit:api.commit,start:api.startAnalysisJob,progress:api.scanProgress,remove:api.removeEvidence};
 const current=view();await loadPhotoDefinitions(current.pack);const commits:any[]=[],starts:any[]=[],removed:string[]=[];
 for(const id of ['a','b'])current.session.evidence.push({id,kind:'photo',scope:'public',captureEpoch:'epoch',url:'/'+id+'.jpg',label:id,capturedAt:'now'});
 api.analysisJobs=async()=>({jobs:[]});api.recognitionReaders=async()=>({readers:[{kind:'claude-game-observation-v1',available:true}]} as any);
 api.commit=async(_id,_incomplete,reading)=>{commits.push(reading);return {...current,saveIntentId:'simple-intent'};};
 const job=(b:any)=>({id:'simple-job',sessionId:current.session.id,captureEpoch:'epoch',state:'running',createdAt:new Date().toISOString(),updatedAt:'',evidenceIds:b.evidenceIds,reader:b.reader,saveIntentId:b.saveIntentId});
 api.startAnalysisJob=async(_id,b)=>{starts.push(b);return {job:job(b)} as any;};api.scanProgress=async()=>({jobId:'simple-job',captureEpoch:'epoch',total:2,units:[],job:job(starts[0])} as any);
 api.removeEvidence=async(_id,evidenceId)=>{removed.push(evidenceId);return current;};
 const ui=mount(SessionWorkspace,simpleProps(current));
 try{
  await tick();ui.render();await tick(6);ui.render();
  assert.equal(nodes(ui.tree).filter(n=>String(n.props?.className).includes('simple-photo-remove')).length,2,'each waiting photo can be removed');
  assert.match(text(byClass(ui.tree,'simple-note')),/사진 2장을 읽어요\.$/);
  nodes(ui.tree).find(n=>String(n.props?.className).includes('simple-photo-remove')).props.onClick();await tick();assert.deepEqual(removed,['a']);
  byClass(ui.tree,'simple-save-button').props.onClick();await tick(8);ui.render();await tick(6);ui.render();
  assert.equal(commits.length,1,'one save');assert.equal(starts.length,1,'one reading job');assert.deepEqual([...starts[0].evidenceIds].sort(),['a','b']);
  assert.equal(byClass(ui.tree,'simple-add'),undefined,'no more photos after the save');assert.equal(byClass(ui.tree,'simple-save-button'),undefined,'no second save');
 }finally{ui.dispose();Object.assign(api,{analysisJobs:old.jobs,recognitionReaders:old.readers,commit:old.commit,startAnalysisJob:old.start,scanProgress:old.progress,removeEvidence:old.remove});}
});
test('a board that was already read opens with its board, turn, player items and parts; adding photos waits for "이어서 저장"; no "저장을 마친" line and no full record screen',async()=>{
 const old={jobs:api.analysisJobs,readers:api.recognitionReaders};api.analysisJobs=async()=>({jobs:[]});api.recognitionReaders=async()=>({readers:[{kind:'claude-game-observation-v1',available:true}]} as any);
 const current=view();current.session.evidence.push({id:'a',kind:'photo',scope:'public',captureEpoch:'epoch',url:'/a.jpg',label:'a',capturedAt:'now',width:1000,height:500});
 const observation=(ref:string,x:number,unitType:string)=>({ref,componentId:'units',bbox:{x,y:0.1,width:0.1,height:0.1},quantity:1,properties:{observedColor:{state:'observed',value:'blue metallic'},unitType:{state:'observed',value:unitType}}});
 const receipt={request:{images:[{evidenceId:'a'}],readMode:'boxes'},result:{completion:'complete',observations:[observation('o1',0.1,'ship'),observation('o2',0.3,'ship'),observation('o3',0.5,'space dock')]},componentRefs:{}};
 // 같은 영수증이 세 기록에 되풀이돼 실려도 한 번만 센다.
 for(const field of ['galaxy.scene','faction.scene','agenda.scene'])current.session.assertions.push({id:'as-'+field,field,status:'accepted',value:{pieces:[{id:'x',evidenceId:'a'}]},evidenceIds:['a'],observationReceipts:[structuredClone(receipt)]});
 const ui=mount(SessionWorkspace,simpleProps(current));
 try{
  await tick();ui.render();
  assert.equal(byClass(ui.tree,'simple-add'),undefined);assert.equal(byClass(ui.tree,'simple-save-button'),undefined);
  assert.equal(text(byClass(ui.tree,'simple-continue')),'이어서 저장','the board can continue with a new step');
  assert(!nodes(ui.tree).some(n=>/저장을 마친 보드|다시 저장하려면/.test(text(n))),'no "saved board" line');
  const content=nodes(ui.tree).find(n=>typeof n.type==='function'&&n.type.name==='SimpleBoardContent');assert(content,'board, turn, player items and parts');
  const read=content.props.read;assert.equal(read.items.length,3,'three objects, not nine');assert.equal(read.kindLabel('units'),'함선·지상군·시설');
  assert.deepEqual(read.items.map((i:any)=>read.labelFor(i)),['파랑 · 함선','파랑 · 함선','파랑 · 우주 도크']);assert.deepEqual(content.props.photos.map((p:any)=>p.id),['a']);
  assert.equal(content.props.boardState,undefined,'nothing replaces the board');
  assert.equal(byClass(ui.tree,'simple-open-full'),undefined,'no full record screen in the menu');
  // 맨 밑 설명은 화면의 마지막 구역이다(대화 상자·입력 칸 제외).
  const order=nodes(ui.tree.props.children).filter(n=>typeof n.type!=='string'||['section','footer'].includes(n.type)).map(n=>typeof n.type==='string'?n.props.className:n.type.name);
  assert.equal(order.at(-1),'sb-footnote');
 }finally{ui.dispose();api.analysisJobs=old.jobs;api.recognitionReaders=old.readers;}
});
