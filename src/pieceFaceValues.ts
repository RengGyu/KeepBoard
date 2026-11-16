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
  const option=f.options?.find(o=>o.value===value),colorDomain=f.type==='enum'&&!!f.options?.length&&f.options.every(o=>!!readoutColor(o.value,o.label)),color=!unknown&&(/(?:colou?r|suit)/i.test(f.id)||/색/.test(f.label)||colorDomain)?readoutColor(value,option?.label):undefined;
  // Compact absence is omitted, never converted to unknown or written back. Zero remains meaningful.
  const absent=!unknown&&(f.type==='boolean'&&value===false||f.type==='enum'&&option?.label==='없음'||Array.isArray(value)&&value.length===0||value==='');
  return {id:f.id,label:f.label,type:f.type,literalNumberText:!!f.literalNumberText,text:unknown?'?':color?.label??detailText(value,f),rawText:typeof value==='string'?value:null,unknown,absent,numeric:typeof value==='number',color:color?.color};
 });
}

/** Compact display roles come only from declared fields and their literal current values. */
export function compactFaceContent(rows:ReturnType<typeof pieceFaceValues>,card:boolean){
 const known=rows.filter(f=>!f.unknown&&!f.absent),visible=known.filter(f=>!f.color&&f.id!=='cardType');
 const nameField=(f:typeof rows[number])=>/^(printedName|cardName|name|title)$/i.test(f.id)||/이름|명칭|카드명/.test(f.label);
 const title=card?visible.find(nameField):undefined;
 const numbers=visible.filter(f=>f!==title&&(f.type==='integer'||f.numeric||f.literalNumberText));
 const primary=numbers.find(f=>/^(number|dieValue|value|printedValue)$/i.test(f.id)||/숫자|눈 값/.test(f.label))??numbers[0];
 const numericTitle=!!title&&primary?.text===title.text,main=numericTitle?undefined:primary;
 const auxiliary=numbers.filter(f=>f!==primary).slice(0,1);
 return {title,numericTitle,main,auxiliary,unknowns:rows.filter(f=>f.unknown)};
}
/** Short display-only label. The complete pack label remains in aria/title and the editor. */
export function compactPropertyLabel(label:string){
 const clean=label.replace(/\([^)]*\)/g,'').replace(/^(허용된 화면에서 본|사진에서 본|눈에 보이는|보이는|인쇄된|인쇄)\s*/,'').replace(/\s*(아이콘|표시|숫자|개수|수)\s*$/,'').trim();
 return (clean.split(/\s+/).find(word=>word.length>=2)??clean??label).slice(0,3)||label.slice(0,3);
}
