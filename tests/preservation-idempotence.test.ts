import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {normalizePreservations} from '../shared/preservations';
import {resumeSnapshot} from '../server/runtimeResume';
import type {Preservation,SessionView} from '../shared/types';
const project=process.cwd(),bootstrap=await mkdtemp(path.join(os.tmpdir(),'kb-preserve-bootstrap-'));process.chdir(bootstrap);
const {createApp}=await import('../server/index');const {Store}=await import('../server/store');process.chdir(project);await rm(bootstrap,{recursive:true,force:true});

const row=(container:string,packed=false,restored=false):Preservation=>({id:'public:board',templateId:'board',label:'판',description:'',conditions:[],restoreAfter:[],container,packed,restored});
test('legacy duplicates keep first effective empty/unchecked state and retain distinct conflicting evidence without changing inputs',()=>{
 const input=[row('',false,false),row('이전 상자 원문',true,true),row('다른 봉투',false,true),row('이전 상자 원문',true,true)],before=JSON.stringify(input),actual=normalizePreservations(input);
 assert.equal(actual.length,1);assert.equal(actual[0].container,'');assert.equal(actual[0].packed,false);assert.equal(actual[0].restored,false);
 assert.deepEqual(actual[0].legacyStates,[{container:'',packed:false,restored:false},{container:'이전 상자 원문',packed:true,restored:true},{container:'다른 봉투',packed:false,restored:true}]);
 assert.equal(JSON.stringify(input),before);assert.deepEqual(normalizePreservations(actual),actual);
 assert.equal(normalizePreservations([row('상자'),row('상자')])[0].legacyStates,undefined,'identical duplicates do not augment normal rows');
});

async function fixture(){
 const directory=await mkdtemp(path.join(os.tmpdir(),'kb-preserve-repeat-')),store=new Store(directory,path.join(project,'public'));
 const server=(await createApp({store})).listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const base=`http://127.0.0.1:${(server.address()as any).port}/api`;
 const call=async(route:string,body?:unknown,method=body===undefined?'GET':'POST'):Promise<SessionView>=>{const response=await fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});assert(response.ok,await response.clone().text());return response.json();};
 const view=await call('/sessions',{gamePackId:'catan-base',recordingMode:'simple',players:[{id:'p1',name:'하나',color:'red'},{id:'p2',name:'둘',color:'blue'},{id:'p3',name:'셋',color:'white'}]}),route='/sessions/'+view.session.id;
 return {view,route,store,call,close:async()=>{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(directory,{recursive:true,force:true});}};
}
const stable=(view:SessionView)=>{assert.equal(view.session.preservations.length,16);assert.equal(new Set(view.session.preservations.map(p=>p.id)).size,16);};
test('three-player simple Catan create/GET/packing/save/reload/resume remains sixteen unique rows',async()=>{
 const f=await fixture();try{
  stable(f.view);let view=await f.call(f.route);stable(view);const id=view.session.preservations.find(p=>!p.ownerId)!.id;
  view=await f.call(f.route+'/preservations/'+encodeURIComponent(id),{container:'검증 상자',packed:true},'PATCH');stable(view);
  for(let n=0;n<3;n++){
   view=await f.call(f.route+'/commit',{allowIncomplete:true});stable(view);stable(await f.call(f.route));
   assert(view.session.snapshots.every(s=>s.preservations.length===16&&new Set(s.preservations.map(p=>p.id)).size===16));
   view=await f.call(f.route+'/resume',{scope:'public'});stable(view);assert.equal(view.session.preservations.find(p=>p.id===id)!.container,'검증 상자');assert.equal(view.session.preservations.find(p=>p.id===id)!.packed,true);
  }
 }finally{await f.close();}
});
test('legacy conflicting rows migrate current state while saved duplicate bytes and private scope remain intact',async()=>{
 const f=await fixture();try{
  const session=(await f.store.getSession(f.view.session.id))!,first=session.preservations.find(p=>!p.ownerId)!,otherOwner=structuredClone(session.preservations.filter(p=>p.ownerId));
  first.container='첫 기록 상자';first.packed=true;first.restored=true;
  session.preservations.push({...structuredClone(first),container:'서로 다른 이전 위치',packed:false,restored:false});
  const at='legacy';session.snapshots.push({id:'legacy',createdAt:at,captureEpoch:session.captureEpoch,turnInstanceId:session.turnInstanceId,gamePackVersion:session.gamePackVersion,assertions:[],evidence:[],notes:{},preservations:structuredClone(session.preservations)});
  const snapshots=JSON.stringify(session.snapshots);await f.store.saveSession(session);
  let view=await f.call(f.route);stable(view);assert.equal(view.session.preservations.find(p=>p.id===first.id)!.container,'첫 기록 상자');
  assert.deepEqual(view.session.preservations.find(p=>p.id===first.id)!.legacyStates,[{container:'첫 기록 상자',packed:true,restored:true},{container:'서로 다른 이전 위치',packed:false,restored:false}]);
  view=await f.call(f.route+'/preservations/'+encodeURIComponent(first.id),{container:'',packed:false,restored:false},'PATCH');stable(view);
  const current=view.session.preservations.find(p=>p.id===first.id)!;assert.equal(current.container,'');assert.equal(current.packed,false);assert.equal(current.restored,false);
  assert.deepEqual(current.legacyStates,[{container:'첫 기록 상자',packed:true,restored:true},{container:'서로 다른 이전 위치',packed:false,restored:false}]);
  const saved=(await f.store.getSession(session.id))!;assert.equal(JSON.stringify(saved.snapshots),snapshots);assert.deepEqual(saved.preservations.filter(p=>p.ownerId),otherOwner);
  resumeSnapshot(saved,view.pack,'public',undefined,'legacy');assert.equal(JSON.stringify(saved.snapshots),snapshots);
  assert.equal(saved.preservations.find(p=>p.id===first.id)!.container,'첫 기록 상자');assert.equal(saved.preservations.find(p=>p.id===first.id)!.packed,true);assert.equal(saved.preservations.find(p=>p.id===first.id)!.restored,false);
  assert.deepEqual(saved.preservations.filter(p=>p.ownerId),otherOwner);assert.equal(new Set(saved.preservations.map(p=>p.id)).size,saved.preservations.length);
 }finally{await f.close();}
});

