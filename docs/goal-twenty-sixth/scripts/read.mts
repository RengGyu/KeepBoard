// ROUND 26 COPY of the round 25 reader script (docs/goal-twenty-sixth/PREREG.md). Changed: round 26 folders, limit 160 requests and 2.00 dollars, ledger round 26, the dry-run printout.
// ROUND 25 (docs/goal-twenty-fifth/PREREG.md): one reading of a round-20 development photo with the app's Gemini box reader (server/ai/geminiBoxReader.ts)
// in one condition (scripts/conditions.mts). A reading is one request, or one request per kind when the condition asks kind by kind.
// Every request is written to the ledger first (~/KeepBoard-private/round19/calls.json, round 25) under a lock, and to round25/spend.json after it returns.
// Stops before sending when round 25 has 300 requests or 3.00 dollars. Retries 0. Refuses to read the same condition+photo+run twice.
// Saved per reading: plan.json (the request, with the common-form reader the scorer replays with), identity.json (the Gemini reader identity),
// request-N.json (photo replaced by its hash), gemini-N.json (raw response), http-N.json, native.sse (the common-form answer, as round 24), outcome.json.
// usage: KEEPBOARD_GEMINI_GAME_API_KEY_FILE=... npx tsx docs/goal-twenty-fifth/scripts/read.mts <condition> <photo> <1|2|3> "<purpose>" [--dry]
import fs from 'node:fs/promises';import path from 'node:path';import {createHash,randomUUID} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
import {condition,readDir,ROOT,HOME} from './conditions.mts';
const [code,name,run,purpose,flag]=process.argv.slice(2),dry=flag==='--dry',LIMIT=160,BUDGET=2.00;
if(!code||!name||!['1','2','3'].includes(run)||!purpose)throw Error('usage: read.mts <condition> <photo> <1|2|3> "<purpose>" [--dry]');
const cond=condition(code);if(cond.reuse24)throw Error('this condition uses the round 24 answers; nothing is sent: '+code);
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),truthRoot=path.join(HOME,'KeepBoard-private/round21'),ledger=path.join(HOME,'KeepBoard-private/round19/calls.json'),spend=path.join(ROOT,'spend.json');
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const truthBytes=await fs.readFile(path.join(truthRoot,'truth',name+'.truth.json')),truth=JSON.parse(truthBytes.toString());
const seal=JSON.parse(await fs.readFile(path.join(truthRoot,'SEALS.json'),'utf8'))[name];
if(!seal||seal.truthSHA!==sha(truthBytes))throw Error('ground truth is not the round 21 recorded copy, or changed after recording: '+name);
const image=await fs.readFile(truth.photo);if(sha(image)!==truth.sha256||seal.photoSHA!==truth.sha256)throw Error('photo mismatch');
const dir=readDir(cond,name,Number(run));
const {GeminiBoxReader,GeminiReadError,commonFormIdentity}=await L('server/ai/geminiBoxReader.ts');const {geminiProfile,geminiCostUSD}=await L('server/ai/geminiProfiles.ts');
const {CLAUDE_IDENTITY}=await L('server/ai/claudeGameReader.ts');const {prepareHostedObservation,analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');
if(CLAUDE_IDENTITY.model!=='claude-sonnet-5-5'||CLAUDE_IDENTITY.boxWire!=='pixel-xyxy-v2'||CLAUDE_IDENTITY.listWire!=='by-kind-single-v3'||CLAUDE_IDENTITY.valueWire!=='plain-text-v1'||CLAUDE_IDENTITY.reads)throw Error('the default reader is not the one written in PREREG.md');
const profile=geminiProfile(cond.model,cond.change);
const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game)));
const write=(n:string,v:unknown)=>fs.writeFile(path.join(dir,n+'.json'),JSON.stringify(v)+'\n'),hide=(s:string)=>s.replace(/AIza[\w-]{20,}/g,'[redacted]');
async function locked<T>(f:()=>Promise<T>):Promise<T>{
 const lock=ledger+'.lock';for(let i=0;;i++){try{await fs.mkdir(lock);break;}catch{if(i>1200)throw Error('ledger lock stuck');await new Promise(r=>setTimeout(r,100));}}
 try{return await f();}finally{await fs.rmdir(lock);}
}
const readSpend=async()=>JSON.parse(await fs.readFile(spend,'utf8').catch(()=>'{"requests":0,"usd":0}'));
let used=0;const exchanges:any[]=[];
const fetcher=(async(url:any,init:any)=>{
 const n=++used,body=JSON.parse(String(init.body)),part=body.contents[0].parts[0];
 if(dry){console.log('dry request',n,String(url).split('/models/')[1],'text',body.contents[0].parts[1].text.length,'chars, part keys',Object.keys(part).join('+'),'config',JSON.stringify({...body.generationConfig,responseFormat:body.generationConfig.responseFormat?'(schema)':undefined,responseJsonSchema:body.generationConfig.responseJsonSchema?'(schema)':undefined}),'answer',Object.keys((body.generationConfig.responseFormat?.text.schema??body.generationConfig.responseJsonSchema).properties).join(','),'media',JSON.stringify(part.mediaResolution??body.generationConfig.mediaResolution),'ends',JSON.stringify(body.contents[0].parts[1].text.slice(-120)));throw new GeminiReadError('network','dry run: nothing sent');}
 const call=await locked(async()=>{const s=await readSpend();
  if(s.requests>=LIMIT)throw Error('round 26 request limit reached: '+LIMIT);if(s.usd>=BUDGET)throw Error('round 26 budget reached: '+s.usd.toFixed(3)+' dollars');
  const led=JSON.parse(await fs.readFile(ledger,'utf8')),entry={n:led.length+1,round:26,turn:1,variant:code,model:cond.model,profile:profile.id,game:truth.game,photo:name,split:'dev20',condition:'product-v26'+code+(run==='1'?'':' repeat '+run)+(profile.split?' request '+n:''),purpose,time:new Date().toISOString()};
  led.push(entry);await fs.writeFile(ledger,JSON.stringify(led,null,1)+'\n');await fs.writeFile(spend,JSON.stringify({...s,requests:s.requests+1})+'\n');return entry.n;});
 await write('request-'+n,{...body,contents:[{role:'user',parts:[{...part,inlineData:{mimeType:part.inlineData.mimeType,sha256:sha(Buffer.from(part.inlineData.data,'base64'))}},body.contents[0].parts[1]]}]});
 const t=Date.now(),r=await fetch(url,init),raw=await r.text(),ms=Date.now()-t;
 let usage={input:0,output:0},finish='';try{const j=JSON.parse(raw),u=j.usageMetadata??{};usage={input:u.promptTokenCount??0,output:(u.candidatesTokenCount??0)+(u.thoughtsTokenCount??0)};finish=j.candidates?.[0]?.finishReason??'';}catch{}
 const usd=r.ok?geminiCostUSD(cond.model,usage):0;
 await locked(async()=>{const s=await readSpend();await fs.writeFile(spend,JSON.stringify({...s,usd:+(s.usd+usd).toFixed(6)})+'\n');});
 await write('http-'+n,{status:r.status,call,ms,usd:+usd.toFixed(6),finishReason:finish});exchanges.push({n,status:r.status,ms,usd});
 await fs.writeFile(path.join(dir,r.ok?`gemini-${n}.json`:`error-body-${n}.txt`),r.ok?raw:hide(raw).slice(0,4000));
 return new Response(raw,{status:r.status,headers:{'content-type':'application/json'}});}) as typeof fetch;
