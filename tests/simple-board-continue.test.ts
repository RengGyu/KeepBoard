// 이어서 저장(사용자 결정 2026-12-16): 같은 보드에서 촬영 단계를 이어 간다. 목록은 한 단계의 판독만 보이고, 단계마다 더한 부품이 섞이지 않는다.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {register} from 'node:module';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {catalogPacks,withRestoration}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');
const {simpleRead,epochHasRead,lastReadEpoch,boardReadStarted}=await import('../src/simpleBoard');
const {addOne,stampAdded,readFixes,fixesUpdate,EMPTY_FIXES}=await import('../src/simpleFixes');
const catan=effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id==='catan-base'))));
const obs=(ref:string,componentId:string,props:Record<string,unknown>)=>({ref,componentId,bbox:{x:.1,y:.1,width:.1,height:.1},quantity:1,face:'front',properties:Object.fromEntries(Object.entries(props).map(([k,v])=>[k,{state:'observed',value:v}]))});
const receipt=(evidenceId:string,epoch:string,observations:any[])=>({request:{scope:{partition:'public',ownerId:null,captureEpoch:epoch},images:[{evidenceId}]},result:{observations}});
// 둘째 단계의 판독은 첫 단계 영수증도 함께 싣는다(같은 칸을 이어 쓰는 실제 기록 모양).
const assertions=[{id:'a2',field:'board.layout',status:'accepted',value:null,observationReceipts:[receipt('e2','B',[obs('r1','road',{observedColor:'red'}),obs('r2','road',{observedColor:'red'})]),receipt('e1','A',[obs('r1','road',{observedColor:'red'})])]}];
const photo=(id:string,epoch:string,at:string)=>({id,url:'/x',kind:'photo',scope:'public',captureEpoch:epoch,capturedAt:at,label:''});
const count=(read:any)=>read.items.length;

test('a step shows only its own reading, not the readings of earlier steps',()=>{
 assert.equal(count(simpleRead(catan,assertions as any)),3,'without a step every receipt is listed (old behaviour)');
 assert.equal(count(simpleRead(catan,assertions as any,undefined,EMPTY_FIXES,{epoch:'A',current:'B'})),1);
 assert.equal(count(simpleRead(catan,assertions as any,undefined,EMPTY_FIXES,{epoch:'B',current:'B'})),2);
});
test('the latest read step is the step of the latest photo that was read; an unread new step has no reading',()=>{
 const photos=[photo('e1','A','2026-12-16T10:00:00Z'),photo('e2','B','2026-12-16T11:00:00Z'),photo('e3','C','2026-12-16T12:00:00Z')];
 assert.equal(lastReadEpoch(photos as any,assertions as any),'B','e3 is not read yet');
 assert.equal(lastReadEpoch([] as any,assertions as any),null);
 assert.equal(epochHasRead(assertions as any,'B'),true);assert.equal(epochHasRead(assertions as any,'C'),false);
 assert.equal(boardReadStarted([photo('e3','C','2026-12-16T12:00:00Z')] as any,[photo('e3','C','2026-12-16T12:00:00Z')] as any),false,'a waiting photo does not close the step');
});
test('parts added by hand stay in the step they were added in',()=>{
 let f=addOne(EMPTY_FIXES,'road',{observedColor:'red'},()=>'n1');
 assert.equal(count(simpleRead(catan,assertions as any,undefined,f,{epoch:'B',current:'B'})),3,'an unmarked added part belongs to the current step');
 f=stampAdded(f,'B');
 assert.equal(count(simpleRead(catan,assertions as any,undefined,f,{epoch:'C',current:'C'})),0,'the next step does not inherit it');
 assert.equal(count(simpleRead(catan,assertions as any,undefined,f,{epoch:'B',current:'C'})),3,'the earlier step still shows it');
 f=addOne(f,'road',{observedColor:'red'},()=>'n2');
 assert.deepEqual(f.added.map(a=>[a.id,a.count,a.epoch??null]),[['n1',1,'B'],['n2',1,null]],'a new step never adds to an earlier step\'s part');
 assert.deepEqual(readFixes({notes:fixesUpdate(f).notes} as any),f,'the step survives saving the note');
});
test('the simple screen offers continuing the board instead of a single save',()=>{
 const src=readFileSync(new URL('../src/SessionWorkspace.tsx',import.meta.url),'utf8');
 assert.ok(!src.includes('저장은 이 보드에서 한 번만'),'the one-save note is gone');
 assert.match(src,/이어서 저장<\/button>/);assert.match(src,/api\.nextTurn\(session\.id\)/);
});

// 서버: "이어서 저장"이 부르는 다음 단계(next-turn)가 지난 단계의 판독을 지우지 않는다. 카탄(board.layout)과 일반 팩(components.observed) 둘 다.
test('next step keeps the earlier reading and opens a fresh capture step',async()=>{
 const {mkdtemp,rm}=await import('node:fs/promises');const os=(await import('node:os')).default;const path=(await import('node:path')).default;
 const project=process.cwd(),boot=await mkdtemp(path.join(os.tmpdir(),'kb-continue-boot-'));process.chdir(boot);
 const {createApp}=await import('../server/index.ts');const {Store}=await import('../server/store.ts');process.chdir(project);await rm(boot,{recursive:true,force:true});
 const dir=await mkdtemp(path.join(os.tmpdir(),'kb-continue-')),store=new Store(dir,path.join(project,'public'));
 const server=(await createApp({store})).listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const a=server.address() as any,base=`http://127.0.0.1:${a.port}`;
 const call=async(route:string,method='GET',body?:unknown)=>{const r=await fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});assert.ok(r.ok,r.status+" "+(await r.clone().text()).slice(0,300));return r.json();};
 try{
  for(const [gamePackId,field] of [['catan-base','board.layout'],['azul','components.observed']]){
   const view=await call('/api/sessions','POST',{gamePackId,players:[{id:'p1',name:'하나',color:'red'},{id:'p2',name:'둘',color:'blue'}]}),id=view.session.id;
   const raw=(await store.getSession(id))!,epoch=raw.captureEpoch;
   raw.evidence.push({id:'e1',url:'/x.png',kind:'photo',scope:'public',captureEpoch:epoch,capturedAt:new Date().toISOString(),label:'사진'} as any);
   raw.assertions.push({id:'r1',field,status:'accepted',basis:'observation',value:{version:1,components:[]},evidenceIds:['e1'],observationReceipts:[receipt('e1',epoch,[obs('r1','road',{observedColor:'red'})])]} as any);
   await store.saveSession(raw);
   const next=await call(`/api/sessions/${id}/next-turn`,'POST',{}),s=(await store.getSession(id))!;
   assert.notEqual(s.captureEpoch,epoch,gamePackId+': a new capture step');
   assert.ok(s.assertions.some(x=>x.id==='r1'),gamePackId+': the earlier reading is kept');
   assert.equal(epochHasRead(s.assertions,s.captureEpoch),false,gamePackId+': the new step is open for photos');
   assert.equal(lastReadEpoch(s.evidence,s.assertions),epoch,gamePackId+': the screen shows the earlier step until the new one is read');
   assert.ok(next.session,gamePackId+': view returned');
  }
 }finally{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(dir,{recursive:true,force:true});}
});
