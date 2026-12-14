import type {GamePack,Session,Snapshot} from './types';
/** 패를 누가 보나(방장이 방을 만들 때 고른다): secret=본인만(방장도 장수만), open=모두. */
export type HandPrivacy='secret'|'open';
/** handPrivacy·seats는 저장한 보드에서 만든 초대 방에만 있다(2026-12-14). 없는 예전 방은 예전 그대로다. */
export interface RoomMetadata {version:'room-v1';capacity:number;hostPlayerId:string;revisions:Record<string,number>;handPrivacy?:HandPrivacy;seats?:'pick'}
export interface RoomAccess {role:'host'|'member';playerId:string;revisions:Record<string,number>}
export interface SavedScope {scope:'public'|'owner';ownerId?:string}
export const roomScopeKey=(scope:SavedScope)=>scope.scope==='public'?'public':scope.ownerId!;
export function fieldScope(pack:GamePack,field:string,ownerId?:string){const f=pack.fields.find(f=>f.key===field);if(!f)throw new Error('알 수 없는 필드입니다.');if(f.scope==='public'){if(ownerId)throw new Error('공용 필드에는 소유자를 지정하지 마세요.');return 'public';}if(!ownerId)throw new Error('플레이어를 지정하세요.');return ownerId;}
export function inRoomScope(pack:GamePack,item:{field:string;ownerId?:string},key:string){return fieldScope(pack,item.field,item.ownerId)===key;}
export function latestSnapshot(session:Session,key?:string):Snapshot|undefined{return [...session.snapshots].reverse().find(s=>s.savedScope?roomScopeKey(s.savedScope)===(key??'public'):!session.room);}
