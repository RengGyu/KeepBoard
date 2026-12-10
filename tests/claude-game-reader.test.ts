import test from 'node:test';
import assert from 'node:assert/strict';
import {observableFixture} from './observable-address.test';
import {buildTerraGameBody,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {ClaudeGameReader,CLAUDE_IDENTITY,CLAUDE_IDENTITY_ROUND19,buildClaudeGameBody,anthropicSchema,decodeClaudeGameObservation,extractAnthropicKey} from '../server/ai/claudeGameReader';
import {hostedReaderFor} from '../server/ai/hostedReader';
import {isHostedReader} from '../shared/lightweightRecognition';

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=','base64');
const message=(text:string,stop='end_turn',model:string=CLAUDE_IDENTITY.model)=>({id:'msg_test',type:'message',role:'assistant',model,content:[{type:'text',text}],stop_reason:stop,stop_sequence:null,usage:{input_tokens:1,output_tokens:1}});
const sse=(text:string,stop='end_turn',model:string=CLAUDE_IDENTITY.model)=>{
 const ev=(type:string,data:unknown)=>`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
 return ev('message_start',{type:'message_start',message:{...message('',null as any,model),content:[],stop_reason:null}})+ev('content_block_start',{type:'content_block_start',index:0,content_block:{type:'text',text:''}})
  +ev('content_block_delta',{type:'content_block_delta',index:0,delta:{type:'text_delta',text}})+ev('content_block_stop',{type:'content_block_stop',index:0})
  +ev('message_delta',{type:'message_delta',delta:{stop_reason:stop,stop_sequence:null},usage:{output_tokens:1}})+ev('message_stop',{type:'message_stop'});
};

test('Claude sends the same Terra v7 prompt, image first, and a schema without keywords structured outputs reject',async()=>{
 const f=await observableFixture();
 const body=buildClaudeGameBody(f.request,f.definition,png,'image/png'),terra=buildTerraGameBody(f.request,f.definition,png,'image/png',CLAUDE_IDENTITY.adapterVersion,{},TERRA_HIGH_IDENTITY) as any;
 assert.equal(body.model,'claude-sonnet-5-5');assert.equal(body.output_config.effort,'xhigh');assert.deepEqual(body.thinking,{type:'adaptive'});
 assert.equal(body.messages[0].content[0].type,'image');assert.equal((body.messages[0].content[1] as any).text,terra.input[0].content[0].text);
 const schema=JSON.stringify(body.output_config.format.schema);
 for(const k of ['"minimum"','"maximum"','"minItems"','"maxItems"','"minLength"','"maxLength"'])assert.ok(!schema.includes(k),k);
 assert.ok(JSON.stringify(terra.text.format.schema).includes('"maxItems"'),'source schema did carry the removed keyword');
 // Property names that happen to equal a keyword are kept.
 assert.deepEqual(anthropicSchema({type:'object',properties:{minimum:{type:'number',maximum:3}},required:['minimum'],additionalProperties:false}),{type:'object',properties:{minimum:{type:'number'}},required:['minimum'],additionalProperties:false});
});

test('a Claude message with the same payload decodes to the same facts as the Terra envelope',async()=>{
 const f=await observableFixture();
 const claude=decodeClaudeGameObservation(message(JSON.stringify(f.wire)),f.request,f.definition);
 assert.deepEqual(claude.raw,f.decoded.raw);
 assert.throws(()=>decodeClaudeGameObservation(message('',  'refusal'),f.request,f.definition),/거절/);
 assert.throws(()=>decodeClaudeGameObservation(message('{"items":[',  'max_tokens'),f.request,f.definition),/완료되지/);
});

test('the reader streams through the SDK with no retry, pins the model and never substitutes another',async()=>{
 const f=await observableFixture();const seen:any[]=[];
 const reader=new ClaudeGameReader({key:async()=>'sk-ant-test-0000000000000000',fetch:(async(url:any,init:any)=>{seen.push({url:String(url),body:JSON.parse(init.body)});return new Response(sse(JSON.stringify(f.wire)),{status:200,headers:{'content-type':'text/event-stream'}});}) as typeof fetch});
 const out=await reader.read(f.request,f.definition,png,'image/png');
 assert.equal(seen.length,1);assert.ok(seen[0].url.endsWith('/v1/messages'));assert.equal(seen[0].body.stream,true);assert.equal(seen[0].body.model,'claude-sonnet-5-5');
 assert.deepEqual(out.raw,f.decoded.raw);
 const other=new ClaudeGameReader({key:async()=>'sk-ant-test-0000000000000000',fetch:(async()=>new Response(sse(JSON.stringify(f.wire),'end_turn','claude-sonnet-5'),{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch});
 await assert.rejects(other.read(f.request,f.definition,png,'image/png'),/고정한 Claude 모델/);
 let calls=0;const failing=new ClaudeGameReader({key:async()=>'sk-ant-test-0000000000000000',fetch:(async()=>{calls++;return new Response('{"type":"error","error":{"type":"overloaded_error","message":"x"}}',{status:529,headers:{'content-type':'application/json'}});}) as typeof fetch});
 await assert.rejects(failing.read(f.request,f.definition,png,'image/png'),/Claude 판독 요청이 실패/);assert.equal(calls,1);
});

test('Claude is a pinned hosted reader kind and the key file format is strict',()=>{
 assert.ok(isHostedReader({kind:'claude-game-observation-v1'}));
 assert.equal(hostedReaderFor('claude-game-observation-v1').identity.model,'claude-sonnet-5-5');
 assert.equal(extractAnthropicKey('ANTHROPIC_API_KEY=sk-ant-abcdefghijklmnop1234'),'sk-ant-abcdefghijklmnop1234');
 assert.throws(()=>extractAnthropicKey('sk-openai-key-0000000000000000'),/형식/);
});

test('Claude may carry the board state template like Terra high, since it sends the same compact contract',async()=>{
 const {catalogPacks}=await import('../gamepacks/catalog');const {effectiveRecognitionPack}=await import('../shared/recognition');const {photoDefinition}=await import('../server/photoDefinitions');
 const {publicSceneTarget}=await import('../shared/restoration');const {prepareHostedObservation}=await import('../server/hostedObservation');
 const pack=effectiveRecognitionPack(catalogPacks.find(p=>p.id==='kingdomino')!),definition=photoDefinition(pack),target=publicSceneTarget(pack)!,e:any={id:'claude-photo',scope:'public',kind:'photo',captureEpoch:'claude-epoch',capturedAt:'now',url:'/mock',label:''};
 const reader=new ClaudeGameReader({key:async()=>'sk-ant-test-0000000000000000'});
 const plan=await prepareHostedObservation({pack,selection:{kind:'claude-game-observation-v1',definitionSHA:definition.definitionSHA,areaId:target.mode==='public-scene'?target.areaIds[0]:'',readingTarget:target,stateTemplate:true},taskId:'claude-task',captureEpoch:e.captureEpoch,evidence:[e],reader:reader as any,readImage:async()=>({data:png,mimeType:'image/png'})});
 assert.ok(plan.request.stateTemplate);
 const body=buildClaudeGameBody(plan.request,definition,png,'image/png');assert.ok(JSON.stringify(body.output_config.format.schema).includes('stateTemplate'));
});

test('a nullable enum becomes anyOf: structured outputs reject enum values under a type list (HTTP 400, round 19)',()=>{
 assert.deepEqual(anthropicSchema({type:['string','null'],enum:['window','draft',null]}),{anyOf:[{type:'string',enum:['window','draft']},{type:'null'}]});
 // Without an enum, or without null, the node is unchanged.
 assert.deepEqual(anthropicSchema({type:['integer','null']}),{type:['integer','null']});
 assert.deepEqual(anthropicSchema({type:'string',enum:['f','b']}),{type:'string',enum:['f','b']});
 // Nested under properties and items, and a property that is itself called "enum" or "type" stays a property.
 assert.deepEqual(anthropicSchema({type:'object',properties:{enum:{type:['integer','null'],enum:[1,null]},type:{type:'string'}}}),{type:'object',properties:{enum:{anyOf:[{type:'integer',enum:[1]},{type:'null'}]},type:{type:'string'}}});
});

// 사용자 결정 2026-12-03: 상자 전용 읽기는 사진마다 두 번 읽어 합친다.
async function boxFixture(){
 const sharp=(await import('sharp')).default,{catalogPacks,withRestoration}=await import('../gamepacks/catalog'),{effectiveRecognitionPack}=await import('../shared/recognition'),{photoDefinition}=await import('../server/photoDefinitions');
 const {publicSceneTarget}=await import('../shared/restoration'),{prepareHostedObservation}=await import('../server/hostedObservation'),{compactTerraKinds,LEAN_TERRA_PROFILE}=await import('../server/ai/terraCompact');
 const photo=await sharp({create:{width:1000,height:1000,channels:3,background:'#fff'}}).png().toBuffer(),pack=effectiveRecognitionPack(withRestoration(catalogPacks.find(p=>p.id==='sagrada')!)),definition=photoDefinition(pack),target:any=publicSceneTarget(pack);
 const e:any={id:'p',scope:'public',kind:'photo',captureEpoch:'c',capturedAt:'now',url:'/mock',label:''},key=async()=>'sk-ant-test-0000000000000000';
 const plan=await prepareHostedObservation({pack,selection:{kind:'claude-game-observation-v1',definitionSHA:definition.definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'},taskId:'t',captureEpoch:'c',evidence:[e],reader:new ClaudeGameReader({key}) as any,readImage:async()=>({data:photo,mimeType:'image/png'})});
 const k=compactTerraKinds(plan.request,definition,LEAN_TERRA_PROFILE).find(k=>k.id==='dice')!,kinds=compactTerraKinds(plan.request,definition,LEAN_TERRA_PROFILE),item=(x:number)=>({k:k.k,b:[x,100,x+100,200],f:'f',q:1,u:'s',a:[],x:k.properties.map(p=>p.p),ar:null});
 // 20회차: 답 양식은 판독기 정보(listWire)를 따른다. 종류별 양식이면 종류마다 칸이 있고 줄에 k·u가 없다.
 const wire=(xs:number[],identity:typeof CLAUDE_IDENTITY)=>identity.listWire?{v:4,kinds:Object.fromEntries(kinds.map(kind=>['k'+kind.k,kind.k===k.k?xs.map(x=>({q:1,b:[x,100,x+100,200],f:'f',a:[],x:k.properties.map(p=>p.p),ar:'?'})):[]]))}:{v:3,items:xs.map(item)};
 const answers=(list:(number[]|number)[],identity:typeof CLAUDE_IDENTITY)=>{let n=0;return {calls:()=>n,fetch:(async()=>{const a=list[Math.min(n++,list.length-1)];return typeof a==='number'?new Response('{"type":"error","error":{"type":"overloaded_error","message":"x"}}',{status:a,headers:{'content-type':'application/json'}}):new Response(sse(JSON.stringify(wire(a,identity))),{status:200,headers:{'content-type':'text/event-stream'}});}) as typeof fetch};};
 const read=async(list:(number[]|number)[],identity=CLAUDE_IDENTITY)=>{const a=answers(list,identity),out=await new ClaudeGameReader({key,fetch:a.fetch,identity}).read(plan.request,plan.definition,photo,'image/png');return {out,calls:a.calls()};};
 return {read,plan};
}
// 두 번 읽기는 19회차 판독기(reads:2)로 고정된 세션의 동작이다. 기본 판독기는 21회차 뒤 한 번 읽는다.
test('a boxes reading asks twice and merges: seen by both stays once, seen by one is kept',async()=>{
 const f=await boxFixture(),{out,calls}=await f.read([[0,300],[302,600]],CLAUDE_IDENTITY_ROUND19);
 assert.equal(calls,2);assert.deepEqual(out.raw.observations.map(o=>Math.round(o.bbox!.x*1000)).sort((a,b)=>a-b),[0,300,600]);
 assert.equal(new Set(out.raw.observations.map(o=>o.ref)).size,3);assert.equal(out.raw.completion,'complete');
 assert.equal((out.hostedWire!.providerResponse as any).messages.length,2,'both original answers are kept');
});
test('when one of the two readings fails the other is used, without a retry; when both fail the read fails',async()=>{
 const f=await boxFixture(),{out,calls}=await f.read([529,[0,300]],CLAUDE_IDENTITY_ROUND19);
 assert.equal(calls,2);assert.equal(out.raw.observations.length,2);assert.equal((out.timings as any).readsCompleted,1);
 await assert.rejects(f.read([529,529],CLAUDE_IDENTITY_ROUND19),/Claude 판독 요청이 실패/);
});
test('an identity pinned before this decision still reads once',async()=>{
 const f=await boxFixture(),{reads,...old}=CLAUDE_IDENTITY_ROUND19;assert.equal(reads,2);
 assert.equal((await f.read([[0,300],[600]],old as typeof CLAUDE_IDENTITY)).calls,1);
});
// 21회차 뒤 사용자 결정: 기본 판독기는 낱개 우선 v2를 effort xhigh로 한 번 읽는다. 19회차 판독기로 고정된 세션은 예전처럼 두 번 읽어 합친다.
test('the default reader reads the round 22 spread-cards singles form once at effort xhigh; a reader pinned to the round 19 reader still reads twice and merges',async()=>{
 const f=await boxFixture();assert.equal(CLAUDE_IDENTITY.listWire,'by-kind-single-v3');assert.equal(CLAUDE_IDENTITY.effort,'xhigh');assert.equal(CLAUDE_IDENTITY.reads,undefined);assert.equal(CLAUDE_IDENTITY.valueWire,'plain-text-v1');assert.equal(CLAUDE_IDENTITY_ROUND19.valueWire,undefined);
 const once=await f.read([[0,300],[302,600]]);assert.equal(once.calls,1);assert.deepEqual(once.out.raw.observations.map(o=>Math.round(o.bbox!.x*1000)).sort((a,b)=>a-b),[0,300]);
 assert.equal((await f.read([[0,300],[302,600]],CLAUDE_IDENTITY_ROUND19)).calls,2);
 const {out,calls}=await f.read([[0,300],[302,600]],{...CLAUDE_IDENTITY_ROUND19,listWire:'by-kind-v2'});
 assert.equal(calls,2);assert.deepEqual(out.raw.observations.map(o=>Math.round(o.bbox!.x*1000)).sort((a,b)=>a-b),[0,300,600]);
});
test('a reading with board areas is not doubled',async()=>{
 const f=await observableFixture();let calls=0;
 await new ClaudeGameReader({key:async()=>'sk-ant-test-0000000000000000',fetch:(async()=>{calls++;return new Response(sse(JSON.stringify(f.wire)),{status:200,headers:{'content-type':'text/event-stream'}});}) as typeof fetch}).read(f.request,f.definition,png,'image/png');
 assert.equal(calls,1);
});
