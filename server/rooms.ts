import {sceneCommandsAlreadyApplied} from './restorationState';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import type {Request,Response} from 'express';
import type {GamePack,Player,Session,SessionView} from '../shared/types.ts';
import {fieldScope,type RoomAccess,type RoomMetadata} from '../shared/rooms.ts';
import {privateField,redactSession,redactView} from '../shared/privacy.ts';
import {recompute} from './engine.ts';
import {moveOnePhoneHands,redactRoomHands,roomHandOwner,ONE_PHONE_HAND_KEY} from '../shared/roomHands.ts';
import type {HandPrivacy} from '../shared/rooms.ts';

export class RoomError extends Error{constructor(message:string,readonly status=403){super(message);}}
interface RoomRecord extends RoomMetadata {invite:{token:string;code:string};members:{hash:string;playerId:string;role:'host'|'member'}[];createRequestId:string}
export const record=(s:Pick<Session,'room'>)=>s.room as RoomRecord|undefined;
const COOKIE='kb_device';
export function device(req:Request){const value=req.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);return value&&/^[a-f0-9]{64}$/.test(value)?value:undefined;}
export const deviceHash=(req:Request)=>{const v=device(req);return v?createHash('sha256').update(v).digest('hex'):undefined;};
export function ensureDevice(req:Request,res:Response){if(device(req))return;const secure=req.secure||req.get('x-forwarded-proto')==='https';res.append('Set-Cookie',`${COOKIE}=${randomBytes(32).toString('hex')}; HttpOnly; Path=/; SameSite=Lax; Max-Age=15552000${secure?'; Secure':''}`);}
export function actor(req:Request,s:Pick<Session,'room'>):RoomAccess{const room=record(s),hash=deviceHash(req),member=room?.members.find(m=>m.hash===hash);if(!room||!member)throw new RoomError('방에 먼저 참가해 주세요.');return {role:member.role,playerId:member.playerId,revisions:{public:room.revisions.public,roster:room.revisions.roster,[member.playerId]:room.revisions[member.playerId]}};}
export function playerName(input:unknown,seat:number){if(input!==undefined&&typeof input!=='string'||typeof input==='string'&&input.trim().length>40)throw new RoomError('이름은 40자 이내로 입력해 주세요.',400);return typeof input==='string'&&input.trim()?input.trim():`플레이어 ${seat}`;}
export function profile(input:unknown,seat=1):Pick<Player,'name'|'color'>{const p=input as Player;if(!p||typeof p.color!=='string'||!/^#[a-fA-F0-9]{6}$/.test(p.color))throw new RoomError('이름과 색을 확인해 주세요.',400);return {name:playerName(p.name,seat),color:p.color.toLowerCase()};}
export function colorFree(s:Session,color:string,except?:string){if(s.players.some(p=>p.id!==except&&p.color.toLowerCase()===color))throw new RoomError('이미 선택한 색이에요. 다른 색을 골라 주세요.',409);}
export function newRoom(req:Request,capacity:unknown,hostId:string,requestId:unknown):RoomRecord{const hash=deviceHash(req);if(!hash)throw new RoomError('이 기기의 참가 정보를 먼저 준비해 주세요.');if(!Number.isInteger(capacity)||Number(capacity)<1||Number(capacity)>12||typeof requestId!=='string'||!requestId||requestId.length>100)throw new RoomError('인원과 생성 요청을 확인해 주세요.',400);return {version:'room-v1',capacity:Number(capacity),hostPlayerId:hostId,revisions:{public:0,[hostId]:0,roster:0},invite:{token:randomBytes(24).toString('hex'),code:[...randomBytes(8)].map(b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b&31]).join('')},members:[{hash,playerId:hostId,role:'host'}],createRequestId:requestId};}
export function publicMetadata(s:Session):RoomMetadata{const r=record(s)!;return {version:r.version,capacity:r.capacity,hostPlayerId:r.hostPlayerId,revisions:{public:r.revisions.public,roster:r.revisions.roster},...(r.handPrivacy?{handPrivacy:r.handPrivacy}:{}),...(r.seats?{seats:r.seats}:{})};}
export function writeScope(access:RoomAccess,s:Session,key:string){if(key==='public'?access.role!=='host':key!==access.playerId||!s.players.some(p=>p.id===key))throw new RoomError('이 기록은 수정할 수 없어요.');}
export function expected(s:Session,body:any,keys:Set<string>){for(const key of keys)if(!Number.isInteger(body.expectedRevisions?.[key])||body.expectedRevisions[key]!==s.room!.revisions[key])throw new RoomError('다른 창에서 바뀌었어요. 초안을 유지하고 최신 기록을 확인해 주세요.',409);}
export function bump(s:Session,keys:Set<string>){for(const key of keys)s.room!.revisions[key]=(s.room!.revisions[key]??0)+1;}
export function target(body:any){if(body.scope==='public'&&!body.ownerId)return 'public';if(body.scope==='owner'&&typeof body.ownerId==='string')return body.ownerId;throw new RoomError('저장·복원 범위를 확인해 주세요.',400);}
export function refsAllowed(value:unknown,ids:Set<string>){if(!value||typeof value!=='object')return;for(const [key,v]of Object.entries(value)){if(key==='evidenceId'&&v!==null&&typeof v==='string'&&!ids.has(v)||key==='evidenceIds'&&Array.isArray(v)&&v.some(id=>typeof id!=='string'||!ids.has(id)))throw new RoomError('이 영역에서 사용할 수 없는 사진 근거입니다.');refsAllowed(v,ids);}}
export function authorizeRoom(req:Request,s:Session,pack:GamePack){const a=actor(req,s),body=req.body??{},keys=new Set<string>();const add=(key:string)=>{writeScope(a,s,key);keys.add(key);};
 const seatRoom=record(s)?.seats==='pick';
 // 초대 방의 패 기록(2026-12-14): 본인 패만 적는다. 방장은 "대신 찍기"(proxy:true)로 다른 사람 패를 적을 수 있다(적은 사람으로 남는다). 리비전 대신 통째로 바꾼다.
 if(req.path.includes('/hands/')){if(!seatRoom)throw new RoomError('이 방에서는 패를 적을 수 없어요.',409);const owner=String(req.params.playerId);if(!s.players.some(p=>p.id===owner))throw new RoomError('플레이어를 찾을 수 없어요.',404);if(owner!==a.playerId&&!(a.role==='host'&&body.proxy===true))throw new RoomError(a.role==='host'?'다른 사람 패는 "대신 찍기"를 체크한 뒤 적어 주세요.':'내 패만 적을 수 있어요.');keys.add(owner);return keys;}
 // 초대 방에서 간단 화면 메모(simple-board.*)는 공용 범위(방장)다. 패 칸은 패 경로로만 쓴다.
 const noteScope=(key:string)=>{if(seatRoom&&(roomHandOwner(key)!==undefined||key===ONE_PHONE_HAND_KEY))throw new RoomError('패는 패 기록으로 적어 주세요.');return seatRoom&&key.startsWith('simple-board.')?'public':key;};
 const field=(key:string,owner?:string,value?:unknown)=>{const scope=fieldScope(pack,key,owner);add(scope);refsAllowed(value,new Set(s.evidence.filter(e=>scope==='public'?!e.ownerId&&e.scope==='public':!e.ownerId&&e.scope==='public'||e.ownerId===scope).map(e=>e.id)));};
 if(req.path.includes('/privacy/')){if(req.params.ownerId&&req.params.ownerId!==a.playerId)throw new RoomError('내 비밀번호만 관리할 수 있어요.');if(req.method==='PUT'){add(a.playerId);expected(s,body,keys);}return keys;}
 if(req.method==='PATCH'&&req.path===`/api/sessions/${s.id}`){if(body.players!==undefined||body.room!==undefined||body.gamePack!==undefined||body.gamePackId!==undefined)throw new RoomError('참가자와 방 권한은 이 경로에서 바꿀 수 없어요.');if(body.name!==undefined||body.stage!==undefined)add('public');for(const key of Object.keys(body.notes??{}))add(noteScope(key));if(body.sceneCommands!==undefined&&!Array.isArray(body.sceneCommands))throw new RoomError('장면 명령 배열을 확인하세요.',400);for(const c of body.sceneCommands??[])add(c?.scopeKey);for(const x of body.answers??[])field(x.field,x.ownerId,x.value);for(const x of body.assertions??[]){const old=s.assertions.find(y=>y.id===x.id);if(!old)throw new RoomError('기존 후보를 확인해 주세요.',404);field(old.field,old.ownerId);field(x.field??old.field,x.ownerId??old.ownerId,x.value??old.value);}}
 else if(req.path.endsWith('/evidence')&&req.method==='POST'){const source=s.evidence.find(e=>e.id===body.sourceEvidenceId);if(body.sourceEvidenceId&&!source)throw new RoomError('사진을 찾을 수 없어요.',404);add(source?.ownerId??(source?'public':body.scope==='player'?body.ownerId:'public'));}
 else if(req.params.evidenceId){const e=s.evidence.find(e=>e.id===req.params.evidenceId);if(!e)throw new RoomError('사진을 찾을 수 없어요.',404);add(e.ownerId??'public');}
 else if(req.path.endsWith('/analyze')){const key=target(body);add(key);if(!Array.isArray(body.evidenceIds)||!body.evidenceIds.length)throw new RoomError('읽을 사진을 선택해 주세요.',400);const es=s.evidence.filter(e=>body.evidenceIds.includes(e.id));if(es.length!==new Set(body.evidenceIds).size||es.some(e=>(e.ownerId??'public')!==key))throw new RoomError('다른 영역의 사진은 함께 읽을 수 없어요.');}
 else if(req.path.endsWith('/component-links')){const source=s.assertions.find(x=>x.id===body.sourceAssertionId);if(!source)throw new RoomError('원본 후보를 찾을 수 없어요.',404);if(privateField(pack,source.field)&&source.ownerId!==a.playerId)throw new RoomError('내 개인 기록만 연결할 수 있어요.');field(body.target?.field,body.target?.ownerId,body.corrections);if(source.status==='accepted')field(source.field,source.ownerId);}
 else if(req.params.assertionId){const x=s.assertions.find(x=>x.id===req.params.assertionId);if(!x)throw new RoomError('후보를 찾을 수 없어요.',404);field(x.field,x.ownerId,x.value);}
 else if(req.params.preservationId){const x=s.preservations.find(x=>x.id===req.params.preservationId);if(!x)throw new RoomError('보관 항목을 찾을 수 없어요.',404);add(x.ownerId??'public');}
 else if(req.path.endsWith('/commit')||req.path.endsWith('/resume'))add(target(body));
 else if(req.path.endsWith('/next-turn'))add('public');
 else if(req.path.endsWith('/me')){colorFree(s,profile(body).color,a.playerId);keys.add('roster');}
 else throw new RoomError('허용하지 않은 방 변경입니다.');
 if(req.method==='PATCH'&&req.path===`/api/sessions/${s.id}`&&sceneCommandsAlreadyApplied(s,body.sceneCommands,body))return new Set<string>();expected(s,body,keys);return keys;
}
export function roomInput(s:Session,pack:GamePack,access:RoomAccess,unlocked:Set<string>,configured:Set<string>,publicOnly=false){const other=new Set(s.players.filter(p=>publicOnly||p.id!==access.playerId||configured.has(p.id)&&!unlocked.has(p.id)).map(p=>p.id));const copy=redactSession(s,pack,other,new Set());copy.room=publicMetadata(s);copy.activity=[];if(copy.saveIntents)copy.saveIntents=copy.saveIntents.filter(i=>i.scopeKey==='public'||!publicOnly&&i.scopeKey===access.playerId);copy.snapshots=copy.snapshots.filter(x=>!x.savedScope||x.savedScope.scope==='public'||!publicOnly&&x.savedScope.ownerId===access.playerId);
 // 초대 방의 패(2026-12-14): 볼 수 없는 패는 장수만 남긴다. 한 휴대폰 때의 메모(저장본에 남은 것)는 비밀 방에서 방장에게만 간다.
 const r=record(s);if(r?.seats==='pick'){const viewer=publicOnly?undefined:access.playerId,locked=(o:string)=>configured.has(o)&&!unlocked.has(o);
  const hide=(notes:Record<string,string>)=>{const out=redactRoomHands(notes,r.handPrivacy,viewer,locked);if(out[ONE_PHONE_HAND_KEY]!==undefined&&(r.handPrivacy!=='open'||publicOnly)&&(access.role!=='host'||publicOnly)){const copy={...out};delete copy[ONE_PHONE_HAND_KEY];return copy;}return out;};
  copy.notes=hide(copy.notes);copy.snapshots=copy.snapshots.map(x=>({...x,notes:hide(x.notes)}));}
 return copy;}
export function roomView(s:Session,pack:GamePack,access:RoomAccess,unlocked:Set<string>,configured:Set<string>):SessionView{const copy=roomInput(s,pack,access,unlocked,configured),view=recompute(copy,structuredClone(pack)),protectedOwners=new Set(s.players.filter(p=>p.id!==access.playerId||configured.has(p.id)).map(p=>p.id));const visible=redactView(view,protectedOwners,unlocked.has(access.playerId)?new Set([access.playerId]):new Set());visible.questions=visible.questions.filter(q=>!q.ownerId||q.ownerId===access.playerId);visible.actions=visible.actions?.filter(q=>!q.ownerId||q.ownerId===access.playerId);visible.userQuestions=visible.userQuestions?.filter(q=>q.scopeKey==='public'||q.scopeKey===access.playerId);visible.diagnostics=visible.diagnostics?.filter(q=>q.scopeKey==='public'||q.scopeKey===access.playerId);return {...visible,ready:visible.questions.length===0,progress:{resolved:0,total:visible.questions.length},roomAccess:access};}
export function join(req:Request,s:Session,input:any){const r=record(s)!,hash=deviceHash(req);if(!hash)throw new RoomError('이 기기의 참가 정보를 준비해 주세요.');if(r.members.some(m=>m.hash===hash))return;
 // 저장한 보드에서 만든 초대 방: 새 플레이어를 만들지 않고 빈 자리를 고른다. 한 자리는 한 기기만(차례 대기열 안에서 확인한다).
 if(r.seats==='pick'){const id=input?.playerId;if(typeof id!=='string'||!id)throw new RoomError('내 자리를 골라 주세요.',400);if(!s.players.some(p=>p.id===id))throw new RoomError('그 자리를 찾을 수 없어요.',400);if(r.members.some(m=>m.playerId===id))throw new RoomError('이미 다른 사람이 고른 자리예요.',409);r.members.push({hash,playerId:id,role:'member'});r.revisions[id]??=0;r.revisions.roster++;return;}
 if(input.role!==undefined||input.playerId!==undefined||input.ownerId!==undefined)throw new RoomError('다른 참가자를 선택할 수 없어요.');if(s.players.length>=r.capacity)throw new RoomError('방 정원이 찼어요.',409);const p={id:randomUUID(),...profile(input,s.players.length+1)};colorFree(s,p.color);s.players.push(p);r.members.push({hash,playerId:p.id,role:'member'});r.revisions[p.id]=0;r.revisions.roster++;}

/**
 * 저장한 보드를 초대 방으로 바꾼다(사용자 요청 2026-12-14). 자리는 보드의 플레이어 그대로이고, 참가자는 빈 자리를 고른다(seats:'pick').
 * 이 기기가 방장이 되어 hostPlayerId 자리에 앉는다. 한 휴대폰에서 적던 패는 플레이어별 칸으로 옮기고 적은 사람은 방장으로 둔다.
 */
export function roomFromBoard(req:Request,s:Session,handPrivacy:unknown,hostPlayerId:unknown,taken:(code:string)=>boolean):RoomRecord{
 const hash=deviceHash(req);if(!hash)throw new RoomError('이 기기의 참가 정보를 먼저 준비해 주세요.');
 if(handPrivacy!=='secret'&&handPrivacy!=='open')throw new RoomError('패를 누가 볼지 골라 주세요.',400);
 if(typeof hostPlayerId!=='string'||!s.players.some(p=>p.id===hostPlayerId))throw new RoomError('내 자리를 골라 주세요.',400);
 if(!s.snapshots.length)throw new RoomError('보드를 저장한 뒤에 초대할 수 있어요.',409);
 let invite=newRoom(req,s.players.length,hostPlayerId,'invite-after-save').invite;while(taken(invite.code))invite=newRoom(req,s.players.length,hostPlayerId,'invite-after-save').invite;
 const room:RoomRecord={version:'room-v1',capacity:s.players.length,hostPlayerId,revisions:{public:0,roster:0,...Object.fromEntries(s.players.map(p=>[p.id,0]))},invite,members:[{hash,playerId:hostPlayerId,role:'host'}],createRequestId:'invite-after-save',handPrivacy:handPrivacy as HandPrivacy,seats:'pick'};
 moveOnePhoneHands(s.notes,s.players.map(p=>p.id),hostPlayerId,new Date().toISOString());
 return room;
}
