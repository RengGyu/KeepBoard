import {effectiveRuleValues,type EffectiveRuleValue} from '../shared/ruleValues';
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

export interface CompactFacePopulationItem {piece:GenericPiece;requestedPropertyIds?:readonly string[];effectiveValues?:Record<string,EffectiveRuleValue>}
export interface CompactFaceContext {componentId:string|null;componentNames:readonly string[];peers:readonly (readonly ReturnType<typeof pieceFaceValues>[number][])[]}
const identityKey=(value:string)=>value.trim().toLocaleLowerCase().replace(/[\s_-]+/g,'');
function declaredFaceContext(pack:GamePack,componentId:string|null,peers:CompactFaceContext['peers']):CompactFaceContext{
 const component=pack.runtime?.components.find(c=>c.id===componentId),definition=componentDefinition(pack,componentId);
 return {componentId,componentNames:[componentId,component?.name,component?.kind,definition?.name,definition?.kind].filter((s):s is string=>!!s),peers};
}
function currentFaceValues(pack:GamePack,item:CompactFacePopulationItem){return item.effectiveValues??effectiveRuleValues({piece:item.piece,valueDomains:pack.restorationProfile?.stateTemplate?.valueDomains[item.piece.componentId??'']});}
/** Call once with the complete displayed, qualified-deduplicated population, never one item per render map. */
export function compactFaceContexts(pack:GamePack,population:readonly CompactFacePopulationItem[]):ReadonlyMap<string,CompactFaceContext>{
 const peers=new Map<string,ReturnType<typeof pieceFaceValues>[]>();
 for(const item of population){const id=item.piece.componentId;if(!id)continue;const values=currentFaceValues(pack,item),rows=values.face?.status==='known'&&values.face.value==='back'?[]:pieceFaceValues(pack,item.piece,item.requestedPropertyIds,values);const group=peers.get(id)??[];group.push(rows);peers.set(id,group);}
 return new Map([...peers].map(([id,rows])=>[id,declaredFaceContext(pack,id,rows)]));
}
/** Display-only selection. Two or more identical known peers are uniform; unknown peers do not establish diversity. Real names always win. */
export function compactFaceContent(rows:ReturnType<typeof pieceFaceValues>,card:boolean,context?:CompactFaceContext,face?:unknown){
 const back=face==='back',known=rows.filter(f=>!f.unknown&&!f.absent),visible=known.filter(f=>!f.color);
 const nameField=(f:typeof rows[number])=>/^(printedName|cardName|name|title)$/i.test(f.id)||/이름|명칭|카드명/.test(f.label);
 const identifying=(f:typeof rows[number])=>(f.type==='text'||f.type==='enum')&&!f.literalNumberText&&!f.numeric&&!/(?:colou?r|suit)/i.test(f.id)&&!/색/.test(f.label);
 const kindEqual=(f:typeof rows[number])=>context?.componentNames.some(name=>[f.text,f.rawText].some(value=>value!==null&&identityKey(value)===identityKey(name)));
 const uniform=(f:typeof rows[number])=>{const known=context?.peers.flatMap(peer=>peer.filter(p=>p.id===f.id&&!p.unknown&&!p.absent))??[];return known.length>1&&known.every(p=>identityKey(p.text)===identityKey(f.text));};
 const fallback=visible.filter(f=>!nameField(f)&&identifying(f)&&!kindEqual(f)&&!uniform(f));
 const priority=(f:typeof rows[number])=>/^(cardType|role|room|side|creature|species|type|kind)$/i.test(f.id)||/종류|역할|방 이름|면 이름/.test(f.label)?0:1;
 const title=visible.find(nameField)??(context?fallback.sort((a,b)=>priority(a)-priority(b))[0]:undefined);
 const numbers=visible.filter(f=>f!==title&&(f.type==='integer'||f.numeric||f.literalNumberText));
 const primary=numbers.find(f=>/^(number|dieValue|value|printedValue)$/i.test(f.id)||/숫자|눈 값/.test(f.label))??numbers[0];
 const numericTitle=!!title&&primary?.text===title.text,main=numericTitle?undefined:primary;
 const auxiliary=numbers.filter(f=>f!==primary).slice(0,1);
 return {title:back?undefined:title,numericTitle:!back&&numericTitle,main:back?undefined:main,auxiliary:back?[]:auxiliary,unknowns:back?[]:rows.filter(f=>f.unknown),back,identityText:back?'뒷면':title?.text??(card?'이름 미확인':undefined)};
}
/** One production path for normal faces, pile representatives and the audit. Explicit current back always wins. */
export function compactFaceForPiece(pack:GamePack,piece:GenericPiece,options:{requestedPropertyIds?:readonly string[];effectiveValues?:Record<string,EffectiveRuleValue>;context?:CompactFaceContext}={}){
 const values=currentFaceValues(pack,{piece,...options}),rows=pieceFaceValues(pack,piece,options.requestedPropertyIds,values),card=pack.runtime?.components.find(c=>c.id===piece.componentId)?.kind==='card',face=values.face?.status==='known'?values.face.value:null;
 return {...compactFaceContent(rows,card,options.context??declaredFaceContext(pack,piece.componentId,[]),face),rows};
}
/** Short display-only label. The complete pack label remains in aria/title and the editor. */
export function compactPropertyLabel(label:string){
 const clean=label.replace(/\([^)]*\)/g,'').replace(/^(허용된 화면에서 본|사진에서 본|눈에 보이는|보이는|인쇄된|인쇄)\s*/,'').replace(/\s*(아이콘|표시|숫자|개수|수)\s*$/,'').trim();
 return (clean.split(/\s+/).find(word=>word.length>=2)??clean??label).slice(0,3)||label.slice(0,3);
}
