import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {publicSceneTarget} from '../shared/restoration';
import {sceneDigest} from '../shared/restorationIdentity';
import {manualStateTemplateSlot,projectStateTemplate} from '../shared/stateTemplateProjection';
import {registeredStructureBindings} from '../shared/registeredStructureProjection';
import {compactTerraKinds,LEAN_TERRA_PROFILE} from '../server/ai/terraCompact';
import {buildTerraGameBody,decodeTerraGameObservation,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import type {HostedObservationReader} from '../server/ai/hostedReader';
import type {ObservationRequest,PhotoDefinition} from '../shared/lightweightRecognition';
const project=process.cwd(),bootstrap=await mkdtemp(path.join(os.tmpdir(),'kb-registered-bootstrap-'));process.chdir(bootstrap);
const {createApp}=await import('../server/index');const {Store}=await import('../server/store');process.chdir(project);await rm(bootstrap,{recursive:true,force:true});
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=';
class Reader implements HostedObservationReader{
 identity=TERRA_HIGH_IDENTITY;calls=0;
 async status(){return {available:true,kind:this.identity.kind,cloudSupported:true as const,identity:this.identity};}
 async readCatanScene():Promise<any>{throw Error('provider forbidden');}
 async read(request:ObservationRequest,definition:PhotoDefinition,bytes:Buffer,mime:string){
  this.calls++;const body=buildTerraGameBody(request,definition,bytes,mime,LEAN_TERRA_PROFILE,{},this.identity);assert.equal((body.text.format.schema as any).properties.stateTemplate.properties.version.enum[0],'state-template-filling-v2');assert.match(body.input[0].content[0].text!,/route-78-segment-1/);
  const kind=compactTerraKinds(request,definition,LEAN_TERRA_PROFILE).find(k=>k.id==='trains')!,property=kind.properties.find(p=>p.id==='trainColor')!;
  const payload={v:3,items:[{k:kind.k,b:[100,100,200,200],f:'f',q:null,u:'s',a:[{p:property.p,v:'"red"'}],x:kind.properties.filter(p=>p!==property).map(p=>p.p),ar:'map'}],stateTemplate:{version:'state-template-filling-v2',templateSHA:request.stateTemplate!.template.templateSHA,instances:[{instanceId:'visible-map',typeId:'registered-route-map',imageIndex:0,box_1000:{ymin:50,xmin:50,ymax:950,xmax:950},literalObservationRef:null}],slots:[{instanceId:'visible-map',slotId:'route-78-segment-1',state:'occupied',observationRefs:['item-1'],reason:null}]},...(request.spatial?{spatial:{version:'spatial-observation-v1',boardInstances:[],placements:[],relations:[],cellStates:[]}}:{})};
  return {...decodeTerraGameObservation({status:'completed',model:this.identity.model,output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(payload)}]}]},request,definition,[],LEAN_TERRA_PROFILE),timings:{readerMs:1}};
 }
}
test('normal upload/save-intent/job API pins the runtime registration, and manual route edits survive commit/reopen/resume with unchanged raw',async()=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'kb-registered-api-')),reader=new Reader(),store=new Store(directory,path.join(project,'public')),server=(await createApp({store,terraHighReader:reader})).listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 const base=`http://127.0.0.1:${(server.address()as any).port}/api`,call=async(route:string,body?:unknown,method=body===undefined?'GET':'POST')=>{const response=await fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}),value=await response.json();assert(response.ok,`${response.status}: ${value.error??'request failed'}`);return value;};
 try{
  const made=await call('/sessions',{gamePackId:'ticket-to-ride',recordingMode:'simple'}),route='/sessions/'+made.session.id,photo=await call(route+'/evidence',{scope:'public',dataUrl:image}),target=publicSceneTarget(photo.pack)!;
  const reading={reader:{kind:reader.identity.kind,definitionSHA:photo.pack.restorationPolicy.definitionSHA,areaId:target.mode==='public-scene'?target.areaIds[0]:'',readingTarget:target,stateTemplate:'registered-structures'},evidenceIds:[photo.createdEvidenceId]},saved=await call(route+'/commit',{allowIncomplete:true,reading}),started=await call(route+'/analysis-jobs',{...reading,saveIntentId:saved.saveIntentId,requestId:'one-registered-mock',expectedCaptureEpoch:photo.session.captureEpoch});
  let job:any,progress:any;const deadline=Date.now()+60000;
  while(Date.now()<deadline){job=(await call(route+'/analysis-jobs')).jobs.find((j:any)=>j.id===started.job.id);if(!['queued','running'].includes(job.state)&&job.timings?.jobDoneAt){progress=await call(route+'/analysis-jobs/'+job.id+'/progress?thin=1');if(progress.job?.timings?.jobDoneAt===job.timings.jobDoneAt)break;}await new Promise(r=>setTimeout(r,25));}
  assert.equal(job.state,'completed',JSON.stringify(job));assert.equal(progress?.job?.timings?.jobDoneAt,job.timings.jobDoneAt);assert.equal(reader.calls,1);
  let view=await call(route),projection=projectStateTemplate({pack:view.pack,...view.session}),group=registeredStructureBindings(projection)[0],slot=group.slots.find(s=>s.members.length)!;assert.equal(slot.address.kind==='route-segment'&&slot.address.routeId,'78');
  const member=slot.members[0],a=view.session.assertions.find((a:any)=>a.id===member.assertionId),piece=a.value.pieces.find((p:any)=>p.id===member.pieceId),raw=sceneDigest(a.observationReceipts),readout=sceneDigest(piece.readout),turn=view.session.turnInstanceId;
  assert.equal(a.observationReceipts[0].request.stateTemplate.template.registration.version,'registered-structures-v1');piece.stateTemplatePlacement=manualStateTemplateSlot(projection.template!,'route-79-segment-2',group.instance.ref);
  await call(route,{answers:[{field:a.field,value:a.value}]},'PATCH');await call(route+'/commit',{allowIncomplete:true});await call(route+'/resume',{scope:'public'});view=await call(route);projection=projectStateTemplate({pack:view.pack,...view.session});group=registeredStructureBindings(projection)[0];slot=group.slots.find(s=>s.members.some(m=>m.pieceId===piece.id))!;
  assert.equal(slot.basis,'manual');assert.equal(slot.address.kind==='route-segment'&&slot.address.routeId,'79');assert.equal(slot.address.kind==='route-segment'&&slot.address.segmentIndex,2);assert.equal(view.session.turnInstanceId,turn);const live=view.session.assertions.find((a:any)=>a.value?.pieces?.some((p:any)=>p.id===piece.id));assert.equal(sceneDigest(live.observationReceipts),raw);assert.equal(sceneDigest(live.value.pieces.find((p:any)=>p.id===piece.id).readout),readout);assert.equal(reader.calls,1);
 }finally{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(directory,{recursive:true,force:true});}
});
