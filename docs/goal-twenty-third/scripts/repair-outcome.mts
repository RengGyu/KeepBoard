// ROUND 23, amendment 1 (docs/goal-twenty-third/LOG.md): free, no network. The first two readings were answered (HTTP 200, answer saved) but read.mts then crashed in its own summary line
// (it read a round 22 truth field the round 21 truth does not have) and wrote outcome.json as a failure. This rewrites outcome.json from the saved answer with the corrected summary lines.
// The saved answer (native.sse), the request (plan.json) and the ledger are not touched. The crashed outcome is kept as outcome-script-error.json.
// usage: npx tsx docs/goal-twenty-third/scripts/repair-outcome.mts <read folder name> [...]
import fs from 'node:fs/promises';import path from 'node:path';import {randomUUID} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),home=process.env.HOME!,L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {ClaudeGameReader}=await L('server/ai/claudeGameReader.ts');const {analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const usageOf=(sse:string)=>{let u:any=null,input=0;for(const line of sse.split('\n')){if(!line.startsWith('data:'))continue;try{const e=JSON.parse(line.slice(5));if(e.type==='message_start')input=e.message?.usage?.input_tokens??0;if(e.type==='message_delta'&&e.usage)u=e.usage;}catch{}}return {input:u?.input_tokens??input,output:u?.output_tokens??0,thinking:u?.output_tokens_details?.thinking_tokens??0};};
for(const folder of process.argv.slice(2)){
 const dir=path.join(home,'KeepBoard-private/round23/reads',folder),name=folder.replace(/--product-v23h.*$/,'');
 const old=JSON.parse(await fs.readFile(path.join(dir,'outcome.json'),'utf8'));
 if(old.ok!==false||!/reading 'filter'/.test(old.error??''))throw Error('not the summary crash: '+folder);
 const truth=JSON.parse(await fs.readFile(path.join(home,'KeepBoard-private/round21/truth',name+'.truth.json'),'utf8')),image=await fs.readFile(truth.photo);
 const plan=JSON.parse(await fs.readFile(path.join(dir,'plan.json'),'utf8')),native=await fs.readFile(path.join(dir,'native.sse')),e=plan.request.images[0];
 const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game)));
 const reader=new ClaudeGameReader({identity:plan.reader,key:async()=>'offline',fetch:(async()=>new Response(native,{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch});
 const result=await analyzeHostedObservation({plan,pack,reader,session:{},evidence:[{id:e.evidenceId,scope:'public',captureEpoch:plan.request.scope.captureEpoch}],readImage:async()=>({data:image,mimeType:truth.photo.endsWith('.webp')?'image/webp':'image/jpeg'}),turnInstanceId:randomUUID()});
 const rc=result.observationReceipts[0],usage=usageOf(native.toString('utf8'));
 const rows:Record<string,number>={};for(const o of rc.result.observations)rows[o.componentId]=(rows[o.componentId]??0)+1;
 const needed=[...new Set(truth.objects.filter((t:any)=>!t.optional&&t.kind!=='other').map((t:any)=>t.kind))] as string[],skipped=needed.filter(k=>!rows[k]);
 const units=rc.hostedWire?.physicalUnits??{},uncounted=rc.result.observations.filter((o:any)=>units[o.ref]==='group'&&!(o.quantity>=2)).length+(rc.hostedWire?.deferred??[]).filter((d:any)=>d.property==='listWire'&&d.reason==='row-count-missing').length;
 const formNotes=(rc.hostedWire?.deferred??[]).filter((d:any)=>d.property==='listWire').length,totalMismatch=(rc.hostedWire?.deferred??[]).filter((d:any)=>d.reason==='kind-count-mismatch').length;
 await fs.writeFile(path.join(dir,'outcome-script-error.json'),JSON.stringify(old)+'\n');
 await fs.writeFile(path.join(dir,'outcome.json'),JSON.stringify({ok:true,completion:rc.result.completion,observations:rc.result.observations.length,ms:old.ms,usage,rows,skippedKinds:skipped,uncountedGroups:uncounted,formNotes,totalMismatch,repaired:'amendment 1'})+'\n');
 console.log('repaired',folder,rc.result.completion,'rows',rc.result.observations.length,'ms',old.ms);
}
