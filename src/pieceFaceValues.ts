import {effectiveRuleValues,type EffectiveRuleValue} from '../shared/ruleValues';
import type {Assertion,GamePack} from '../shared/types';
import type {GenericPiece} from '../shared/genericRecord';
import {componentDefinition,gameReadoutView} from '../shared/readouts/registry';
import {detailText} from '../shared/readouts/presentation';
import {readoutColor} from './pieceReadoutArt';
import {componentPresentation,presentationIdentityState,displayNonApplicablePropertyIds,resolveCategoryColor,type ComponentPresentation} from '../shared/readouts/componentPresentation';
import {observationPropertyApplicable} from '../shared/observationGaps';
import {valueLabel,colourLabel} from '../shared/valueLabels';
export function requestedFaceProperties(assertion:Assertion|undefined,pieceId:string){
 return [...new Set((assertion?.observationReceipts??[]).flatMap(r=>Object.entries(r.componentRefs).filter(([,id])=>id===pieceId).flatMap(([ref])=>{
  const o=r.result.observations.find(o=>o.ref===ref);return o?.componentId?(r.request.allowedPropertyIds[o.componentId]??[]).filter(id=>observationPropertyApplicable(r.request,o,id)):[];
 })))];
}

/** Face content, not position/ownership or raw extraction metadata. All original values stay in the readout. */
export function pieceFaceValues(pack:GamePack,piece:GenericPiece,requested?:readonly string[],effectiveValues?:Record<string,EffectiveRuleValue>,includePropertyIds:readonly string[]=[]){
 const definition=componentDefinition(pack,piece.componentId),view=gameReadoutView(pack,piece);
 if(!definition||!view.readout&&!effectiveValues)return [];
 const values=effectiveValues?Object.fromEntries(Object.entries(effectiveValues).map(([id,v])=>[id,v.status==='known'?v.value:null])):view.readout!.values;
 const specificColor=definition.fields.find(f=>['dieColor','cardColor','suit'].includes(f.id)&&values[f.id]!==null&&values[f.id]!==undefined);
 const fields=definition.fields.filter(f=>f.acquisition==='visible'&&(includePropertyIds.includes(f.id)||!['face','quantity','selectedSide','cell','row','column','orientation','rotationDegrees'].includes(f.id)&&!/(?:Area|Zone)$/.test(f.id)&&!['features','reference','player'].includes(f.type)&&!(specificColor&&f.id==='observedColor')));
 return fields.filter(f=>values[f.id]!==null&&values[f.id]!==undefined||requested?.includes(f.id)||includePropertyIds.includes(f.id)).map(f=>{
  const value=values[f.id],unknown=value===null||value===undefined;
  const option=f.options?.find(o=>o.value===value),colourField=/(?:colou?r|suit)/i.test(f.id)||/색/.test(f.label),colorDomain=f.type==='enum'&&!!f.options?.length&&f.options.every(o=>!!readoutColor(o.value,o.label)),color=!unknown&&(/(?:colou?r|suit)/i.test(f.id)||/색/.test(f.label)||colorDomain)?readoutColor(value,option?.label):undefined;
  // Compact absence is omitted, never converted to unknown or written back. Zero remains meaningful.
  const absent=!unknown&&(f.type==='boolean'&&value===false||f.type==='enum'&&option?.label==='없음'||Array.isArray(value)&&value.length===0||value==='');
  return {id:f.id,label:f.label,type:f.type,literalNumberText:!!f.literalNumberText,text:unknown?'?':color?.label??(colourField?colourLabel(value):undefined)??(f.type==='text'?valueLabel(pack.runtime?.source.gameId??pack.id,piece.componentId,f.id,value):undefined)??detailText(value,f),rawText:typeof value==='string'?value:null,unknown,absent,numeric:typeof value==='number',color:color?.color};
 });
}

