import {observationOverlap} from '../shared/scanObservation';
import type {Assertion, Session, Value} from '../shared/types';
import type {SaveIntent,StagedPhotoSave} from '../shared/saveIntent';

type Field = Pick<Assertion, 'field'|'ownerId'|'value'>;
type RecordValue = Record<string, any>;
const equal = (a:unknown,b:unknown) => JSON.stringify(a) === JSON.stringify(b);
const object = (v:unknown): v is RecordValue => !!v && typeof v==='object' && !Array.isArray(v);
export const sameReadingField = (a:Pick<Field,'field'|'ownerId'>,b:Pick<Field,'field'|'ownerId'>) => a.field===b.field && a.ownerId===b.ownerId;

export function withoutPreviewFields(session:Session,fields:Field[]):Session {
 return {...session,assertions:session.assertions.filter(a=>!fields.some(f=>sameReadingField(f,a)))};
}
export function originalProjectionSession(current:Session,original:Session,preview:StagedPhotoSave['provisional']):Session {
 if(!preview)return current;
 return {...current,assertions:[...withoutPreviewFields(current,preview.fields).assertions,...original.assertions.filter(a=>preview.fields.some(f=>sameReadingField(f,a)))]};
}

// When a new Save supersedes a pending high result, its input may contain only the last
// durable board plus explicit user corrections. The superseded low ledger remains intact.
export function supersedeProvisionalBoard(session:Session,intent:SaveIntent){
 const fields=intent.staged?.provisional?.fields;
 if(!fields)return;
 const seed=session.snapshots.find(s=>s.saveIntentId===intent.id&&!s.analysisJobId);
 const preserved=session.assertions.filter(a=>!fields.some(f=>sameReadingField(f,a)));
 for(const field of fields){
  const original=seed?.assertions.filter(a=>sameReadingField(a,field))??[];
  const accepted=original.filter(a=>a.status==='accepted').at(-1);
  const edited=session.assertions.filter(a=>a.status==='accepted'&&sameReadingField(a,field)).at(-1);
  if(!edited||equal(field.value,edited.value)){preserved.push(...original);continue;}
  const value=reconcileProvisionalValue(field.value,edited.value,accepted?.value??emptyProvisionalRecord(field.value),accepted?.value);
  preserved.push(...original.filter(a=>a!==accepted),{...edited,value});
 }
 session.assertions=preserved;
}

/** Only the difference from the visible low value is user input. Unedited low properties never take precedence over high. */
function editDelta(before:any, edited:any, accurate:any):any {
 if(equal(before,edited))return accurate;
 if(!object(before)||!object(edited)||!object(accurate))return structuredClone(edited);
 const next={...accurate};
 for(const key of new Set([...Object.keys(before),...Object.keys(edited)])){
  if(!Object.hasOwn(edited,key)){delete next[key];continue;}
  if(!equal(before[key],edited[key]))next[key]=editDelta(before[key],edited[key],accurate[key]);
 }
 return next;
}
function pieces(record:RecordValue):RecordValue[] {
 return record.pieces??record.components??[...(record.groups??[]).flatMap((g:RecordValue)=>g.tiles),...(record.loose??[])];
}
function sameSource(a:RecordValue,b:RecordValue){
 const source=a.evidenceId??a.evidenceIds?.[0];
 return !!source && source===(b.evidenceId??b.evidenceIds?.[0]) && (a.kind??a.componentId)===(b.kind??b.componentId);
}
function matches(low:RecordValue,candidates:RecordValue[],lowPieces:RecordValue[],originalIds:Set<string>){
 const exact=candidates.find(p=>p.id===low.id);
 if(exact||originalIds.has(low.id))return exact;
 const same=candidates.filter(p=>sameSource(low,p)),other=lowPieces.filter(p=>sameSource(low,p));
 const overlaps=(a:RecordValue,b:RecordValue)=>!!a.region&&!!b.region&&observationOverlap(a.region,b.region)>=.7;
 const possible=same.filter(p=>overlaps(low,p));
 if(possible.length===1&&other.filter(p=>overlaps(p,possible[0])).length===1)return possible[0];
 if(same.length===1&&other.length===1&&(!low.region||!same[0].region))return same[0];
}
export function emptyProvisionalRecord(value:Value):Value {
 if(!object(value))return null;
 const record:RecordValue=value;
 if(Array.isArray(record.pieces))return {...record,pieces:[]};
 if(Array.isArray(record.components))return {...record,components:[]};
 if(Array.isArray(record.loose))return {...record,groups:[],loose:[]};
 return null;
}
export function reconcileProvisionalValue(low:Value, live:Value, high:Value, original?:Value):Value {
 if(equal(low,live))return high;
 if(!object(low)||!object(live)||!object(high)||!('pieces' in low||'components' in low||'loose' in low))return editDelta(low,live,high);
 const result:RecordValue=structuredClone(high),lowRecord:RecordValue=low,editedRecord:RecordValue=live;
 const previous=pieces(lowRecord),edited=pieces(editedRecord),accurate=pieces(result);
 const originalIds=new Set<string>(object(original)?pieces(original).map(p=>p.id):[]);
 const byLow=new Map<string,RecordValue>(),replacements=new Map<string,RecordValue|null>(),extras:RecordValue[]=[];
 for(const old of previous){
  const physical=matches(old,accurate,previous,originalIds),manual=edited.find(p=>p.id===old.id);
  if(physical)byLow.set(old.id,physical);
  if(!manual){if(physical)replacements.set(physical.id,null);continue;}
  if(equal(old,manual))continue;
  if(physical)replacements.set(physical.id,{...editDelta(old,manual,physical),id:physical.id});
  else {
   // Unresolved correspondence: keep the actual edited object separately, keeping its original ID.
   // The raw high detection remains intact even when observations are indistinguishable.
   extras.push(structuredClone(manual));
  }
 }
 for(const manual of edited)if(!previous.some(p=>p.id===manual.id))extras.push(structuredClone(manual));
 const replace=(items:RecordValue[])=>items.flatMap(p=>replacements.has(p.id)?(replacements.get(p.id)??[]):[p]);
 if(result.pieces)result.pieces=[...replace(result.pieces),...extras];
 else if(result.components)result.components=[...replace(result.components),...extras];
 else {
  const groupLayout=(r:RecordValue)=>(r.groups??[]).map((g:RecordValue)=>({...g,tiles:g.tiles.map((p:RecordValue)=>p.id)}));
  result.groups=(result.groups??[]).map((g:RecordValue)=>({...g,tiles:replace(g.tiles)}));result.loose=[...replace(result.loose??[]),...extras];
  if(!equal(groupLayout(low),groupLayout(live))){
   const all=pieces(result),assigned=new Set<string>();
   result.groups=editedRecord.groups.map((g:RecordValue)=>({...g,tiles:g.tiles.flatMap((p:RecordValue)=>{
    const id=byLow.get(p.id)?.id??p.id,updated=all.find(v=>v.id===id)??p;
    assigned.add(updated.id);return [updated];
   })}));
   result.loose=all.filter(p=>!assigned.has(p.id));
  }
 }
 // Preserve manually edited record-level fields such as coverage without copying the provisional inventory.
 for(const key of Object.keys(editedRecord))if(!['pieces','components','groups','loose'].includes(key)&&!equal(lowRecord[key],editedRecord[key]))result[key]=editDelta(lowRecord[key],editedRecord[key],result[key]);
 return result as Value;
}
