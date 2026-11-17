import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';import path from 'node:path';import os from 'node:os';
import {createApp} from '../server/index';import {Store} from '../server/store';
import {catalogPacks} from '../gamepacks/catalog';import {photoDefinition} from '../server/photoDefinitions';
import {publicSceneTarget} from '../shared/restoration';import {sceneDigest} from '../shared/restorationIdentity';
import {manualStateTemplateRelative,projectStateTemplate} from '../shared/stateTemplateProjection';
import {compactTerraKinds,LEAN_TERRA_PROFILE} from '../server/ai/terraCompact';
import {decodeTerraGameObservation,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import type {HostedObservationReader} from '../server/ai/hostedReader';
import {observationPropertyValueEnum,type ObservationRequest,type PhotoDefinition} from '../shared/lightweightRecognition';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=';
class Reader implements HostedObservationReader {
 identity=TERRA_HIGH_IDENTITY;calls=0;
 async status(){return {available:true,kind:this.identity.kind,cloudSupported:true as const,identity:this.identity};}
 async readCatanScene():Promise<any>{throw Error('not Catan');}
 async read(request:ObservationRequest,definition:PhotoDefinition){
  this.calls++;const t=request.stateTemplate!.template,type=t.boardTypes!.find(t=>t.addressing?.kind==='relative-map')!,k=compactTerraKinds(request,definition,LEAN_TERRA_PROFILE).find(k=>type.slots[0].allowedComponentIds.includes(k.id))!;
  const enumProperties=k.properties.filter(p=>observationPropertyValueEnum(request,k.id,p.id));
  const item={k:k.k,b:[100,100,200,200],f:'f',q:1,u:'s',a:enumProperties.map(p=>({p:p.p,v:null,r:'u'})),x:k.properties.filter(p=>!enumProperties.includes(p)).map(p=>p.p),ar:null};
  const wire={v:3,items:[item],stateTemplate:{version:'state-template-filling-v2',templateSHA:t.templateSHA,instances:[{instanceId:'map-A',typeId:type.id,imageIndex:0,box_1000:{xmin:50,ymin:50,xmax:900,ymax:900},literalObservationRef:null}],slots:[],relativePlacements:[{instanceId:'map-A',observationRef:'item-1',anchorObservationRef:null,x:-1,y:0,occupiedCells:[{x:-1,y:0},{x:0,y:0}],rotationDegrees:60}]}};
  return {...decodeTerraGameObservation({status:'completed',output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(wire)}]}]},request,definition,[],LEAN_TERRA_PROFILE),timings:{readerMs:1}};
 }
}
test('actual upload→mock job→qualified relative PATCH→commit/reopen/resume and explicit undo keep source/raw/value/owner and old pins',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'kb-observable-http-')),store=new Store(dir),reader=new Reader(),app=await createApp({store,terraHighReader:reader}),server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 const base='http://127.0.0.1:'+(server.address()as any).port+'/api',call=async(route:string,body?:any,method=body?'POST':'GET')=>{const r=await fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,...await r.json()};};
 try {
  const made=await call('/sessions',{gamePackId:'kingdomino',recordingMode:'simple'}),route='/sessions/'+made.session.id,photo=await call(route+'/evidence',{scope:'public',dataUrl:image}),pack=catalogPacks.find(p=>p.id==='kingdomino')!,definition=photoDefinition(pack),target=publicSceneTarget(pack)!;
  assert.equal(photo.status,200);const reading={reader:{kind:reader.identity.kind,definitionSHA:definition.definitionSHA,areaId:target.mode==='public-scene'?target.areaIds[0]:'',readingTarget:target,stateTemplate:true},evidenceIds:[photo.createdEvidenceId]},save=await call(route+'/commit',{allowIncomplete:true,reading});assert.equal(save.status,200);
  const started=await call(route+'/analysis-jobs',{...reading,requestId:'one-mock',saveIntentId:save.saveIntentId,expectedCaptureEpoch:photo.session.captureEpoch});assert.equal(started.status,202,JSON.stringify(started));let job:any,persisted:any;
  // The list is in memory; thin progress reads the final saved sidecar, including execute()'s completion stamp.
  for(let n=0;n<400;n++){
   job=(await call(route+'/analysis-jobs')).jobs.find((j:any)=>j.id===started.job.id);
   if(!['queued','running'].includes(job.state)&&job.timings?.jobDoneAt){
    persisted=await call(route+'/analysis-jobs/'+job.id+'/progress?thin=1');assert.equal(persisted.status,200,JSON.stringify(persisted));
    if(persisted.job?.state===job.state&&persisted.job?.timings?.jobDoneAt===job.timings.jobDoneAt)break;
   }
   await new Promise(r=>setTimeout(r,5));
  }
  assert.equal(job.state,'completed',JSON.stringify(job));assert(job.timings?.jobDoneAt,'mock job reached final persistence');assert.equal(persisted?.job?.state,'completed');assert.equal(persisted?.job?.timings?.jobDoneAt,job.timings.jobDoneAt,'terminal sidecar persisted before cleanup');
  let view=await call(route),projection=projectStateTemplate({pack:view.pack,...view.session}),relative=projection.relativePlacements![0];assert(relative);const a=view.session.assertions.find((a:any)=>a.id===relative.member.assertionId),original=structuredClone(a.value),p=a.value.pieces.find((p:any)=>p.id===relative.member.pieceId),raw=sceneDigest(a.observationReceipts),readout=sceneDigest(p.readout),position={anchorObservationRef:null,x:2,y:-1,occupiedCells:[{x:2,y:-1},{x:3,y:-1}],rotationDegrees:0};
  p.stateTemplatePlacement=manualStateTemplateRelative(projection.template!,projection.slots.find(s=>s.slot.id===relative.slotId)!.localSlotId!,relative.instance.ref,position);
  const invalid=structuredClone(a.value);invalid.pieces[0].stateTemplatePlacement.instance.ownerId='foreign';assert.equal((await call(route,{answers:[{field:a.field,value:invalid}]},'PATCH')).status,400);
  assert.equal((await call(route,{notes:{public:'relative note'},answers:[{field:a.field,value:a.value}]},'PATCH')).status,200);assert.equal((await call(route+'/commit',{allowIncomplete:true})).status,200);assert.equal((await call(route+'/resume',{scope:'public'})).status,200);
  view=await call(route);projection=projectStateTemplate({pack:view.pack,...view.session});relative=projection.relativePlacements![0];assert(relative,JSON.stringify({active:projection.active,slots:projection.slots.map(s=>({id:s.localSlotId,state:s.state,basis:s.basis,instance:s.instance?.addressing,members:s.members,reason:s.reason})),tokens:view.session.assertions.filter((a:any)=>a.status==='accepted').flatMap((a:any)=>a.value?.pieces?.map((p:any)=>p.stateTemplatePlacement)??[])}));assert.equal(relative.basis,'manual');assert.equal(relative.x,2);assert.equal(relative.y,-1);assert.equal(relative.rotationDegrees,0);assert.equal(relative.instance.ref.ownerId,null);assert.equal(relative.member.pieceId,p.id);let live=view.session.assertions.find((a:any)=>a.status==='accepted'&&a.value?.pieces?.some((p_:any)=>p_.id===p.id));assert.equal(sceneDigest(live.observationReceipts),raw);assert.equal(sceneDigest(live.value.pieces[0].readout),readout);assert.equal(view.session.notes.public,'relative note');
  // Existing answer editor undo: resubmit the exact previous value, no new schema or undo endpoint.
  assert.equal((await call(route,{answers:[{field:a.field,value:original}]},'PATCH')).status,200);assert.equal((await call(route+'/commit',{allowIncomplete:true})).status,200);assert.equal((await call(route+'/resume',{scope:'public'})).status,200);view=await call(route);relative=projectStateTemplate({pack:view.pack,...view.session}).relativePlacements![0];assert.equal(relative.basis,'observation');assert.equal(relative.x,-1);live=view.session.assertions.find((a:any)=>a.status==='accepted'&&a.value?.pieces?.some((p_:any)=>p_.id===p.id));assert.equal(sceneDigest(live.value),sceneDigest(original));assert.equal(sceneDigest(live.observationReceipts),raw);assert.equal(reader.calls,1);
 } finally {server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(dir,{recursive:true,force:true});}
});
