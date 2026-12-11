// ROUND 24 (docs/goal-twenty-fourth/PREREG.md): one Gemini reading of a round-20 development photo, test path only (the app's readers are not changed).
// The request is the default Claude reading (by-kind-single-v3, boxes only, one reading, plain values) built by the app's own code, then sent to Gemini with:
//   - the box sentence in Gemini's own form ([ymin,xmin,ymax,xmax], 0..1000) instead of pixels; nothing else in the text changes,
//   - the same answer schema with its one $ref written out in place (same meaning),
//   - the same photo bytes the Claude reader sends (oriented, never cropped), media resolution HIGH,
//   - the model's lowest thinking setting (see MODELS).
// The answer's boxes are turned into the pixel form the Claude decoder takes (exact inverse of its own conversion) and decoded by the app's Claude decoder,
// so rows, values and scoring are produced by the same code as round 23. The raw Gemini response is kept as gemini.json.
// Truth: ~/KeepBoard-private/round21 (not changed). Answers: ~/KeepBoard-private/round24/reads/<photo>--product-v24<model code>[--r2|--r3].
// Ledger entries round 24, turn 1, at most 90. Retries 0. Refuses to read the same model+photo+run twice.
// usage: KEEPBOARD_GEMINI_GAME_API_KEY_FILE=... npx tsx docs/goal-twenty-fourth/scripts/read.mts <l25|l31|f38> <photo> <1|2|3> "<purpose>" [--dry]
import fs from 'node:fs/promises';import path from 'node:path';import {createHash,randomUUID} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const [variant,name,run,purpose,flag]=process.argv.slice(2),dry=flag==='--dry',LIMIT=90,TURN=1;
/** Lowest thinking each model allows (Gemini docs, thinking page, read 2026-12-11): 2.5 Flash-Lite thinks only when asked (default off), 3.1 Flash-Lite minimal, 3.8 Flash low. */
export const MODELS:Record<string,{model:string;thinking:Record<string,unknown>|null;price:[number,number]}>={
 l25:{model:'gemini-2.5-flash-lite',thinking:null,price:[0.10,0.40]},
 l31:{model:'gemini-3.1-flash-lite',thinking:{thinkingLevel:'MINIMAL'},price:[0.25,1.50]},
 f38:{model:'gemini-3.8-flash',thinking:{thinkingLevel:'LOW'},price:[0.75,3.75]},
};
const MAX_OUTPUT=32768,MEDIA='MEDIA_RESOLUTION_HIGH';
if(!MODELS[variant]||!name||!['1','2','3'].includes(run)||!purpose)throw Error('usage: read.mts <l25|l31|f38> <photo> <1|2|3> "<purpose>" [--dry]');
const M=MODELS[variant],CONDITION='product-v24'+variant;
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),home=process.env.HOME!,root=path.join(home,'KeepBoard-private/round21'),readsRoot=path.join(home,'KeepBoard-private/round24'),ledger=path.join(home,'KeepBoard-private/round19/calls.json');
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex'),L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const truthBytes=await fs.readFile(path.join(root,'truth',name+'.truth.json')),truth=JSON.parse(truthBytes.toString());
const seal=JSON.parse(await fs.readFile(path.join(root,'SEALS.json'),'utf8'))[name];
if(!seal||seal.truthSHA!==sha(truthBytes))throw Error('ground truth is not the round 21 recorded copy, or changed after recording: '+name);
const image=await fs.readFile(truth.photo);if(sha(image)!==truth.sha256||seal.photoSHA!==truth.sha256)throw Error('photo mismatch');
const dir=path.join(readsRoot,'reads',name+'--'+CONDITION+(run==='1'?'':'--r'+run));
const {ClaudeGameReader,CLAUDE_IDENTITY}=await L('server/ai/claudeGameReader.ts');const {prepareHostedObservation,analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');
const {sentPhoto,pixelBoxSentence,BOX_SENTENCE}=await L('server/ai/claudePixelBoxes.ts');const {extractGeminiKey}=await L('server/ai/geminiGameReader.ts');
if(CLAUDE_IDENTITY.model!=='claude-sonnet-5-5'||CLAUDE_IDENTITY.boxWire!=='pixel-xyxy-v2'||CLAUDE_IDENTITY.listWire!=='by-kind-single-v3'||CLAUDE_IDENTITY.valueWire!=='plain-text-v1'||CLAUDE_IDENTITY.reads)throw Error('the product reader is not the one written in PREREG.md');
// Only the model name differs in the plan; the request text and schema are the default reader's (effort is not sent to Gemini).
const identity={...CLAUDE_IDENTITY,model:M.model};
const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game)));
const write=(n:string,v:unknown)=>fs.writeFile(path.join(dir,n+'.json'),JSON.stringify(v)+'\n'),hide=(s:string)=>s.replace(/AIza[\w-]{20,}/g,'[redacted]').replace(/sk-ant-[\w-]+/g,'[redacted]');
const mime=truth.photo.endsWith('.webp')?'image/webp':'image/jpeg',sent=await sentPhoto(image,mime);
/** The default request turned into a Gemini request. Throws if the text or schema is not the expected default form. */
export function geminiBody(claude:any){
 const content=claude.messages[0].content,img=content.find((c:any)=>c.type==='image'),textBlock=content.find((c:any)=>c.type==='text');
 const pixel=pixelBoxSentence({width:sent.width,height:sent.height},'b:[]'),box=BOX_SENTENCE.replace('b:null','b:[]');
 if(!textBlock.text.includes(pixel)||textBlock.text.split(pixel).length!==2)throw Error('box sentence not found once');
 const text=textBlock.text.replace(pixel,box),schema=structuredClone(claude.output_config.format.schema),defs=schema.$defs;delete schema.$defs;
 const inline=(v:any):any=>Array.isArray(v)?v.map(inline):v&&typeof v==='object'?(typeof v.$ref==='string'?inline(structuredClone(defs[v.$ref.replace('#/$defs/','')])):Object.fromEntries(Object.entries(v).map(([k,x])=>[k,inline(x)]))):v;
 const flat=inline(schema);if(JSON.stringify(flat).includes('$ref'))throw Error('schema still has a $ref');
 return {contents:[{role:'user',parts:[{inlineData:{mimeType:img.source.media_type,data:img.source.data}},{text}]}],
  generationConfig:{candidateCount:1,maxOutputTokens:MAX_OUTPUT,...(M.thinking?{thinkingConfig:M.thinking}:{}),mediaResolution:MEDIA,responseFormat:{text:{mimeType:'APPLICATION_JSON',schema:flat}}}};
}
/** Gemini box [ymin,xmin,ymax,xmax] 0..1000 -> the pixel [x1,y1,x2,y2] the Claude decoder takes (it turns it straight back). Anything else is left as written. */
export function toPixelBoxes(v:any):any{
 if(Array.isArray(v))return v.map(toPixelBoxes);
 if(!v||typeof v!=='object')return v;
 const out:any={};for(const [k,x] of Object.entries(v)){
  if(k==='b'&&Array.isArray(x)&&x.length===4&&x.every(n=>typeof n==='number'&&Number.isFinite(n))){const [y1,x1,y2,x2]=x as number[];out.b=[x1/1000*sent.width,y1/1000*sent.height,x2/1000*sent.width,y2/1000*sent.height];}
  else out[k]=toPixelBoxes(x);}
 return out;
}
const ev=(type:string,data:any)=>`event: ${type}\ndata: ${JSON.stringify({type,...data})}\n\n`;
const sse=(text:string,stop:string,usage:{input:number;output:number;thinking:number})=>ev('message_start',{message:{id:'msg_gemini',type:'message',role:'assistant',model:M.model,content:[],stop_reason:null,stop_sequence:null,usage:{input_tokens:usage.input,output_tokens:0}}})
 +ev('content_block_start',{index:0,content_block:{type:'text',text:''}})+ev('content_block_delta',{index:0,delta:{type:'text_delta',text}})+ev('content_block_stop',{index:0})
 +ev('message_delta',{delta:{stop_reason:stop,stop_sequence:null},usage:{input_tokens:usage.input,output_tokens:usage.output,output_tokens_details:{thinking_tokens:usage.thinking}}})+ev('message_stop',{});
