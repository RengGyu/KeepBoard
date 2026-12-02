import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import spatial from '../game-photo-definitions/spatial/index.json';
import renames from '../gamepacks/policies/slot-id-renames.json';

const read=(p:string)=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
type Slot={id:string;x:number;y:number;w:number;h:number;label?:string};
const overlap=(a:Slot,b:Slot)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
const rowOf=(id:string)=>Number(id.match(/-r(\d+)-c\d+$/)![1]);

test('7 Wonders Duel: in every age the lower row covers the row above it, as on the real table',()=>{
 for(const [file,areaId] of [['board.json','age-one'],['variants/board-age-2.json','age-2'],['variants/board-age-3.json','age-3']]){
  const board=read('public/game-art/real-boards/seven-wonders-duel/'+file),slots:Slot[]=board.areas.find((a:any)=>a.id===areaId).slots;
  const byId=new Map(slots.map(s=>[s.id,s])),expected=new Set<string>();
  for(const lower of slots)for(const upper of slots)if(rowOf(lower.id)===rowOf(upper.id)+1&&overlap(lower,upper)>0)expected.add(lower.id+'>'+upper.id);
  assert.equal(board.coverRelations.length,expected.size,file);
  for(const r of board.coverRelations){
   assert.equal(rowOf(r.coveringSlotId),rowOf(r.coveredSlotId)+1,file+' '+r.coveringSlotId+' must be the lower row');
   assert.ok(expected.has(r.coveringSlotId+'>'+r.coveredSlotId),file);
   assert.equal(r.overlapArea,overlap(byId.get(r.coveringSlotId)!,byId.get(r.coveredSlotId)!),file);
  }
  const maxRow=Math.max(...slots.map(s=>rowOf(s.id)));
  assert.ok(slots.filter(s=>rowOf(s.id)===maxRow).every(s=>!board.coverRelations.some((r:any)=>r.coveredSlotId===s.id)),file+' bottom row is free');
 }
});

test('7 Wonders Duel Age III: the two-card fourth row sits between cards 1-2 and 3-4 of the four-card rows',()=>{
 const slots:Slot[]=read('public/game-art/real-boards/seven-wonders-duel/variants/board-age-3.json').areas.find((a:any)=>a.id==='age-3').slots;
 const row=(n:number)=>slots.filter(s=>rowOf(s.id)===n).sort((a,b)=>a.x-b.x);
 assert.deepEqual(row(4).map(s=>s.x),[(row(3)[0].x+row(3)[1].x)/2,(row(3)[2].x+row(3)[3].x)/2]);
 assert.deepEqual(row(5).map(s=>s.x),row(3).map(s=>s.x));
 const svg=readFileSync(new URL('../public/game-art/real-boards/seven-wonders-duel/variants/board-age-3.svg',import.meta.url),'utf8');
 for(const s of row(4))assert.ok(svg.includes(`id="slot-${s.id}" x="${s.x}"`),s.id);
});

const AGRICOLA_ACTIONS:Record<string,[string,string[]]>={
 'base-actions':['agricola-action-',['farm-expansion','meeting-place','grain-seeds','farmland','lessons','day-laborer','forest','clay-pit','reed-bank','fishing']],
 'three-player-extension':['agricola-action-3p-',['grove','resource-market','hollow','lessons']],
 'four-player-extension':['agricola-action-4p-',['copse','grove','resource-market','hollow','lessons','traveling-players']],
 'two-player-action-tile':['agricola-action-2p-',['copse','resource-market','animal-market','modest-wish']],
 'three-four-action-tile':['agricola-action-34-',['animal-market','modest-wish']],
};

test('Agricola action boards are keyed by printed space name in real reading order and addressed by name',()=>{
 const board=read('public/game-art/real-boards/agricola/board.json'),def=(spatial as any).definitions.find((d:any)=>d.gameId==='agricola');
 const spaces=Object.values(board.tableModel.actions).flatMap((v:any)=>Array.isArray(v)?v:Array.isArray(v?.spaces)?v.spaces:[]);
 for(const [areaId,[prefix,names]] of Object.entries(AGRICOLA_ACTIONS)){
  const slots:Slot[]=board.areas.find((a:any)=>a.id===areaId).slots;
  assert.deepEqual(slots.map(s=>s.id),names.map(n=>prefix+n),areaId);
  for(const s of slots)assert.equal(s.label,spaces.find((x:any)=>x.slotId===s.id)?.label,s.id);
  const area=def.frames[0].areas.find((a:any)=>a.id===areaId);
  assert.equal(area.addressing.kind,'named-enumeration',areaId);
  assert.deepEqual(area.addresses.map((a:any)=>a.slotId),names.map(n=>prefix+n),areaId);
 }
 // 실물: 기본 행동은 왼쪽 세로줄 6칸, 오른쪽 세로줄 4칸(왼줄 3~6번째 높이). 확장판은 한 줄.
 const base:Slot[]=board.areas.find((a:any)=>a.id==='base-actions').slots,left=base.slice(0,6),right=base.slice(6);
 assert.ok(left.every(s=>s.x===left[0].x)&&right.every(s=>s.x===right[0].x)&&right[0].x>left[0].x);
 assert.ok(left.every((s,i)=>i===0||s.y>left[i-1].y));
 assert.deepEqual(right.map(s=>s.y),left.slice(2).map(s=>s.y));
 for(const id of ['three-player-extension','four-player-extension']){const ss:Slot[]=board.areas.find((a:any)=>a.id===id).slots;assert.ok(ss.every((s,i)=>s.x===ss[0].x&&(i===0||s.y>=ss[i-1].y+ss[i-1].h)),id);}
});

test('every old Agricola action slot ID maps to exactly one new slot on the current board',()=>{
 const board=read('public/game-art/real-boards/agricola/board.json'),ids=new Set(board.areas.flatMap((a:any)=>a.slots.map((s:any)=>s.id)));
 const entry=(renames as any).entries.find((e:any)=>e.gameId==='agricola');
 assert.equal(entry.slots.length,26);
 assert.equal(new Set(entry.slots.map((s:any)=>s.from)).size,26);assert.equal(new Set(entry.slots.map((s:any)=>s.to)).size,26);
 for(const {from,to} of entry.slots){assert.match(from,/^agricola-(base-actions|two-player-action-tile|three-four-action-tile|three-player-extension|four-player-extension)-r\d+-c\d+$/);assert.ok(!ids.has(from),from);assert.ok(ids.has(to),to);}
 const text=readFileSync(new URL('../public/game-art/real-boards/agricola/board.json',import.meta.url),'utf8');
 for(const {from} of entry.slots)assert.ok(!text.includes('"'+from+'"'),from);
});
