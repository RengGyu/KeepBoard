import type {ObservedStateStructure,ObservedStateStructureView,ObservedStructurePart,ObservedGridDirection} from './observedStructure';
import type {StateTemplateMember} from './stateTemplateProjection';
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
/** Candidate rows/columns use only a complete declared observed grid and known live rule values. */
export function resolveObservedGridDirection(structure:ObservedStateStructure,members:readonly StateTemplateMember[],rule:{propertyId:string;direction:'ascending'|'descending'}|undefined):ObservedGridDirection{
 const grid=structure.grid;if(!rule)return {status:'no-rule',axis:null,basis:null,lines:[],candidates:[]};
 if(!grid||grid.rows<2||grid.columns<2||grid.cells.length!==structure.memberRefs.length||new Set(grid.cells.map(c=>c.row+':'+c.column)).size!==grid.cells.length)return {status:'no-grid',axis:null,basis:null,lines:[],candidates:[]};
 const byRef=new Map(members.map(m=>[m.observationRef,m])),candidates=(['rows','columns'] as const).map(axis=>{const count=axis==='rows'?grid.rows:grid.columns,lines=Array.from({length:count},(_,i)=>grid.cells.filter(c=>(axis==='rows'?c.row:c.column)===i+1).sort((a,b)=>axis==='rows'?a.column-b.column:a.row-b.row).map(c=>c.observationRef));let known=lines.every(line=>line.length>=2),valid=true;
  for(const refs of lines){const values=refs.map(ref=>byRef.get(ref)?.effectiveValues?.[rule.propertyId]);if(values.some(v=>v?.status!=='known'||typeof v.value!=='number'))known=false;else if(values.some((v,i)=>i>0&&((v!.value as number)-(values[i-1]!.value as number))*(rule.direction==='ascending'?1:-1)<0))valid=false;}
  return {axis,lines,satisfies:known?valid:null};});
 const yes=candidates.filter(c=>c.satisfies===true);if(candidates.some(c=>c.satisfies===null))return {status:'unknown',axis:null,basis:null,lines:[],candidates};if(yes.length===1)return {status:'resolved',axis:yes[0].axis,basis:'rule-direction',lines:yes[0].lines,candidates};return {status:yes.length===2?'both':'neither',axis:null,basis:null,lines:[],candidates};
}
