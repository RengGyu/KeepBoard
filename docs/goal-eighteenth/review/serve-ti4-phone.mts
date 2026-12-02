/** 18회차 TI4 폰 시연 서버(시험 전용, serve-ti4.mts 복사본). 어떤 사진이든 받은 순서대로 은하→플레이어 결과를 돌려주고 읽기를 일부러 늦춘다.
 * 원래 설명: 18회차 TI4 완료 기준 검수 서버(시험 전용, 커밋·출시 대상 아님).
 * 실제 createApp + Vite 미들웨어를 임시 데이터 폴더로 127.0.0.1에서 띄운다.
 * Claude 판독기는 실제 ClaudeGameReader(요청 본문·SSE 스트림·디코더 그대로)에 가짜 fetch를 넣어,
 * 사진 왼쪽 위 표식 색으로 합성 사진을 알아보고 manifest의 정답을 Terra v7 compact 응답으로 돌려준다.
 * 외부 네트워크·유료 판독 0회(바깥 fetch는 막고 센다). 키 파일을 읽지 않는다.
 * usage: npx tsx docs/goal-eighteenth/review/serve-ti4.mts --photos <dir with manifest.json> [--port 58190]
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const repo=path.resolve(import.meta.dirname,'../../..');
const option=(n:string)=>{const i=process.argv.indexOf(n);return i<0?undefined:process.argv[i+1];};
const photos=option('--photos');assert(photos&&path.isAbsolute(photos),'--photos absolute dir');
const manifest=JSON.parse(await fs.readFile(path.join(photos,'manifest.json'),'utf8'));
const dataRoot=await fs.mkdtemp(path.join(os.tmpdir(),'kb-ti4-review-'));await fs.chmod(dataRoot,0o700);
for(const key of Object.keys(process.env))if(/API_KEY|KEY_FILE|AI_GATEWAY|AI_ALIAS|SUPABASE|BLOB_READ_WRITE|LOCAL_READER_CONFIG|ANTHROPIC|OPENAI|GEMINI/.test(key))delete process.env[key];
process.env.KEEPBOARD_DATA_DIR=dataRoot;process.chdir(dataRoot);
let externalFetchAttempts=0,fakeReads=0,blockedProvider=0;const readLog:any[]=[];
const originalFetch=globalThis.fetch;
globalThis.fetch=(async(input:any,options:any)=>{const u=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);if(!['localhost','127.0.0.1'].includes(u.hostname)){externalFetchAttempts++;throw Error('External fetch disabled');}return originalFetch(input,options);}) as typeof fetch;
const [{createApp},{Store},express,{ClaudeGameReader,CLAUDE_IDENTITY},{compactTerraKinds,LEAN_TERRA_PROFILE},{observationPropertyValueEnum},{stateTemplateWireSchema},sharp,{TERRA_HIGH_IDENTITY}]=await Promise.all([
 import('../../../server/index.ts'),import('../../../server/store.ts'),import('express'),import('../../../server/ai/claudeGameReader.ts'),import('../../../server/ai/terraCompact.ts'),import('../../../shared/lightweightRecognition.ts'),import('../../../server/ai/stateTemplateWire.ts'),import('sharp'),import('../../../server/ai/terraGameReader.ts')]);

// 사진 알아보기: 왼쪽 위 3% 정사각 평균색 → 가장 가까운 표식색.
const order=Object.keys(manifest.photos),assigned=new Map<string,string>();
const DELAY=Number(option('--delay')??30000);
/** 시연: 처음 보는 사진은 순서대로 은하, 그다음 플레이어 결과로 정한다(같은 사진은 같은 결과). */
async function demoKey(image:Buffer):Promise<string>{const sha=createHash('sha256').update(image).digest('hex');if(!assigned.has(sha))assigned.set(sha,order[assigned.size%order.length]);return assigned.get(sha)!;}
async function photoKey(image:Buffer):Promise<string>{
 const meta=await sharp.default(image).metadata(),side=Math.max(4,Math.round(Math.min(meta.width!,meta.height!)*0.025));
 const stats=await sharp.default(await sharp.default(image).extract({left:1,top:1,width:side,height:side}).toBuffer()).stats(),c=stats.channels.map(ch=>ch.mean);
 let best='',dist=Infinity;for(const [k,m] of Object.entries(manifest.marks as Record<string,number[]>)){const d=m.reduce((s,v,i)=>s+(v-c[i])**2,0);if(d<dist){dist=d;best=k;}}
 return best;
}
// 빈 상태 틀: 스키마의 필수 배열은 [], 문자열 enum은 첫 값.
function emptyFromSchema(schema:any):any{const out:any={};for(const k of schema.required??[]){const p=schema.properties[k];out[k]=p.type==='array'?[]:p.enum?p.enum[0]:p.type==='object'?emptyFromSchema(p):null;}return out;}
function wireFor(request:any,definition:any,key:string){
 const kinds=compactTerraKinds(request,definition,LEAN_TERRA_PROFILE),items=manifest.photos[key] as any[];
 const rows=items.map(it=>{
  const kind=kinds.find((k:any)=>k.id===it.k);assert(kind,'kind '+it.k+' not requested');
  const a:any[]=[],x:number[]=[];
  for(const p of kind.properties){const v=it.values[p.id],enumerated=observationPropertyValueEnum(request,kind.id,p.id);
   if(enumerated){a.push(v!==undefined&&enumerated.includes(String(v))?{p:p.p,v:String(v),r:null}:{p:p.p,v:null,r:'u'});continue;}
   if(v!==undefined)a.push({p:p.p,v:JSON.stringify(v)});else x.push(p.p);}
  return {k:kind.k,b:it.b,f:'f',q:it.q,u:it.u,a,x,...(request.readingTarget?.mode==='public-scene'?{ar:request.readingTarget.areaIds.includes(it.ar)?it.ar:null}:{})};
 });
 return {v:3,items:rows,...(request.stateTemplate?{stateTemplate:emptyFromSchema(stateTemplateWireSchema(request))}:{})};
}
const pending=new Map<string,any>();
const sse=(text:string)=>{const ev=(type:string,data:unknown)=>`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`,msg={id:'msg_fake',type:'message',role:'assistant',model:CLAUDE_IDENTITY.model,content:[],stop_reason:null,stop_sequence:null,usage:{input_tokens:1,output_tokens:1}};
 return ev('message_start',{type:'message_start',message:msg})+ev('content_block_start',{type:'content_block_start',index:0,content_block:{type:'text',text:''}})+ev('content_block_delta',{type:'content_block_delta',index:0,delta:{type:'text_delta',text}})+ev('content_block_stop',{type:'content_block_stop',index:0})+ev('message_delta',{type:'message_delta',delta:{stop_reason:'end_turn',stop_sequence:null},usage:{output_tokens:1}})+ev('message_stop',{type:'message_stop'});};
