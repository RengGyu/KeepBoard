import type {EffectiveRuleValue} from '../shared/ruleValues';
import type {Assertion,GamePack} from '../shared/types';
import type {GenericPiece} from '../shared/genericRecord';
import {componentDefinition,gameReadoutView} from '../shared/readouts/registry';
import {detailText} from '../shared/readouts/presentation';
import {readoutColor} from './pieceReadoutArt';
import {observationPropertyApplicable} from '../shared/observationGaps';
export function requestedFaceProperties(assertion:Assertion|undefined,pieceId:string){
 return [...new Set((assertion?.observationReceipts??[]).flatMap(r=>Object.entries(r.componentRefs).filter(([,id])=>id===pieceId).flatMap(([ref])=>{
  const o=r.result.observations.find(o=>o.ref===ref);return o?.componentId?(r.request.allowedPropertyIds[o.componentId]??[]).filter(id=>observationPropertyApplicable(r.request,o,id)):[];
 })))];
}

/** Face content, not position/ownership or raw extraction metadata. All original values stay in the readout. */
export function pieceFaceValues(pack:GamePack,piece:GenericPiece,requested?:readonly string[],effectiveValues?:Record<string,EffectiveRuleValue>){
 const definition=componentDefinition(pack,piece.componentId),view=gameReadoutView(pack,piece);
 if(!definition||!view.readout&&!effectiveValues)return [];
 const values=effectiveValues?Object.fromEntries(Object.entries(effectiveValues).map(([id,v])=>[id,v.status==='known'?v.value:null])):view.readout!.values;
 const specificColor=definition.fields.find(f=>['dieColor','cardColor','suit'].includes(f.id)&&values[f.id]!==null&&values[f.id]!==undefined);
 const fields=definition.fields.filter(f=>f.acquisition==='visible'&&!['face','quantity','selectedSide','cell','row','column','orientation','rotationDegrees'].includes(f.id)&&!/(?:Area|Zone)$/.test(f.id)&&!['features','reference','player'].includes(f.type)&&!(specificColor&&f.id==='observedColor'));
 return fields.filter(f=>values[f.id]!==null&&values[f.id]!==undefined||requested?.includes(f.id)).map(f=>{
  const value=values[f.id],unknown=value===null||value===undefined;
  const option=f.options?.find(o=>o.value===value),color=!unknown&&(/(?:colou?r|suit)/i.test(f.id)||/색/.test(f.label))?readoutColor(value,option?.label):undefined;
  // Compact absence is omitted, never converted to unknown or written back. Zero remains meaningful.
  const absent=!unknown&&(f.type==='boolean'&&value===false||f.type==='enum'&&option?.label==='없음'||Array.isArray(value)&&value.length===0||value==='');
  return {id:f.id,label:f.label,text:unknown?'?':color?.label??detailText(value,f),rawText:typeof value==='string'?value:null,unknown,absent,numeric:typeof value==='number',color:color?.color};
 });
}

/** Display priorities only. A category/label never supplies a missing printed card title. */
export function compactFaceContent(rows:ReturnType<typeof pieceFaceValues>,card:boolean){
 const known=rows.filter(f=>!f.unknown&&!f.absent),title=card?known.find(f=>f.id==='printedName'):undefined;
 const primary=known.find(f=>f.numeric),numericTitle=!!title&&primary?.text===title.text,main=numericTitle?undefined:primary;
 const auxiliary=known.filter(f=>f!==title&&f!==primary);
 return {title,numericTitle,main,auxiliary,unknowns:rows.filter(f=>f.unknown)};
}
