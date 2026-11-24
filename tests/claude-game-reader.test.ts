import test from 'node:test';
import assert from 'node:assert/strict';
import {observableFixture} from './observable-address.test';
import {buildTerraGameBody,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {ClaudeGameReader,CLAUDE_IDENTITY,buildClaudeGameBody,anthropicSchema,decodeClaudeGameObservation,extractAnthropicKey} from '../server/ai/claudeGameReader';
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
 assert.equal(body.model,'claude-sonnet-5-5');assert.equal(body.output_config.effort,'high');assert.deepEqual(body.thinking,{type:'adaptive'});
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