test('simple seven-discard resume keeps missing per-player counts visible without inventing values or action questions',async()=>{
 const f=await fixture();try{
  await f.call(f.route,{answers:[{field:'currentPlayer',value:'p1'},{field:'turn.diceTotal',value:7},{field:'turn.phase',value:'seven_discard'},{field:'player.discard.remainingCount',ownerId:'p1',value:0},{field:'player.discard.remainingCount',ownerId:'p2',value:2}]},'PATCH');
  await f.call(f.route+'/commit',{allowIncomplete:true});const before=(await f.store.getSession(f.view.session.id))!,snapshots=JSON.stringify(before.snapshots),turn=before.turnInstanceId;
  const view=await f.call(f.route+'/resume',{scope:'public'}),guidance=view.briefing.find(b=>b.field==='resume.nextProcedure')!.text;
  assert.match(guidance,/하나: 0장 남음/);assert.match(guidance,/둘: 2장 남음/);assert.match(guidance,/셋: 버리기 남은 수 미확인/);
  assert.equal(view.session.turnInstanceId,turn);assert.equal(JSON.stringify(view.session.snapshots),snapshots);assert(!view.session.assertions.some(a=>a.field==='player.discard.remainingCount'&&a.ownerId==='p3'));
  assert.equal(view.ready,false,'an unknown remaining count cannot certify a resumable turn');
  const filled=await f.call(f.route,{answers:[{field:'player.discard.remainingCount',ownerId:'p3',value:0}]},'PATCH');assert.equal(filled.ready,true,'an explicit zero is a known remaining count');
  assert.equal(view.questions.length,0);assert.deepEqual(view.userQuestions,[]);assert(!view.actions?.some(a=>a.kind==='inspectEvidence'||a.kind==='requestView'));
 }finally{await f.close();}
});
