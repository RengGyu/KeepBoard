import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {cropPhotoTransform,mapObservationRegion,projectPhotoPoint,validCropTransform} from '../shared/photoGeometry';
import {catalogPacks} from '../gamepacks/catalog';
import {photoDefinition} from '../server/photoDefinitions';
import {GeminiGameReader} from '../server/ai/geminiGameReader';
import {prepareScanObservation} from '../server/scanObservation';
import {Store} from '../server/store';
import {createApp} from './fixtures/drawingTestApp';
import type {Evidence,Session} from '../shared/types';

const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=','base64');
const region={x:.2,y:.3,width:.4,height:.5};
const transformInput={transformId:'explicit-crop',sourceSHA:'a'.repeat(64),inputSHA:'b'.repeat(64),sourceDimensions:{width:1000,height:800},inputDimensions:{width:400,height:400},region};
const close=(a:number,b:number)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test('explicit quarter turns invert crop coordinates exactly once and old unrotated transforms remain unchanged',()=>{
 const expectedInputCorners={0:{x:0,y:0},90:{x:1,y:0},180:{x:1,y:1},270:{x:0,y:1}};
 for(const rotation of [0,90,180,270] as const){
  const t=cropPhotoTransform({...transformInput,rotation});assert(validCropTransform(t));
  const topLeft=projectPhotoPoint(t.forwardMatrix,{x:region.x,y:region.y});close(topLeft.x,expectedInputCorners[rotation].x);close(topLeft.y,expectedInputCorners[rotation].y);
  const sourcePoint={x:.33,y:.61},back=projectPhotoPoint(t.inverseMatrix,projectPhotoPoint(t.forwardMatrix,sourcePoint));close(back.x,sourcePoint.x);close(back.y,sourcePoint.y);
  const full=mapObservationRegion({imageIndex:0,bbox:{x:0,y:0,width:1,height:1},panelRef:null} as any,{images:[{transformId:t.transformId,sha256:t.inputSHA}]} as any,[t])!;
  for(const k of ['x','y','width','height'] as const)close(full[k],region[k]);
 }
 const old=cropPhotoTransform(transformInput);assert.equal(old.rotation,undefined);assert.deepEqual(old.forwardMatrix,[2.5,0,-.5,0,2,-.6,0,0,1]);
 const rotated=cropPhotoTransform({...transformInput,rotation:180});const selected=mapObservationRegion({imageIndex:0,bbox:{x:.1,y:.2,width:.2,height:.3},panelRef:null} as any,{images:[{transformId:rotated.transformId,sha256:rotated.inputSHA}]} as any,[rotated])!;
 close(selected.x,.48);close(selected.y,.55);close(selected.width,.08);close(selected.height,.15);
 const tampered=structuredClone(rotated);tampered.rotation=90;assert.equal(validCropTransform(tampered),false);
 assert.throws(()=>cropPhotoTransform({...transformInput,rotation:45 as any}));
});

test('existing scan preparation keeps the original source while pinning the explicitly rotated crop input',async()=>{
 const pack=catalogPacks.find(p=>p.id==='sagrada')!,definition=photoDefinition(pack),source={id:'source',kind:'photo',scope:'public',captureEpoch:'epoch',url:'/source'} as Evidence,crop={...source,id:'crop',url:'/crop',sourceEvidenceId:source.id,sourceRegion:region,sourceRotation:180 as const};
 const session={players:[],captureEpoch:'epoch',assertions:[],evidence:[source,crop]} as unknown as Session;
 const reader=new GeminiGameReader();reader.status=async()=>({kind:'gemini-game-observation-v1' as const,available:true,cloudSupported:true as const,identity:reader.identity});
 const scan=await prepareScanObservation({session,pack,evidence:[crop],selection:{kind:'gemini-game-observation-v1',definitionSHA:definition.definitionSHA,areaId:'window'},taskId:'rotated',reader,cloud:false,readImage:async()=>({data:image,mimeType:'image/png'})});
 const unit=scan.units[0].hosted!,t=unit.transforms[0];assert.equal(t.rotation,180);assert(validCropTransform(t));assert.equal(unit.request.images[0].evidenceId,source.id);assert.equal(scan.plan.units[0].role,'crop');assert.equal(scan.plan.units[0].sourceEvidenceId,source.id);assert.equal(session.evidence[1].sourceRotation,180);
});

test('existing evidence API persists declared crop rotation, rejects detached or invalid rotation, and reopens it',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'kb-explicit-rotation-')),store=new Store(dir),app=await createApp({store}),server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 const base=`http://127.0.0.1:${(server.address() as any).port}/api`;let revision:string|undefined;
 const call=async(route:string,body?:any,expected=200)=>{const res=await fetch(base+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(revision?{'X-KeepBoard-Revision':revision}:{})},body:body?JSON.stringify(body):undefined});const v=await res.json();assert.equal(res.status,expected);if(v.session?.storageRevision)revision=v.session.storageRevision;return v;};
 try{
  let v=await call('/sessions',{gamePackId:'lost-cities'},201);const route='/sessions/'+v.session.id,dataUrl='data:image/png;base64,'+image.toString('base64');v=await call(route+'/evidence',{dataUrl,scope:'public'});const id=v.createdEvidenceId;
  await call(route+'/evidence',{dataUrl,scope:'public',sourceRotation:180},400);
  await call(route+'/evidence',{dataUrl,scope:'public',sourceEvidenceId:id,sourceRegion:region,sourceRotation:45},400);
  v=await call(route+'/evidence',{dataUrl:'data:image/png;base64,'+Buffer.concat([image,Buffer.from('crop')]).toString('base64'),scope:'public',sourceEvidenceId:id,sourceRegion:region,sourceRotation:180});const cropId=v.createdEvidenceId;
  v=await call(route);const crop=v.session.evidence.find((e:Evidence)=>e.id===cropId);assert.equal(crop.sourceRotation,180);assert.equal(crop.sourceEvidenceId,id);assert.deepEqual(crop.sourceRegion,region);assert.equal(crop.ownerId,undefined);
 }finally{await new Promise<void>(r=>server.close(()=>r()));await rm(dir,{recursive:true,force:true});}
});
