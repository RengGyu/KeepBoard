// 25회차: Gemini 상자 판독기. 요청 문장·답 양식·해석은 Claude 상자 판독(v3)과 같고, 좌표 문장과 봉투만 Gemini 것이다.
// 모델마다 다른 값은 설정표(server/ai/geminiProfiles.ts) 한 줄에서 온다. 통신은 가짜 fetch로만 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {ClaudeGameReader,CLAUDE_IDENTITY,buildClaudeGameBody} from '../server/ai/claudeGameReader';
import {GeminiBoxReader,GeminiReadError,buildGeminiBoxBody,geminiBoxIdentity,geminiProfileOf,commonFormIdentity,GEMINI_BOX_SENTENCE,kindLooksSentence} from '../server/ai/geminiBoxReader';
import {createHash} from 'node:crypto';
import KIND_LOOKS from '../gamepacks/kind-looks.json';
import {geminiProfile,checkGeminiProfile,geminiCostUSD,GEMINI_BASE_PROFILES,GEMINI_MODELS} from '../server/ai/geminiProfiles';
import {pixelBoxSentence} from '../server/ai/claudePixelBoxes';
import {hostedReaderFor} from '../server/ai/hostedReader';
import {mapObservationRegion} from '../shared/photoGeometry';

const key=async()=>'test-key';
// The request hashes and kind looks of rounds 25-26 were pinned on the TI4 pack of that time. TI4 was revised on 2026-12-11; its earlier version stays in the catalog as a retired pack.
const PINNED_PACK:Record<string,string>={'twilight-imperium-4':'1.0.0-essentials-2.4f113cb5b291'};
async function fixture(gameId='twilight-imperium-4'){
 const {catalogPacks,withRestoration,legacyPack}=await import('../gamepacks/catalog'),{effectiveRecognitionPack}=await import('../shared/recognition'),{photoDefinition}=await import('../server/photoDefinitions');
 const {publicSceneTarget}=await import('../shared/restoration'),{prepareHostedObservation}=await import('../server/hostedObservation');
 const photo=await sharp({create:{width:1000,height:500,channels:3,background:'#fff'}}).png().toBuffer(),pack=effectiveRecognitionPack(PINNED_PACK[gameId]?legacyPack(gameId,PINNED_PACK[gameId])!:withRestoration(catalogPacks.find(p=>p.id===gameId)!)),definition=photoDefinition(pack),target:any=publicSceneTarget(pack);
 const e:any={id:'p',scope:'public',kind:'photo',captureEpoch:'c',capturedAt:'now',url:'/mock',label:''};
 const prepare=(reader:any)=>prepareHostedObservation({pack,selection:{kind:reader.identity.kind,definitionSHA:definition.definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'},taskId:'t',captureEpoch:'c',evidence:[e],reader,readImage:async()=>({data:photo,mimeType:'image/png'})});
 const kinds=[...(await prepare(new ClaudeGameReader({key:async()=>'sk-ant-test'}))).request.allowedComponents].sort();
 return {photo,definition,prepare,kinds,size:{width:1000,height:500}};
}
/** Gemini 응답 한 개. */
const answer=(payload:unknown,finishReason='STOP')=>({candidates:[{content:{role:'model',parts:[{text:typeof payload==='string'?payload:JSON.stringify(payload)}]},finishReason}],usageMetadata:{promptTokenCount:3000,candidatesTokenCount:500,thoughtsTokenCount:200}});
const serve=(reply:(body:any,n:number)=>unknown,status=200)=>{const bodies:any[]=[],urls:string[]=[];
 const fetcher=(async(url:any,init:any)=>{urls.push(String(url));bodies.push(JSON.parse(String(init.body)));return new Response(JSON.stringify(reply(bodies.at(-1),bodies.length-1)),{status,headers:{'content-type':'application/json'}});}) as typeof fetch;
 return {fetcher,bodies,urls};};
const row=(b:number[],extra:Record<string,unknown>={})=>({q:1,b,f:'u',a:[],x:[],ar:'?',...extra});
const emptyKinds=(kinds:string[],rows:Record<number,unknown[]>={})=>({v:4,kinds:Object.fromEntries(kinds.map((_,k)=>['k'+k,rows[k]??[]]))});

test('the Gemini request is the default Claude request with only the box sentence and the envelope changed',async()=>{
 const f=await fixture(),profile=geminiProfile('gemini-3.1-flash-lite'),reader=new GeminiBoxReader({profile,key}),plan=await f.prepare(reader);
 const claude=buildClaudeGameBody(plan.request,f.definition,f.photo,'image/png',{...CLAUDE_IDENTITY},f.size),claudeText=(claude.messages[0].content.find((c:any)=>c.type==='text') as any).text as string;
 const body=buildGeminiBoxBody(buildClaudeGameBody(plan.request,f.definition,f.photo,'image/png',commonFormIdentity(reader.identity),f.size),f.size,profile);
 // 글: 픽셀 상자 문장 한 줄만 Gemini 형식 문장으로 바뀐다.
 assert.equal(body.contents[0].parts[1].text,claudeText.replace(pixelBoxSentence(f.size,'b:[]'),GEMINI_BOX_SENTENCE));
 assert(body.contents[0].parts[1].text!.includes('b:[ymin,xmin,ymax,xmax] in coordinates 0..1000'));
 // 사진: 같은 바이트, 사진이 먼저.
 assert.equal((body.contents[0].parts[0] as any).inlineData.data,f.photo.toString('base64'));
 // 답 양식: $ref만 풀어 쓴 같은 스키마.
 const schema=(body.generationConfig as any).responseFormat.text.schema,claudeSchema:any=claude.output_config.format.schema;
 assert(!JSON.stringify(schema).includes('$ref'));assert.deepEqual(Object.keys(schema.properties.kinds.properties),Object.keys(claudeSchema.properties.kinds.properties));
 assert.deepEqual(schema.properties.kinds.properties.k0.items,claudeSchema.$defs.row);
 assert.deepEqual({...body.generationConfig,responseFormat:undefined},{candidateCount:1,maxOutputTokens:32768,thinkingConfig:{thinkingLevel:'MINIMAL'},mediaResolution:'MEDIA_RESOLUTION_HIGH',responseFormat:undefined});
});

test('model settings come from one row of the table: thinking, where the answer form goes, and photo resolution',async()=>{
 const f=await fixture(),build=async(profile:any)=>{const reader=new GeminiBoxReader({profile,key}),plan=await f.prepare(reader);
  return buildGeminiBoxBody(buildClaudeGameBody(plan.request,f.definition,f.photo,'image/png',commonFormIdentity(reader.identity),f.size),f.size,profile);};
 const flash:any=(await build(geminiProfile('gemini-3.8-flash'))).generationConfig;assert.deepEqual(flash.thinkingConfig,{thinkingLevel:'LOW'});
 const medium:any=(await build(geminiProfile('gemini-3.8-flash',{thinking:'MEDIUM'}))).generationConfig;assert.deepEqual(medium.thinkingConfig,{thinkingLevel:'MEDIUM'});
 // 2.5 Flash-Lite: 생각 설정을 보내지 않고, 양식은 예전 자리에 적는다.
 const lite25:any=(await build(geminiProfile('gemini-2.5-flash-lite'))).generationConfig;
 assert.equal(lite25.thinkingConfig,undefined);assert.equal(lite25.responseFormat,undefined);assert.equal(lite25.responseMimeType,'application/json');assert(lite25.responseJsonSchema.properties.kinds);
 // ULTRA_HIGH는 사진 조각에 적고 전체 설정에서는 뺀다.
 const ultra=await build(geminiProfile('gemini-3.8-flash',{media:'ULTRA_HIGH'}));
 assert.deepEqual((ultra.contents[0].parts[0] as any).mediaResolution,{level:'MEDIA_RESOLUTION_ULTRA_HIGH'});assert.equal((ultra.generationConfig as any).mediaResolution,undefined);
 // 설정 이름은 바뀐 칸을 담는다. 그 모델이 받지 않는 값은 실패한다.
 assert.equal(geminiProfile('gemini-3.8-flash').id,'gemini-3.8-flash@1');assert.equal(geminiProfile('gemini-3.8-flash',{thinking:'MEDIUM',split:'by-kind'}).id,'gemini-3.8-flash@1+think-medium+split-by-kind');
 assert.throws(()=>geminiProfile('gemini-3.8-flash',{thinking:'MINIMAL'}),/생각 단계/);
 assert.throws(()=>geminiProfile('gemini-2.5-flash-lite',{media:'ULTRA_HIGH'}),/해상도/);
 assert.throws(()=>checkGeminiProfile({...GEMINI_BASE_PROFILES['gemini-3.8-flash'],model:'gemini-9'}),/없는 모델/);
 for(const p of Object.values(GEMINI_BASE_PROFILES))assert.equal(checkGeminiProfile(p),p);
 assert.deepEqual(Object.keys(GEMINI_MODELS).sort(),Object.keys(GEMINI_BASE_PROFILES).sort());
});

test('a Gemini box [ymin,xmin,ymax,xmax] 0..1000 comes out as the same place, and usage is reported',async()=>{
 const f=await fixture(),{fetcher,bodies,urls}=serve(()=>answer(emptyKinds(f.kinds,{2:[row([100,200,300,400])]})));
 const reader=new GeminiBoxReader({profile:geminiProfile('gemini-3.8-flash'),key,fetch:fetcher}),plan=await f.prepare(reader);
 const r=await reader.read(plan.request,f.definition,f.photo,'image/png');
 assert.equal(bodies.length,1);assert(urls[0].endsWith('/models/gemini-3.8-flash:generateContent'));
 assert.equal(r.raw.observations.length,1);assert.equal(r.raw.observations[0].componentId,f.kinds[2]);
 const b=mapObservationRegion(r.raw.observations[0] as any,plan.request,[])!;
 for(const [got,want] of [[b.x,0.2],[b.y,0.1],[b.width,0.2],[b.height,0.2]])assert(Math.abs(got-want)<1e-9);
 assert.deepEqual(r.provider.usage,{input:3000,output:700,thinking:200});assert.equal(r.provider.exchanges.length,1);
 // 2026년 단가와 2027년 단가.
 assert.equal(+geminiCostUSD('gemini-3.8-flash',r.provider.usage,'2026-12-12').toFixed(6),+(3000*0.75/1e6+700*3.75/1e6).toFixed(6));
 assert.equal(+geminiCostUSD('gemini-3.8-flash',r.provider.usage,'2027-01-01').toFixed(6),+(3000*1.5/1e6+700*7.5/1e6).toFixed(6));
});

test('Gemini\'s own answer keys (label, box_2d) are asked for and read back as the same rows',async()=>{
 const f=await fixture(),profile=geminiProfile('gemini-3.5-flash-lite',{answerKeys:'native'});
 const {fetcher,bodies}=serve(()=>answer(emptyKinds(f.kinds,{4:[{label:'red ship',box_2d:[500,100,700,300],q:1,f:'u',a:[],x:[],ar:'?'}]})));
 const reader=new GeminiBoxReader({profile,key,fetch:fetcher}),plan=await f.prepare(reader),r=await reader.read(plan.request,f.definition,f.photo,'image/png');
 const text=bodies[0].contents[0].parts[1].text as string,rowSchema=bodies[0].generationConfig.responseFormat.text.schema.properties.kinds.properties.k0.items;
 assert(text.includes('box_2d:[ymin,xmin,ymax,xmax]')&&text.includes('Each row has exactly label,box_2d,q,f,a,x,ar.')&&text.includes('box_2d surrounds just those pieces.'));
 assert(!text.includes('b:[ymin')&&!text.includes('; b surrounds'));
 assert.deepEqual(rowSchema.required.slice(0,3),['label','box_2d','q']);assert.equal(rowSchema.properties.b,undefined);
 const b=mapObservationRegion(r.raw.observations[0] as any,plan.request,[])!;
 assert.equal(r.raw.observations[0].componentId,f.kinds[4]);assert(Math.abs(b.x-0.1)<1e-9&&Math.abs(b.y-0.5)<1e-9);
});

test('asking kind by kind sends one request per kind about the whole photo and joins the rows; one failed kind fails the reading',async()=>{
 const f=await fixture(),profile=geminiProfile('gemini-3.8-flash',{split:'by-kind'});
 const only=(body:any)=>Object.keys(body.generationConfig.responseFormat.text.schema.properties.kinds.properties);
 const {fetcher,bodies}=serve(body=>{const [k]=only(body);return answer({v:4,kinds:{[k]:k==='k1'?[]:[row([0,0,100,100])]}});});
 const reader=new GeminiBoxReader({profile,key,fetch:fetcher}),plan=await f.prepare(reader),r=await reader.read(plan.request,f.definition,f.photo,'image/png');
 assert.equal(bodies.length,f.kinds.length);
 assert.deepEqual(bodies.map(only).flat().sort(),f.kinds.map((_,k)=>'k'+k));
 for(const [i,body] of bodies.entries()){const [k]=only(body);assert.deepEqual(body.generationConfig.responseFormat.text.schema.properties.kinds.required,[k]);
  assert(body.contents[0].parts[1].text.includes(`This request covers only kind k=${k.slice(1)}.`),'kind '+i);assert.equal(body.contents[0].parts[0].inlineData.data,f.photo.toString('base64'));}
 assert.equal(r.raw.observations.length,f.kinds.length-1);assert.deepEqual([...new Set(r.raw.observations.map(o=>o.componentId))].sort(),f.kinds.filter((_,k)=>k!==1));
 assert.equal(r.provider.exchanges.length,f.kinds.length);
 // 한 종류의 요청이 실패하면 부분 답을 쓰지 않는다.
 let n=0;const failing=(async(_u:any,init:any)=>{n++;return n===3?new Response('{}',{status:500}):new Response(JSON.stringify(answer({v:4,kinds:{[only(JSON.parse(String(init.body)))[0]]:[]}})),{status:200});}) as typeof fetch;
 await assert.rejects(new GeminiBoxReader({profile,key,fetch:failing}).read(plan.request,f.definition,f.photo,'image/png'),(e:any)=>e instanceof GeminiReadError&&e.failure==='http');
});

test('two readings are merged with the Claude reader\'s rule: the second adds only what the first missed',async()=>{
 const f=await fixture(),profile=geminiProfile('gemini-3.1-flash-lite',{reads:2});
 const {fetcher,bodies}=serve((_b,n)=>answer(emptyKinds(f.kinds,{2:n===0?[row([100,100,300,300])]:[row([100,100,300,300]),row([600,600,800,800])]})));
 const reader=new GeminiBoxReader({profile,key,fetch:fetcher}),plan=await f.prepare(reader),r=await reader.read(plan.request,f.definition,f.photo,'image/png');
 assert.equal(bodies.length,2);assert.deepEqual(bodies[0],bodies[1]);
 assert.equal(r.raw.observations.length,2);assert.equal(r.timings.readsCompleted,2);
});

test('failures keep their reason: quota, account, rejected form, off-schema answer, empty answer, cut-off answer',async()=>{
 const f=await fixture(),profile=geminiProfile('gemini-2.5-flash-lite'),plan=await f.prepare(new GeminiBoxReader({profile,key}));
 const fails=async(fetcher:typeof fetch,failure:string,status?:number)=>assert.rejects(new GeminiBoxReader({profile,key,fetch:fetcher}).read(plan.request,f.definition,f.photo,'image/png'),(e:any)=>e instanceof GeminiReadError&&e.failure===failure&&e.status===status,failure);
 await fails(serve(()=>({}),429).fetcher,'quota',429);await fails(serve(()=>({}),403).fetcher,'account',403);await fails(serve(()=>({}),402).fetcher,'account',402);await fails(serve(()=>({}),400).fetcher,'rejected',400);await fails(serve(()=>({}),503).fetcher,'http',503);
 // 24회차의 2.5 Flash-Lite 답: 코드 울타리로 싼 JSON. 고쳐 읽지 않는다.
 await fails(serve(()=>answer('```json\n{"v":4,"kinds":{}}\n```')).fetcher,'off-schema');
 await fails(serve(()=>answer({v:4,items:[]})).fetcher,'off-schema');
 await fails(serve(()=>answer('')).fetcher,'empty');
 await fails(serve(()=>answer(emptyKinds(f.kinds),'MAX_TOKENS')).fetcher,'truncated');
 await fails(serve(()=>({promptFeedback:{blockReason:'SAFETY'}})).fetcher,'blocked');
 await fails((async()=>{throw new TypeError('fetch failed');}) as typeof fetch,'network');
});

test('the reader identity is saved whole and rebuilt from itself; the default reader stays Claude',async()=>{
 const profile=geminiProfile('gemini-3.8-flash',{thinking:'MEDIUM',answerKeys:'native'}),identity=geminiBoxIdentity(profile);
 assert.deepEqual(identity,{kind:'gemini-box-observation-v1',profile:'gemini-3.8-flash@1+think-medium+keys-native',model:'gemini-3.8-flash',api:'generateContent',thinkingLevel:'MEDIUM',mediaResolution:'HIGH',schemaAt:'responseFormat',answerKeys:'native',split:null,reads:1,
  boxWire:'norm-yxyx-1000',listWire:'by-kind-single-v3',valueWire:'plain-text-v1',adapterVersion:CLAUDE_IDENTITY.adapterVersion,maxOutputTokens:32768,timeoutMs:285000,automaticRetries:0});
 assert.deepEqual(geminiProfileOf(identity),profile);
 assert.deepEqual(hostedReaderFor(identity).identity,identity);
 // 설정 없이 종류 이름만으로는 만들지 않는다(기본 설정을 아직 정하지 않았다).
 assert.throws(()=>hostedReaderFor('gemini-box-observation-v1'),/고정한 설정/);
 assert.equal(hostedReaderFor('claude-game-observation-v1').identity,CLAUDE_IDENTITY);
 assert.equal(CLAUDE_IDENTITY.model,'claude-sonnet-5-5');assert.equal(CLAUDE_IDENTITY.listWire,'by-kind-single-v3');
});

// 26회차: 평평한 답 양식(listForm flat)과 종류별 생김새 문장(kindHints). 예전 요청은 그대로다.
const FLAT=geminiProfile('gemini-3.8-flash',{listForm:'flat',kindHints:true,media:'ULTRA_HIGH'});
const bodyOf=async(f:any,profile:any,looks?:string)=>{const reader=new GeminiBoxReader({profile,key}),plan=await f.prepare(reader);
 return {plan,body:buildGeminiBoxBody(buildClaudeGameBody(plan.request,f.definition,f.photo,'image/png',commonFormIdentity(reader.identity),f.size),f.size,profile,undefined,looks)};};
const hashOf=(body:any)=>createHash('sha256').update(JSON.stringify({text:body.contents[0].parts[1].text,config:body.generationConfig,part:{...body.contents[0].parts[0],inlineData:undefined}})).digest('hex');

test('the flat form asks for one list of rows, each naming its kind, with the scan instruction last',async()=>{
 const f=await fixture(),looks=kindLooksSentence('twilight-imperium-4',f.kinds),{body}=await bodyOf(f,FLAT,looks),text=body.contents[0].parts[1].text as string,schema=(body.generationConfig as any).responseFormat.text.schema;
 assert.equal(FLAT.id,'gemini-3.8-flash@1+media-ultra_high+form-flat+hints');
 assert(text.includes('Return only JSON {"v":4,"rows":[...]}')&&text.includes('Each row has exactly k,box_2d,q,f,a,x,ar.')&&text.includes('box_2d:[ymin,xmin,ymax,xmax] in coordinates 0..1000')&&text.includes('box_2d surrounds just those pieces.'));
 assert(!text.includes('Fill the keys')&&!text.includes('"kinds"')&&!text.includes('b:[ymin')&&!text.includes('; b surrounds'));
 assert(text.endsWith('\n'+looks+'\nScan the photograph from the top left to the bottom right and write one row for each visible piece as you reach it, whatever its kind; every row names exactly one kind in k. Many similar pieces still get one row each. Before finishing, look over the whole photograph once more, especially its edges and small pieces, and add a row for every piece not yet written. Do not stop early and do not list only examples.'));
 assert.deepEqual(Object.keys(schema.properties),['v','rows']);assert.deepEqual(schema.required,['v','rows']);
 const row=schema.properties.rows.items;assert.deepEqual(Object.keys(row.properties),['k','box_2d','q','f','a','x','ar']);assert.deepEqual(row.properties.k,{type:'integer',enum:f.kinds.map((_,k)=>k)});
 assert.deepEqual(row.required,['k','box_2d','q','f','a','x','ar']);
 // 요청 해시 고정: 문장이나 양식이 바뀌면 이 값이 바뀐다.
 assert.equal(hashOf(body),'2a7fb2c81b10766b78980940f9ae762bc61cb10a4a12a33293bd17966430ce13');
});

test('kind hints go only to Gemini: one sentence per kind in code order, none in the Claude request',async()=>{
 const f=await fixture(),looks=kindLooksSentence('twilight-imperium-4',f.kinds);
 assert.equal(looks,'How each kind looks: '+f.kinds.map((id,k)=>`k${k} ${(KIND_LOOKS.games as any)['twilight-imperium-4'][id]}`).join('; ')+'.');
 const reader=new GeminiBoxReader({profile:FLAT,key}),plan=await f.prepare(reader),claude=buildClaudeGameBody(plan.request,f.definition,f.photo,'image/png',{...CLAUDE_IDENTITY},f.size);
 const claudeText=(claude.messages[0].content.find((c:any)=>c.type==='text') as any).text as string;assert(!claudeText.includes('How each kind looks'));
 // 종류별 양식에도 붙일 수 있다: 마지막 문단 바로 앞.
 const split=geminiProfile('gemini-3.8-flash',{split:'by-kind',kindHints:true}),{body}=await bodyOf(f,split,looks);
 assert(body.contents[0].parts[1].text!.includes('\n'+looks+'\nFill the keys one at a time'));
 // 문장 없는 종류, 설정과 다른 문장 유무는 실패한다.
 assert.throws(()=>kindLooksSentence('catan',['roads']),/생김새 문장이 없는/);
 await assert.rejects(bodyOf(f,FLAT),/생김새 문장 설정/);await assert.rejects(bodyOf(f,geminiProfile('gemini-3.8-flash'),looks),/생김새 문장 설정/);
 // 다섯 시험 게임의 모든 종류에 15단어 이내 문장이 있다.
 let n=0;for(const [g,kinds] of Object.entries<Record<string,string>>(KIND_LOOKS.games as any))for(const s of Object.values(kinds)){n++;assert(s.split(/\s+/).length<=15,g+': '+s);}
 assert.equal(n,19);
});

test('a flat answer is read back as the same rows the by-kind form gives; a row with a wrong kind code fails',async()=>{
 const f=await fixture();
 const {fetcher,bodies}=serve(()=>answer({v:4,rows:[{k:2,box_2d:[100,200,300,400],q:1,f:'u',a:[],x:[],ar:'?'},{k:4,box_2d:[500,100,700,300],q:1,f:'u',a:[],x:[],ar:'?'}]}));
 const reader=new GeminiBoxReader({profile:FLAT,key,fetch:fetcher}),plan=await f.prepare(reader),r=await reader.read(plan.request,f.definition,f.photo,'image/png');
 assert.equal(bodies.length,1);assert(bodies[0].contents[0].parts[1].text.includes('How each kind looks: k0 '));
 const same=serve(()=>answer(emptyKinds(f.kinds,{2:[row([100,200,300,400])],4:[row([500,100,700,300])]}))),old=new GeminiBoxReader({profile:geminiProfile('gemini-3.8-flash'),key,fetch:same.fetcher});
 const r0=await old.read((await f.prepare(old)).request,f.definition,f.photo,'image/png');
 assert.deepEqual(JSON.parse(r.provider.commonForm[0].content[0].text),JSON.parse(r0.provider.commonForm[0].content[0].text));
 assert.deepEqual(r.raw.observations.map(o=>[o.componentId,mapObservationRegion(o as any,plan.request,[])]),r0.raw.observations.map(o=>[o.componentId,mapObservationRegion(o as any,plan.request,[])]));
 for(const bad of [{v:4,rows:[{k:9,box_2d:[0,0,1,1],q:1,f:'u',a:[],x:[],ar:'?'}]},{v:4,kinds:{}},{v:4,rows:[{box_2d:[0,0,1,1]}]}])
  await assert.rejects(new GeminiBoxReader({profile:FLAT,key,fetch:serve(()=>answer(bad)).fetcher}).read(plan.request,f.definition,f.photo,'image/png'),(e:any)=>e instanceof GeminiReadError&&e.failure==='off-schema');
 // 평평한 양식은 한 요청, 기본 칸 이름으로만.
 assert.throws(()=>geminiProfile('gemini-3.8-flash',{listForm:'flat',split:'by-kind'}),/평평한/);assert.throws(()=>geminiProfile('gemini-3.8-flash',{listForm:'flat',answerKeys:'native'}),/평평한/);
});

test('round 26 settings are saved in the identity only when used; old identities read back as before',async()=>{
 const identity=geminiBoxIdentity(FLAT);assert.equal(identity.listForm,'flat');assert.equal(identity.kindHints,KIND_LOOKS.version);assert.deepEqual(geminiProfileOf(identity),FLAT);
 const old=geminiBoxIdentity(geminiProfile('gemini-3.8-flash'));assert(!('listForm' in old)&&!('kindHints' in old));assert.deepEqual(geminiProfileOf(old),geminiProfile('gemini-3.8-flash'));
 assert.throws(()=>geminiProfileOf({...identity,kindHints:'kind-looks-v0'}),/판이 지금 것과 다릅니다/);
 // 예전 요청(기준 설정)은 26회차 코드에서도 글자 하나 바뀌지 않는다.
 const f=await fixture(),{body}=await bodyOf(f,geminiProfile('gemini-3.8-flash'));assert.equal(hashOf(body),'697f05b518cc265379f413406d86b2baecfd0268df49f566c2b18512b070a324');
});

// 26회차 덧붙임 1: 선택 구역을 빼고 전체 장면을 읽으라는 요청(scene whole).
test('the whole-scene request drops the selected area from the first sentence and ends with the all-areas sentence',async()=>{
 const f=await fixture(),whole=geminiProfile('gemini-3.8-flash',{scene:'whole',media:'ULTRA_HIGH'}),{body}=await bodyOf(f,whole),{body:old}=await bodyOf(f,geminiProfile('gemini-3.8-flash',{media:'ULTRA_HIGH'}));
 const text=body.contents[0].parts[1].text as string,oldText=old.contents[0].parts[1].text as string;
 assert.equal(whole.id,'gemini-3.8-flash@1+media-ultra_high+scene-whole');
 assert(oldText.startsWith('Observe this twilight-imperium-4 photograph, selected area galaxy (common_public). '));
 assert(text.startsWith('Observe this twilight-imperium-4 photograph: the whole photographed scene, every area listed below. ')&&!text.includes('selected area galaxy'));
 const last='\nThe scene is every area listed above, not one selected area: include the objects of all those areas, wherever they lie in the photograph.';
 assert(text.endsWith(last));
 // 그 두 곳 말고는 글자와 답 양식이 같다.
 assert.equal(text.slice(0,-last.length).replace('Observe this twilight-imperium-4 photograph: the whole photographed scene, every area listed below.','Observe this twilight-imperium-4 photograph, selected area galaxy (common_public).'),oldText);
 assert.deepEqual(body.generationConfig,old.generationConfig);
 const identity=geminiBoxIdentity(whole);assert.equal(identity.scene,'whole');assert.deepEqual(geminiProfileOf(identity),whole);assert(!('scene' in geminiBoxIdentity(geminiProfile('gemini-3.8-flash'))));
});
