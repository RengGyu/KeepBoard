// 20회차: 상자 전용 읽기의 답 양식을 "종류별 칸 필수 + 줄마다 개수"로 바꾼다(docs/goal-twentieth/PREREG.md).
// 양식은 판독기 정보 listWire에 고정된다. 예전에 저장된 답(listWire 없음)은 예전 방식 그대로 해석된다.
// 보정 1: 줄 모양은 $defs에 한 번만, q는 값 목록 없는 정수(by-kind-v2). 세는 칸이 있는 변형(by-kind-count-v1). by-kind-v1은 거절된 양식이라 읽기만 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {ClaudeGameReader,CLAUDE_IDENTITY,CLAUDE_IDENTITY_ROUND19,buildClaudeGameBody,decodeClaudeGameObservation,decodeMergedClaudeReads} from '../server/ai/claudeGameReader';
import {pixelBoxPrompt} from '../server/ai/claudePixelBoxes';
import {byKindSchema,flattenByKind,byKindPrefix,usesListWire} from '../server/ai/claudeListWire';
import {buildTerraGameBody,TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';

const key=async()=>'sk-ant-test-0000000000000000';
type Identity=typeof CLAUDE_IDENTITY;
const {listWire:_default,...FLAT}=CLAUDE_IDENTITY_ROUND19 as Identity&{listWire?:string};
/** 19회차 양식(평평한 줄 목록), 새 양식(줄만), 새 양식(적고·세고·줄), 거절된 첫 양식. */
const SINGLES={...(FLAT as Identity),listWire:'by-kind-single-v1',effort:'xhigh',reads:undefined} as Identity;
const OLD_IDENTITY=FLAT as Identity,ROWS:Identity={...OLD_IDENTITY,listWire:'by-kind-v2'},COUNTED:Identity={...OLD_IDENTITY,listWire:'by-kind-count-v1'},RETIRED:Identity={...OLD_IDENTITY,listWire:'by-kind-v1'};
const message=(text:string,stop='end_turn')=>({id:'msg_test',type:'message',role:'assistant',model:CLAUDE_IDENTITY.model,content:[{type:'text',text}],stop_reason:stop,stop_sequence:null,usage:{input_tokens:1,output_tokens:1}});
const sse=(text:string)=>{
 const ev=(type:string,data:unknown)=>`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
 return ev('message_start',{type:'message_start',message:{...message('',null as any),content:[],stop_reason:null}})+ev('content_block_start',{type:'content_block_start',index:0,content_block:{type:'text',text:''}})
  +ev('content_block_delta',{type:'content_block_delta',index:0,delta:{type:'text_delta',text}})+ev('content_block_stop',{type:'content_block_stop',index:0})
  +ev('message_delta',{type:'message_delta',delta:{stop_reason:'end_turn',stop_sequence:null},usage:{output_tokens:1}})+ev('message_stop',{type:'message_stop'});
};
async function fixture(gameId='sagrada',packVersion?:string){
 const {catalogPacks,withRestoration,legacyPack}=await import('../gamepacks/catalog'),{effectiveRecognitionPack}=await import('../shared/recognition'),{photoDefinition}=await import('../server/photoDefinitions');
 const {publicSceneTarget}=await import('../shared/restoration'),{prepareHostedObservation}=await import('../server/hostedObservation'),{compactTerraKinds,LEAN_TERRA_PROFILE}=await import('../server/ai/terraCompact');
 const photo=await sharp({create:{width:1000,height:1000,channels:3,background:'#fff'}}).png().toBuffer(),pack=effectiveRecognitionPack(packVersion?legacyPack(gameId,packVersion)!:withRestoration(catalogPacks.find(p=>p.id===gameId)!)),definition=photoDefinition(pack),target:any=publicSceneTarget(pack);
 const e:any={id:'p',scope:'public',kind:'photo',captureEpoch:'c',capturedAt:'now',url:'/mock',label:''};
 const plan=await prepareHostedObservation({pack,selection:{kind:'claude-game-observation-v1',definitionSHA:definition.definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'},taskId:'t',captureEpoch:'c',evidence:[e],reader:new ClaudeGameReader({key}) as any,readImage:async()=>({data:photo,mimeType:'image/png'})});
 const kinds=compactTerraKinds(plan.request,definition,LEAN_TERRA_PROFILE),code=(id:string)=>kinds.find(k=>k.id===id)!.k,all=(id:string)=>kinds.find(k=>k.id===id)!.properties.map(p=>p.p);
 /** 새 양식의 한 줄: 개수 q, 픽셀 상자 [x1,y1,x2,y2]. */
 const row=(id:string,x:number,q=1,extra:Record<string,unknown>={})=>({q,b:[x,100,x+100,200],f:'f',a:[],x:all(id),ar:'?',...extra});
 const answer=(byKind:Record<string,unknown[]>)=>({v:4,kinds:Object.fromEntries(kinds.map(k=>['k'+k.k,byKind[k.id]??[]]))});
 /** 세는 칸이 있는 변형의 답. totals로 n을 일부러 틀리게 줄 수 있다. */
 const counted=(byKind:Record<string,any[]>,totals:Record<string,number>={})=>({v:4,kinds:Object.fromEntries(kinds.map(k=>{const rows=byKind[k.id]??[];return ['k'+k.k,{note:rows.length?'seen':'',n:totals[k.id]??rows.reduce((n,r)=>n+r.q,0),rows}];}))});
 const body=(identity:Identity=ROWS)=>buildClaudeGameBody(plan.request,definition,photo,'image/png',identity,{width:1000,height:1000});
 const decode=(payload:unknown,identity:Identity=ROWS)=>decodeClaudeGameObservation(message(JSON.stringify(payload)),plan.request,definition,[],identity,{width:1000,height:1000});
 return {plan,definition,photo,kinds,code,all,row,answer,counted,body,decode};
}
const text=(body:any):string=>body.messages[0].content[1].text;
const listNotes=(out:any)=>out.hostedWire.deferred.filter((d:any)=>d.property==='listWire').map((d:any)=>d.reason).sort();

test('the reader identity pins the list form, and only a boxes reading with pixel boxes uses it',async()=>{
 const f=await fixture();
 for(const identity of [ROWS,COUNTED,RETIRED,SINGLES])assert.ok(usesListWire(f.plan.request,identity));
 assert.ok(!usesListWire(f.plan.request,OLD_IDENTITY));
 assert.ok(!usesListWire({...f.plan.request,readMode:undefined},ROWS));
 assert.ok(!usesListWire(f.plan.request,{...ROWS,boxWire:undefined}));
});

test('the answer form has one required list per kind, in kind-code order, and no flat item list',async()=>{
 const f=await fixture(),schema:any=f.body().output_config.format.schema;
 assert.deepEqual(schema.required,['v','kinds']);assert.deepEqual(schema.properties.v.enum,[4]);assert.equal(schema.properties.items,undefined);
 const keys=f.kinds.map(k=>'k'+k.k);
 assert.deepEqual(Object.keys(schema.properties.kinds.properties),keys);assert.deepEqual(schema.properties.kinds.required,keys);
 assert.equal(schema.properties.kinds.additionalProperties,false);
 for(const k of keys)assert.deepEqual(schema.properties.kinds.properties[k],{type:'array',items:{$ref:'#/$defs/row'}});
});

test('the row is written once and every kind points to it; q is a required whole number with no value list',async()=>{
 const f=await fixture('twilight-imperium-4'),schema:any=f.body().output_config.format.schema;
 assert.deepEqual(Object.keys(schema.$defs),['row']);
 const row=schema.$defs.row;
 assert.equal(row.properties.k,undefined);assert.equal(row.properties.u,undefined);
 assert.deepEqual(row.properties.q,{type:'integer'});
 assert.deepEqual(row.required,Object.keys(row.properties));assert.equal(row.required[0],'q');assert.equal(row.additionalProperties,false);
 // 거절된 첫 양식은 종류 5개에서 4,443자였고, 통과한 종류 4개 양식은 3,587자였다.
 assert.ok(JSON.stringify(schema).length<1500,String(JSON.stringify(schema).length));
 assert.ok(JSON.stringify((f.body(COUNTED).output_config.format.schema)).length<2500);
});

test('the form stays inside the documented structured-output limits: no optional key and no either-or type anywhere',async()=>{
 for(const game of ['sagrada','twilight-imperium-4','agricola','catan-base'])for(const identity of [ROWS,COUNTED,SINGLES]){
  const f=await fixture(game),schema=f.body(identity).output_config.format.schema,json=JSON.stringify(schema);
  assert.ok(!json.includes('"anyOf"'),game+' anyOf');assert.ok(!json.includes('"null"'),game+' null type');assert.ok(!/"type":\[/.test(json),game+' type list');
  const walk=(s:any)=>{if(!s||typeof s!=='object')return;if(s.type==='object'){assert.deepEqual(s.required,Object.keys(s.properties),game);assert.equal(s.additionalProperties,false);}for(const v of Object.values(s))walk(v);};
  walk(schema);
 }
});

test('the request explains the new form with general rules only',async()=>{
 const f=await fixture(),p=text(f.body());
 assert.match(p,/\{"v":4,"kinds":\{"k0":\[/);assert.ok(!p.includes('"items":['));
 assert.match(p,/Every key is required/);assert.match(p,/empty list/);
 assert.match(p,/touch or overlap/);assert.match(p,/exact visible count/);
 assert.match(p,/surrounds exactly one piece/);assert.match(p,/A structure made of several pieces \(pieces joined end to end, a stacked pile, pieces laid out in a line\) is as many objects as it has pieces/);
 assert.match(p,/b:\[\] when uncertain/);assert.ok(!p.includes('b:null'));
 assert.ok(!p.includes('u is s=single'));assert.ok(!p.includes('may be null'));assert.ok(!p.includes('null when uncountable'));assert.ok(!p.includes('A group can have'));assert.ok(!p.includes('at most 99'));
 assert.ok(!p.includes('After the last kind, check once more'),'a closed list cannot be reopened, so the old closing check is gone');
 assert.match(p,/1000x1000 photograph/);
 const {catalogPacks}=await import('../gamepacks/catalog'),flat=text(f.body(OLD_IDENTITY));
 for(const identity of [ROWS,COUNTED,SINGLES]){
  const added=text(f.body(identity)).split('\n').filter(line=>!flat.includes(line)).join('\n');
  for(const pack of catalogPacks as any[])if(pack.id!=='sagrada')assert.ok(!added.includes(pack.id),'new wording names no game: '+pack.id);
 }
});

test('the counting variant asks, kind by kind, for where the pieces are, how many, and then the rows',async()=>{
 const f=await fixture(),body=f.body(COUNTED),schema:any=body.output_config.format.schema,p=text(body);
 for(const k of f.kinds){const kind=schema.properties.kinds.properties['k'+k.k];
  assert.deepEqual(Object.keys(kind.properties),['note','n','rows']);assert.deepEqual(kind.required,['note','n','rows']);
  assert.deepEqual(kind.properties.note,{type:'string'});assert.deepEqual(kind.properties.n,{type:'integer'});assert.deepEqual(kind.properties.rows,{type:'array',items:{$ref:'#/$defs/row'}});}
 assert.match(p,/\{"v":4,"kinds":\{"k0":\{"note":"\.\.\.","n":0,"rows":\[/);
 assert.match(p,/before writing any row/);assert.match(p,/counting them one by one/);assert.match(p,/add up to n/);assert.match(p,/note "", n 0 and rows \[\]/);
 assert.ok(!text(f.body()).includes('"note"'),'the plain variant has no counting step');
});

test('the tile grouping declared in the game file still applies, written with a count',async()=>{
 const plain=text((await fixture()).body());assert.ok(!plain.includes('Only for kinds'));
 const f=await fixture('twilight-imperium-4'),grouped=['units','cards'].map(f.code);
 for(const identity of [ROWS,COUNTED]){const p=text(f.body(identity));
  assert.ok(p.includes(`Only for kinds k=${JSON.stringify(grouped)}`),p.slice(-900));
  assert.ok(p.includes(`on the same tile (an object of kind k=${f.code('systems')})`));
  assert.match(p,/ONE row with q=the visible count/);}
});

test('an answer by kind is read back as the flat rows the rest of the app already uses',async()=>{
 const f=await fixture(),expected=[['dice',0,1],['dice',300,3],['windows',600,1]].sort((a,b)=>f.code(a[0] as string)-f.code(b[0] as string));
 const rows={dice:[f.row('dice',0),f.row('dice',300,3)],windows:[f.row('windows',600)]};
 for(const out of [f.decode(f.answer(rows)),f.decode(f.counted(rows),COUNTED)]){
  assert.deepEqual(out.raw.observations.map(o=>[o.componentId,Math.round(o.bbox!.x*1000),o.quantity]),expected);
  const units=out.hostedWire.physicalUnits!,byX=(x:number)=>units[out.raw.observations.find(o=>Math.round(o.bbox!.x*1000)===x)!.ref];
  assert.equal(byX(0),'single');assert.equal(byX(300),'group');
  assert.deepEqual(listNotes(out),[]);
 }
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
 const out=f.decode(bad);
 assert.deepEqual(listNotes(out),['kind-list-missing','kind-list-unknown','row-count-missing','row-count-missing','row-count-missing']);
 // 줄은 버리지 않는다: 개수를 모르는 줄로 남는다.
 assert.equal(out.raw.observations.length,4);
 assert.deepEqual(out.raw.observations.map(o=>o.quantity),[null,null,null,2]);
 assert.deepEqual(Object.values(out.hostedWire.physicalUnits!),['unknown','unknown','unknown','group']);
});

test('in the counting variant a total that differs from the rows is counted on the receipt, and the rows are kept',async()=>{
 const f=await fixture(),rows={dice:[f.row('dice',0),f.row('dice',300,3)],windows:[f.row('windows',600)]};
 const out=f.decode(f.counted(rows,{dice:6}),COUNTED);
 assert.deepEqual(listNotes(out),['kind-count-mismatch']);assert.equal(out.raw.observations.length,3);
 const empty=f.decode(f.counted({},{dice:2}),COUNTED);assert.deepEqual(listNotes(empty),['kind-count-mismatch']);assert.equal(empty.raw.observations.length,0);
 // 칸 모양이 다른 변형의 답은 서로 읽히지 않는다: 줄 목록이 없는 칸으로 센다.
 assert.equal(listNotes(f.decode(f.answer(rows),COUNTED)).filter((r:string)=>r==='kind-list-missing').length,f.kinds.length);
});

test('an answer saved before this form, with no list form on its reader, is read exactly as before',async()=>{
 const f=await fixture(),old=f.body(OLD_IDENTITY);
 const terra=buildTerraGameBody(f.plan.request,f.definition,f.photo,'image/png',CLAUDE_IDENTITY.adapterVersion,{},TERRA_HIGH_IDENTITY) as any;
 assert.equal(text(old),pixelBoxPrompt(terra.input[0].content.find((c:any)=>c.type==='input_text').text,f.plan.request,{width:1000,height:1000}));
 const oldSchema:any=old.output_config.format.schema;assert.deepEqual(oldSchema.required,['v','items']);assert.deepEqual(oldSchema.properties.v.enum,[3]);assert.equal(oldSchema.$defs,undefined);
 const item=(x:number,q:number|null,u:string)=>({k:f.code('dice'),b:[x,100,x+100,200],f:'f',q,u,a:[],x:f.all('dice'),ar:null});
 const out=f.decode({v:3,items:[item(0,1,'s'),item(300,null,'g')]},OLD_IDENTITY);
 assert.deepEqual(out.raw.observations.map(o=>[o.componentId,Math.round(o.bbox!.x*1000),o.quantity]),[['dice',0,1],['dice',300,null]]);
 assert.deepEqual(Object.values(out.hostedWire.physicalUnits!),['single','group']);
 // 양식이 섞이지 않는다: 예전 정보로 새 답을, 새 정보로 예전 답을 읽으면 실패한다.
 assert.throws(()=>f.decode(f.answer({dice:[f.row('dice',0)]}),OLD_IDENTITY));
 assert.throws(()=>f.decode({v:3,items:[item(0,1,'s')]}));
});

test('the first per-kind form was rejected as too large: its saved answers are still read, and its large form is never sent again',async()=>{
 const f=await fixture(),out=f.decode(f.answer({dice:[f.row('dice',0),f.row('dice',300,2)]}),RETIRED);
 assert.deepEqual(out.raw.observations.map(o=>o.quantity),[1,2]);
 // 그 양식으로 고정된 기록을 다시 보내면 답 모양이 같은 작은 양식이 나간다.
 assert.deepEqual(f.body(RETIRED).output_config.format.schema,f.body(ROWS).output_config.format.schema);assert.equal(text(f.body(RETIRED)),text(f.body(ROWS)));
 assert.ok(!JSON.stringify(f.body(RETIRED).output_config.format.schema).includes('99'));
});

test('two answers by kind are merged by the same merge the app already uses',async()=>{
 const f=await fixture(),size={width:1000,height:1000};
 const one=message(JSON.stringify(f.answer({dice:[f.row('dice',0),f.row('dice',300)]}))),two=message(JSON.stringify(f.answer({dice:[f.row('dice',302),f.row('dice',600,2)],windows:[f.row('windows',800)]})));
 const out=decodeMergedClaudeReads([one,two],f.plan.request,f.definition,[],ROWS,size);
 assert.deepEqual(out.raw.observations.map(o=>[o.componentId,Math.round(o.bbox!.x*1000),o.quantity]),[['dice',0,1],['dice',300,1],['dice',600,2],['windows',800,1]]);
 let n=0;const answers=[one,two].map(m=>(m.content[0] as any).text);
 const read=await new ClaudeGameReader({key,identity:ROWS,fetch:(async()=>new Response(sse(answers[Math.min(n++,1)]),{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch}).read(f.plan.request,f.plan.definition,f.photo,'image/png');
 assert.equal(n,2);assert.equal(read.raw.observations.length,4);
});

test('a counted row in one answer and the same pieces as single rows in the other are not counted twice',async()=>{
 const f=await fixture(),size={width:1000,height:1000},wide=(q:number)=>f.row('dice',0,q,{b:[0,100,400,200]});
 const merged=(first:unknown,second:unknown,identity:Identity=ROWS)=>decodeMergedClaudeReads([message(JSON.stringify(first)),message(JSON.stringify(second))],f.plan.request,f.definition,[],identity,size).raw.observations.map(o=>[Math.round(o.bbox!.x*1000),o.quantity]);
 const singles=f.answer({dice:[f.row('dice',0),f.row('dice',150),f.row('dice',300)]});
 // 낱개 셋이 개수 3을 채우면 낱개를 남긴다. 앞 답이 묶음이어도 같다.
 assert.deepEqual(merged(singles,f.answer({dice:[wide(3)]})),[[0,1],[150,1],[300,1]]);
 assert.deepEqual(merged(f.answer({dice:[wide(3)]}),singles),[[0,1],[150,1],[300,1]]);
 // 낱개가 모자라면 묶음을 남긴다.
 assert.deepEqual(merged(f.answer({dice:[f.row('dice',0),f.row('dice',700)]}),f.answer({dice:[wide(3)]})),[[700,1],[0,3]]);
 assert.deepEqual(merged(f.counted({dice:[f.row('dice',0),f.row('dice',700)]}),f.counted({dice:[wide(3)]}),COUNTED),[[700,1],[0,3]]);
});

test('answers in the old flat form merge exactly as before, also when a group has a count',async()=>{
 const f=await fixture(),size={width:1000,height:1000};
 const item=(b:number[],q:number|null,u:string)=>({k:f.code('dice'),b,f:'f',q,u,a:[],x:f.all('dice'),ar:null});
 const one=message(JSON.stringify({v:3,items:[item([0,100,100,200],1,'s'),item([150,100,250,200],1,'s'),item([300,100,400,200],1,'s')]})),two=message(JSON.stringify({v:3,items:[item([0,100,400,200],3,'g')]}));
 const out=decodeMergedClaudeReads([one,two],f.plan.request,f.definition,[],OLD_IDENTITY,size);
 assert.deepEqual(out.raw.observations.map(o=>[Math.round(o.bbox!.x*1000),o.quantity]),[[0,1],[150,1],[300,1],[0,3]]);
});

test('an answer cut off at the output limit keeps its complete rows',async()=>{
 const f=await fixture(),rows={dice:[f.row('dice',0),f.row('dice',300,2),f.row('dice',600)]};
 for(const [full,identity,counted] of [[JSON.stringify(f.answer(rows)),ROWS,false],[JSON.stringify(f.counted(rows)),COUNTED,true]] as const){
  const cut=full.slice(0,full.indexOf('"b":[600')+4);
  const kept:any=byKindPrefix(cut,counted);assert.equal(kept.v,4);assert.equal(Object.values<any>(kept.kinds).flatMap(k=>counted?k.rows:k).length,2);
  const out=decodeClaudeGameObservation(message(cut,'max_tokens'),f.plan.request,f.definition,[],identity,{width:1000,height:1000});
  assert.equal(out.raw.observations.length,2);assert.ok(out.hostedWire.deferred.some(d=>d.reason==='provider-output-truncated'));
  assert.deepEqual(listNotes(out),[],'lists the cut answer never reached, and its unfinished total, are not counted');
 }
 assert.equal(byKindPrefix('{"v":4,"kin'),null);assert.equal(byKindPrefix('{"v":4,"kinds":{"k0":[],"k1":[{"q":1,"b":['),null);
 assert.deepEqual(byKindPrefix('{"v":4,"kinds":{"k0":{"note":"two here","n":2,"rows":[{"q":2,"b":[1,2,3,4]}]},"k1":{"note":"one at the ed',true),{v:4,kinds:{k0:{note:'two here',n:2,rows:[{q:2,b:[1,2,3,4]}]}}});
});

test('the per-kind form is built from the same row the flat form uses',()=>{
 const flat={type:'object',properties:{v:{type:'integer',enum:[3]},items:{type:'array',maxItems:512,items:{type:'object',properties:{k:{type:'integer',enum:[0,1]},b:{type:['array','null'],items:{type:'number'},minItems:4,maxItems:4},f:{type:'string',enum:['f','b','u']},q:{type:['integer','null'],minimum:0},u:{type:'string',enum:['s','g','u']},a:{type:'array',items:{type:'integer'}},x:{type:'array',items:{type:'integer'}},ar:{type:['string','null'],enum:['table',null]}},required:['k','b','f','q','u','a','x','ar'],additionalProperties:false}}},required:['v','items'],additionalProperties:false};
 const out:any=byKindSchema(flat,[{k:0},{k:1}] as any);
 assert.deepEqual(Object.keys(out.$defs.row.properties),['q','b','f','a','x','ar']);
 assert.deepEqual(out.$defs.row.properties.b,{type:'array',items:{type:'number'}});
 assert.deepEqual(out.$defs.row.properties.ar,{type:'string',enum:['table','?']});
 assert.equal((flat.properties as any).kinds,undefined,'the source form is not changed in place');
 // 종류마다 줄 모양이 다른 요청(값 목록 선언)은 모양 수만큼만 적는다.
 const perKind={...flat,properties:{...flat.properties,items:{type:'array',items:{anyOf:[0,1].map(k=>({...flat.properties.items.items,properties:{...flat.properties.items.items.properties,k:{type:'integer',enum:[k]},x:{type:'array',items:{type:'integer',enum:[k]}}}}))}}}};
 const two:any=byKindSchema(perKind,[{k:0},{k:1}] as any);
 assert.deepEqual(Object.keys(two.$defs),['row','row1']);assert.deepEqual(two.properties.kinds.properties.k1,{type:'array',items:{$ref:'#/$defs/row1'}});
});

// 보정 2: 낱개 우선 변형(by-kind-single-v1). 따로 상자를 칠 수 있으면 닿아 있어도 한 줄씩, 포개져 못 칠 때만 한 줄에 개수. 모든 게임이 같은 규칙이다.
test('the singles-first variant asks for one row per piece and a counted row only for stacked or overlapping pieces, with no game-specific grouping',async()=>{
 for(const game of ['sagrada','twilight-imperium-4']){
  const f=await fixture(game),body=f.body(SINGLES),p=text(body);
  assert.deepEqual(body.output_config.format.schema,f.body(ROWS).output_config.format.schema,'same answer form as the rows variant');
  assert.equal(body.output_config.effort,'xhigh');
  assert.match(p,/Every piece that can be boxed by itself gets its own row with q=1, also when pieces lie side by side or touch each other/);
  assert.match(p,/Only when pieces are stacked or overlap so that they cannot be boxed one by one, write them as one row and put the number of visible pieces in q/);
  assert.match(p,/surrounds exactly one piece/);
  assert.ok(!p.includes('Only for kinds'),'the tile grouping sentence is not sent in this variant');
  assert.ok(!p.includes('that touch each other as one row'));assert.ok(!p.includes('unless they touch'));assert.ok(!p.includes('touch or overlap; then q'));
  assert.match(p,/\{"v":4,"kinds":\{"k0":\[/);
 }
 const f=await fixture(),out=f.decode(f.answer({dice:[f.row('dice',0),f.row('dice',300,3)]}),SINGLES);
 assert.deepEqual(out.raw.observations.map(o=>o.quantity),[1,3]);
});
// 예전 판독기 정보(20회차 A·B·C와 거절된 첫 양식)로 만든 요청문은 낱개 우선 변형을 넣기 전(커밋 281c104)과 같다.
// 평평한 양식의 요청문에 없는 줄만 모아 해시를 고정한다. 저장된 54개 판독의 요청 전체와 답 해석은 두 코드로 따로 대조했다(docs/goal-twentieth/LOG.md).
test('readers pinned to the earlier per-kind forms still send the wording they sent before the singles-first variant',async()=>{
 const {createHash}=await import('node:crypto');
 const PINNED:Record<string,Record<string,string>>={
  sagrada:{'by-kind-v2':'09ebf4af3d3463212614e017f548379d08c9f4912cdc263268ccb5da802d8d1d','by-kind-count-v1':'3e9ac5c265a531114943891e1419ca2ff40f2a675ce6650202a30449c0079b3f','by-kind-v1':'09ebf4af3d3463212614e017f548379d08c9f4912cdc263268ccb5da802d8d1d'},
  'twilight-imperium-4':{'by-kind-v2':'1749eb0dbdf0b1e5594548ade11e05921bbbdf8c62636ac4476c041166c37384','by-kind-count-v1':'c308e4549bab75d996bb04c56e088bfd872881b7b8dc11870efce31f2c85b209','by-kind-v1':'1749eb0dbdf0b1e5594548ade11e05921bbbdf8c62636ac4476c041166c37384'}};
 for(const [game,wires] of Object.entries(PINNED)){
  // The hashes were pinned on the pack versions of that time; TI4 was revised on 2026-12-11 and its earlier version stays in the catalog as a retired pack.
  const f=await fixture(game,game==='twilight-imperium-4'?'1.0.0-essentials-2.4f113cb5b291':undefined),flat=text(f.body(OLD_IDENTITY)).split('\n');
  for(const [listWire,expected] of Object.entries(wires)){
   const p=text(f.body({...OLD_IDENTITY,listWire} as Identity)),added=p.split('\n').filter(line=>!flat.includes(line)).join('\n');
   assert.equal(createHash('sha256').update(added).digest('hex'),expected,game+' '+listWire);
   // effort만 다른 변형 C는 같은 요청문과 양식을 보낸다.
   assert.equal(text(f.body({...OLD_IDENTITY,listWire,effort:'xhigh'} as Identity)),p);
   assert.ok(!p.includes('Every piece that can be boxed by itself'),'the singles-first wording is only in its own variant');
  }
  // 낱개 우선 변형의 답도 A·C와 같은 모양이라 같은 해석기를 지난다. 예전 변형의 답은 예전 그대로 읽힌다.
  const rows={[game==='sagrada'?'dice':'units']:[f.row(game==='sagrada'?'dice':'units',0),f.row(game==='sagrada'?'dice':'units',300,4)]};
  const seen=(identity:Identity,payload:unknown)=>f.decode(payload,identity).raw.observations.map(o=>[o.componentId,o.quantity,Math.round(o.bbox!.x*1000)]);
  assert.deepEqual(seen(SINGLES,f.answer(rows)),seen(ROWS,f.answer(rows)));assert.deepEqual(seen(RETIRED,f.answer(rows)),seen(ROWS,f.answer(rows)));assert.deepEqual(seen(COUNTED,f.counted(rows)),seen(ROWS,f.answer(rows)));
 }
});
test('a reader pinned to one reading sends one request and uses that answer as it is, without merging',async()=>{
 const f=await fixture();let n=0;
 const answer=JSON.stringify(f.answer({dice:[f.row('dice',0),f.row('dice',300,3,{b:[0,100,400,200]})]}));
 const read=await new ClaudeGameReader({key,identity:SINGLES,fetch:(async()=>{n++;return new Response(sse(answer),{status:200,headers:{'content-type':'text/event-stream'}});}) as typeof fetch}).read(f.plan.request,f.plan.definition,f.photo,'image/png');
 assert.equal(n,1);assert.deepEqual(read.raw.observations.map(o=>o.quantity),[1,3]);
 assert.equal((read.hostedWire!.providerResponse as any).type,'message','the single answer is kept as the provider response, not a merged pair');
});

// 21회차(docs/goal-twenty-first/PREREG.md): 낱개 우선 변형에 두 약속을 더한 by-kind-single-v2. 셀 수 없이 쌓인 더미는 1개, 울타리는 칸의 한 변이 1개.
// 답 모양·해석은 single-v1과 같고, 요청문에서 두 줄만 다르다. single-v1의 요청은 바뀌지 않는다(request-hashes.mts로 전후 대조, LOG.md).
const SINGLES_PILES={...SINGLES,listWire:'by-kind-single-v2'} as Identity;
test('the round 21 singles variant adds the uncountable-pile and fence-side rules and changes nothing else',async()=>{
 for(const game of ['agricola','sagrada','splendor-duel','twilight-imperium-4']){
  const f=await fixture(game),body=f.body(SINGLES_PILES),p=text(body),v1=text(f.body(SINGLES));
  assert.deepEqual(body.output_config.format.schema,f.body(SINGLES).output_config.format.schema,'same answer form as single-v1');
  assert.equal(body.output_config.effort,'xhigh');
  assert.match(p,/a stacked pile whose pieces cannot be counted from the photograph \(such as a face-down deck\) is one object, written as one row with q=1/);
  assert.match(p,/the fence along one side of one space is one piece, written as one row with q=1, however many rails or bars it shows/);
  assert.match(p,/If the pieces of such a stack cannot be counted, it is one row with q=1/);
  assert.ok(!p.includes('there is no row for an uncounted pile'),'the old sentence that forbade a pile row is gone');
  assert.match(p,/Every piece that can be boxed by itself gets its own row with q=1/);
  assert.ok(!p.includes('Only for kinds'),'no tile grouping in this variant');
  assert.ok(!v1.includes('cannot be counted from the photograph')&&!v1.includes('one side of one space'),'single-v1 does not get the new rules');
  const pl=p.split('\n'),vl=v1.split('\n');assert.equal(pl.length,vl.length);assert.ok(pl.filter((l,i)=>l!==vl[i]).length<=2,game+': only the row rule and the fields line differ');
 }
 const f=await fixture(),out=f.decode(f.answer({dice:[f.row('dice',0),f.row('dice',300,3)]}),SINGLES_PILES);
 assert.deepEqual(out.raw.observations.map(o=>o.quantity),[1,3]);
});

// 21회차 후속(20회차 LOG 다음 과제 4): by-kind-single-v3. 조금씩 겹쳐 펼친 카드처럼 조각마다 가장자리가 보이면 조각마다 한 줄이다.
// 답 모양·해석은 single-v2와 같고, 요청문에서 한 줄(줄 규칙)만 다르다. single-v2의 요청은 바뀌지 않는다(request-hashes.mts).
const SINGLES_SPREAD={...SINGLES,listWire:'by-kind-single-v3'} as Identity;
test('the spread-cards singles variant adds one sentence to single-v2 and changes nothing else',async()=>{
 for(const game of ['agricola','sagrada','splendor-duel','twilight-imperium-4']){
  const f=await fixture(game),body=f.body(SINGLES_SPREAD),p=text(body),v2=text(f.body(SINGLES_PILES));
  assert.deepEqual(body.output_config.format.schema,f.body(SINGLES_PILES).output_config.format.schema,'same answer form as single-v2');
  assert.match(p,/a fanned or staggered row of cards in which an edge or corner of every card can be seen, can be boxed one by one: give each of them its own row with q=1/);
  assert.match(p,/a stacked pile whose pieces cannot be counted from the photograph/);
  assert.ok(!v2.includes('fanned or staggered'),'single-v2 does not get the new sentence');
  assert.ok(!p.includes('Only for kinds'),'no tile grouping in this variant');
  const pl=p.split('\n'),vl=v2.split('\n');assert.equal(pl.length,vl.length);
  const diff=pl.filter((l,i)=>l!==vl[i]);assert.equal(diff.length,1,game+': only the fields line differs');
  assert.equal(diff[0].replace(/ Pieces spread out so that[^:]*: give each of them its own row with q=1 and a box around its visible part\./,''),vl[pl.indexOf(diff[0])]);
 }
 const f=await fixture(),out=f.decode(f.answer({dice:[f.row('dice',0),f.row('dice',300,3)]}),SINGLES_SPREAD);
 assert.deepEqual(out.raw.observations.map(o=>o.quantity),[1,3]);
});
