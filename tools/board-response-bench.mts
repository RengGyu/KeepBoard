// 보드 응답 속도 측정: 가짜 큰 보드(실제 사진 없음, 유료 호출 없음)를 실제 저장소에 넣고 실제 HTTP 경로로 받는다.
// 실행: npx tsx tools/board-response-bench.mts [반복 횟수=7]
// "전"은 예전 방식(createApp의 legacyBoardResponse), "후"는 지금 방식이다. 같은 저장 파일을 쓴다.
import {mkdtemp,readFile,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createApp} from '../server/index.ts';import {Store} from '../server/store.ts';
import {encodeSession,decodeSession,decodeSessionShared,codecStats} from '../server/sessionCodec.ts';
import {recompute} from '../server/engine.ts';import {redactView} from '../shared/privacy.ts';
import {SESSION_WIRE_HEADER} from '../shared/sessionWire.ts';
import {storeLargeBoard,listen} from '../tests/helpers/large-board.ts';
const rounds=Number(process.argv[2]??7),median=(xs:number[])=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const dir=await mkdtemp(path.join(os.tmpdir(),'keepboard-bench-')),store=new Store(dir);
const before=await listen(await createApp({store,legacyBoardResponse:true})),after=await listen(await createApp({store}));
const json={'Content-Type':'application/json'},wire={[SESSION_WIRE_HEADER]:'1'};
const created=await (await fetch(after.base+'/api/sessions',{method:'POST',headers:json,body:JSON.stringify({name:'synthetic large board'})})).json(),id=created.session.id;
await storeLargeBoard(store,id);const file=path.join(dir,'sessions',id+'.json');
const rows:[string,number,number][]=[];
async function stages(shared:boolean){
 const t:Record<string,number[]>={};const lap=async<T,>(k:string,f:()=>T|Promise<T>)=>{const a=performance.now(),r=await f();(t[k]??=[]).push(performance.now()-a);return r;};
 for(let i=0;i<rounds;i++){
  const text=await lap('파일 읽기+JSON 풀기',async()=>JSON.parse(await readFile(file,'utf8')));
  const session=await lap('참조 표 풀기',()=>shared?decodeSessionShared(text):decodeSession(text));
  const view=await lap('화면용 계산',()=>recompute(session,session.gamePack!));
  const shown=await lap('개인 영역 가리기',()=>redactView(view,new Set(),new Set()));
  const table=await lap('다시 묶기',()=>encodeSession(shown.session));
  await lap('글자로 바꾸기',()=>JSON.stringify({...shown,session:table}));
 }
 return Object.fromEntries(Object.entries(t).map(([k,v])=>[k,median(v)]));
}
const b=await stages(false),a=await stages(true);for(const k of Object.keys(b))rows.push([k,b[k],a[k]]);
rows.push(['단계 합계',Object.values(b).reduce((x,y)=>x+y,0),Object.values(a).reduce((x,y)=>x+y,0)]);
async function http(label:string,call:(base:string)=>Promise<Response>){
 const run=async(base:string)=>{const xs:number[]=[];let bytes=0;for(let i=0;i<rounds;i++){const at=performance.now(),r=await call(base);if(!r.ok)throw Error(label+' '+r.status);bytes=(await r.arrayBuffer()).byteLength;xs.push(performance.now()-at);}return {ms:median(xs),bytes};};
 const x=await run(before.base),y=await run(after.base);rows.push([label,x.ms,y.ms]);return [x.bytes,y.bytes];
}
const sizes=await http('보드 열기 요청(GET, 참조 표)',base=>fetch(`${base}/api/sessions/${id}`,{headers:wire}));
await http('보드 열기 요청(GET, 예전 양식)',base=>fetch(`${base}/api/sessions/${id}`));
await http('고치고 받기 요청(PATCH 이름)',base=>fetch(`${base}/api/sessions/${id}`,{method:'PATCH',headers:{...json,...wire},body:JSON.stringify({name:'synthetic '+Math.random()})}));
codecStats.hashedBlocks=codecStats.hashedChars=0;await fetch(`${after.base}/api/sessions/${id}`,{headers:wire}).then(r=>r.arrayBuffer());
console.log(`보드 파일 ${((await readFile(file)).byteLength/1e6).toFixed(1)}MB, 참조 표 응답 ${(sizes[1]/1e6).toFixed(1)}MB (전 ${(sizes[0]/1e6).toFixed(1)}MB), 반복 ${rounds}회 중앙값, node ${process.version}`);
console.log(`보드 열기 한 번에 내용을 다시 해시한 양(후): ${codecStats.hashedBlocks}덩어리 ${(codecStats.hashedChars/1e6).toFixed(1)}MB`);
console.log('| 항목 | 전 | 후 |\n|---|---|---|');for(const [k,x,y] of rows)console.log(`| ${k} | ${x.toFixed(0)}ms | ${y.toFixed(0)}ms |`);
before.server.close();after.server.close();await rm(dir,{recursive:true,force:true});