const reader=new GeminiBoxReader({profile,fetch:fetcher,...(dry?{key:async()=>'offline'}:{})});
const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}],mime=truth.photo.endsWith('.webp')?'image/webp':'image/jpeg',readImage=async()=>({data:image,mimeType:mime});
const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage,selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'}});
if(!dry){await fs.mkdir(path.dirname(dir),{recursive:true});await fs.mkdir(dir,{recursive:false}).catch(()=>{throw Error('already read: '+dir);});
 // The scorer replays the saved common-form answer with the Claude decoder, so the saved plan carries that reader (as in round 24); the Gemini identity is kept beside it.
 await write('plan',{...plan,reader:{...commonFormIdentity(reader.identity),model:cond.model}});await write('identity',reader.identity);}
const t0=Date.now();
try{
 // The reader is called directly (not through analyzeHostedObservation) so its provider report (usage, common-form answer) can be saved.
 const r=await reader.read(plan.request,plan.definition,image,mime,plan.transforms),usage=r.provider.usage,ms=Date.now()-t0;
 if(r.provider.commonForm.length!==1)throw Error('one reading per run');
 const text=r.provider.commonForm[0].content[0].text,ev=(type:string,data:any)=>`event: ${type}\ndata: ${JSON.stringify({type,...data})}\n\n`;
 await fs.writeFile(path.join(dir,'native.sse'),ev('message_start',{message:{id:'msg_gemini',type:'message',role:'assistant',model:cond.model,content:[],stop_reason:null,stop_sequence:null,usage:{input_tokens:usage.input,output_tokens:0}}})
  +ev('content_block_start',{index:0,content_block:{type:'text',text:''}})+ev('content_block_delta',{index:0,delta:{type:'text_delta',text}})+ev('content_block_stop',{index:0})
  +ev('message_delta',{delta:{stop_reason:'end_turn',stop_sequence:null},usage:{input_tokens:usage.input,output_tokens:usage.output,output_tokens_details:{thinking_tokens:usage.thinking}}})+ev('message_stop',{}));
 const rows:Record<string,number>={};for(const o of r.raw.observations)rows[o.componentId]=(rows[o.componentId]??0)+1;
 const needed=[...new Set(truth.objects.filter((t:any)=>!t.optional&&t.kind!=='other').map((t:any)=>t.kind))] as string[],skipped=needed.filter(k=>!rows[k]),empty=r.raw.observations.length===0;
 const usd=exchanges.reduce((a,e)=>a+e.usd,0);
 await write('outcome',{ok:!empty,...(empty?{error:'empty answer: no rows',failure:'empty'}:{}),observations:r.raw.observations.length,ms,requests:used,usage,usd:+usd.toFixed(6),rows,skippedKinds:skipped});
 console.log(code,name,'run',run,empty?'EMPTY':'complete','rows',r.raw.observations.length,JSON.stringify(rows),'skipped',JSON.stringify(skipped),'requests',used,'input',usage.input,'thinking',usage.thinking,'output',usage.output,'usd',usd.toFixed(4),'ms',ms);
 if(empty)process.exitCode=3;
}catch(e:any){
 if(dry){console.log('dry ok',code,name,'profile',profile.id,'requests',used,'->',dir);process.exit(0);}
 const failure=e instanceof GeminiReadError?e.failure:'error',m=hide(String(e)).slice(0,400);
 await write('outcome',{ok:false,error:m,failure,status:e?.status??null,ms:Date.now()-t0,requests:used});
 console.log(code,name,'run',run,'reading failed',failure,e?.status??'',m);
 // 4: quota or account (stop), 5: form rejected or answer outside the form (the condition stops), 2: any other failure.
 process.exitCode=failure==='quota'||failure==='account'?4:failure==='rejected'||failure==='off-schema'||failure==='empty'?5:2;
}
console.log('requests this run',used);
