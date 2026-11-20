import {normalizeAngleDegrees} from './angle';
import {validRelativePosition,type RelativePosition} from './observableAddress';
import {validateStructureOverride,type EstimatedStructureOverride} from './estimatedStructureOverride';
import {validateStoredSpatial,normalizeStoredSpatialAngles,type StoredSpatialPiece} from './spatialObservation';
import type {ComponentLinkOrigin} from './componentLinking.ts';
import type {Assertion,GamePack,Value} from './types.ts';
import {validateSplendorObservation,type SplendorObservation} from './splendor.ts';
import {validateGameReadout,type GameReadout,type ReadoutContext} from './readouts/registry.ts';
import {validateReadoutRelations} from './readouts/relations.ts';
import {runtimeBinding} from './gameEssentials.ts';
export interface GenericPlacement {areaId:string;x:number;y:number;rotation:0|90|180|270;layoutVariant?:string}
export interface GenericPiece {stateTemplatePlacement?:{version:'state-template-manual-v1';templateSHA:string;slotId:string}|{version:'state-template-manual-v2';templateSHA:string;slotId:string;instance:import('./stateTemplateInstances').StateTemplateInstanceRef}|{version:'state-template-manual-v3';templateSHA:string;slotId:string;instance:import('./stateTemplateInstances').StateTemplateInstanceRef;position:RelativePosition};structureOverride?:EstimatedStructureOverride;spatial?:StoredSpatialPiece;spatialAlternatives?:StoredSpatialPiece[];linkOrigin?:ComponentLinkOrigin;readout?:SplendorObservation|GameReadout;placement?:GenericPlacement;id:string;componentId:string|null;variant:string|null;quantity:number|null;label:string;anchor:string;evidenceId:string|null;region:Assertion['region']|null}
export interface GenericRecord {version:'game-component-record-v1';pieces:GenericPiece[]}
export function emptyGenericRecord():GenericRecord{return {version:'game-component-record-v1',pieces:[]};}
export function validateGenericRecord(value:Value,pack:GamePack,field:string,allowedEvidenceIds:string[],context:ReadoutContext&{spatialOwnerId?:string}={}):GenericRecord {
 const binding=runtimeBinding(pack,field),raw=value as unknown as GenericRecord;
 if(!raw||raw.version!=='game-component-record-v1'||!Array.isArray(raw.pieces))throw new Error('구성물 목록 형식을 확인하세요. 원본은 그대로 유지됩니다.');
 const seen=new Set<string>();
 for(const p of raw.pieces){
  if(!p||typeof p.id!=='string'||!p.id||seen.has(p.id))throw new Error('실물별로 서로 다른 ID가 필요합니다.');seen.add(p.id);
  if(Object.hasOwn(p,'stateTemplatePlacement')){const q=p.stateTemplatePlacement,fail=()=>{throw Error('수동 상태 틀 칸을 확인하세요.');};if(context.mode==='ai'||!q||!['state-template-manual-v1','state-template-manual-v2','state-template-manual-v3'].includes(q.version)||Object.keys(q).sort().join(',')!==(q.version==='state-template-manual-v1'?'slotId,templateSHA,version':q.version==='state-template-manual-v3'?'instance,position,slotId,templateSHA,version':'instance,slotId,templateSHA,version')||!/^[a-f0-9]{64}$/.test(q.templateSHA)||typeof q.slotId!=='string'||!q.slotId||q.slotId.length>500)fail();if(q?.version==='state-template-manual-v3'&&!validRelativePosition(q.position,'local-position'))fail();if(q?.version==='state-template-manual-v2'||q?.version==='state-template-manual-v3'){const i=q.instance,keys=['templateSHA','taskId','imageIndex','evidenceId','inputId','inputSHA','sourceSHA','captureEpoch','partition','ownerId','instanceId','typeId'];if(!i||Object.keys(i).length!==keys.length||keys.some(k=>!Object.hasOwn(i,k))||i.templateSHA!==q.templateSHA||![i.templateSHA,i.inputSHA,i.sourceSHA].every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v))||![i.taskId,i.inputId,i.evidenceId,i.captureEpoch,i.typeId,i.instanceId].every(v=>typeof v==='string'&&v.length>0&&v.length<=500)||!Number.isSafeInteger(i.imageIndex)||i.imageIndex<0||!['common_public','player_public','owner_private'].includes(i.partition)||i.ownerId!==null&&(typeof i.ownerId!=='string'||!i.ownerId)||!allowedEvidenceIds.includes(i.evidenceId)||p.evidenceId!==i.evidenceId||Object.hasOwn(context,'spatialOwnerId')&&i.ownerId!==(context.spatialOwnerId??null)&&!(p.linkOrigin&&(p.linkOrigin.ownerId??null)===i.ownerId))fail();}}

  if(Object.hasOwn(p,'structureOverride'))validateStructureOverride(p.structureOverride!,pack.runtime?.source.gameId??pack.id,context.mode);
  if(Object.hasOwn(p,'linkOrigin')){const o=p.linkOrigin;if(context.mode==='ai'||!o||typeof o!=='object'||Object.keys(o).some(k=>!['assertionId','pieceId','field','ownerId','previousPlacement'].includes(k))||[o.assertionId,o.pieceId,o.field].some(v=>typeof v!=='string'||!v)||o.pieceId!==p.id||o.ownerId!==undefined&&(typeof o.ownerId!=='string'||!o.ownerId))throw new Error('실물 연결 원본을 확인하세요.');const q=o.previousPlacement;if(q&&(!q.areaId||typeof q.areaId!=='string'||![q.x,q.y].every(Number.isFinite)||q.x<0||q.x>1||q.y<0||q.y>1||![0,90,180,270].includes(q.rotation)))throw new Error('이전 배치 정보를 확인하세요.');}
  if(p.spatial||p.spatialAlternatives){if(p.spatialAlternatives&&(!Array.isArray(p.spatialAlternatives)||p.spatialAlternatives.length>128))throw Error('공간 관측 대안을 확인하세요.');for(const spatial of [p.spatial,...(p.spatialAlternatives??[])].filter((s):s is StoredSpatialPiece=>!!s)){validateStoredSpatial(spatial,pack.runtime?.source.sha256,spatial.source?.evidenceId);if(!allowedEvidenceIds.includes(spatial.source.evidenceId))throw Error('공간 관측 원본의 범위를 확인하세요.');const f=pack.fields.find(f=>f.key===field),tray=field.startsWith('__photo.');if(!tray&&(spatial.source.partition==='player_public'&&(f?.scope!=='player'||f.visibility!=='public'||!spatial.boundOwnerId||context.spatialOwnerId!==undefined&&context.spatialOwnerId!==spatial.boundOwnerId)||spatial.source.partition==='owner_private'&&(f?.scope!=='player'||f.visibility!=='owner'||spatial.boundOwnerId!==spatial.source.ownerId)))throw Error('공간 관측의 공용·개인 범위를 확인하세요.');}}
  if(Object.hasOwn(p,'readout')){if((pack.runtime?.source.gameId??pack.id)==='splendor')validateSplendorObservation(p.readout,p.componentId,p.label);else validateGameReadout(p.readout,pack,p.componentId,p.evidenceId,context);}
  if(p.componentId!==null&&!binding?.componentIds.includes(p.componentId))throw new Error('이 기록의 구성물 종류를 선택하세요.');
  if(Object.hasOwn(p,'placement')){const q=p.placement;if(!q||!binding?.areaIds.includes(q.areaId)||!Number.isFinite(q.x)||!Number.isFinite(q.y)||q.x<0||q.x>1||q.y<0||q.y>1||![0,90,180,270].includes(q.rotation)||q.layoutVariant!==undefined&&(typeof q.layoutVariant!=='string'||!q.layoutVariant))throw new Error('기록 배치의 영역과 위치를 확인하세요. 원본 배치는 그대로 유지됩니다.');}
  if(p.quantity!==null&&(!Number.isInteger(p.quantity)||p.quantity<0))throw new Error('수량은 0 이상 정수 또는 모름으로 남겨 주세요.');
  if(typeof p.label!=='string'||typeof p.anchor!=='string'||p.variant!==null&&typeof p.variant!=='string')throw new Error('구성물 이름과 위치 메모를 확인하세요.');
  if(p.evidenceId!==null&&!allowedEvidenceIds.includes(p.evidenceId))throw new Error('이 영역에서 볼 수 있는 원본만 연결하세요.');
  if(p.region){const r=p.region;if(!p.evidenceId||![r.x,r.y,r.width,r.height].every(Number.isFinite)||r.x<0||r.y<0||r.width<=0||r.height<=0||r.x+r.width>1||r.y+r.height>1)throw new Error('원본 영역을 확인하세요.');}
 }
 validateReadoutRelations(raw.pieces,pack,context);
 const normalized=structuredClone(raw);
 for(const piece of normalized.pieces){
  if(piece.spatial)piece.spatial=normalizeStoredSpatialAngles(piece.spatial);
  if(piece.spatialAlternatives)piece.spatialAlternatives=piece.spatialAlternatives.map(normalizeStoredSpatialAngles);
  const position=piece.stateTemplatePlacement?.version==='state-template-manual-v3'?piece.stateTemplatePlacement.position:undefined;
  if(position&&position.rotationDegrees!==null)position.rotationDegrees=normalizeAngleDegrees(position.rotationDegrees)!;
 }
 return normalized;
}
