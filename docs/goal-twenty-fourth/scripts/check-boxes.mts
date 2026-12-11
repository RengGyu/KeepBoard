// ROUND 24, free (no network): checks that a Gemini box [ymin,xmin,ymax,xmax] 0..1000 comes out of the test path as the same normalised box,
// by sending one made-up answer row through read.mts's conversion and the app's own Claude decoder.
// usage: npx tsx docs/goal-twenty-fourth/scripts/check-boxes.mts
import path from 'node:path';import {randomUUID,createHash} from 'node:crypto';import fs from 'node:fs/promises';import {fileURLToPath,pathToFileURL} from 'node:url';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),home=process.env.HOME!,L=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {ClaudeGameReader,CLAUDE_IDENTITY}=await L('server/ai/claudeGameReader.ts');const {prepareHostedObservation,analyzeHostedObservation}=await L('server/hostedObservation.ts');
const {catalogPacks,withRestoration}=await L('gamepacks/catalog.ts');const {effectiveRecognitionPack}=await L('shared/recognition.ts');
const {publicSceneTarget}=await L('shared/restoration.ts');const {photoDefinition}=await L('server/photoDefinitions.ts');const {sentPhoto}=await L('server/ai/claudePixelBoxes.ts');
const {mapObservationRegion}=await L('shared/photoGeometry.ts');
const truth=JSON.parse(await fs.readFile(path.join(home,'KeepBoard-private/round21/truth/twilight-imperium-4-3704115.truth.json'),'utf8')),image=await fs.readFile(truth.photo),sent=await sentPhoto(image,'image/jpeg');
const pack=effectiveRecognitionPack(withRestoration(catalogPacks.find((p:any)=>p.id===truth.game))),identity={...CLAUDE_IDENTITY,model:'gemini-check'};
// The answer a Gemini model would give: one system tile at [ymin,xmin,ymax,xmax]=[100,200,300,400].
const gemini={v:4,kinds:{k0:[],k1:[],k2:[],k3:[{q:1,b:[100,200,300,400],f:'f',a:[],x:[0,1,2,3,4,5].slice(0,0),ar:'galaxy'}],k4:[]}};
const toPixel=(b:number[])=>[b[1]/1000*sent.width,b[0]/1000*sent.height,b[3]/1000*sent.width,b[2]/1000*sent.height];
const answer={...gemini,kinds:{...gemini.kinds,k3:gemini.kinds.k3.map(r=>({...r,b:toPixel(r.b)}))}};
const ev=(type:string,data:any)=>`event: ${type}\ndata: ${JSON.stringify({type,...data})}\n\n`;
const sse=ev('message_start',{message:{id:'m',type:'message',role:'assistant',model:'gemini-check',content:[],stop_reason:null,stop_sequence:null,usage:{input_tokens:0,output_tokens:0}}})+ev('content_block_start',{index:0,content_block:{type:'text',text:''}})+ev('content_block_delta',{index:0,delta:{type:'text_delta',text:JSON.stringify(answer)}})+ev('content_block_stop',{index:0})+ev('message_delta',{delta:{stop_reason:'end_turn',stop_sequence:null},usage:{output_tokens:1}})+ev('message_stop',{});
const reader=new ClaudeGameReader({identity,key:async()=>'offline',fetch:(async()=>new Response(sse,{status:200,headers:{'content-type':'text/event-stream'}})) as typeof fetch});
const target=publicSceneTarget(pack),captureEpoch=randomUUID(),evidence=[{id:randomUUID(),scope:'public',captureEpoch}],readImage=async()=>({data:image,mimeType:'image/jpeg'});
const plan=await prepareHostedObservation({pack,playerCount:4,evidence,captureEpoch,taskId:randomUUID(),reader,readImage,selection:{kind:reader.identity.kind,definitionSHA:photoDefinition(pack).definitionSHA,areaId:target.areaIds[0],readingTarget:target,readMode:'boxes'}});
const kinds=[...plan.request.allowedComponents].sort();
const r=(await analyzeHostedObservation({plan,pack,reader,session:{},evidence,readImage,turnInstanceId:randomUUID()})).observationReceipts[0];
const o=r.result.observations[0],b=mapObservationRegion(o,r.request,r.transforms);
console.log('kind k3 =',kinds[3],'-> decoded',o.componentId,'box',JSON.stringify(b));
const ok=o.componentId===kinds[3]&&Math.abs(b.x-0.2)<1e-9&&Math.abs(b.y-0.1)<1e-9&&Math.abs(b.width-0.2)<1e-9&&Math.abs(b.height-0.2)<1e-9;
console.log(ok?'BOX CHECK OK: [100,200,300,400] -> x 0.2 y 0.1 w 0.2 h 0.2':'BOX CHECK FAILED');process.exitCode=ok?0:1;