export type FaceRow=ReturnType<typeof pieceFaceValues>[number]&{categoryPresentation?:{color:string;label:string;literal:string}};
export interface CompactFacePart {id:string;label:string;categories:FaceRow[];numbers:FaceRow[]}
/** Exact known literals only. Raw text and the stored value never become translated data. */
function categoryRow(row:FaceRow,declaration:ComponentPresentation|undefined):FaceRow{
 const literal=row.rawText;
 if(row.unknown||row.absent||literal===null||presentationIdentityState(declaration)==='undeclared'||!declaration?.categoryPropertyIds.includes(row.id))return row;
 const presentation=resolveCategoryColor(declaration,row.id,literal);if(!presentation)return row;
 return {...row,categoryPresentation:{...presentation,literal}};
}
export const compactCategoryText=(row:FaceRow)=>row.categoryPresentation?.label??row.text;
/** Names are display-inapplicable only when the exact component explicitly declares no identity. */
export function compactNamePropertyIds(pack:GamePack,componentId:string|null){
 return componentDefinition(pack,componentId)?.fields.filter(f=>/^(printedName|cardName|name|title)$/i.test(f.id)||/이름|명칭|카드명/.test(f.label)).map(f=>f.id)??[];
}
export interface CompactFacePopulationItem {piece:GenericPiece;requestedPropertyIds?:readonly string[];effectiveValues?:Record<string,EffectiveRuleValue>}
export interface CompactFaceContext {componentId:string|null;componentNames:readonly string[]}
function declaredFaceContext(pack:GamePack,componentId:string|null):CompactFaceContext{
 const component=pack.runtime?.components.find(c=>c.id===componentId),definition=componentDefinition(pack,componentId);
 return {componentId,componentNames:[componentId,component?.name,component?.kind,definition?.name,definition?.kind].filter((s):s is string=>!!s)};
}
function currentFaceValues(pack:GamePack,item:CompactFacePopulationItem){return item.effectiveValues??effectiveRuleValues({piece:item.piece,valueDomains:pack.restorationProfile?.stateTemplate?.valueDomains[item.piece.componentId??'']});}
/** Compatibility adapter for callers: only declared component metadata, never peer values or distributions. */
export function compactFaceContexts(pack:GamePack,population:readonly CompactFacePopulationItem[]):ReadonlyMap<string,CompactFaceContext>{
 return new Map([...new Set(population.map(item=>item.piece.componentId).filter((id):id is string=>!!id))].map(id=>[id,declaredFaceContext(pack,id)]));
}
/** Declared identity/category priority; undeclared kinds retain bc68514 face selection. */
export function compactFaceContent(rows:ReturnType<typeof pieceFaceValues>,card:boolean,context?:CompactFaceContext,face?:unknown,declaration?:ComponentPresentation){
 const displayedRows:FaceRow[]=rows.map(row=>categoryRow(row,declaration));
 const declaredBack=face==='back'&&declaration?.facePresentation?.showBackValues===true,back=face==='back'&&!declaredBack,known=displayedRows.filter(f=>!f.unknown&&!f.absent),visible=known.filter(f=>!f.color);
 const nameField=(f:FaceRow)=>/^(printedName|name|title)$/i.test(f.id)||/이름/.test(f.label);
 const namePriority=(f:FaceRow)=>['printedname','name','title'].indexOf(f.id.toLocaleLowerCase())<0?3:['printedname','name','title'].indexOf(f.id.toLocaleLowerCase());
 const identityIds=declaration?.identityPropertyIds??[],identityState=presentationIdentityState(declaration),declaredIdentity=identityState==='declared',noIdentity=identityState==='none';
 const parts:CompactFacePart[]=(declaration?.parts??[]).map(part=>({id:part.id,label:part.label,categories:part.categoryPropertyIds.flatMap(id=>displayedRows.filter(row=>row.id===id)),numbers:part.numericPropertyIds.flatMap(id=>displayedRows.filter(row=>row.id===id))})).filter(part=>part.categories.length||part.numbers.length);
 const partIds=new Set(parts.flatMap(part=>[...part.categories,...part.numbers].map(row=>row.id)));
 const title=declaredIdentity?identityIds.map(id=>known.find(row=>row.id===id)).find(Boolean):noIdentity?declaration?.categoryPropertyIds.map(id=>known.find(row=>row.id===id)).find(Boolean):visible.filter(nameField).sort((a,b)=>namePriority(a)-namePriority(b))[0];
 const textLiteral=(f:FaceRow)=>(f.type==='text'||f.type==='enum')&&f.rawText!==null&&!f.literalNumberText&&!f.numeric;
 const identifying=(f:FaceRow)=>textLiteral(f)&&!/(?:colou?r|suit)/i.test(f.id)&&!/색/.test(f.label);
 const identityKey=(value:string)=>value.trim().toLocaleLowerCase();
 const kindEqual=(f:FaceRow)=>context?.componentNames.some(name=>[f.text,f.rawText].some(value=>value!==null&&identityKey(value)===identityKey(name)));
 const identityChip=noIdentity?undefined:declaredIdentity?(title?undefined:declaration?.categoryPropertyIds.map(id=>known.find(row=>row.id===id)).find(Boolean)):visible.find(f=>!nameField(f)&&identifying(f)&&!kindEqual(f));
 const numbers=visible.filter(f=>f!==title&&!partIds.has(f.id)&&(f.type==='integer'||f.numeric||f.literalNumberText));
 // A declared numeric identity already occupies the primary role; other numbers remain distinct facts, even when equal.
 const primary=declaredIdentity&&title&&(title.numeric||title.literalNumberText)?title:numbers.find(f=>/^(number|dieValue|value|printedValue)$/i.test(f.id)||/숫자|눈 값/.test(f.label))??numbers[0];
 const numericTitle=!!title&&(declaredIdentity?(title.numeric||title.literalNumberText||primary?.text===title.text):primary?.text===title.text),main=numericTitle?undefined:primary;
 const auxiliary=numbers.filter(f=>f!==primary).slice(0,1);
 // Retain an already-known literal when the legacy selector would show no known value.
 // This does not promote a component kind to a title or activate undeclared category rules.
 const preservedName=declaredIdentity&&!title?visible.find(f=>nameField(f)&&!identityIds.includes(f.id)&&f!==primary):!declaredIdentity&&!title&&!main&&!auxiliary.length&&!identityChip?visible.find(f=>!partIds.has(f.id)&&textLiteral(f)):undefined;
 if(!auxiliary.length&&preservedName)auxiliary.push(preservedName);
 if(declaredIdentity&&!title&&!main&&!auxiliary.length&&!identityChip){
  // Keep a visible literal under its own attribute when the declared name is unreadable.
  const literals=visible.filter(row=>!partIds.has(row.id)&&textLiteral(row));
  // A colour with no matching swatch can still be shown under its original label.
  const secondary=literals.find(identifying)??literals[0];
  if(secondary)auxiliary.push(secondary);
 }

 const unknowns=rows.filter(f=>f.unknown),needsName=!noIdentity&&(declaredIdentity||card||rows.some(nameField)),missingIdentityLabel=declaredIdentity?rows.find(row=>row.id===identityIds[0])?.label:undefined;
 const missingCategoryLabel=noIdentity?rows.find(row=>row.id===declaration?.categoryPropertyIds[0])?.label:undefined;
 return {title:back?undefined:title,numericTitle:!back&&numericTitle,main:back?undefined:main,auxiliary:back?[]:auxiliary,parts:back?[]:parts,identityState,unknowns:back?[]:unknowns,unknownBadges:back?[]:unknowns.filter(f=>!partIds.has(f.id)&&!(needsName&&!title&&(declaredIdentity?identityIds.includes(f.id):nameField(f)))&&!(missingCategoryLabel&&!title&&declaration?.categoryPropertyIds[0]===f.id)),back,identityText:back?'뒷면':declaredBack?`${declaration!.facePresentation!.backLabel}(뒷면)`:title?compactCategoryText(title):(needsName?(missingIdentityLabel??'이름')+' 미확인':missingCategoryLabel?missingCategoryLabel+' 미확인':undefined),identityChip:back?undefined:identityChip,categoryChip:!back&&declaredIdentity&&!!identityChip,preservedName:back?undefined:preservedName};
}
/** Reserve space for the rendered rows rather than a category-wide blank card. */
export function compactFaceHeight(content:ReturnType<typeof compactFaceContent>){
 if(content.back)return 44;
 const partHeight=Math.max(0,...content.parts.map(part=>{const heights=[...part.categories.map(row=>row.categoryPresentation?14:28),...part.numbers.map(()=>26)];return heights.reduce((n,h)=>n+h,8)+Math.max(0,heights.length-1)*4;}));
 const rows=[...(content.parts.length?[partHeight]:content.identityText?[content.numericTitle?28:content.title?.categoryPresentation?14:26]:[]),...(content.identityChip?[14]:[]),...(content.main?[28]:[]),...content.auxiliary.map(row=>row.numeric||row.literalNumberText?15:28),...(content.unknownBadges.length?[14]:[])];
 return Math.ceil(Math.max(44,rows.reduce((n,h)=>n+h,11)+Math.max(0,rows.length-1)*3)/2)*2;
}
/** No top member is claimed for an unordered pile; use only the declared property label. */
export function compactUnknownIdentityText(pack:GamePack,componentId:string|null){
 const declaration=componentPresentation(pack,componentId),none=presentationIdentityState(declaration)==='none',id=none?declaration?.categoryPropertyIds[0]:declaration?.identityPropertyIds?.[0],label=id?componentDefinition(pack,componentId)?.fields.find(f=>f.id===id)?.label:undefined;
 if(none)return (label??'속성')+' 미확인';
 return (label??'이름')+' 미확인';
}
/** One production path for normal faces, pile representatives and the audit. Explicit current back always wins. */
export function compactFaceForPiece(pack:GamePack,piece:GenericPiece,options:{requestedPropertyIds?:readonly string[];effectiveValues?:Record<string,EffectiveRuleValue>;context?:CompactFaceContext}={}){
 const values=currentFaceValues(pack,{piece,...options}),candidate=componentPresentation(pack,piece.componentId),declaration=presentationIdentityState(candidate)==='undeclared'?undefined:candidate,nameIds=compactNamePropertyIds(pack,piece.componentId),nonApplicablePropertyIds=displayNonApplicablePropertyIds(declaration,values,nameIds),noIdentity=presentationIdentityState(declaration)==='none',includeIds=[...(declaration?.identityPropertyIds??[]),...(declaration?.categoryPropertyIds??[]),...(declaration?.parts??[]).flatMap(part=>[...part.categoryPropertyIds,...part.numericPropertyIds])],rows=pieceFaceValues(pack,piece,options.requestedPropertyIds,values,includeIds).filter(row=>!(nonApplicablePropertyIds.includes(row.id)&&(row.unknown||noIdentity&&nameIds.includes(row.id)))),card=pack.runtime?.components.find(c=>c.id===piece.componentId)?.kind==='card',face=values.face?.status==='known'?values.face.value:null;
 return {...compactFaceContent(rows,card,options.context??declaredFaceContext(pack,piece.componentId),face,declaration),rows,nonApplicablePropertyIds};
}
/** Short display-only label. The complete pack label remains in aria/title and the editor. */
export function compactPropertyLabel(label:string){
 const clean=label.replace(/\([^)]*\)/g,'').replace(/^(허용된 화면에서 본|사진에서 본|눈에 보이는|보이는|인쇄된|인쇄)\s*/,'').replace(/\s*(아이콘|표시|숫자|개수|수)\s*$/,'').trim();
 return (clean.split(/\s+/).find(word=>word.length>=2)??clean??label).slice(0,3)||label.slice(0,3);
}