const fakeAnthropic=(async(_url:any,init:any)=>{const body=JSON.parse(init.body),data=body.messages[0].content[0].source.data,sha=createHash('sha256').update(Buffer.from(data,'base64')).digest('hex'),wire=pending.get(sha);
 if(!wire)return new Response('{"type":"error","error":{"type":"invalid_request_error","message":"unknown synthetic photo"}}',{status:400,headers:{'content-type':'application/json'}});
 return new Response(sse(JSON.stringify(wire)),{status:200,headers:{'content-type':'text/event-stream'}});}) as typeof fetch;
class FakeClaude extends ClaudeGameReader{
 constructor(){super({key:async()=>'sk-ant-fake-review-000000000000',fetch:fakeAnthropic});}
 async read(request:any,definition:any,image:Buffer,mime:string,transforms:any[]=[],onRows?:any){
  const key=await demoKey(image);await new Promise(r=>setTimeout(r,DELAY));
  const wire=wireFor(request,definition,key),sha=createHash('sha256').update(image).digest('hex');pending.set(sha,wire);fakeReads++;
  readLog.push({at:new Date().toISOString(),key,items:wire.items.length,area:request.areaId,target:request.readingTarget,stateTemplate:!!request.stateTemplate,scene:!!request.scene,spatial:!!request.spatial});
  const out=await super.read(request,definition,image,mime,transforms,onRows);readLog.at(-1).observations=out.raw.observations.length;readLog.at(-1).deferred=out.hostedWire.deferred.length;return out;
 }
}
const blocked=async()=>{blockedProvider++;throw Error('검수 서버 · 이 판독기는 차단');};
const off=(identity:any)=>({identity,status:async()=>({kind:identity.kind,available:false,cloudSupported:true as const,identity:null,reason:'검수 서버 · 차단'}),read:blocked,readCatanScene:blocked});
const store=new Store(dataRoot,path.join(repo,'public'));
const app=express.default();app.all('/api/settings',(_q,r)=>r.json({configured:false,provider:'gemini',model:'review-fake'}));
app.get('/__review/stats',(_q,r)=>r.json({fakeReads,externalFetchAttempts,blockedProvider,readLog}));
app.get('/__review/photo/:name',async(q,r)=>{const n=q.params.name;if(!/^ti4-[a-z-]+\.jpg$/.test(n))return r.status(404).end();r.type('jpg').send(await fs.readFile(path.join(photos,n)));});
app.use(await createApp({store,ui:false,uiHmr:false,analyzer:blocked as any,geminiReader:off({kind:'gemini-game-observation-v1'}) as any,terraReader:off(TERRA_HIGH_IDENTITY) as any,terraHighReader:off(TERRA_HIGH_IDENTITY) as any,terraQuickReader:off(TERRA_HIGH_IDENTITY) as any,claudeReader:new FakeClaude() as any}));
const vite=await(await import('vite')).createServer({root:repo,envDir:dataRoot,configFile:path.join(repo,'vite.config.ts'),server:{middlewareMode:true,hmr:false,ws:false,allowedHosts:true},appType:'spa'});app.use(vite.middlewares);
const server=app.listen(Number(option('--port')??58190),'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const base='http://127.0.0.1:'+(server.address() as any).port;
const out=path.join(os.homedir(),'KeepBoard-private/round18/review');await fs.mkdir(out,{recursive:true});
await fs.writeFile(path.join(out,'serve-phone-manifest.json'),JSON.stringify({base,dataRoot,pid:process.pid,scope:'actual createApp+Vite; fake ClaudeGameReader fetch (synthetic SSE); all other readers blocked',photos},null,2)+'\n');
console.log(JSON.stringify({base,dataRoot,pid:process.pid}));
for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>{server.closeAllConnections();server.close(()=>{void vite.close().then(()=>process.exit(0));});});
