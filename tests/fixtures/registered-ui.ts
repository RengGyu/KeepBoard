import assert from 'node:assert/strict';
import {catalogPacks} from '../../gamepacks/catalog';
import {prepareHostedObservation} from '../../server/hostedObservation';
import {decodeTerraGameObservation,TERRA_HIGH_IDENTITY} from '../../server/ai/terraGameReader';
import {compactTerraKinds,LEAN_TERRA_PROFILE} from '../../server/ai/terraCompact';
import {assembleObservations} from '../../server/ai/observationAssembly';
import {publicSceneTarget} from '../../shared/restoration';
import {effectiveRecognitionPack} from '../../shared/recognition';
import {projectStateTemplate} from '../../shared/stateTemplateProjection';
import {validateObservationResult,observationPropertyValueEnum} from '../../shared/lightweightRecognition';
import type {Evidence} from '../../shared/types';

const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=','base64');
export async function prepared(id:string,mode:true|'observation-first'|'registered-structures'|null='registered-structures'){
 const pack=effectiveRecognitionPack(catalogPacks.find(p=>p.id===id)!),readingTarget=publicSceneTarget(pack)!;
 assert.equal(readingTarget.mode,'public-scene');
 const evidence:Evidence={id:'photo',kind:'photo',url:'/synthetic.png',label:'synthetic',scope:'public',capturedAt:'now',captureEpoch:'epoch'};
 const plan=await prepareHostedObservation({pack,evidence:[evidence],captureEpoch:'epoch',taskId:'registered-task',selection:{kind:TERRA_HIGH_IDENTITY.kind,definitionSHA:pack.restorationPolicy!.definitionSHA,areaId:readingTarget.mode==='public-scene'?readingTarget.areaIds[0]:'',readingTarget,...(mode?{stateTemplate:mode}:{})},reader:{identity:TERRA_HIGH_IDENTITY,status:async()=>({kind:TERRA_HIGH_IDENTITY.kind,available:true,cloudSupported:true,identity:TERRA_HIGH_IDENTITY}),read:async()=>{throw Error('provider forbidden');},readCatanScene:async()=>{throw Error('provider forbidden');}},readImage:async()=>({data:image,mimeType:'image/png'})});
 return {pack,plan,evidence};
}
type Fixture=Awaited<ReturnType<typeof prepared>>;
export function item(f:Fixture,componentId:string,values:Record<string,unknown>,areaId:string,index=0){
 const kind=compactTerraKinds(f.plan.request,f.plan.definition,LEAN_TERRA_PROFILE).find(k=>k.id===componentId)!;assert(kind);
 const a:any[]=[],x:number[]=[];
 for(const p of kind.properties){const opted=observationPropertyValueEnum(f.plan.request,componentId,p.id);if(Object.hasOwn(values,p.id))a.push({p:p.p,v:JSON.stringify(values[p.id]),...(opted?{r:null}:{})});else if(opted)a.push({p:p.p,v:null,r:'u'});else x.push(p.p);}
 return {k:kind.k,b:[100+index*100,100,170+index*100,170],f:'f',q:null,u:'s',a,x,ar:areaId};
}
export const instance=(typeId:string,instanceId:string)=>({instanceId,typeId,imageIndex:0,box_1000:{ymin:50,xmin:50,ymax:950,xmax:950},literalObservationRef:null});
export const occupied=(instanceId:string,slotId:string,...observationRefs:string[])=>({instanceId,slotId,state:'occupied',observationRefs,reason:null});
export function decode(f:Fixture,items:unknown[],instances:unknown[],slots:unknown[]=[],relativePlacements:unknown[]=[],extra:Record<string,unknown>={}){
 const request=f.plan.request,payload={v:3,items,stateTemplate:{version:'state-template-filling-v2',templateSHA:request.stateTemplate!.template.templateSHA,instances,slots,...extra,...(request.stateTemplate!.template.boardTypes?.some(t=>t.addressing?.kind==='relative-map')?{relativePlacements}:{})},...(request.spatial?{spatial:{version:'spatial-observation-v1',boardInstances:[],placements:[],relations:[],cellStates:[]}}:{})},native={model:TERRA_HIGH_IDENTITY.model,status:'completed',output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(payload)}]}]},before=JSON.stringify(native);
 const decoded=decodeTerraGameObservation(native,request,f.plan.definition,[],LEAN_TERRA_PROFILE);assert.equal(JSON.stringify(native),before);assert.deepEqual(decoded.hostedWire.providerResponse,native);assert.deepEqual(validateObservationResult(decoded.raw,request,f.plan.definition),decoded.raw);
 const assembled=assembleObservations({request,result:decoded.raw,definition:f.plan.definition,pack:f.pack,turnInstanceId:'turn',reader:TERRA_HIGH_IDENTITY,transforms:[],sourceImageSHA:f.plan.sourceImageSHA,hostedWire:decoded.hostedWire}),assertions=assembled.assertions.map(a=>({...a,status:'accepted' as const}));
 const projection=()=>projectStateTemplate({pack:f.pack,assertions,evidence:[f.evidence]});
 return {decoded,assertions,projection,native};
}
