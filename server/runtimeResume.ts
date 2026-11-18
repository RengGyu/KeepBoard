import {resumeRestoration} from './restorationState';
import {hasPhotoRecord} from '../shared/sessionSummary';
import {componentRecord} from '../shared/componentLinking.ts';
import {randomUUID} from 'node:crypto';
import type {GamePack,Session} from '../shared/types.ts';
import {privateField} from '../shared/privacy.ts';
import {latestSnapshot,inRoomScope,roomScopeKey} from '../shared/rooms.ts';
import {isTurnField} from './engine.ts';
import {normalizePreservations} from '../shared/preservations';

/** Explicit restore changes one visibility partition; opening a session never calls this. */
export function resumeSnapshot(session:Session,pack:GamePack,scope:'public'|'owner'='public',ownerId?:string,snapshotId?:string){
 if(scope==='owner'&&!session.players.some(p=>p.id===ownerId))throw new Error('복원할 플레이어를 지정하세요.');
 const key=scope==='public'?'public':ownerId!,saved=snapshotId?session.snapshots.find(s=>s.id===snapshotId&&(!s.savedScope?!session.room:roomScopeKey(s.savedScope)===key)):latestSnapshot(session,key);
 if(snapshotId&&!saved)throw new Error('선택한 범위의 저장본을 찾을 수 없습니다.');
 if(!saved){
  if(!hasPhotoRecord(session,scope==='owner'?ownerId:undefined))throw new Error('먼저 저장본을 만드세요.');
  // The current persisted photo record needs no fabricated snapshot, accepted fact or packed/restored flag.
  if(scope==='public'){session.stage='restore';session.captureEpoch=randomUUID();}
  if(scope==='public'&&!session.analysisSummaryOwnerId||scope==='owner'&&session.analysisSummaryOwnerId===ownerId){session.analysisSummary=undefined;session.analysisSummaryOwnerId=undefined;}
  return;
 }
 const assertion=(a:Session['assertions'][number])=>session.room?inRoomScope(pack,a,scope==='public'?'public':ownerId!):scope==='owner'?a.ownerId===ownerId&&privateField(pack,a.field):!privateField(pack,a.field);
 const photo=(e:Session['evidence'][number])=>scope==='owner'?e.ownerId===ownerId:!e.ownerId&&e.scope==='public';
 const preserve=(p:Session['preservations'][number])=>scope==='owner'?p.ownerId===ownerId:!p.ownerId;
 const currentPhotos=session.evidence.filter(e=>!photo(e)),restoredPhotos=saved.evidence.filter(photo);
 const restoredAssertions=structuredClone(saved.assertions.filter(assertion));
 // Only state effective when saved joins the current logical turn; purchase/history and candidates keep their original tags.
 for(const item of restoredAssertions)if(item.status==='accepted'&&item.basis!=='rule'&&item.turnInstanceId===saved.turnInstanceId&&isTurnField(pack.fields.find(field=>field.key===item.field)))item.turnInstanceId=session.turnInstanceId;
 const nextAssertions=[...session.assertions.filter(a=>!assertion(a)),...restoredAssertions];
 const identities=new Map<string,boolean>();
 for(const a of nextAssertions.filter(a=>a.status==='accepted'))for(const p of componentRecord(a)?.pieces??[]){
  // A saved pre-link source has no origin yet: its assertion/piece pair is the same identity later issued by linkComponents.
  const key=JSON.stringify([p.linkOrigin?.assertionId??a.id,p.linkOrigin?.pieceId??p.id,p.evidenceId]),linked=!!p.linkOrigin;
  if(identities.has(key)&&(linked||identities.get(key)))throw new Error('이 실물은 다른 영역으로 이동했어요. 현재 연결을 확인한 뒤 복원해 주세요.');
  identities.set(key,linked);
 }
 resumeRestoration(session,saved,key);
 session.assertions=nextAssertions;
 // Retained private assertions may cite a public original that is absent from the old public snapshot.
 const retainedRefs=new Set(session.assertions.filter(a=>!assertion(a)).flatMap(a=>a.evidenceIds));
 const retainedOriginals=session.evidence.filter(e=>retainedRefs.has(e.id));
 const restoredRefs=new Set(saved.assertions.filter(assertion).flatMap(a=>a.evidenceIds));
 const sharedOriginals=saved.evidence.filter(e=>e.scope==='public'&&!e.ownerId&&restoredRefs.has(e.id));
 session.evidence=[...new Map([...currentPhotos,...structuredClone(restoredPhotos),...retainedOriginals,...structuredClone(sharedOriginals)].map(e=>[e.id,e])).values()];
 session.preservations=[...normalizePreservations(session.preservations.filter(p=>!preserve(p))),...normalizePreservations(saved.preservations.filter(preserve)).map(p=>({...p,restored:false}))];
 if(scope==='owner'){
  if(saved.notes[ownerId!]===undefined)delete session.notes[ownerId!];else session.notes[ownerId!]=saved.notes[ownerId!];
 }else{
  if(saved.notes.public===undefined)delete session.notes.public;else session.notes.public=saved.notes.public;
  session.stage='restore';session.captureEpoch=randomUUID();
  // The explicit public restore retains the current logical turn; it is not a game action or a rewind.
 }
 if(scope==='public'&&!session.analysisSummaryOwnerId||scope==='owner'&&session.analysisSummaryOwnerId===ownerId){session.analysisSummary=undefined;session.analysisSummaryOwnerId=undefined;}
}
