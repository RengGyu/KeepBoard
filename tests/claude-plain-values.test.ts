// 21회차: Sonnet은 글자 속성 값(색, 종류)을 따옴표 없이 적는다(red). 요청문은 JSON 글자("red")를 요구하므로 예전 해석은 그 값을 모두 버렸다.
// 판독기 정보 valueWire가 있을 때만 따옴표 없는 글자를 글자 값으로 받는다. 없으면 예전 그대로다(저장된 답의 해석이 바뀌지 않는다).
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {ClaudeGameReader,CLAUDE_IDENTITY,CLAUDE_IDENTITY_ROUND19,buildClaudeGameBody,decodeClaudeGameObservation,decodeMergedClaudeReads} from '../server/ai/claudeGameReader';

const key=async()=>'sk-ant-test-0000000000000000';
type Identity=typeof CLAUDE_IDENTITY;
const {listWire:_l,reads:_r,...BASE}=CLAUDE_IDENTITY_ROUND19 as Identity&{listWire?:string};
/** 예전 평평한 양식과 종류별 양식, 각각 글자 값 받기를 켠 것. */
const FLAT=BASE as Identity,SINGLES={...FLAT,listWire:'by-kind-single-v1',effort:'xhigh'} as Identity;
const plain=(identity:Identity)=>({...identity,valueWire:'plain-text-v1'}) as Identity;
const message=(text:string)=>({id:'msg_test',type:'message',role:'assistant',model:CLAUDE_IDENTITY.model,content:[{type:'text',text}],stop_reason:'end_turn',stop_sequence:null,usage:{input_tokens:1,output_tokens:1}});
async function fixture(gameId='sagrada'){
 const {catalogPacks,withRestoration}=await import('../gamepacks/catalog'),{effectiveRecognitionPack}=await import('../shared/recognition'),{photoDefinition}=await import('../server/photoDefinitions');
 const {publicSceneTarget}=await import('../shared/restoration'),{prepareHostedObservation}=await import('../server/hostedObservation'),{compactTerraKinds,LEAN_TERRA_PROFILE}=await import('../server/ai/terraCompact');
 const photo=await sharp({create:{width:1000,height:1000,channels:3,background:'#fff'}}).png().toBuffer(),pack=effectiveRecognitionPack(withRestoration(catalogPacks.find(p=>p.id===gameId)!)),definition=photoDefinition(pack),target:any=publicSceneTarget(pack);
 const e:any={id:'p',scope:'public',kind:'photo',captureEpoch:'c',capturedAt:'now',url:'/mock',label:''};
 const plan=await prepareHostedObservation({pack,selection:{kind:'claude-game-observation-v1',definitionSHA:definition.definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'},taskId:'t',captureEpoch:'c',evidence:[e],reader:new ClaudeGameReader({key}) as any,readImage:async()=>({data:photo,mimeType:'image/png'})});
 const kinds=compactTerraKinds(plan.request,definition,LEAN_TERRA_PROFILE),kind=(id:string)=>kinds.find(k=>k.id===id)!,code=(id:string,property:string)=>kind(id).properties.find(p=>p.id===property)!.p;
 /** 한 줄: values에 적은 속성은 a에, 나머지는 x에. */
 const row=(id:string,x:number,values:Record<string,string>={},q=1)=>{const a=Object.entries(values).map(([p,v])=>({p:code(id,p),v}));
  return {q,b:[x,100,x+100,200],f:'f',a,x:kind(id).properties.map(p=>p.p).filter(p=>!a.some(r=>r.p===p)),ar:'?'};};
 const byKind=(rows:Record<string,unknown[]>)=>({v:4,kinds:Object.fromEntries(kinds.map(k=>['k'+k.k,rows[k.id]??[]]))});
 const flat=(rows:Record<string,any[]>)=>({v:3,items:Object.entries(rows).flatMap(([id,list])=>list.map(r=>({k:kind(id).k,b:r.b,f:r.f,q:r.q===1?null:r.q,u:r.q===1?'s':'g',a:r.a,x:r.x,ar:null})))});
 const decode=(payload:unknown,identity:Identity)=>decodeClaudeGameObservation(message(JSON.stringify(payload)),plan.request,definition,[],identity,{width:1000,height:1000});
 const body=(identity:Identity)=>buildClaudeGameBody(plan.request,definition,photo,'image/png',identity,{width:1000,height:1000});
 return {plan,definition,row,byKind,flat,decode,body};
}
const value=(out:any,index:number,property:string)=>{const p=out.raw.observations[index].properties[property];return p?.state==='observed'?p.value:p?.state==='unknown'?'unknown:'+p.reason:undefined;};

test('a reader without the value form drops a text value written without quotes, exactly as before',async()=>{
 const f=await fixture();
 for(const out of [f.decode(f.byKind({dice:[f.row('dice',0,{dieColor:'red'})]}),SINGLES),f.decode(f.flat({dice:[f.row('dice',0,{dieColor:'red'})]}),FLAT)]){
  assert.equal(out.raw.observations.length,1);
  assert.notEqual(out.raw.observations[0].properties.dieColor?.state,'observed');
 }
});

test('with the value form, a text value written without quotes is read as that text, in both answer forms',async()=>{
 const f=await fixture();
 const rows={dice:[f.row('dice',0,{dieColor:'red'}),f.row('dice',300,{dieColor:'짙은 갈색'})],tokens:[f.row('tokens',600,{observedColor:'clear',tokenType:'favor token'})]};
 for(const out of [f.decode(f.byKind(rows),plain(SINGLES)),f.decode(f.flat(rows),plain(FLAT))]){
  const at=(x:number)=>out.raw.observations.findIndex((o:any)=>Math.round(o.bbox!.x*1000)===x);
  assert.equal(value(out,at(0),'dieColor'),'red');assert.equal(value(out,at(300),'dieColor'),'짙은 갈색');
  assert.equal(value(out,at(600),'observedColor'),'clear');assert.equal(value(out,at(600),'tokenType'),'favor token');
 }
});

test('a value already written as a JSON string is read the same with or without the value form',async()=>{
 const f=await fixture(),rows={dice:[f.row('dice',0,{dieColor:'"blue"',dieValue:'5'})]};
 for(const identity of [SINGLES,plain(SINGLES)]){
  const out=f.decode(f.byKind(rows),identity);
  assert.equal(value(out,0,'dieColor'),'blue');assert.equal(value(out,0,'dieValue'),5);
 }
});

test('the value form never invents a value: numbers, damaged JSON and literal words stay as they were',async()=>{
 const f=await fixture();
 // A number property written as a word, and text values that look like damaged JSON or a JSON literal.
 const rows={dice:[f.row('dice',0,{dieValue:'five'}),f.row('dice',300,{dieColor:'"red'}),f.row('dice',600,{dieColor:'nul'})]};
 const before=f.decode(f.byKind(rows),SINGLES),after=f.decode(f.byKind(rows),plain(SINGLES));
 assert.deepEqual(after.raw.observations.map((o:any)=>o.properties),before.raw.observations.map((o:any)=>o.properties));
 assert.equal(after.raw.observations.length,3);
});

test('the value form changes how an answer is read, not what is sent',async()=>{
 const f=await fixture();
 for(const identity of [FLAT,SINGLES])assert.deepEqual(f.body(plain(identity)),f.body(identity));
});

test('merging two answers sees the colours once they are read: a different colour at the same place stays a different object',async()=>{
 const f=await fixture(),size={width:1000,height:1000};
 const one=message(JSON.stringify(f.byKind({dice:[f.row('dice',0,{dieColor:'red'})]}))),two=message(JSON.stringify(f.byKind({dice:[f.row('dice',5,{dieColor:'red'}),f.row('dice',700,{dieColor:'blue'})]})));
 const merged=decodeMergedClaudeReads([one,two],f.plan.request,f.definition,[],plain({...SINGLES,reads:2} as Identity),size);
 assert.deepEqual(merged.raw.observations.map((o:any)=>[Math.round(o.bbox!.x*1000),value(merged,merged.raw.observations.indexOf(o),'dieColor')]),[[0,'red'],[700,'blue']]);
});

test('merging compares colours by colour word, so the same piece named in two ways is one object',async()=>{
 const f=await fixture(),size={width:1000,height:1000},identity=plain({...SINGLES,reads:2} as Identity);
 const read=(colours:string[])=>message(JSON.stringify(f.byKind({dice:colours.map((c,i)=>f.row('dice',i*300+(c.length%7),{dieColor:c}))})));
 // brown / 갈색 / dark brown are one colour word; a colour with no known word is not a different colour.
 const merged=decodeMergedClaudeReads([read(['brown','dark brown','cyan']),read(['갈색','짙은 갈색','blue'])],f.plan.request,f.definition,[],identity,size);
 assert.equal(merged.raw.observations.length,3);
 // The value itself is kept as written, from the first answer.
 assert.deepEqual(merged.raw.observations.map((_:any,i:number)=>value(merged,i,'dieColor')),['brown','dark brown','cyan']);
});

// 27회차: 카탄 지형의 종류(variant)는 값 목록이 있는 속성이다. Sonnet이 forest를 따옴표 없이 적어 사진 3장의 지형 19개가 모두 버려졌다.
test('with the value form, a listed value written without quotes is read; an unlisted word is still dropped',async()=>{
 const f=await fixture('catan-base');
 const rows={terrain:[f.row('terrain',0,{variant:'forest'}),f.row('terrain',200,{variant:'Mountains'}),f.row('terrain',400,{variant:'jungle'}),f.row('terrain',600,{variant:'"hills"'})]};
 const out=f.decode(f.byKind(rows),plain(SINGLES)),at=(x:number)=>out.raw.observations.findIndex((o:any)=>Math.round(o.bbox!.x*1000)===x);
 assert.equal(value(out,at(0),'variant'),'forest');assert.equal(value(out,at(200),'variant'),'mountains');
 assert.notEqual(value(out,at(400),'variant'),'jungle');assert.equal(value(out,at(600),'variant'),'hills');
 const before=f.decode(f.byKind(rows),SINGLES);
 assert.notEqual(value(before,0,'variant'),'forest');
});

// 28회차 3단계: 팩별 구분법·인쇄된 것 문장. 판독기 정보에 readingHints가 있을 때만, 그 팩에 문장이 있을 때만 요청 끝에 붙는다.
test('reading hints are added to the request only for a reader that asks for them and a pack that has them',async()=>{
 const {readingHintsText,CLAUDE_IDENTITY_HINTS}=await import('../server/ai/claudeGameReader');
 const catan=await fixture('catan-base'),sagrada=await fixture();
 const text=(f:any,identity:Identity)=>f.body(identity).messages[0].content[1].text as string;
 const withHints=text(catan,CLAUDE_IDENTITY_HINTS),without=text(catan,CLAUDE_IDENTITY);
 assert.equal(CLAUDE_IDENTITY.readingHints,undefined,'round 28: the default reader sends no hints');
 assert.equal(withHints,without+readingHintsText(catan.plan.request,CLAUDE_IDENTITY_HINTS));
 assert.match(withHints,/How to tell similar kinds and values apart in this game: A settlement is/);assert.match(withHints,/Printed parts of this board that are read as rows: Harbors/);
 assert.equal(text(sagrada,CLAUDE_IDENTITY_HINTS),text(sagrada,CLAUDE_IDENTITY));
 assert.throws(()=>readingHintsText(catan.plan.request,{...CLAUDE_IDENTITY,readingHints:'reading-hints-v0'} as any),/판이 지금 것과 다릅니다/);
});
