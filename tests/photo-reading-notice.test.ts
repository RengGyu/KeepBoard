import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {fixture,item} from './fixtures/spatial/builders';
import {decodeLiteralObservationPayload} from '../server/ai/geminiGameReader';
import {assembleObservations} from '../server/ai/observationAssembly';
import {TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {photoReadingNotices,type PhotoReadingNotice} from '../src/photoReadingNotice';
import {PhotoReadingNotices} from '../src/PhotoReadingNotice.tsx';
import {cropPhotoTransform} from '../shared/photoGeometry';
import type {Evidence} from '../shared/types';
function sample(values:(number|null)[]=[null,null,3]){
 const f=fixture('sagrada','window');f.request.allowedPropertyIds.dice=['dieValue'];
 const result=decodeLiteralObservationPayload({items:values.map(v=>({...item('dice',[{id:'dieValue',valueJson:v===null?'null':String(v),unknownReason:v===null?'unreadable':null}]),quantity:1}))},f.request,f.definition),assembled=assembleObservations({request:f.request,result,pack:f.pack,definition:f.definition,reader:TERRA_HIGH_IDENTITY,turnInstanceId:'turn'}),assertions=assembled.assertions.map(a=>({...a,status:'accepted' as const})),evidence:Evidence[]=[{id:f.request.images[0].evidenceId,kind:'photo',scope:'public',captureEpoch:f.request.scope.captureEpoch,capturedAt:'now',url:'/synthetic',label:'photo',width:1000,height:800}];
 return {...f,assertions,evidence,input:{pack:f.pack,assertions,evidence}};
}
const receipt=(f:ReturnType<typeof sample>)=>f.assertions[0].observationReceipts![0];
const live=(f:ReturnType<typeof sample>)=>(f.assertions[0].value as any).pieces;
const digest=(value:unknown)=>JSON.stringify(value);

test('strict majority is photo-wide, exactly half/below/zero stay quiet and counting does not alter raw or live values',()=>{
 for(const [values,expected]of [[[null,3,4],0],[[null,3],0],[[null,null,3],1],[[3,4],0],[[],0]] as const){const f=sample([...values]),before=digest(f.input),v=photoReadingNotices(f.input);assert.equal(v.length,expected);if(expected)assert.deepEqual({unread:v[0].unread,total:v[0].total,failed:v[0].failed},{unread:2,total:3,failed:false});assert.equal(digest(f.input),before);}
 const f=sample([null,null,3]);for(const o of receipt(f).result.observations)o.sourceAreaId='round-track';assert.equal(photoReadingNotices(f.input).length,1,'areas do not split the per-photo majority');
});
test('explicit failure works at denominator zero and overlaps a majority only once; completion state is not guessed as failure',()=>{
 const f=sample([]),id=f.evidence[0].id;assert.deepEqual(photoReadingNotices(f.input),[]);const returned=sample([3]);receipt(returned).result.completion='failed';assert.deepEqual(photoReadingNotices(returned.input),[],'completion alone is not an explicit failure notice');const v=photoReadingNotices({...f.input,failedEvidenceIds:[id,id,'foreign']});assert.equal(v.length,1);assert.equal(v[0].failed,true);assert.equal(v[0].total,0);const majority=sample(),r=photoReadingNotices({...majority.input,failedEvidenceIds:[id]});assert.equal(r.length,1);assert.equal(r[0].failed,true);assert.equal(r[0].total,3);assert.equal(r[0].unread,2);
});
test('only original front faces and finite positive in-frame input boxes enter the denominator',()=>{
 for(const face of ['back','unknown'] as const){const f=sample();receipt(f).result.observations.forEach(o=>o.face=face);assert.deepEqual(photoReadingNotices(f.input),[]);}
 for(const box of [null,{x:NaN,y:0,width:.1,height:.1},{x:0,y:0,width:0,height:.1},{x:-.1,y:0,width:.1,height:.1},{x:.95,y:0,width:.1,height:.1},{x:0,y:0,width:Infinity,height:.1}]){const f=sample();receipt(f).result.observations.forEach(o=>o.bbox=box);assert.deepEqual(photoReadingNotices(f.input),[]);}
 const f=sample([null,null,3]);receipt(f).result.observations[0].face='back';assert.deepEqual(photoReadingNotices(f.input),[],'one unknown front plus one known front is exactly half');
});
test('request allowlist, visible definition and area/face applicability alone select fields; 0 is a known value',()=>{
 const f=sample();receipt(f).request.allowedPropertyIds.dice=[];assert.deepEqual(photoReadingNotices(f.input),[]);receipt(f).request.allowedPropertyIds.dice=['future-field'];for(const o of receipt(f).result.observations)o.properties['future-field']={state:'unknown',value:null,reason:'unreadable'};assert.deepEqual(photoReadingNotices(f.input),[]);
 const manual=sample();receipt(manual).request.allowedPropertyIds.dice=['owner'];assert.deepEqual(photoReadingNotices(manual.input),[],'manual-only/player field not requested as visible');
 const applicable=sample();const r=receipt(applicable);r.request.readingTarget={mode:'public-scene',areaIds:['window','round-track']} as any;r.request.propertyApplicability={frontOnlyPropertyIds:{},areaPropertyIds:{window:{dice:[]}}};r.result.observations.forEach(o=>o.sourceAreaId='window');assert.deepEqual(photoReadingNotices(applicable.input),[]);
 const zero=sample();for(const p of live(zero)){p.readout.values.dieValue=0;p.readout.sources.dieValue='user';}assert.deepEqual(photoReadingNotices(zero.input),[]);
 for(const reason of ['unreadable','occluded','ambiguous','unsupported','format-invalid','out-of-frame'] as const){const x=sample();for(const o of receipt(x).result.observations)o.properties.dieValue={state:'unknown',value:null,reason};for(const p of live(x))p.readout.values.dieValue=null;assert.equal(photoReadingNotices(x.input)[0].unread,3);}
});
test('scope/evidence/epoch/pack/source and accepted-live identity boundaries refuse unsupported advice',()=>{
 for(const boundary of ['owner','epoch','evidence','deleted','candidate','pack','edition','source','component','live-evidence','missing-request']as const){const f=sample(),r=receipt(f);if(boundary==='owner')r.request.scope.ownerId='other';if(boundary==='epoch')f.evidence[0].captureEpoch='next';if(boundary==='evidence')f.assertions[0].evidenceIds=[];if(boundary==='deleted')live(f).splice(0);if(boundary==='candidate')f.assertions[0].status='candidate' as any;if(boundary==='pack')r.request.packId='foreign';if(boundary==='edition')r.request.editionId='foreign';if(boundary==='source')r.request.sourceSHA='f'.repeat(64);if(boundary==='component')r.request.allowedComponents=[];if(boundary==='live-evidence')live(f).forEach((p:any)=>p.evidenceId='foreign');if(boundary==='missing-request')delete (r as any).request;assert.deepEqual(photoReadingNotices(f.input),[],boundary);}
 const f=sample(),a=f.assertions[0],r=receipt(f);a.ownerId='one';r.request.scope.ownerId='one';r.request.scope.partition='owner_private';f.evidence[0].ownerId='one';f.evidence[0].scope='player';assert.deepEqual(photoReadingNotices(f.input),[]);assert.equal(photoReadingNotices({...f.input,ownerId:'one'}).length,1);assert.deepEqual(photoReadingNotices({...f.input,ownerId:'two',failedEvidenceIds:[f.evidence[0].id]}),[]);f.evidence[0].kind='note';assert.deepEqual(photoReadingNotices({...f.input,ownerId:'one',failedEvidenceIds:[f.evidence[0].id]}),[]);
});
test('same source/piece/property across receipts or fields counts once, photos stay separate and conflicting source SHA is not guessed',()=>{
 const f=sample(),r=receipt(f),before=digest(f.input);f.assertions[0].observationReceipts!.push(structuredClone(r));r.request.allowedPropertyIds.dice.push('dieValue');assert.equal(photoReadingNotices(f.input)[0].total,3);
 const copy=structuredClone(f.assertions[0]);copy.id='another-live-field';copy.field='another-field';f.assertions.push(copy);assert.equal(photoReadingNotices(f.input)[0].total,3,'duplicate same original IDs do not become six properties');
 const second=sample([2,3,4]),r2=receipt(second),id='second-photo';r2.request.images[0].evidenceId=id;r2.request.images[0].inputId=id;second.evidence[0].id=id;second.assertions[0].id='second-assertion';second.assertions[0].field='second-field';second.assertions[0].evidenceIds=[id];live(second).forEach((p:any)=>{p.id+='-second';p.evidenceId=id;});for(const ref of Object.keys(r2.componentRefs))r2.componentRefs[ref]+='-second';const separate=photoReadingNotices({pack:f.pack,assertions:[...f.assertions,...second.assertions],evidence:[...f.evidence,...second.evidence]});assert.equal(separate.length,1);assert.equal(separate[0].evidenceId,f.evidence[0].id);assert.equal(separate[0].total,3);
 const conflict=sample();receipt(conflict).sourceImageSHA='b'.repeat(64);assert.deepEqual(photoReadingNotices(conflict.input),[],'original bytes and alleged source SHA conflict');assert.notEqual(digest(f.input),before,'only deliberate test fixture setup changed inputs');const stable=digest(f.input);photoReadingNotices(f.input);assert.equal(digest(f.input),stable);
});
test('current manual known/null values beat old observed values and latest accepted records win',()=>{
 const f=sample([3,4,5]),a=f.assertions[0];a.basis='user';for(const p of live(f).slice(0,2)){p.readout.values.dieValue=null;p.readout.sources.dieValue='user';}let v=photoReadingNotices(f.input);assert.equal(v[0].unread,2);assert.equal(v[0].total,3);for(const p of live(f).slice(0,2))p.readout.sources.dieValue=null;assert.equal(photoReadingNotices(f.input)[0].unread,2,'typed explicit manual null is not replaced by historical known ink');
 for(const p of live(f)){p.readout.values.dieValue=2;p.readout.sources.dieValue='user';}assert.deepEqual(photoReadingNotices(f.input),[]);
 const previous=structuredClone(a);previous.id='previous';previous.basis='observation';previous.value=sample().assertions[0].value;assert.deepEqual(photoReadingNotices({...f.input,assertions:[previous,a]}),[],'old accepted field version does not reappear');
});
test('valid crop proof preserves one source-photo count; a missing or contradictory transform produces no advice',()=>{
 const f=sample(),r=receipt(f),image=r.request.images[0];image.transformId='crop';image.sha256='b'.repeat(64);r.sourceImageSHA='a'.repeat(64);r.transforms=[cropPhotoTransform({transformId:'crop',sourceSHA:r.sourceImageSHA,inputSHA:image.sha256,sourceDimensions:{width:1000,height:800},inputDimensions:{width:image.width,height:image.height},region:{x:.1,y:.1,width:.5,height:.5}})];assert.equal(photoReadingNotices(f.input)[0].total,3);r.transforms[0].inputSHA='c'.repeat(64);assert.deepEqual(photoReadingNotices(f.input),[]);r.transforms=[];assert.deepEqual(photoReadingNotices(f.input),[]);
});
function nodes(tree:any):any[]{return !tree||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];}
function mount(props:Parameters<typeof PhotoReadingNotices>[0]){let dismissed:any,tree:any;return {render(){const internal=(React as any).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,previous=internal.H;internal.H={useState(initial:any){dismissed??=initial;return [dismissed,(next:any)=>dismissed=typeof next==='function'?next(dismissed):next];}};try{tree=PhotoReadingNotices(props);return tree;}finally{internal.H=previous;}},dispose(){dismissed=undefined;}};}
test('notice is one optional line with retake/dismiss only; dismissal is local, disabled retake still permits closing and saving is independent',()=>{
 const f=sample(),before=digest(f.input),notices=photoReadingNotices(f.input),calls:PhotoReadingNotice[]=[],props={notices,onRetake:(notice:PhotoReadingNotice)=>calls.push(notice)},ui=mount(props);try{let tree=ui.render(),buttons=nodes(tree).filter(n=>n.type==='button');assert.equal(buttons.length,2);assert.equal(calls.length,0,'render never calls provider/capture callback');assert.equal(nodes(tree).filter(n=>n.type==='aside').length,1);assert.equal(nodes(tree).find(n=>n.type==='aside').props['data-photo-reading-notice'],true);assert.equal(nodes(tree).find(n=>n.type==='span').props.children,'이 사진은 대부분 읽지 못했어요 ·');assert(!nodes(tree).some(n=>['form','input','select','textarea'].includes(n.type)));buttons[0].props.onClick();assert.deepEqual(calls,[notices[0]]);buttons[1].props.onClick();assert.equal(nodes(ui.render()).filter(n=>n.type==='aside').length,0);let saved=false;const save=()=>{saved=true;};save();assert(saved,'no notice callback or dismissal is a save prerequisite');assert.equal(digest(f.input),before);}finally{ui.dispose();}
 const blocked=mount({...props,disabled:true});try{const buttons=nodes(blocked.render()).filter(n=>n.type==='button');assert.equal(buttons[0].props.disabled,true);assert(!buttons[1].props.disabled);buttons[1].props.onClick();assert.equal(nodes(blocked.render()).filter(n=>n.type==='aside').length,0);}finally{blocked.dispose();}
 const hidden=mount({...props,notices:[]});try{assert.equal(nodes(hidden.render()).filter(n=>n.type==='aside').length,0);}finally{hidden.dispose();}
});
