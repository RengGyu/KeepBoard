/** Free historical storage/drawing replay. No photo bytes, receipts or requests are modified.
 * Both drawing projectors receive identical source-qualified pieces built by the pinned P1
 * storage adapter. This checks geometry and value retention, not a hydrated browser session.
 */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,statfs} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';

globalThis.fetch=async()=>{throw Error('Network forbidden in archive overlap replay');};
const args=process.argv.slice(2),arg=(key:string)=>{const i=args.indexOf('--'+key);assert(i>=0,'Missing --'+key);return path.resolve(args[i+1]);};
const inputsPath=arg('inputs'),beforeRoot=arg('before'),afterRoot=arg('after'),adapterPath=arg('adapter'),out=arg('out');
const storageRoot=args.includes('--storage-root')?arg('storage-root'):afterRoot;
const stable=(x:any):string=>JSON.stringify(x,(_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))):value);
const sha=(x:Buffer|string)=>createHash('sha256').update(x).digest('hex');
const disk=async(stage:string)=>{const s=await statfs(path.dirname(out));return {stage,at:new Date().toISOString(),availableBytes:s.bavail*s.bsize,availableGiB:s.bavail*s.bsize/2**30};};
const firstSpace=await disk('before');assert(firstSpace.availableGiB>=10,'Do not start below10GiB');await mkdir(out,{recursive:false});
const save=(name:string,data:any)=>writeFile(path.join(out,name),JSON.stringify(data,null,2)+'\n');await save('space-before.json',firstSpace);
let status='failed';
try{
 const load=async(root:string,file:string)=>import(pathToFileURL(path.join(root,file)).href);
 const old=await load(beforeRoot,'shared/drawingProjection.ts'),current=await load(afterRoot,'shared/drawingProjection.ts'),geometry=await load(storageRoot,'shared/photoGeometry.ts');
 const adapter=await import(pathToFileURL(adapterPath).href),replay=await adapter.createReplay({root:storageRoot,declarationsModule:path.join(storageRoot,'server/spatialSlotDeclarations.ts')});
 const inputBytes=await readFile(inputsPath),expanded=gunzipSync(inputBytes),inputs=expanded.toString().trim().split('\n').map(line=>JSON.parse(line));
 const pins=async()=>{
  const files=['shared/drawingProjection.ts','shared/spatialPlacement.ts','shared/photoGeometry.ts','shared/angle.ts'];
  const projectionPins=async(root:string)=>{const optional=await readFile(path.join(root,'shared/spatialOverlapZones.ts')).then(()=>['shared/spatialOverlapZones.ts','gamepacks/spatial-overlap-zones.json'],()=>[]);return Promise.all([...files,...optional].map(async file=>({file,sha256:sha(await readFile(path.join(root,file)))})));};
  return {before:await projectionPins(beforeRoot),after:await projectionPins(afterRoot),storage:await Promise.all(['shared/spatialObservation.ts','server/ai/spatialAssembly.ts','server/spatialSlotDeclarations.ts','gamepacks/spatial-overlap-zones.json'].map(async file=>({file,sha256:sha(await readFile(path.join(storageRoot,file)))})))};
 };
 const sourcePins=await pins();await save('pins.json',{inputsPath,inputCompressedSHA256:sha(inputBytes),inputExpandedSHA256:sha(expanded),beforeRoot,afterRoot,storageRoot,adapterPath,adapterSHA256:sha(await readFile(adapterPath)),runnerSHA256:sha(await readFile(new URL(import.meta.url))),sourcePins,providerCalls:0});
 const changes:any[]=[],calls:any[]=[],objects:string[]=[],games=new Map<string,any>();let total=0,unchanged=0,valuesChanged=0,otherFrameChanges=0;
 const zoneFrameSHAs=new Set<string>(JSON.parse(await readFile(path.join(storageRoot,'gamepacks/spatial-overlap-zones.json'),'utf8')).declarations.map((d:any)=>d.frameSHA));
 for(const input of inputs){
  const originalSHA=sha(stable(input)),normalized=await replay(structuredClone(input)),result=normalized.projection.result;
  const evidence=input.request.images.map((image:any)=>({id:image.evidenceId,kind:'photo',scope:input.request.scope.ownerId?'player':'public',ownerId:input.request.scope.ownerId??undefined,captureEpoch:input.request.scope.captureEpoch,url:'archive-source:'+image.sha256}));
  let changed=0,caseValuesChanged=0;
  for(const o of result.observations){
   const s=normalized.projection.storedSpatial.find((p:any)=>p.observationRef===o.ref)?.spatial,frame=input.request.spatial?.frames.find((f:any)=>f.id===s?.resolved?.frameId);
   const piece={id:input.componentRefs[o.ref],componentId:o.componentId,quantity:o.quantity,variant:null,label:'',anchor:'',evidenceId:input.request.images[o.imageIndex].evidenceId,region:geometry.mapObservationRegion(o,input.request,input.transforms),...(s?{spatial:s}:{})};
   assert(piece.id,'Missing actual saved identity');
   const board=frame?{variant:frame.id,placementFrame:frame.placementFrame,assetSHA:frame.sourceSHA,viewBox:frame.viewBox,areas:frame.areas.map((a:any)=>({id:a.id,field:a.fieldKey,accepts:a.acceptedComponents,slots:a.addresses.map((s:any)=>({...s,id:s.slotId}))}))}:undefined;
   const assertion={id:'archive:'+input.key,field:s?.resolved?.requiresOwner&&!s.boundOwnerId?'__photo.public':s?.resolved?.fieldKey??'__photo.public',ownerId:input.request.scope.ownerId??undefined,evidenceIds:evidence.map((e:any)=>e.id),observationReceipts:[{request:input.request,result,componentRefs:input.componentRefs,transforms:input.transforms,sourceImageSHA:input.sourceImageSHA}]};
   const sourceSHA=sha(stable([piece,assertion])),a=old.projectGenericDrawing(assertion,[piece],evidence,board)[0],b=current.projectGenericDrawing(assertion,[piece],evidence,board)[0];
   assert.equal(sha(stable([piece,assertion])),sourceSHA,'Source mutated');
   const valueSame=stable(a.value)===stable(b.value)&&stable(a.value)===stable(piece),positionSame=stable(a.position)===stable(b.position);total++;
   if(!valueSame){valuesChanged++;caseValuesChanged++;}if(positionSame)unchanged++;
   const row={key:input.key,gameId:input.gameId,nativeId:input.nativeId,observationRef:o.ref,savedPieceId:piece.id,photoSHA256:input.request.images[o.imageIndex].sha256,sourcePhotoSHA256:input.sourceImageSHA??input.request.images[o.imageIndex].sha256,sourcePhotoReferences:input.photos.find((p:any)=>p.imageIndex===o.imageIndex)?.byteReferences??[],sourceBBox:o.bbox,mappedBBox:piece.region,sourceImageRotationDegrees:o.rotationDegrees,boardLocalRotationDegrees:s?.slotValidation?.originalPlacement?.boardRotationDegrees??s?.placement?.boardRotationDegrees??null,sourceProperties:o.properties,sourcePropertiesSHA256:sha(stable(o.properties)),storedSpatial:s??null,before:a.position,after:b.position,valueUnchanged:valueSame};
   objects.push(stable(row)+'\n');
   if(!positionSame){changed++;changes.push(row);if(!zoneFrameSHAs.has(s?.resolved?.frameSHA))otherFrameChanges++;}
  }
  assert.equal(sha(stable(input)),originalSHA,'Original case mutated');
  calls.push({key:input.key,gameId:input.gameId,observations:result.observations.length,changedPositions:changed,valueChanges:caseValuesChanged,normalizedProjectionSHA256:sha(stable(normalized.projection)),sourceResultSHA256:sha(stable(input.result)),sourcePropertiesUnchanged:stable(input.result.observations.map((o:any)=>o.properties))===stable(result.observations.map((o:any)=>o.properties))});
  const g=games.get(input.gameId)??{gameId:input.gameId,calls:0,observations:0,changedPositions:0,valueChanges:0};g.calls++;g.observations+=result.observations.length;g.changedPositions+=changed;g.valueChanges+=caseValuesChanged;games.set(input.gameId,g);
 }
 await writeFile(path.join(out,'objects.jsonl.gz'),gzipSync(objects.join(''),{level:9}));await save('changes.json',changes);await save('calls.json',calls);await save('per-game.json',[...games.values()]);
 const summary={calls:inputs.length,photos:new Set(inputs.flatMap((i:any)=>i.photos.map((p:any)=>p.requestImage.sha256))).size,observations:total,unchangedPositions:unchanged,changedPositions:changes.length,changedCalls:calls.filter(c=>c.changedPositions).length,valuesChanged,otherFrameChanges,sourcePropertiesUnchanged:calls.every(c=>c.sourcePropertiesUnchanged),providerCalls:0,limits:['Storage and drawing API replay; not hydrated saved-session UI. Original saved IDs, request, raw, source bbox and properties are retained.','Only position differs; authored overlapping regions do not infer hidden count or physical stack order. Supervisor judges changed source photos separately.']};
 await save('summary.json',summary);assert.equal(stable(sourcePins),stable(await pins()),'Product sources changed during replay');assert.equal(valuesChanged,0);assert.equal(otherFrameChanges,0);assert(summary.sourcePropertiesUnchanged);if(args.includes('--expect-identical'))assert.equal(changes.length,0,'before=before identity failed');status='complete';console.log(JSON.stringify(summary));
}finally{await save('space-after.json',await disk('after'));await save('status.json',{status});}
