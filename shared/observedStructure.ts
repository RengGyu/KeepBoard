import type {SourcePointer} from './restorationProfile';
import type {ObservationRequest,ObservationResult,ObservationPartition,ObservationBox} from './lightweightRecognition';
import type {PhotoTransform} from './photoGeometry';import {mapObservationRegion} from './photoGeometry';
import type {StateTemplate,StateTemplateFilling,StateTemplateViolation} from './stateTemplate';
import type {StateTemplateMember} from './stateTemplateProjection';
import type {RuleDisplayGroup} from './ruleValues';
import {instanceSource,type StateTemplateInstanceRef} from './stateTemplateInstances';
import {sceneCanonical} from './restorationIdentity';
import type {GamePack} from './types';import type {PhotoDefinition} from './lightweightRecognition';

export type ObservedStructureKind='row'|'column'|'grid'|'cluster'|'pile';
export type ObservationStructureCheck=({kind:'structure-count';max:number}|{kind:'member-count';max:number}|{kind:'order';propertyId:string;direction:'ascending'|'descending'})&{effect:'question-only'};
export interface ObservationSemanticRegion {visibleCues?:string[];fixedValues?:null;id:string;label:string;areaIds:string[];partition:ObservationPartition;structureKinds:ObservedStructureKind[];anonymousUnit:'board'|'row'|'group'|null;restorePropertyIds:Record<string,string[]>;checks:ObservationStructureCheck[];evidence:{path:string;sources:SourcePointer[]}[];missing:{path:string;reason:string}[]}
export interface ObservationSemantics {missing?:{path:string;reason:string;sources:SourcePointer[]}[];version:'observation-first-semantics-v1';regions:ObservationSemanticRegion[]}
export type StateTemplateStructureRef=Omit<StateTemplateInstanceRef,'instanceId'|'typeId'>&{structureId:string};
export interface ObservedStateStructure {id:string;kind:ObservedStructureKind;imageIndex:number;inputRegion:ObservationBox|null;sourceRegion:ObservationBox|null;memberRefs:string[];order:'observed'|'unknown';grid:{rows:number;columns:number;cells:{observationRef:string;row:number;column:number}[]}|null;instanceId:string|null;labelSlotId:string|null;ref:StateTemplateStructureRef}
export type ObservedStructurePart={kind:'member';member:StateTemplateMember}|{kind:'structure';structureId:string};
export interface ObservedGridDirection {status:'resolved'|'both'|'neither'|'unknown'|'no-rule'|'no-grid';axis:'rows'|'columns'|null;basis:'rule-direction'|null;lines:string[][];candidates:{axis:'rows'|'columns';lines:string[][];satisfies:boolean|null}[]}
export interface ObservedLineAxis {status:'resolved'|'ambiguous';axis:'x'|'y'|null;xRange:number;yRange:number;rangeRatioThreshold:number}
export interface ObservedLineDirection {status:'resolved'|'both'|'neither'|'unknown'|'no-rule';orientation:'forward'|'reverse'|null;basis:'rule-direction'|null;candidates:{orientation:'forward'|'reverse';satisfies:boolean|null}[]}
export interface ObservedOrderRuleEvidence {source:'stored-request'|'current-pack';templateSHA:string;profileSHA:string|null;sourceAreaId:string|null;propertyId:string;direction:'ascending'|'descending'}
export interface ObservedDisplayOrder {axisEvidence?:ObservedLineAxis;status:'observed'|'derived'|'unknown'|'conflict';basis:'model-observed'|'input-geometry'|'rule-direction'|null;axis:'x'|'y'|null;reason:string|null}
export {resolveObservedGridDirection} from './observedStructureRelations';
export interface ObservedStateStructureView {declaredPartition?:ObservationPartition;userQuestions?:import('./readingInteraction').ReadingInteractionItem[];diagnostics?:import('./readingInteraction').ReadingInteractionItem[];orderRule?:ObservedOrderRuleEvidence;lineDirection?:ObservedLineDirection;displayOrder?:ObservedDisplayOrder;parentStructureId?:string|null;childStructureIds?:string[];allMembers?:StateTemplateMember[];parts?:ObservedStructurePart[];direction?:ObservedGridDirection;semanticRegionId?:string|null;name?:string|null;structure:ObservedStateStructure;members:StateTemplateMember[];displayMembers:StateTemplateMember[];ruleGroups:RuleDisplayGroup<StateTemplateMember>[];issues:StateTemplateViolation[]}
const kinds:ObservedStructureKind[]=['row','column','grid','cluster','pile'];
const object=(v:any)=>v&&typeof v==='object'&&!Array.isArray(v),exact=(v:any,keys:string[])=>object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function validateObservationSemantics(value:ObservationSemantics,pack:GamePack,definition?:PhotoDefinition):ObservationSemantics{
 if(value.version!=='observation-first-semantics-v1'||!Array.isArray(value.regions)||new Set(value.regions.map(r=>r.id)).size!==value.regions.length)throw Error('관측 의미의 버전·영역을 확인하세요.');
 for(const r of value.regions){if(!r.id||!r.label||!r.areaIds.length||r.areaIds.some(id=>!pack.runtime?.fieldBindings.some(b=>b.areaIds.includes(id)))||!['common_public','player_public','owner_private'].includes(r.partition)||!r.structureKinds.length||r.structureKinds.some(k=>!kinds.includes(k))||![null,'board','row','group'].includes(r.anonymousUnit)||!r.evidence.length)throw Error('관측 의미의 실제 영역·구조를 확인하세요.');
  for(const id of r.areaIds){const fields=pack.runtime!.fieldBindings.filter(b=>b.areaIds.includes(id)).map(b=>pack.fields.find(f=>f.key===b.key)!);if(!fields.some(f=>(f.scope==='public'?'common_public':f.visibility==='public'?'player_public':'owner_private')===r.partition))throw Error('관측 의미의 공개 범위를 확인하세요.');}
  const allowed=new Set(pack.runtime!.fieldBindings.filter(b=>b.areaIds.some(id=>r.areaIds.includes(id))).flatMap(b=>b.componentIds));
  for(const [component,ids] of Object.entries(r.restorePropertyIds))if(!allowed.has(component)||ids.some(id=>!definition?.components.find(c=>c.id===component)?.properties.some(p=>p.id===id&&p.acquisition==='visible')))throw Error('복원 속성의 원 구성물·가시 ID를 확인하세요.');
  for(const c of r.checks){if(c.effect!=='question-only'||!['structure-count','member-count','order'].includes(c.kind)||c.kind==='order'&&(!['ascending','descending'].includes(c.direction)||!Object.values(r.restorePropertyIds).some(ids=>ids.includes(c.propertyId)))||c.kind!=='order'&&(!Number.isSafeInteger(c.max)||c.max<0))throw Error('관측 검사 선언을 확인하세요.');}
  for(const e of r.evidence)if(!e.path||!e.sources.length||e.sources.some(s=>!s.id||!s.pointer||!s.sha256||!/^([a-f0-9]{64})$/.test(s.sha256)))throw Error('관측 의미 항목의 원명세 근거를 확인하세요.');
  if(r.missing.some(m=>!m.path||!m.reason))throw Error('미작성 의미의 이유를 확인하세요.');
 }
 return structuredClone(value);
}
/** Structure counts and membership are observation claims, never derived from template size. */
export function validateObservedStructures(wire:unknown,request:ObservationRequest,result:ObservationResult,filling:StateTemplateFilling,transforms:PhotoTransform[]=[]):ObservedStateStructure[]{
 const out:ObservedStateStructure[]=[],seen=new Set<string>(),conflicts=new Set<string>(),defer=(id:any,reason:string)=>filling.deferred.push({slotId:typeof id==='string'?'structure:'+id:null,reason});
 if(!Array.isArray(wire)||wire.length>512){defer(null,'invalid-observed-structures');return out;}
 for(const row of wire){if(typeof row?.id!=='string'||!/^[-a-zA-Z0-9_]{1,100}$/.test(row.id)){defer(null,'invalid-structure-id');continue;}if(seen.has(row.id)){conflicts.add(row.id);defer(row.id,'conflicting-structure-fragments');continue;}seen.add(row.id);
  const source=instanceSource(request,row.imageIndex,row.id,'observed-structure',transforms),members=Array.isArray(row.memberRefs)?row.memberRefs.map((ref:any)=>result.observations.find(o=>o.ref===ref)):[];
  if(!exact(row,['id','kind','imageIndex','box_1000','memberRefs','order','grid','instanceId','labelSlotId'])||!kinds.includes(row.kind)||!Number.isSafeInteger(row.imageIndex)||!source||!Array.isArray(row.memberRefs)||row.memberRefs.length>512||!row.memberRefs.length||new Set(row.memberRefs).size!==row.memberRefs.length||members.some((o:ObservationResult['observations'][number]|undefined)=>!o||o.imageIndex!==row.imageIndex)||new Set(members.map((o:ObservationResult['observations'][number]|undefined)=>o?.panelRef)).size>1||!['observed','unknown'].includes(row.order)||row.instanceId!==null&&typeof row.instanceId!=='string'||row.labelSlotId!==null&&typeof row.labelSlotId!=='string'){defer(row.id,'invalid-structure-members-or-source');continue;}
  let inputRegion:ObservationBox|null=null,sourceRegion:ObservationBox|null=null;const b=row.box_1000;
  if(b!==null){if(exact(b,['ymin','xmin','ymax','xmax'])&&[b.ymin,b.xmin,b.ymax,b.xmax].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1000)&&b.ymin<b.ymax&&b.xmin<b.xmax){inputRegion={x:b.xmin/1000,y:b.ymin/1000,width:(b.xmax-b.xmin)/1000,height:(b.ymax-b.ymin)/1000};try{sourceRegion=mapObservationRegion({bbox:inputRegion,imageIndex:row.imageIndex,panelRef:null} as any,request,transforms);}catch{inputRegion=null;defer(row.id,'unmapped-structure-region');}}else defer(row.id,'invalid-structure-region');}
  let grid=structuredClone(row.grid),instanceId=row.instanceId,labelSlotId=row.labelSlotId;
  if(grid!==null&&(!exact(grid,['rows','columns','cells'])||![grid.rows,grid.columns].every(n=>Number.isSafeInteger(n)&&n>0&&n<=512)||!Array.isArray(grid.cells)||grid.cells.length>512||grid.cells.some((c:any)=>!exact(c,['observationRef','row','column'])||!row.memberRefs.includes(c.observationRef)||!Number.isSafeInteger(c.row)||c.row<1||c.row>grid.rows||!Number.isSafeInteger(c.column)||c.column<1||c.column>grid.columns)||new Set(grid.cells.map((c:any)=>c.observationRef)).size!==grid.cells.length)){grid=null;defer(row.id,'invalid-observed-grid');}
  const instance=filling.instances?.find(i=>i.instanceId===instanceId&&i.imageIndex===row.imageIndex),t=request.stateTemplate!.template;
  if(instanceId!==null&&!instance){instanceId=null;labelSlotId=null;defer(row.id,'unconfirmed-structure-label-instance');}
  if(labelSlotId!==null){const slot=instanceId?t.boardTypes?.find(t=>t.id===instance?.typeId)?.slots.find(s=>s.id===labelSlotId):t.slots.find(s=>s.id===labelSlotId);if(!slot||members.some((o:ObservationResult['observations'][number]|undefined)=>!slot.allowedComponentIds.includes(o!.componentId??''))){labelSlotId=null;defer(row.id,'unknown-structure-label');}}
  const {instanceId:_,typeId:__,...ref}=source;out.push({id:row.id,kind:row.kind,imageIndex:row.imageIndex,inputRegion,sourceRegion,memberRefs:[...row.memberRefs],order:row.order,grid,instanceId,labelSlotId,ref:{...ref,structureId:row.id}});
 }
 return out.filter(s=>!conflicts.has(s.id));
}
export function observedStructureWire(row:ObservedStateStructure){return {id:row.id,kind:row.kind,imageIndex:row.imageIndex,box_1000:row.inputRegion?{ymin:row.inputRegion.y*1000,xmin:row.inputRegion.x*1000,ymax:(row.inputRegion.y+row.inputRegion.height)*1000,xmax:(row.inputRegion.x+row.inputRegion.width)*1000}:null,memberRefs:row.memberRefs,order:row.order,grid:row.grid,instanceId:row.instanceId,labelSlotId:row.labelSlotId};}
export function sameStructureSource(a:ObservedStateStructure,b:ObservedStateStructure){if(sceneCanonical(a.ref)!==sceneCanonical(b.ref))return false;return a.sourceRegion===null||b.sourceRegion===null?a.sourceRegion===b.sourceRegion:(['x','y','width','height'] as const).every(k=>Math.abs(a.sourceRegion![k]-b.sourceRegion![k])<1e-8);}
