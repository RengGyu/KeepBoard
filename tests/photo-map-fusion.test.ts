// 18회차 TI4 검수 결함 1(B1): 사진 맵 게임은 사진마다 다른 곳을 찍으므로, 두 번째 사진부터 읽은 새 실물도 기록에 들어가야 한다.
import test from 'node:test';import assert from 'node:assert/strict';
import {catalogPacks} from '../gamepacks/catalog';import {photoDefinition} from '../server/photoDefinitions';
import {effectiveRecognitionPack} from '../shared/recognition';
import {prepareScanObservation,projectScanResults} from '../server/scanObservation';import {decodeGeminiGameObservation} from '../server/ai/geminiGameReader';import {assembleObservations} from '../server/ai/observationAssembly';
import type {Session,Evidence,AnalysisResult} from '../shared/types';
const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=','base64');
const attr=(id:string,v:unknown)=>({id,valueJson:JSON.stringify(v),unknownReason:null});
const unit=(box:number[],color:string,type:string,quantity=1)=>({kind:'units',box_1000:box,face:'front',quantity,attributes:[attr('observedColor',color),attr('unitType',type)]});
const command=(box:number[],color:string,quantity=1)=>({kind:'command',box_1000:box,face:'front',quantity,attributes:[attr('observedColor',color)]});
const system=(box:number[],label:string)=>({kind:'systems',box_1000:box,face:'front',quantity:1,attributes:[attr('face','front'),attr('tileLabel',label)]});
const dice=(box:number[],value:number)=>({kind:'dice',box_1000:box,face:'front',quantity:1,attributes:[attr('dieValue',value),attr('dieColor','yellow'),attr('observedColor','yellow')]});

async function fixture(game:string,areaId:string,items:any[][],options:{session?:Session;id?:string;crops?:Record<number,{source:number;region:{x:number;y:number;width:number;height:number}}>}={}){
 const sourcePack={...catalogPacks.find(p=>p.id===game)!};delete sourcePack.photoReadingPolicy;
 const pack=effectiveRecognitionPack(sourcePack),definition=photoDefinition(pack),area=definition.areas.find(a=>a.id===areaId)!;
 // 서로 다른 사진(부분 사진 아님): sourceEvidenceId 없이 각자 원본이다.
 const evidence=items.map((_,i)=>({id:'e'+i,kind:'photo',scope:'public',captureEpoch:'epoch',url:'/synthetic/'+i,label:'synthetic',...(options.crops?.[i]?{sourceEvidenceId:'e'+options.crops[i].source,sourceRegion:options.crops[i].region}:{})})as Evidence);
 const session=options.session??({id:'synthetic',name:'synthetic',gamePack:pack,gamePackId:pack.id,gamePackVersion:pack.version,captureEpoch:'epoch',turnInstanceId:'turn',stage:'capture',players:[],evidence,assertions:[],notes:{},activity:[],preservations:[],snapshots:[]}as unknown as Session);
 const reader:any={identity:{kind:'gemini-game-observation-v1',model:'synthetic',thinkingLevel:'LOW',mediaResolution:'MEDIA_RESOLUTION_HIGH',maxOutputTokens:32768},status:async()=>({available:true})};
 const scan=await prepareScanObservation({session,pack,evidence,selection:{kind:'gemini-game-observation-v1',definitionSHA:definition.definitionSHA,areaId:area.id},taskId:options.id??'scan',reader,cloud:false,readImage:async()=>({data:image,mimeType:'image/png'})});
 const results=scan.units.map((u,i)=>{const p=u.hosted!,native={candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({items:items[i]})}]}}]},raw=decodeGeminiGameObservation(native,p.request,p.definition,undefined,p.transforms),r=assembleObservations({request:p.request,result:raw,pack,definition:p.definition,turnInstanceId:'turn',reader:p.reader,transforms:p.transforms,sourceImageSHA:p.sourceImageSHA});r.observationReceipts![0].scanUnitId=u.id;r.scanBundle={plan:scan.plan,units:[{unitId:u.id,state:'completed',observationCount:raw.observations.length}],links:[]};return r;});
 return {session,project:(rs=results)=>projectScanResults(session,pack,scan,rs)};
}
const pieces=(r:AnalysisResult)=>r.assertions.flatMap(a=>(a.value as any).pieces);

const galaxy=[system([100,100,300,300],'18'),system([300,100,500,300],'19'),unit([150,150,200,250],'red','dreadnought',2),command([350,150,380,180],'blue')];
const red=[command([100,100,200,200],'red',3),unit([400,400,500,500],'red','flagship')];
const blue=[command([100,100,200,200],'blue',2),command([600,600,700,700],'blue',1)];

test('photo-map game: new pieces from every photo (galaxy + two player photos) are accepted, none deferred',async()=>{
 const f=await fixture('twilight-imperium-4','galaxy',[galaxy,red,blue]),r=f.project(),all=pieces(r);
 assert.equal(all.length,galaxy.length+red.length+blue.length,'every observation from all three photos is a piece');
 assert.deepEqual([...new Set(all.map((p:any)=>p.evidenceId))].sort(),['e0','e1','e2']);
 assert.equal(r.scanBundle!.unresolvedGroups!.filter(g=>g.reason==='unregistered-view').length,0);
 // 각 조각은 자기 사진의 상자를 그대로 가진다.
 for(const p of all)assert.ok(p.region,'piece keeps its own photo box');
 // 같은 사진을 다시 읽어도 늘거나 줄지 않는다.
 f.session.assertions=r.assertions;
 const again=await fixture('twilight-imperium-4','galaxy',[galaxy,red,blue],{session:f.session,id:'again'}),r2=again.project();
 assert.equal(pieces(r2).length,all.length,'re-reading the same photos keeps one piece per object');
});

test('photo-map game: a close-up crop of a player photo still merges with that photo, not a new piece',async()=>{
 // e1 = 빨강 플레이어 사진, e2 = e1의 부분 사진(같은 기함을 크게). 기함은 하나로 남아야 한다.
 const region={x:0,y:0,width:.6,height:.6};
 const f=await fixture('twilight-imperium-4','galaxy',[galaxy,red,[unit([667,667,833,833],'red','flagship')]],{crops:{2:{source:1,region}}}),all=pieces(f.project());
 assert.equal(all.length,galaxy.length+red.length,'crop adds no duplicate flagship');
 assert.equal(all.filter((p:any)=>p.readout.values.unitType==='flagship').length,1);
});

test('non-photo-map pack keeps the old deferral: a second independent view stays unregistered',async()=>{
 const f=await fixture('sagrada','window',[[dice([200,200,300,300],6)],[dice([600,600,700,700],3)]]),r=f.project();
 assert.equal(pieces(r).length,1);
 assert.equal(r.scanBundle!.unresolvedGroups!.filter(g=>g.reason==='unregistered-view').length,1);
});
