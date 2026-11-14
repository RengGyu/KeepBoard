/** Isolated, explicit correction examples. Never automatic recognition or photo truth. */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {recordProof,jsonSHA} from '../../linear-layout-implementation-20261114/supervisor/fixtures-eight.mts';
const out=import.meta.dirname,manifest=JSON.parse(await fs.readFile(path.join(out,'serve-manifest.json'),'utf8'));
assert(path.basename(manifest.dataRoot).startsWith('kb-gameplay-eight-'));
const cases=JSON.parse(await fs.readFile(path.join(out,'../expert-review/bounded-cases.json'),'utf8')).cases;
for(const key of Object.keys(process.env))if(/API_KEY|KEY_FILE|AI_GATEWAY|AI_ALIAS|SUPABASE|BLOB_READ_WRITE|LOCAL_READER_CONFIG/.test(key))delete process.env[key];
process.env.KEEPBOARD_DATA_DIR=manifest.dataRoot;process.chdir(manifest.dataRoot);
const [{Store},{projectRestorationScene},{selectedClaim,validateScenePartition}]=await Promise.all([import('../../../server/store.ts'),import('../../../shared/sceneProjection.ts'),import('../../../shared/restorationScene.ts')]);
const store=new Store(manifest.dataRoot);
const call=async(route:string,body?:unknown,method=body===undefined?'GET':'POST')=>{const r=await fetch(manifest.base+'/api'+route,{method,headers:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}),v:any=await r.json();assert(r.ok,JSON.stringify({route,status:r.status,error:v.error}));return v;};
const ref=(alias:string)=>{const o=cases.flatMap((c:any)=>c.observations).find((o:any)=>o.alias===alias);assert(o,'Missing bounded reference '+alias);return o;};
const reports:any[]=[];
for(const gameId of ['hanabi','azul','carcassonne','dominion']){
 const original=manifest.cases.find((c:any)=>c.gameId===gameId),s=await store.getSession(original.sessionId);assert(s);
 const t=structuredClone(s);t.id=crypto.randomUUID();t.name='명시 정정 동작 예시 · '+gameId;await store.saveSession(t);
 const url='/sessions/'+t.id,before=jsonSHA(recordProof(t)),commands:any[]=[];
 const view=async()=>{const v=await call(url);return {...v,p:projectRestorationScene({session:v.session,pack:v.pack})};};
 const ids=async(aliases:string[])=>{const v=await view();return aliases.map(alias=>{const o=ref(alias),e=v.p.entities.find(e=>e.bindings.some(b=>b.assertionId===o.assertionId&&b.pieceId===o.pieceId));assert(e,alias);return e.id;});};
 const apply=async(edit:any)=>{const v=await view(),command={...edit,commandId:crypto.randomUUID(),scopeKey:'public',expectedSceneRevision:v.p.semanticRevision};const r=await call(url,{sceneCommands:[command]},'PATCH');validateScenePartition(r.session.restoration.partitions.public);assert.equal(jsonSHA(recordProof(r.session)),before,'Raw values, IDs, receipts and placement untouched');commands.push(command);return r;};
 const role=async(aliases:string[],roleId:string)=>{const members=await ids(aliases),v=await view(),g=v.p.groups.find(g=>members.every(id=>g.entityIds.includes(id)));assert(g);await apply({kind:'set-role',groupId:g.id,selectedEntityIds:members,roleId});const after=await view(),target=after.p.groups.find(g=>members.every(id=>g.entityIds.includes(id)));assert(target);assert.deepEqual([...target.entityIds].sort(),[...members].sort());assert.equal(selectedClaim(target.role),roleId);return target.id;};
 let note='';
 if(gameId==='hanabi'){
  await role(['hanabi-p3','hanabi-p4'],'fireworks');await role(['hanabi-p19'],'discard');
  const v=await view(),unknown=v.p.entities.filter(e=>e.bindings.length&&!v.p.groups.some(g=>g.entityIds.includes(e.id)&&g.role.status==='selected'));
  assert.equal(unknown.length,32);note='카드 3장의 역할을 가정해 명시 정정한 동작 예시. 나머지 32장 역할은 미상이며 자동 판독 성공 수치가 아닙니다.';
 }else if(gameId==='azul'){
  await role(['azul-p16','azul-p17','azul-p18','azul-p21'],'wall');
  note='사진 검토 사례 4개 타일의 벽 역할만 정정한 예시. 외곽·칸은 지정하지 않아 실제 칸 복원 완료로 표시하지 않습니다.';
 }else if(gameId==='carcassonne'){
  await role(['carcassonne-p30'],'map');await role(['carcassonne-p33'],'track');
  const v=await view();assert(!v.p.groups.some(g=>{const n=g.structure&&selectedClaim(g.structure);return n?.kind==='tile-network'&&n.components.length;}));
  note='지도 타일·점수판 말의 역할만 정정한 예시. 연결할 별도 타일 관측이 부족해 지도 연결·정확 점수는 미상으로 유지합니다.';
 }else{
  for(const alias of ['dominion-p35','dominion-p37']){const groupId=await role([alias],'supply'),memberIds=await ids([alias]);await apply({kind:'set-structure',groupId,structure:{kind:'visible-pile',memberIds,topEntityId:memberIds[0]}});}
  const v=await view(),separate=await ids(['dominion-p32','dominion-p39']);assert(v.p.groups.filter(g=>g.structure&&selectedClaim(g.structure)?.kind==='visible-pile').length===2);assert(separate.every(id=>!v.p.groups.some(g=>g.entityIds.includes(id)&&g.role.status==='selected')));
  note='두 윗장만 각각 독립 공급 더미로 명시 정정한 예시. 같은 이름의 다른 카드는 합치지 않으며 더미 내부·총수는 미상입니다.';
 }
 const edited=await view();await call(url+'/commit',{allowIncomplete:true});const reopened=await view(),resume=await call(url+'/resume',{scope:'public'});assert.equal(jsonSHA(recordProof(reopened.session)),before);assert.equal(jsonSHA(recordProof(resume.session)),before);assert.deepEqual(resume.session.restoration.partitions.public.groups,reopened.session.snapshots.at(-1).restoration.partitions.public.groups);
 await fs.mkdir(path.join(out,'review-structures'),{recursive:true});await fs.writeFile(path.join(out,'review-structures',gameId+'.json'),JSON.stringify(edited.p,null,2)+'\n');
 reports.push({gameId,sessionId:t.id,url:manifest.base+'/?session='+t.id,pristineSessionId:s.id,note,commands,rawRecordSHA:before,checks:{rawUnchanged:true,selectedMembersOnly:true,commitReopenResume:true},structureCounts:edited.p.groups.reduce((a:any,g)=>{const kind=g.structure&&selectedClaim(g.structure)?.kind;if(kind)a[kind]=(a[kind]??0)+1;return a;},{})});
}
await fs.writeFile(path.join(out,'review-manifest.json'),JSON.stringify({scope:'explicit, isolated review demonstrations; inferred role candidates assumed confirmed for testing, no automatic accuracy claim',providerCalls:0,cases:reports},null,2)+'\n');
console.log(JSON.stringify({examples:reports.length,cases:reports.map(r=>({gameId:r.gameId,url:r.url,checks:r.checks}))}));
