/** Adapted from the existing gameplay-restoration supervisor eight-case review server.
 * Actual createApp + Vite, isolated copied sessions. No provider or external fetch.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const repo=path.resolve(import.meta.dirname,'../../..');
const option=(n:string)=>{const i=process.argv.indexOf(n);return i<0?undefined:process.argv[i+1];};
const out=path.resolve(option('--out')??import.meta.dirname);await fs.mkdir(out,{recursive:true});
const read=async(p:string)=>JSON.parse(await fs.readFile(p,'utf8'));
const sha=(v:Uint8Array|string)=>createHash('sha256').update(v).digest('hex');
const save=async(p:string,v:unknown)=>fs.writeFile(p,JSON.stringify(v,null,2)+'\n');
const inputs=await read(path.resolve(option('--inputs')??path.join(out,'review-inputs.json')));const result={mode:'observation-first-saved-response-replay',rows:inputs.map((x:any)=>({id:x.id}))};const reference={photos:inputs};if(inputs.some((r:any)=>r.id.startsWith('holdout-')))assert(out.startsWith('/Users/jeonggyuju/KeepBoard-private/'),'holdout review stays outside Git');
const dataRoot=await fs.mkdtemp(path.join(os.tmpdir(),'kb-template-review-'));await fs.chmod(dataRoot,0o700);
for(const key of Object.keys(process.env))if(/API_KEY|KEY_FILE|AI_GATEWAY|AI_ALIAS|SUPABASE|BLOB_READ_WRITE|LOCAL_READER_CONFIG/.test(key))delete process.env[key];
process.env.KEEPBOARD_DATA_DIR=dataRoot;process.chdir(dataRoot);
let providerAttempts=0,externalFetchAttempts=0;
const originalFetch=globalThis.fetch;
globalThis.fetch=(async(input:any,options:any)=>{const u=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);if(!['localhost','127.0.0.1'].includes(u.hostname)){externalFetchAttempts++;throw Error('External fetch disabled');}return originalFetch(input,options);}) as typeof fetch;
const [{createApp},{Store},express,{TERRA_HIGH_IDENTITY},{projectStateTemplate}]=await Promise.all([import('../../../server/index.ts'),import('../../../server/store.ts'),import('express'),import('../../../server/ai/terraGameReader.ts'),import('../../../shared/stateTemplateProjection.ts')]);
const views=await Promise.all(result.rows.map((r:any)=>read(path.resolve(repo,inputs.find((x:any)=>x.id===r.id).savedSession))));
const store=new Store(dataRoot,path.join(repo,'public')),noProvider=async()=>{providerAttempts++;throw Error('Saved result review only');};
const reader={identity:TERRA_HIGH_IDENTITY,status:async()=>({kind:TERRA_HIGH_IDENTITY.kind,available:false,cloudSupported:true as const,identity:null,reason:'저장된 상태 틀 결과 · 새 판독 차단'}),read:noProvider,readCatanScene:noProvider};
const app=express.default();app.all('/api/settings',(_q,r)=>r.json({configured:false,provider:'gemini',model:'saved-response-review'}));
app.use(await createApp({store,ui:false,uiHmr:false,runtimePacks:views.map(v=>v.pack),analyzer:noProvider,geminiReader:reader as any,terraReader:reader,terraHighReader:reader}));
const vite=await(await import('vite')).createServer({root:repo,envDir:dataRoot,configFile:path.join(repo,'vite.config.ts'),server:{middlewareMode:true,hmr:false,ws:false},appType:'spa'});app.use(vite.middlewares);
const server=app.listen(Number(option('--port')??58159),'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const base='http://127.0.0.1:'+(server.address() as any).port;
const call=async(p:string)=>{const r=await fetch(base+'/api'+p),v=await r.json();assert(r.ok);return v;};
await fs.mkdir(path.join(out,'structures'),{recursive:true});const cases:any[]=[];
for(const [i,row]of result.rows.entries()){
 const original=reference.photos.find((p:any)=>p.id===row.id),v=views[i],s=structuredClone(v.session),photo=path.resolve(repo,original.path),bytes=await fs.readFile(photo),before=sha(JSON.stringify(s.assertions));
 const imageURL=await store.saveEvidence('data:'+original.mimeType+';base64,'+bytes.toString('base64'));
 s.name='관측 우선 · 저장 응답 재생 · '+(v.pack.title??v.pack.id);s.evidence=s.evidence.map((e:any)=>({...e,url:imageURL,thumbnailUrl:imageURL}));
 await store.saveSession(s);const reopened=await call('/sessions/'+s.id);assert.equal(sha(JSON.stringify(reopened.session.assertions)),before,'raw values and receipts preserved');
 const projection=projectStateTemplate({pack:reopened.pack,assertions:reopened.session.assertions,evidence:reopened.session.evidence});
 await save(path.join(out,'structures',v.pack.id+'.json'),projection);
 const trial=structuredClone(s);trial.id=crypto.randomUUID();trial.name+=' · 정정 시험';await store.saveSession(trial);await store.setSessionsHidden([trial.id],true);
 cases.push({id:row.id,gameId:v.pack.id,sessionId:s.id,url:base+'/?session='+s.id,trialSessionId:trial.id,trialURL:base+'/?session='+trial.id,photoSHA:sha(bytes),photoURL:base+imageURL,rawAssertionsSHA:before,active:projection.active,slots:projection.slots.length,coverage:projection.template?.coverage??'none'});
}
const html=await fetch(base+'/');assert.equal(html.status,200);assert((await html.text()).includes('/src/main.tsx'));assert.equal((await fetch(base+'/src/main.tsx')).status,200);assert.equal(providerAttempts,0);assert.equal(externalFetchAttempts,0);
await save(path.join(out,'final-serve-manifest.json'),{base,dataRoot,savedResultMode:result.mode,scope:'actual product; isolated saved responses; unchanged raw assertions; '+result.mode+' results; provider disabled',providerAttempts,externalFetchAttempts,cases});
console.log(JSON.stringify({base,cases},null,2));
for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>{server.closeAllConnections();server.close(()=>process.exit(0));});
