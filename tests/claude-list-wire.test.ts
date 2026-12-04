// 20회차: 상자 전용 읽기의 답 양식을 "종류별 칸 필수 + 줄마다 개수"로 바꾼다(docs/goal-twentieth/PREREG.md).
// 양식은 판독기 정보 listWire에 고정된다. 예전에 저장된 답(listWire 없음)은 예전 방식 그대로 해석된다.
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {ClaudeGameReader,CLAUDE_IDENTITY,buildClaudeGameBody,decodeClaudeGameObservation,decodeMergedClaudeReads} from '../server/ai/claudeGameReader';
import {pixelBoxPrompt} from '../server/ai/claudePixelBoxes';
import {byKindSchema,flattenByKind,byKindPrefix,usesListWire,MAX_ROW_COUNT} from '../server/ai/claudeListWire';
import {buildTerraGameBody,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';

const key=async()=>'sk-ant-test-0000000000000000';
const {listWire:_pinned,...OLD}=CLAUDE_IDENTITY as typeof CLAUDE_IDENTITY&{listWire?:string};
const OLD_IDENTITY=OLD as typeof CLAUDE_IDENTITY;
const message=(text:string,stop='end_turn')=>({id:'msg_test',type:'message',role:'assistant',model:CLAUDE_IDENTITY.model,content:[{type:'text',text}],stop_reason:stop,stop_sequence:null,usage:{input_tokens:1,output_tokens:1}});
const sse=(text:string)=>{
 const ev=(type:string,data:unknown)=>`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
 return ev('message_start',{type:'message_start',message:{...message('',null as any),content:[],stop_reason:null}})+ev('content_block_start',{type:'content_block_start',index:0,content_block:{type:'text',text:''}})
  +ev('content_block_delta',{type:'content_block_delta',index:0,delta:{type:'text_delta',text}})+ev('content_block_stop',{type:'content_block_stop',index:0})
  +ev('message_delta',{type:'message_delta',delta:{stop_reason:'end_turn',stop_sequence:null},usage:{output_tokens:1}})+ev('message_stop',{type:'message_stop'});
};
async function fixture(gameId='sagrada'){
 const {catalogPacks,withRestoration}=await import('../gamepacks/catalog'),{effectiveRecognitionPack}=await import('../shared/recognition'),{photoDefinition}=await import('../server/photoDefinitions');
 const {publicSceneTarget}=await import('../shared/restoration'),{prepareHostedObservation}=await import('../server/hostedObservation'),{compactTerraKinds,LEAN_TERRA_PROFILE}=await import('../server/ai/terraCompact');
 const photo=await sharp({create:{width:1000,height:1000,channels:3,background:'#fff'}}).png().toBuffer(),pack=effectiveRecognitionPack(withRestoration(catalogPacks.find(p=>p.id===gameId)!)),definition=photoDefinition(pack),target:any=publicSceneTarget(pack);
 const e:any={id:'p',scope:'public',kind:'photo',captureEpoch:'c',capturedAt:'now',url:'/mock',label:''};
 const plan=await prepareHostedObservation({pack,selection:{kind:'claude-game-observation-v1',definitionSHA:definition.definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'},taskId:'t',captureEpoch:'c',evidence:[e],reader:new ClaudeGameReader({key}) as any,readImage:async()=>({data:photo,mimeType:'image/png'})});
 const kinds=compactTerraKinds(plan.request,definition,LEAN_TERRA_PROFILE),code=(id:string)=>kinds.find(k=>k.id===id)!.k,all=(id:string)=>kinds.find(k=>k.id===id)!.properties.map(p=>p.p);
 /** 새 양식의 한 줄: 개수 q, 픽셀 상자 [x1,y1,x2,y2]. */
 const row=(id:string,x:number,q=1,extra:Record<string,unknown>={})=>({q,b:[x,100,x+100,200],f:'f',a:[],x:all(id),ar:'?',...extra});
 const answer=(byKind:Record<string,unknown[]>)=>({v:4,kinds:Object.fromEntries(kinds.map(k=>['k'+k.k,byKind[k.id]??[]]))});
 const body=(identity=CLAUDE_IDENTITY)=>buildClaudeGameBody(plan.request,definition,photo,'image/png',identity,{width:1000,height:1000});
 const decode=(payload:unknown,identity=CLAUDE_IDENTITY)=>decodeClaudeGameObservation(message(JSON.stringify(payload)),plan.request,definition,[],identity,{width:1000,height:1000});
 return {plan,definition,photo,kinds,code,all,row,answer,body,decode};
}
const text=(body:any):string=>body.messages[0].content[1].text;

test('the reader identity pins the list form, and only a boxes reading with pixel boxes uses it',async()=>{
 const f=await fixture();
 assert.equal((CLAUDE_IDENTITY as any).listWire,'by-kind-v1');
 assert.ok(usesListWire(f.plan.request,CLAUDE_IDENTITY));
 assert.ok(!usesListWire(f.plan.request,OLD_IDENTITY));
 assert.ok(!usesListWire({...f.plan.request,readMode:undefined},CLAUDE_IDENTITY));
 assert.ok(!usesListWire(f.plan.request,{...CLAUDE_IDENTITY,boxWire:undefined}));
});

test('the answer form has one required list per kind, in kind-code order, and no flat item list',async()=>{
 const f=await fixture(),schema:any=f.body().output_config.format.schema;
 assert.deepEqual(schema.required,['v','kinds']);assert.deepEqual(schema.properties.v.enum,[4]);assert.equal(schema.properties.items,undefined);
 const keys=f.kinds.map(k=>'k'+k.k);
 assert.deepEqual(Object.keys(schema.properties.kinds.properties),keys);assert.deepEqual(schema.properties.kinds.required,keys);
 assert.equal(schema.properties.kinds.additionalProperties,false);
 for(const k of keys)assert.equal(schema.properties.kinds.properties[k].type,'array');
});

test('a row cannot be a group without a count: q is a required whole number from 1, and there is no unit or kind field',async()=>{
 const f=await fixture(),schema:any=f.body().output_config.format.schema;
 for(const list of Object.values<any>(schema.properties.kinds.properties)){
  const row=list.items;
  assert.equal(row.properties.k,undefined);assert.equal(row.properties.u,undefined);
  assert.equal(row.properties.q.type,'integer');assert.deepEqual(row.properties.q.enum,Array.from({length:MAX_ROW_COUNT},(_,i)=>i+1));
  assert.deepEqual(row.required,Object.keys(row.properties));assert.equal(row.required[0],'q');assert.equal(row.additionalProperties,false);
 }
});

test('the form stays inside the documented structured-output limits: no optional key and no either-or type anywhere',async()=>{
 for(const game of ['sagrada','twilight-imperium-4','agricola','catan-base']){
  const f=await fixture(game),json=JSON.stringify(f.body().output_config.format.schema);
  assert.ok(!json.includes('"anyOf"'),game+' anyOf');assert.ok(!json.includes('"null"'),game+' null type');assert.ok(!/"type":\[/.test(json),game+' type list');
  const walk=(s:any)=>{if(!s||typeof s!=='object')return;if(s.type==='object'){assert.deepEqual(s.required,Object.keys(s.properties),game);assert.equal(s.additionalProperties,false);}for(const v of Object.values(s))walk(v);};
  walk(f.body().output_config.format.schema);
 }
});

test('the request explains the new form with general rules only',async()=>{
 const f=await fixture(),p=text(f.body());
 assert.match(p,/\{"v":4,"kinds":\{"k0":\[/);assert.ok(!p.includes('"items":['));
 assert.match(p,/Every key is required/);assert.match(p,/empty list/);
 assert.match(p,/touch or overlap/);assert.match(p,/exact visible count/);
 assert.match(p,/b:\[\] when uncertain/);assert.ok(!p.includes('b:null'));
 assert.ok(!p.includes('u is s=single'));assert.ok(!p.includes('may be null'));assert.ok(!p.includes('null when uncountable'));assert.ok(!p.includes('A group can have'));
 assert.ok(!p.includes('After the last kind, check once more'),'a closed list cannot be reopened, so the old closing check is gone');
 assert.match(p,/1000x1000 photograph/);
 const {catalogPacks}=await import('../gamepacks/catalog');
 const added=p.split('\n').filter(line=>!text(f.body(OLD_IDENTITY)).includes(line)).join('\n');
 for(const pack of catalogPacks as any[])if(pack.id!=='sagrada')assert.ok(!added.includes(pack.id),'new wording names no game: '+pack.id);
});

test('the tile grouping declared in the game file still applies, written with a count',async()=>{
 const plain=text((await fixture()).body());assert.ok(!plain.includes('Only for kinds'));
 const f=await fixture('twilight-imperium-4'),p=text(f.body());
 const grouped=['units','cards'].map(f.code);
 assert.ok(p.includes(`Only for kinds k=${JSON.stringify(grouped)}`),p.slice(-900));
 assert.ok(p.includes(`on the same tile (an object of kind k=${f.code('systems')})`));
 assert.match(p,/ONE row with q=the visible count/);
});

test('an answer by kind is read back as the flat rows the rest of the app already uses',async()=>{
 const f=await fixture(),out=f.decode(f.answer({dice:[f.row('dice',0),f.row('dice',300,3)],windows:[f.row('windows',600)]}));
 const seen=out.raw.observations.map(o=>[o.componentId,Math.round(o.bbox!.x*1000),o.quantity]);
 assert.deepEqual(seen,[['dice',0,1],['dice',300,3],['windows',600,1]].sort((a,b)=>f.code(a[0] as string)-f.code(b[0] as string)));
 const units=out.hostedWire.physicalUnits!,byX=(x:number)=>units[out.raw.observations.find(o=>Math.round(o.bbox!.x*1000)===x)!.ref];
 assert.equal(byX(0),'single');assert.equal(byX(300),'group');
 assert.deepEqual(out.hostedWire.deferred.filter(d=>d.property==='listWire'),[]);
});

test('a row keeps only its own key as its kind, an empty box means no box, and "?" means no area',()=>{
 const kinds=[{k:0},{k:1}] as any;
 const {payload,violations}=flattenByKind({v:4,kinds:{k0:[{q:1,b:[],f:'u',a:[],x:[],ar:'?',k:1}],k1:[{q:2,b:[1,2,3,4],f:'f',a:[],x:[],ar:'table'}]}},kinds) as any;
 assert.deepEqual(payload,{v:3,items:[{k:0,b:null,f:'u',q:1,u:'s',a:[],x:[],ar:null},{k:1,b:[1,2,3,4],f:'f',q:2,u:'g',a:[],x:[],ar:'table'}]});
 assert.deepEqual(violations,[]);
});

test('what the form forbids is counted when reading back and stays on the receipt',async()=>{
 const f=await fixture(),bad=f.answer({dice:[f.row('dice',0,0),f.row('dice',300,null as any),f.row('dice',600,1.5),f.row('dice',800,2)]}) as any;
 delete bad.kinds['k'+f.code('windows')];bad.kinds.k99=[];
 const out=f.decode(bad),noted=out.hostedWire.deferred.filter(d=>d.property==='listWire').map(d=>d.reason).sort();
 assert.deepEqual(noted,['kind-list-missing','kind-list-unknown','row-count-missing','row-count-missing','row-count-missing']);
 // 줄은 버리지 않는다: 개수를 모르는 줄로 남는다.
 assert.equal(out.raw.observations.length,4);
 assert.deepEqual(out.raw.observations.map(o=>o.quantity),[null,null,null,2]);
 assert.deepEqual(Object.values(out.hostedWire.physicalUnits!),['unknown','unknown','unknown','group']);
});

test('an answer saved before this form, with no list form on its reader, is read exactly as before',async()=>{
 const f=await fixture(),old=f.body(OLD_IDENTITY);
 const terra=buildTerraGameBody(f.plan.request,f.definition,f.photo,'image/png',CLAUDE_IDENTITY.adapterVersion,{},TERRA_HIGH_IDENTITY) as any;
 assert.equal(text(old),pixelBoxPrompt(terra.input[0].content.find((c:any)=>c.type==='input_text').text,f.plan.request,{width:1000,height:1000}));
 const oldSchema:any=old.output_config.format.schema;assert.deepEqual(oldSchema.required,['v','items']);assert.deepEqual(oldSchema.properties.v.enum,[3]);
 const item=(x:number,q:number|null,u:string)=>({k:f.code('dice'),b:[x,100,x+100,200],f:'f',q,u,a:[],x:f.all('dice'),ar:null});
 const out=f.decode({v:3,items:[item(0,1,'s'),item(300,null,'g')]},OLD_IDENTITY);
 assert.deepEqual(out.raw.observations.map(o=>[o.componentId,Math.round(o.bbox!.x*1000),o.quantity]),[['dice',0,1],['dice',300,null]]);
 assert.deepEqual(Object.values(out.hostedWire.physicalUnits!),['single','group']);
 // 양식이 섞이지 않는다: 예전 정보로 새 답을, 새 정보로 예전 답을 읽으면 실패한다.
 assert.throws(()=>f.decode(f.answer({dice:[f.row('dice',0)]}),OLD_IDENTITY));
 assert.throws(()=>f.decode({v:3,items:[item(0,1,'s')]}));
});

test('two answers by kind are merged by the same merge the app already uses',async()=>{
 const f=await fixture(),size={width:1000,height:1000};
 const one=message(JSON.stringify(f.answer({dice:[f.row('dice',0),f.row('dice',300)]}))),two=message(JSON.stringify(f.answer({dice:[f.row('dice',302),f.row('dice',600,2)],windows:[f.row('windows',800)]})));
 const out=decodeMergedClaudeReads([one,two],f.plan.request,f.definition,[],CLAUDE_IDENTITY,size);
 assert.deepEqual(out.raw.observations.map(o=>[o.componentId,Math.round(o.bbox!.x*1000),o.quantity]),[['dice',0,1],['dice',300,1],['dice',600,2],['windows',800,1]]);
 let n=0;const answers=[one,two].map(m=>(m.content[0] as any).text);
 const read=await new ClaudeGameReader({key,fetch:(async()=>new Response(sse(answers[Math.min(n++,1)]),{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch}).read(f.plan.request,f.plan.definition,f.photo,'image/png');
 assert.equal(n,2);assert.equal(read.raw.observations.length,4);
});

test('an answer cut off at the output limit keeps its complete rows',async()=>{
 const f=await fixture(),full=JSON.stringify(f.answer({dice:[f.row('dice',0),f.row('dice',300,2),f.row('dice',600)]}));
 const cut=full.slice(0,full.indexOf('"b":[600')+4);
 const kept:any=byKindPrefix(cut);assert.equal(kept.v,4);assert.equal(Object.values<any[]>(kept.kinds).flat().length,2);
 assert.equal(byKindPrefix('{"v":4,"kin'),null);
 const out=decodeClaudeGameObservation(message(cut,'max_tokens'),f.plan.request,f.definition,[],CLAUDE_IDENTITY,{width:1000,height:1000});
 assert.equal(out.raw.observations.length,2);assert.ok(out.hostedWire.deferred.some(d=>d.reason==='provider-output-truncated'));
 assert.ok(!out.hostedWire.deferred.some(d=>d.reason==='kind-list-missing'),'lists the cut answer never reached are not counted as skipped');
});

test('the per-kind form is built from the same row the flat form uses',()=>{
 const flat={type:'object',properties:{v:{type:'integer',enum:[3]},items:{type:'array',maxItems:512,items:{type:'object',properties:{k:{type:'integer',enum:[0,1]},b:{type:['array','null'],items:{type:'number'},minItems:4,maxItems:4},f:{type:'string',enum:['f','b','u']},q:{type:['integer','null'],minimum:0},u:{type:'string',enum:['s','g','u']},a:{type:'array',items:{type:'integer'}},x:{type:'array',items:{type:'integer'}},ar:{type:['string','null'],enum:['table',null]}},required:['k','b','f','q','u','a','x','ar'],additionalProperties:false}}},required:['v','items'],additionalProperties:false};
 const out:any=byKindSchema(flat,[{k:0},{k:1}] as any);
 assert.deepEqual(Object.keys(out.properties.kinds.properties.k1.items.properties),['q','b','f','a','x','ar']);
 assert.deepEqual(out.properties.kinds.properties.k0.items.properties.b,{type:'array',items:{type:'number'}});
 assert.deepEqual(out.properties.kinds.properties.k0.items.properties.ar,{type:'string',enum:['table','?']});
 assert.equal((flat.properties as any).kinds,undefined,'the source form is not changed in place');
});
