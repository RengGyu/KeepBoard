import type {ObservedStateStructure,ObservedStateStructureView,ObservedStructurePart,ObservedGridDirection,ObservedLineAxis,ObservedLineDirection} from './observedStructure';
import type {StateTemplateMember} from './stateTemplateProjection';
import type {ObservationBox} from './lightweightRecognition';
export const observedStructureSourceKey=(s:ObservedStateStructure)=>JSON.stringify([s.ref.templateSHA,s.ref.taskId,s.imageIndex,s.ref.evidenceId,s.ref.inputId,s.ref.inputSHA,s.ref.sourceSHA,s.ref.captureEpoch,s.ref.partition,s.ref.ownerId]);
/** Strict set inclusion only. Equal/crossing claims never gain a first-writer parent. */
export function observedNesting(structures:readonly ObservedStateStructure[]){
 const sets=structures.map(s=>new Set(s.memberRefs)),conflicts=new Map<string,Set<string>>(structures.map(s=>[s.id,new Set()])),parents=new Map<string,string|null>();
 const same=(i:number,j:number)=>observedStructureSourceKey(structures[i])===observedStructureSourceKey(structures[j]),subset=(i:number,j:number)=>sets[i].size<sets[j].size&&[...sets[i]].every(ref=>sets[j].has(ref));
 for(let i=0;i<structures.length;i++)for(let j=i+1;j<structures.length;j++)if(same(i,j)&&!subset(i,j)&&!subset(j,i))for(const ref of sets[i])if(sets[j].has(ref)){conflicts.get(structures[i].id)!.add(ref);conflicts.get(structures[j].id)!.add(ref);}
 const contested=new Map<string,Set<string>>();for(const s of structures){const key=observedStructureSourceKey(s),refs=contested.get(key)??new Set<string>();for(const ref of conflicts.get(s.id)!)refs.add(ref);contested.set(key,refs);}for(const s of structures)for(const ref of s.memberRefs)if(contested.get(observedStructureSourceKey(s))?.has(ref))conflicts.get(s.id)!.add(ref);
 for(let i=0;i<structures.length;i++){const candidates=structures.map((s,j)=>({s,j})).filter(({j})=>same(i,j)&&subset(i,j)),min=Math.min(...candidates.map(({j})=>sets[j].size)),closest=candidates.filter(({j})=>sets[j].size===min);parents.set(structures[i].id,closest.length===1?closest[0].s.id:null);}
 return {conflicts,parents};
}
export function nestObservedViews(views:ObservedStateStructureView[],structures:readonly ObservedStateStructure[]){
 const {parents}=observedNesting(structures),byId=new Map(views.map(v=>[v.structure.id,v]));
 for(const v of views){v.parentStructureId=parents.get(v.structure.id)??null;v.childStructureIds=views.filter(c=>parents.get(c.structure.id)===v.structure.id).map(c=>c.structure.id);v.allMembers=[...v.members];}
 for(const v of views){const children=v.childStructureIds!.map(id=>byId.get(id)!),childRefs=new Set(children.flatMap(c=>c.structure.memberRefs));v.members=v.members.filter(m=>!childRefs.has(m.observationRef??''));v.displayMembers=v.displayMembers.filter(m=>!childRefs.has(m.observationRef??''));const direct=new Map(v.members.map(m=>[m.observationRef,m])),seen=new Set<string>(),parts:ObservedStructurePart[]=[];
  for(const ref of v.structure.memberRefs){const child=children.find(c=>c.structure.memberRefs.includes(ref));if(child){if(!seen.has(child.structure.id)){parts.push({kind:'structure',structureId:child.structure.id});seen.add(child.structure.id);}}else if(direct.has(ref))parts.push({kind:'member',member:direct.get(ref)!});}v.parts=parts;
 }
 return views;
}
export type ObservedInputBoxes=ReadonlyMap<string,ReadonlyMap<string,ObservationBox|null>>;
export const OBSERVED_AXIS_RANGE_RATIO=2;
const AXIS_EPSILON=1e-9;
/** Uses centers only, with an explicit dominance threshold independent of structure labels. */
export function resolveObservedLineAxis(centers:readonly {x:number;y:number}[]):ObservedLineAxis {
 const valid=centers.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)),range=(axis:'x'|'y')=>valid&&centers.length?Math.max(...centers.map(p=>p[axis]))-Math.min(...centers.map(p=>p[axis])):0,xRange=range('x'),yRange=range('y');
 const axis=centers.length<2?null:xRange>AXIS_EPSILON&&xRange>=OBSERVED_AXIS_RANGE_RATIO*yRange?'x':yRange>AXIS_EPSILON&&yRange>=OBSERVED_AXIS_RANGE_RATIO*xRange?'y':null;
 return {status:axis?'resolved':'ambiguous',axis,xRange,yRange,rangeRatioThreshold:OBSERVED_AXIS_RANGE_RATIO};
}
/** The two candidates preserve membership; values are checked, never sorted. */
export function resolveObservedLineDirection(members:readonly StateTemplateMember[],rule:{propertyId:string;direction:'ascending'|'descending'}|undefined):ObservedLineDirection {
 if(!rule)return {status:'no-rule',orientation:null,basis:null,candidates:[]};
 const candidates=(['forward','reverse']as const).map(orientation=>{const sequence=orientation==='forward'?[...members]:[...members].reverse(),values=sequence.map(m=>m.effectiveValues?.[rule.propertyId]),known=values.length>0&&values.every(v=>v?.status==='known'&&typeof v.value==='number'&&Number.isFinite(v.value)),satisfies=known?!values.some((v,i)=>i>0&&((v!.value as number)-(values[i-1]!.value as number))*(rule.direction==='ascending'?1:-1)<0):null;return {orientation,satisfies};}),yes=candidates.filter(c=>c.satisfies===true);
 if(candidates.some(c=>c.satisfies===null))return {status:'unknown',orientation:null,basis:null,candidates};
 return yes.length===1?{status:'resolved',orientation:yes[0].orientation,basis:'rule-direction',candidates}:{status:yes.length===2?'both':'neither',orientation:null,basis:null,candidates};
}
/** Display-only ordering of immediate parts. Boxes stay in their original input frame. */
export function applyObservedInputOrder(views:ObservedStateStructureView[],inputBoxes:ObservedInputBoxes){
 const qualified=(v:ObservedStateStructureView)=>JSON.stringify([observedStructureSourceKey(v.structure),v.structure.id]),byId=new Map(views.map(v=>[qualified(v),v]));
 const valid=(b:ObservationBox|null|undefined):b is ObservationBox=>!!b&&[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.x>=0&&b.y>=0&&b.width>0&&b.height>0&&b.x+b.width<=1+AXIS_EPSILON&&b.y+b.height<=1+AXIS_EPSILON;
 for(const v of views){
  const s=v.structure;if(s.kind!=='row'&&s.kind!=='column'||s.grid)continue;
  const members=v.allMembers??v.members,boxes=inputBoxes.get(observedStructureSourceKey(s)),parts=v.parts??v.members.map(member=>({kind:'member' as const,member}));
  const unresolved=(reason:string)=>{v.displayOrder={status:s.order==='observed'?'observed':'unknown',basis:s.order==='observed'?'model-observed':null,axis:null,reason};};
  const issue=(reason:string)=>v.issues.push({kind:'address',slotIds:[],observationRefs:[...s.memberRefs],reason,status:'unknown'});
  if(s.ref.imageIndex!==s.imageIndex||members.length!==s.memberRefs.length||new Set(members.map(m=>JSON.stringify([m.assertionId,m.pieceId]))).size!==members.length||new Set(members.map(m=>m.observationRef)).size!==s.memberRefs.length||members.some(m=>m.taskId!==s.ref.taskId||!s.memberRefs.includes(m.observationRef??''))){unresolved('incomplete-source-members');continue;}
  if(!boxes||s.memberRefs.some(ref=>!valid(boxes.get(ref)))){unresolved('missing-or-invalid-input-box');continue;}
  const positioned=parts.map(part=>{
   const child=part.kind==='structure'?byId.get(JSON.stringify([observedStructureSourceKey(s),part.structureId])):undefined,refs=part.kind==='member'?[part.member.observationRef!]:child?.structure.memberRefs??[];
   if(!refs.length||refs.some(ref=>!s.memberRefs.includes(ref)))return null;
   const bs=refs.map(ref=>boxes.get(ref)!),center=(axis:'x'|'y')=>(Math.min(...bs.map(b=>b![axis]))+Math.max(...bs.map(b=>b![axis]+b![axis==='x'?'width':'height'])))/2;
   return {part,center:{x:center('x'),y:center('y')},refs};
  });
  if(positioned.some(p=>p===null)||positioned.flatMap(p=>p?.refs??[]).length!==s.memberRefs.length){unresolved('incomplete-nested-parts');continue;}
  const points=positioned.filter((p):p is NonNullable<typeof p>=>p!==null),axisEvidence=resolveObservedLineAxis(points.map(p=>p.center)),axis=axisEvidence.axis;
  if(!axis){v.displayOrder={status:'unknown',basis:null,axis:null,axisEvidence,reason:'ambiguous-input-axis'};issue('observed-axis-unconfirmed');continue;}
  const mismatch=(s.kind==='row'?'x':'y')!==axis,deltas=points.slice(1).map((p,i)=>p.center[axis]-points[i].center[axis]),monotonic=deltas.every(d=>d>=-AXIS_EPSILON)||deltas.every(d=>d<=AXIS_EPSILON);
  if(mismatch)issue('observed-kind-axis-mismatch');
  if(s.order==='observed'){
   if(!monotonic)issue('observed-order-geometry-conflict');
   v.displayOrder={status:mismatch||!monotonic?'conflict':'observed',basis:'model-observed',axis,axisEvidence,reason:!monotonic?'nonmonotonic-observed-order':mismatch?'kind-axis-mismatch':null};continue;
  }
  if(mismatch){v.displayOrder={status:'conflict',basis:null,axis,axisEvidence,reason:'kind-axis-mismatch'};continue;}
  const sorted=[...points].sort((a,b)=>a.center[axis]-b.center[axis]),tied=sorted.some((p,i)=>i>0&&Math.abs(p.center[axis]-sorted[i-1].center[axis])<=AXIS_EPSILON);
  if(tied){v.displayOrder={status:'unknown',basis:null,axis,axisEvidence,reason:'tied-axis-centers'};continue;}
  v.parts=sorted.map(p=>p.part);v.displayMembers=v.parts.flatMap(p=>p.kind==='member'?[p.member]:[]);v.displayOrder={status:'derived',basis:'input-geometry',axis,axisEvidence,reason:null};
 }
 return views;
}
/** Candidate rows/columns use only a complete declared observed grid and known live rule values. */
export function resolveObservedGridDirection(structure:ObservedStateStructure,members:readonly StateTemplateMember[],rule:{propertyId:string;direction:'ascending'|'descending'}|undefined):ObservedGridDirection{
 const grid=structure.grid;if(!rule)return {status:'no-rule',axis:null,basis:null,lines:[],candidates:[]};
 if(!grid||grid.rows<2||grid.columns<2||grid.cells.length!==structure.memberRefs.length||new Set(grid.cells.map(c=>c.row+':'+c.column)).size!==grid.cells.length)return {status:'no-grid',axis:null,basis:null,lines:[],candidates:[]};
 const byRef=new Map(members.map(m=>[m.observationRef,m])),candidates=(['rows','columns'] as const).map(axis=>{const count=axis==='rows'?grid.rows:grid.columns,lines=Array.from({length:count},(_,i)=>grid.cells.filter(c=>(axis==='rows'?c.row:c.column)===i+1).sort((a,b)=>axis==='rows'?a.column-b.column:a.row-b.row).map(c=>c.observationRef));let known=lines.every(line=>line.length>=2),valid=true;
  for(const refs of lines){const values=refs.map(ref=>byRef.get(ref)?.effectiveValues?.[rule.propertyId]);if(values.some(v=>v?.status!=='known'||typeof v.value!=='number'))known=false;else if(values.some((v,i)=>i>0&&((v!.value as number)-(values[i-1]!.value as number))*(rule.direction==='ascending'?1:-1)<0))valid=false;}
  return {axis,lines,satisfies:known?valid:null};});
 const yes=candidates.filter(c=>c.satisfies===true);if(candidates.some(c=>c.satisfies===null))return {status:'unknown',axis:null,basis:null,lines:[],candidates};if(yes.length===1)return {status:'resolved',axis:yes[0].axis,basis:'rule-direction',lines:yes[0].lines,candidates};return {status:yes.length===2?'both':'neither',axis:null,basis:null,lines:[],candidates};
}
