// One bodyless metadata GET through the app's own credential loader. Never prints or stores the key.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {writeFile} from 'node:fs/promises';import {pathToFileURL} from 'node:url';import path from 'node:path';
const repo='/Users/jeonggyuju/Project_folder/KeepBoard',out='/Users/jeonggyuju/KeepBoard-private/goal-fifteenth/p2';
const {LunaGameReader,TERRA_HIGH_IDENTITY}=await import(pathToFileURL(path.join(repo,'server/ai/terraGameReader.ts')).href);
const report:any={time:new Date().toISOString(),model:TERRA_HIGH_IDENTITY.model,endpoint:'https://api.openai.com/v1/models',metadataRequests:0,inferenceRequests:0,status:null,modelListed:false};
const sentinel=new Error('end');
const reader=new LunaGameReader({identity:TERRA_HIGH_IDENTITY,automaticRetries:0,fetch:async(_:unknown,init:RequestInit)=>{
 assert.equal(report.metadataRequests,0);report.metadataRequests++;
 const r=await fetch(report.endpoint,{method:'GET',headers:init.headers,redirect:'error',signal:AbortSignal.timeout(30000)});report.status=r.status;
 if(r.ok){const p=await r.json();report.modelListed=Array.isArray(p.data)&&p.data.some((x:any)=>x.id===report.model);}else await r.body?.cancel();
 throw sentinel;}});
try{const empty=Buffer.alloc(0);await (reader as any).invoke({images:[{sha256:createHash('sha256').update(empty).digest('hex')}]},empty,'image/png',{});}catch(e){if(e!==sentinel)report.error=String(e).replace(/sk-[\w-]+/g,'[redacted]').slice(0,200);}
await writeFile(path.join(out,'auth.json'),JSON.stringify(report,null,1)+'\n',{flag:'wx'});console.log('HTTP',report.status,'listed',report.modelListed);
