import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import spatial from '../game-photo-definitions/spatial/index.json';

// 정책은 자산 SHA로 묶여 있어, 자산을 고치면 묶인 정책이 오류 없이 조용히 꺼진다(17회차 아그리콜라 사례).
// 이 시험은 자산에 묶인 모든 정책이 현재 자산을 가리키는지 확인한다. 실패하면 자산을 고친 쪽이 정책도 함께 갱신해야 한다.
const root=new URL('../',import.meta.url);
const text=(p:string)=>readFileSync(new URL(p,root),'utf8');
const sha=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex');
const frames=(spatial as any).definitions.flatMap((d:any)=>d.frames.map((f:any)=>({gameId:d.gameId,id:f.id,sha:f.sourceSHA})));
const POLICY_FILES=['gamepacks/policies/photo-board-corners.json','gamepacks/policies/photo-board-groups.json','gamepacks/spatial-overlap-zones.json','gamepacks/structure-registrations/source.json','gamepacks/policies/photo-map.json'];

function pins(v:any,path:string,out:{path:string;frameId?:string;frameSHA?:string;assetPath?:string;assetSHA?:string}[]){
 if(Array.isArray(v))v.forEach((x,i)=>pins(x,path+'/'+i,out));
 else if(v&&typeof v==='object'){
  const assetSHA=v.assetSHA??v.assetSHA256;
  if(typeof v.frameSHA==='string'||(typeof v.assetPath==='string'&&typeof assetSHA==='string'))out.push({path,frameId:v.frameId,frameSHA:v.frameSHA,assetPath:v.assetPath,assetSHA});
  for(const [k,x] of Object.entries(v))pins(x,path+'/'+k,out);
 }
 return out;
}

test('every frame-pinned policy points at a frame that exists in the current spatial definitions',()=>{
 let checked=0;const stale:string[]=[];
 for(const file of POLICY_FILES)for(const p of pins(JSON.parse(text(file)),file,[]))if(p.frameSHA){
  checked++;
  if(!frames.some((f:any)=>f.sha===p.frameSHA&&(!p.frameId||f.id===p.frameId)))stale.push(p.path+' '+p.frameSHA.slice(0,12));
 }
 assert.ok(checked>=25,'checked '+checked);
 assert.deepEqual(stale,[],'정책이 바뀐 자산의 예전 SHA를 가리킵니다');
});

test('every asset-pinned policy and slot declaration matches the current asset bytes',()=>{
 const rows:{path:string;assetPath:string;assetSHA:string;contentSHA?:string}[]=[];
 for(const file of POLICY_FILES)for(const p of pins(JSON.parse(text(file)),file,[]))if(p.assetPath&&p.assetSHA)rows.push({path:p.path,assetPath:p.assetPath,assetSHA:p.assetSHA});
 const source=text('server/spatialSlotDeclarations.ts');
 for(const m of source.matchAll(/assetPath:\s*"([^"]+)",\s*assetSHA:\s*"([0-9a-f]{64})",\s*contentSHA:\s*"([0-9a-f]{64})"/g))rows.push({path:'server/spatialSlotDeclarations.ts',assetPath:m[1],assetSHA:m[2],contentSHA:m[3]});
 assert.ok(rows.filter(r=>r.contentSHA).length>=30,'slot declarations parsed');
 const stale:string[]=[];
 for(const r of rows){
  const bytes=readFileSync(new URL(r.assetPath,root));
  if(sha(bytes)!==r.assetSHA)stale.push(r.path+' '+r.assetPath);
  else if(r.contentSHA&&sha(JSON.stringify(JSON.parse(bytes.toString())))!==r.contentSHA)stale.push(r.path+' content '+r.assetPath);
 }
 assert.deepEqual(stale,[],'자산에 묶인 정책이 현재 자산과 다릅니다');
});