/** Ledger write under a lock: three model loops may run at once. */
async function ledgerAdd(entry:(n:number)=>any){
 const lock=ledger+'.lock';for(let i=0;;i++){try{await fs.mkdir(lock);break;}catch{if(i>600)throw Error('ledger lock stuck');await new Promise(r=>setTimeout(r,100));}}
 try{const led=JSON.parse(await fs.readFile(ledger,'utf8'));
  if(led.filter((c:any)=>c.round===24&&c.turn===TURN).length>=LIMIT)throw Error('round 24 request limit reached: '+LIMIT);
  const e=entry(led.length+1);led.push(e);await fs.writeFile(ledger,JSON.stringify(led,null,1)+'\n');return e.n as number;}
 finally{await fs.rmdir(lock);}
}
let used=0,geminiMs=0;
const reader=new ClaudeGameReader({identity,key:async()=>'not-used',fetch:(async(_url:any,init:any)=>{
 if(used)throw Error('one request only');used++;
 const body=geminiBody(JSON.parse(String(init.body)));
 if(dry){console.log('dry body ok',M.model,'text',body.contents[0].parts[1].text.length,'chars, image',body.contents[0].parts[0].inlineData.mimeType,sent.width+'x'+sent.height,'config',JSON.stringify({...body.generationConfig,responseFormat:'(schema)'}));process.exit(0);}
 const file=process.env.KEEPBOARD_GEMINI_GAME_API_KEY_FILE;if(!file)throw Error('KEEPBOARD_GEMINI_GAME_API_KEY_FILE is not set');
 const key=extractGeminiKey(await fs.readFile(file,'utf8'));
 const call=await ledgerAdd(n=>({n,round:24,turn:TURN,variant,model:M.model,game:truth.game,photo:name,split:'dev20',condition:CONDITION+(run==='1'?'':' repeat '+run),purpose,time:new Date().toISOString()}));
 await write('request',{...body,contents:[{role:'user',parts:[{inlineData:{mimeType:body.contents[0].parts[0].inlineData.mimeType,sha256:sha(Buffer.from(body.contents[0].parts[0].inlineData.data,'base64'))}},body.contents[0].parts[1]]}]});
 const t=Date.now();
 const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${M.model}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(body),signal:AbortSignal.timeout(285_000),redirect:'error'});
 const raw=await r.text();geminiMs=Date.now()-t;await write('http',{status:r.status,call,ms:geminiMs});
 if(!r.ok){await fs.writeFile(path.join(dir,'error-body.txt'),hide(raw).slice(0,4000));return new Response('{"type":"error","error":{"type":"api_error","message":"see error-body.txt"}}',{status:r.status,headers:{'content-type':'application/json'}});}
 await fs.writeFile(path.join(dir,'gemini.json'),raw);
 const native=JSON.parse(raw),cand=native.candidates?.[0],finish=cand?.finishReason??'NONE',u=native.usageMetadata??{};
 const text=(cand?.content?.parts??[]).filter((p:any)=>!p.thought&&typeof p.text==='string').map((p:any)=>p.text).join('');
 const usage={input:u.promptTokenCount??0,output:(u.candidatesTokenCount??0)+(u.thoughtsTokenCount??0),thinking:u.thoughtsTokenCount??0};
 let converted=text;try{converted=JSON.stringify(toPixelBoxes(JSON.parse(text)));}catch{}
 const stop=finish==='STOP'?'end_turn':finish==='MAX_TOKENS'?'max_tokens':'refusal';
 await write('gemini-meta',{finishReason:finish,blockReason:native.promptFeedback?.blockReason??null,usage:u,textChars:text.length,jsonParses:converted!==text});
 const s=sse(converted,stop,usage);await fs.writeFile(path.join(dir,'native.sse'),s);
 return new Response(s,{status:200,headers:{'content-type':'text/event-stream'}});}) as typeof fetch});
const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}],readImage=async()=>({data:image,mimeType:mime});
const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage,selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'}});
if(!dry){await fs.mkdir(path.dirname(dir),{recursive:true});await fs.mkdir(dir,{recursive:false}).catch(()=>{throw Error('already read: '+dir);});await write('plan',plan);}
const t0=Date.now();
try{const result=await analyzeHostedObservation({plan,pack,reader,session:{},evidence,readImage,turnInstanceId:randomUUID()});
 const rc=result.observationReceipts[0],ms=geminiMs||Date.now()-t0,meta=JSON.parse(await fs.readFile(path.join(dir,'gemini-meta.json'),'utf8')),usage={input:meta.usage.promptTokenCount??0,output:(meta.usage.candidatesTokenCount??0)+(meta.usage.thoughtsTokenCount??0),thinking:meta.usage.thoughtsTokenCount??0};
 const rows:Record<string,number>={};for(const o of rc.result.observations)rows[o.componentId]=(rows[o.componentId]??0)+1;
 const needed=[...new Set(truth.objects.filter((t:any)=>!t.optional&&t.kind!=='other').map((t:any)=>t.kind))] as string[],skipped=needed.filter(k=>!rows[k]);
 const units=rc.hostedWire?.physicalUnits??{},uncounted=rc.result.observations.filter((o:any)=>units[o.ref]==='group'&&!(o.quantity>=2)).length+(rc.hostedWire?.deferred??[]).filter((d:any)=>d.property==='listWire'&&d.reason==='row-count-missing').length;
 const formNotes=(rc.hostedWire?.deferred??[]).filter((d:any)=>d.property==='listWire').length,totalMismatch=(rc.hostedWire?.deferred??[]).filter((d:any)=>d.reason==='kind-count-mismatch').length;
 const empty=rc.result.observations.length===0;
 await write('outcome',{ok:!empty,...(empty?{error:'empty answer: no rows'}:{}),finishReason:meta.finishReason,completion:rc.result.completion,observations:rc.result.observations.length,ms,usage,rows,skippedKinds:skipped,uncountedGroups:uncounted,formNotes,totalMismatch});
 console.log(variant,name,'run',run,empty?'EMPTY':rc.result.completion,'finish',meta.finishReason,'rows',rc.result.observations.length,JSON.stringify(rows),'skipped',JSON.stringify(skipped),'uncounted',uncounted,'input',usage.input,'thinking',usage.thinking,'output',usage.output,'ms',ms);
 if(empty)process.exitCode=3;}
catch(e){const m=hide(String(e)).slice(0,400);await write('outcome',{ok:false,error:m,ms:geminiMs||Date.now()-t0});console.log(variant,name,'run',run,'reading failed',m);process.exitCode=2;}
console.log('requests this run',used);
