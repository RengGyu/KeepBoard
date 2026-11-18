import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {register} from 'node:module';
import {execFileSync} from 'node:child_process';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {catalogPacks} from '../gamepacks/catalog';
import {GAME_READOUTS} from '../shared/readouts/catalog';
import {readoutFieldVisibleOnFace} from '../shared/readouts/faceConvention';
import {readoutDefinition,validateGameReadout} from '../shared/readouts/registry';
import type {ComponentSpec,DetailValue,GameReadout,GameReadoutDefinition,PropertySpec} from '../shared/readouts/types';
import type {GamePack} from '../shared/types';
import type {GenericPiece} from '../shared/genericRecord';
import {photoDefinition,photoDefinitionsMetadata} from '../server/photoDefinitions';
import {compactFaceForPiece,compactFaceContexts,compactNamePropertyIds} from '../src/pieceFaceValues';
import {effectiveRuleValues} from '../shared/ruleValues';
import {componentPresentation,displayNonApplicablePropertyIds} from '../shared/readouts/componentPresentation';

export const AUDIT_DEFINITION={version:'compact-face-audit-v2',cases:['filled','name-unknown','unknown','back','identity-unknown'],nameRule:'frozen fixture masking uses printedName/cardName/name/title or 이름/명칭/카드명; actual display uses printedName/name/title or 이름 only',typedValues:'enum first; integer 3 bounded to declared min/max with recorded substitution; text property label; boolean true; one typed marks/features/reference/player sample',render:'actual GenericPieceArt compact=true size=88; requested visible IDs; symbols/mapping omitted',knownButEmpty:'known non-absent face rows exist but actual face-content has no text; color-only is counted separately',nameUnknownOnly:'known non-absent face rows exist, no identity chip is displayed, and actual face-content text is exactly 이름 미확인',backAsUnknown:'supported back fixture renders unknown language without an explicit back indication',limits:'source-only synthetic selector/SSR audit; no pixel layout, reading accuracy, native renderer or phone claim'} as const;
export type CaseKind=typeof AUDIT_DEFINITION.cases[number];
export interface AuditCase {id:string;gameId:string;componentId:string;kind:CaseKind;card:boolean;runtimeKind:string|null;nameFields:string[];applicable:boolean;limitations:string[];substitutions:string[];piece:GenericPiece;requested:string[];nonApplicableFixture?:{propertyId:string;value:string|number|boolean;propertyIds:string[]}}
const sha=(value:string|Buffer)=>createHash('sha256').update(value).digest('hex');
const stable=(v:unknown):string=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable((v as any)[k])).join(',')+'}':JSON.stringify(v);
const nameField=(f:PropertySpec)=>/^(printedName|cardName|name|title)$/i.test(f.id)||/이름|명칭|카드명/.test(f.label);
export function typedAuditValue(field:PropertySpec):{value:DetailValue;note?:string}{
 if(field.type==='enum')return field.options?.length?{value:field.options[0].value}:{value:null,note:field.id+': enum options absent'};
 if(field.type==='integer'){const value=Math.max(field.min??-Infinity,Math.min(field.max??Infinity,3));return {value,...(value!==3?{note:field.id+': 3 outside declared domain; used '+value}:{})};}
 if(field.type==='text')return {value:field.label};
 if(field.type==='boolean')return {value:true};
 if(field.type==='marks')return {value:[{symbol:field.label,value:3}]};
 if(field.type==='features')return {value:[{id:'audit-feature',kind:'other',label:field.label,x:.3,y:.3}]};
 if(field.type==='reference')return {value:{pieceId:'audit-reference-target',featureId:null}};
 return {value:'audit-player'};
}
export function makeAuditCase(pack:GamePack,definition:GameReadoutDefinition,component:ComponentSpec,kind:CaseKind):AuditCase{
 const identityFields=componentPresentation(pack,component.id)?.identityPropertyIds??[],nameFields=component.fields.filter(nameField).map(f=>f.id),face=component.fields.find(f=>f.id==='face'),hasFace=(value:string)=>!!face?.options?.some(o=>o.value===value),substitutions:string[]=[],limitations:string[]=[];
 const values:Record<string,DetailValue>={},sources:Record<string,'user'|'observation'|null>={};
 for(const field of component.fields){const typed=typedAuditValue(field);if(typed.note)substitutions.push(typed.note);let value=typed.value;
  if(kind==='unknown'||kind==='name-unknown'&&nameFields.includes(field.id)||kind==='identity-unknown'&&identityFields.includes(field.id)||kind==='back'&&(!hasFace('back')||field.faceOnly))value=null;
  if(field.id==='face'&&kind!=='unknown'){if(kind==='back'&&hasFace('back'))value='back';else if(kind!=='back'&&hasFace('front')){if(value!=='front')substitutions.push('face: front scenario overrides enum first option');value='front';}}
  values[field.id]=value;sources[field.id]=value===null?null:field.acquisition==='visible'?'observation':'user';
 }
 if(kind==='name-unknown'&&!nameFields.length)limitations.push('contract has no declared name field; scenario is not applicable and duplicates filled values');
 if(kind==='back'&&!hasFace('back'))limitations.push('contract has no back face; not applicable; no unsupported face value inserted');
 const readout={schema:definition.schema,kind:component.id,values,sources};validateGameReadout(readout,pack,component.id,'audit-evidence',{playerIds:['audit-player']});
 const runtime=pack.runtime?.components.find(c=>c.id===component.id);if(!runtime)limitations.push('runtime component descriptor absent');
 return {id:[pack.id,component.id,kind].join(':'),gameId:pack.id,componentId:component.id,kind,card:runtime?.kind==='card',runtimeKind:runtime?.kind??null,nameFields,applicable:kind==='name-unknown'?!!nameFields.length:kind==='identity-unknown'?!!identityFields.length:kind==='back'?hasFace('back'):true,limitations,substitutions,piece:{id:'audit-'+component.id,componentId:component.id,quantity:1,variant:null,label:'',anchor:'',evidenceId:'audit-evidence',region:null,readout},requested:component.fields.filter(f=>f.acquisition==='visible').map(f=>f.id)};
}
export function auditCatalog(){
 const definitions=photoDefinitionsMetadata(),contracts=Object.keys(GAME_READOUTS).sort(),entries=catalogPacks.flatMap(pack=>{const d=readoutDefinition(pack);return d?[{pack,definition:d}]:[];}),loaded=new Set(entries.map(e=>e.definition.gameId));
 if(loaded.size!==contracts.length||contracts.some(id=>!loaded.has(id)))throw Error('Authoritative readout loader does not cover each catalog contract exactly.');
 const cases=entries.flatMap(({pack,definition})=>definition.components.flatMap(c=>AUDIT_DEFINITION.cases.map(kind=>makeAuditCase(pack,definition,c,kind))));
 for(const {pack,definition} of entries)for(const component of definition.components){
  const rules=componentPresentation(pack,component.id)?.propertyApplicability?.nonApplicableWhen??[];
  for(const [index,rule]of rules.entries())for(const [literalIndex,value]of rule.values.entries()){
   const c=makeAuditCase(pack,definition,component,'identity-unknown'),readout=c.piece.readout as GameReadout;
   c.id=[pack.id,component.id,'nonapplicable',index,literalIndex].join(':');c.applicable=true;
   c.nonApplicableFixture={propertyId:rule.propertyId,value,propertyIds:rule.propertyIds};
   readout.values[rule.propertyId]=value;readout.sources[rule.propertyId]='observation';
   for(const id of rule.propertyIds){readout.values[id]=null;readout.sources[id]=null;}
   // Changing the fixture's side also changes which other synthetic fields can be observed.
   for(const field of component.fields)if(!readoutFieldVisibleOnFace(pack,component.id,field,readout.values.face)){
    readout.values[field.id]=null;readout.sources[field.id]=null;
   }
   validateGameReadout(readout,pack,component.id,'audit-evidence',{playerIds:['audit-player']});cases.push(c);
  }
 }
 const excluded=catalogPacks.filter(pack=>!readoutDefinition(pack)).map(pack=>({packId:pack.id,sourceGameId:pack.runtime?.source.gameId,nativeBridge:photoDefinition(pack).nativeBridge,reason:'no common GameReadoutDefinition; native/dedicated detail path outside this selector audit'}));
 return {entries,cases,denominators:{photoDefinitions:definitions.count,photoIndexSHA:definitions.indexSHA,catalogPacks:catalogPacks.length,commonReadoutContracts:contracts.length,loadedContracts:loaded.size,components:entries.reduce((n,e)=>n+e.definition.components.length,0),baseCases:cases.filter(c=>!c.nonApplicableFixture).length,nonApplicableCases:cases.filter(c=>c.nonApplicableFixture).length,cases:cases.length,excluded}};
}
let renderModule:Promise<typeof import('../src/GenericPieceArt')>|undefined;
async function renderer(){if(!renderModule){register('data:text/javascript,'+encodeURIComponent('export async function load(url,context,next){if(url.endsWith(".css"))return {format:"module",source:"export default {}",shortCircuit:true};return next(url,context);}'),import.meta.url);renderModule=import('../src/GenericPieceArt');}return (await renderModule).GenericPieceArt;}
function nodes(tree:any):any[]{return !tree||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];}
function text(tree:any):string{return tree===null||tree===undefined||typeof tree==='boolean'?'':typeof tree==='string'||typeof tree==='number'?String(tree):Array.isArray(tree)?tree.map(text).join(' '):text(tree.props?.children);}
export async function auditOne(pack:GamePack,c:AuditCase){
 const before=stable(c.piece),values=effectiveRuleValues({piece:c.piece,valueDomains:pack.restorationProfile?.stateTemplate?.valueDomains[c.componentId]}),context=compactFaceContexts(pack,[{piece:c.piece,requestedPropertyIds:c.requested,effectiveValues:values}]).get(c.componentId),selection=compactFaceForPiece(pack,c.piece,{requestedPropertyIds:c.requested,effectiveValues:values,context}),rows=selection.rows,Art=await renderer(),props={pack,piece:c.piece,compact:true,size:88,requestedPropertyIds:c.requested,effectiveValues:values,displayContext:context},tree=Art(props),html=renderToStaticMarkup(React.createElement(Art,props)),content=nodes(tree).find(n=>String(n.props?.className??'').split(' ').includes('piece-face-content')),visibleText=text(content).replace(/\s+/g,' ').trim();
 const partRows=selection.parts.flatMap(part=>[...part.categories,...part.numbers]).filter(row=>!row.unknown&&!row.absent),shown=[...(selection.identityChip?[selection.identityChip]:[]),...(selection.title?[selection.title]:[]),...(selection.main?[selection.main]:[]),...selection.auxiliary,...partRows],known=rows.filter(r=>!r.unknown&&!r.absent),hiddenText=known.filter(r=>r.type==='text'&&!shown.some(s=>s.id===r.id)),knownNonColor=known.filter(r=>!r.color);
 const declaration=componentPresentation(pack,c.componentId),declaredIdentityIds=declaration?.identityPropertyIds??[];
 const nonApplicable=displayNonApplicablePropertyIds(declaration,values,compactNamePropertyIds(pack,c.componentId));
 const expectedIdentity=declaredIdentityIds.find(id=>!nonApplicable.includes(id)&&values[id]?.status==='known'&&values[id].value!==null&&values[id].value!==''&&values[id].value!==false);
 const declaredIdentityNotTitle=!selection.back&&!!expectedIdentity&&selection.title?.id!==expectedIdentity;
 const nonApplicableUnknownIds=(selection.unknownBadges??[]).filter(row=>nonApplicable.includes(row.id)).map(row=>row.id);
 const categoryShownWithKnownIdentity=!selection.back&&!!expectedIdentity&&!!selection.identityChip;
 if(stable(c.piece)!==before)throw Error('Product rendering mutated input '+c.id);
 const partKnownNotDisplayedIds=partRows.filter(row=>!html.includes('data-compact-property="'+row.id+'"')).map(row=>row.id),declaredNoIdentityNameUnknown=!selection.back&&declaration?.identityPropertyIds?.length===0&&/이름 미확인/.test(visibleText);
 return {declaredIdentityIds,expectedIdentity:expectedIdentity??null,declaredIdentityNotTitle,nonApplicableUnknownIds,categoryShownWithKnownIdentity,declaredNoIdentityNameUnknown,partKnownNotDisplayedIds,nonApplicableFixture:c.nonApplicableFixture,id:c.id,gameId:c.gameId,componentId:c.componentId,case:c.kind,applicable:c.applicable,card:c.card,runtimeKind:c.runtimeKind,visibleText,shownIds:[...new Set(shown.map(r=>r.id))],knownIds:known.map(r=>r.id),knownColorIds:known.filter(r=>r.color).map(r=>r.id),unknownIds:rows.filter(r=>r.unknown).map(r=>r.id),hiddenText:hiddenText.map(r=>({id:r.id,label:r.label,text:r.text})),knownButEmpty:known.length>0&&visibleText==='',knownButNoDisplayedValue:known.length>0&&shown.length===0,nameUnknownOnly:known.length>0&&!selection.identityChip&&visibleText==='이름 미확인',colorOnlyInformation:known.length>0&&knownNonColor.length===0,backAsUnknown:c.kind==='back'&&c.applicable&&/미확인/.test(visibleText)&&!/뒷면|back/i.test(visibleText),limitations:c.limitations,substitutions:c.substitutions,rows,selection,html,inputSHA:sha(stable(c.piece))};
}
export type AuditResult=Awaited<ReturnType<typeof auditOne>>;
export function summarize(results:readonly AuditResult[]){
 const games=[...new Set(results.map(r=>r.gameId))].sort().map(gameId=>{const rows=results.filter(r=>r.gameId===gameId),filled=rows.filter(r=>r.case==='filled');return {gameId,components:filled.length,knownButEmpty:filled.filter(r=>r.knownButEmpty).map(r=>r.componentId),nameUnknownOnly:filled.filter(r=>r.nameUnknownOnly).map(r=>r.componentId),knownButNoDisplayedValue:filled.filter(r=>r.knownButNoDisplayedValue).map(r=>r.componentId),colorOnly:filled.filter(r=>r.colorOnlyInformation).map(r=>r.componentId),backAsUnknown:rows.filter(r=>r.backAsUnknown).map(r=>r.componentId)};});
 const split=(card:boolean)=>{const filled=results.filter(r=>r.case==='filled'&&r.card===card);return {components:filled.length,knownButEmpty:filled.filter(r=>r.knownButEmpty).length,nameUnknownOnly:filled.filter(r=>r.nameUnknownOnly).length,knownButNoDisplayedValue:filled.filter(r=>r.knownButNoDisplayedValue).length,colorOnly:filled.filter(r=>r.colorOnlyInformation).length};};
 const props=new Map<string,{id:string;label:string;componentCases:number;games:Set<string>}>();for(const r of results.filter(r=>r.case==='filled'))for(const p of r.hiddenText){const key=stable([p.id,p.label]),v=props.get(key)??{id:p.id,label:p.label,componentCases:0,games:new Set<string>()};v.componentCases++;v.games.add(r.gameId);props.set(key,v);}
 return {declaredIdentityKnown:results.filter(r=>r.expectedIdentity&&!r.selection.back).length,declaredIdentityNotTitle:results.filter(r=>r.declaredIdentityNotTitle).length,nonApplicableUnknown:results.reduce((n,r)=>n+(r.nonApplicableUnknownIds?.length??0),0),categoryShownWithKnownIdentity:results.filter(r=>r.categoryShownWithKnownIdentity).length,components:results.filter(r=>r.case==='filled').length,cases:results.length,card:split(true),nonCard:split(false),backApplicable:results.filter(r=>r.case==='back'&&r.applicable).length,backAsUnknown:results.filter(r=>r.backAsUnknown).length,nameUnknownApplicable:results.filter(r=>r.case==='name-unknown'&&r.applicable).length,games,hiddenText:[...props.values()].map(p=>({...p,games:[...p.games].sort()})).sort((a,b)=>b.componentCases-a.componentCases||a.id.localeCompare(b.id))};
}
/** Compare paired cases in both directions; a net total can hide regressions. */
export function compareAuditResults(before:readonly AuditResult[],after:readonly AuditResult[]){
 const baseline=new Map(before.map(row=>[row.id,row]));
 if(baseline.size!==before.length||after.length!==before.length||new Set(after.map(row=>row.id)).size!==after.length)throw Error('Audit case sets differ or contain duplicates.');
 for(const row of after){const old=baseline.get(row.id);if(!old||old.gameId!==row.gameId||old.inputSHA!==row.inputSHA)throw Error('Audit input mismatch: '+row.id);}
 const metrics=['knownButNoDisplayedValue','knownButEmpty','nameUnknownOnly','backAsUnknown','declaredIdentityNotTitle','nonApplicableUnknownIds','categoryShownWithKnownIdentity','declaredNoIdentityNameUnknown','partKnownNotDisplayedIds'] as const;
 return Object.fromEntries(metrics.map(metric=>{
  const score=(row:AuditResult)=>metric==='nonApplicableUnknownIds'||metric==='partKnownNotDisplayedIds'?(row[metric]?.length??0):Number(!!row[metric]);
  const group=(direction:number)=>{const rows=after.filter(row=>Math.sign(score(row)-score(baseline.get(row.id)!))===direction),games=[...new Set(rows.map(row=>row.gameId))].sort();return {caseCount:rows.length,gameCount:games.length,caseIds:rows.map(row=>row.id).sort(),gameIds:games};};
  return [metric,{before:before.reduce((n,row)=>n+score(row),0),after:after.reduce((n,row)=>n+score(row),0),worsened:group(1),improved:group(-1)}];
 }));
}
const inputPaths=['package.json','package-lock.json','tsconfig.json','src/pieceFaceValues.ts','src/CompactName.tsx','src/compact-name-fit.ts','src/compact-name.css','src/GenericPieceArt.tsx','src/pieceReadoutArt.ts','src/piece-face-values.css','src/GameComponentArt.tsx','src/artResolver.ts','src/realBoards.ts','shared/ruleValues.ts','shared/readouts/registry.ts','shared/readouts/types.ts','shared/readouts/catalog.ts','shared/readouts/dataSource.ts','shared/readouts/identity.ts','shared/readouts/presentation.ts','shared/readouts/componentPresentation.ts','shared/readouts/componentPresentationTypes.ts','shared/readouts/componentPresentationSource.ts','shared/readouts/component-presentation.generated.json','shared/readouts/retired.json','gamepacks/catalog.ts','gamepacks/generated/game-essentials.json','gamepacks/generated/restoration-profiles.json','gamepacks/generated/retired-packs.json','gamepacks/generated/release-reading.json','gamepacks/policies/restoration/index.json','game-photo-definitions/index.json','game-photo-definitions/manifest.json','server/photoDefinitions.ts',...['01-spatial-tiles','02-cards-tableau','03-workers-economy','04-hidden-social','05-campaign-combat','06-maps-tracks'].map(n=>'shared/readouts/catalogs/'+n+'.json')];
async function inputs(){return Promise.all(inputPaths.map(async file=>({file,sha256:sha(await readFile(file))})));}
export async function immutableJSON(file:string,data:unknown){await writeFile(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'});}
export async function prepareAudit(output:string){
 const catalog=auditCatalog(),pins=await inputs(),plan={version:AUDIT_DEFINITION.version,definition:AUDIT_DEFINITION,head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),createdAt:new Date().toISOString(),sourceInputs:pins,auditScriptSHA:sha(await readFile(new URL(import.meta.url))),denominators:catalog.denominators,caseSHA:sha(stable(catalog.cases)),cases:catalog.cases};await mkdir(output,{recursive:true});await immutableJSON(path.join(output,'plan.json'),plan);return plan;
}
export async function runAudit(output:string,label='before'){
 const displayMetadataInputs=new Set(['shared/readouts/componentPresentation.ts','shared/readouts/componentPresentationTypes.ts','shared/readouts/componentPresentationSource.ts','shared/readouts/component-presentation.generated.json']);
 if(!/^[a-z][a-z0-9-]*$/.test(label))throw Error('Use a simple immutable run label.');const plan=JSON.parse(await readFile(path.join(output,'plan.json'),'utf8')),current=await inputs();const fixed=(p:{file:string})=>!p.file.startsWith('src/')&&!displayMetadataInputs.has(p.file),comparable=label==='before'?current:current.filter(fixed),frozen=label==='before'?plan.sourceInputs:plan.sourceInputs.filter(fixed);if(stable(comparable)!==stable(frozen))throw Error('Pinned non-display inputs changed after freeze. Before requires all inputs identical.');
 const catalog=auditCatalog();if(sha(stable(catalog.cases))!==plan.caseSHA)throw Error('Frozen synthetic cases changed.');const byPack=new Map(catalog.entries.map(e=>[e.pack.id,e.pack])),results:AuditResult[]=[];for(const c of plan.cases)results.push(await auditOne(byPack.get(c.gameId)!,c));const after=await inputs();if(stable(after)!==stable(current))throw Error('Source changed during run; do not publish a mixed baseline.');
 const result={version:AUDIT_DEFINITION.version,label,adapter:'actual compactFaceForPiece + compactFaceContexts; independent singleton scenario; same context and effective values passed to actual renderer',baselineHead:plan.head,head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sourceInputs:current,auditScriptSHA:sha(await readFile(new URL(import.meta.url))),createdAt:new Date().toISOString(),planSHA:sha(await readFile(path.join(output,'plan.json'))),caseSHA:plan.caseSHA,denominators:plan.denominators,summary:summarize(results),results};await immutableJSON(path.join(output,label+'.json'),result);await writeFile(path.join(output,label+'.html'),'<!doctype html><meta charset="utf-8"><title>Compact face synthetic audit</title><style>body{font-family:sans-serif}article{display:flex;gap:12px;align-items:start;padding:10px;border-bottom:1px solid #ddd}code{font-size:11px}'+await readFile('src/piece-face-values.css','utf8')+await readFile('src/compact-name.css','utf8')+'</style>'+results.map(r=>'<article><code>'+r.id+'</code>'+r.html+'</article>').join(''),{flag:'wx'});return result;
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){const [mode,output,label]=process.argv.slice(2);if(!output||!['prepare','run'].includes(mode))throw Error('Usage: npx tsx tools/compact-face-audit.ts prepare|run PRIVATE_DIRECTORY [before]');const result=mode==='prepare'?await prepareAudit(output):await runAudit(output,label);console.log(JSON.stringify({mode,output,denominators:result.denominators,...('summary' in result?{summary:{card:result.summary.card,nonCard:result.summary.nonCard,backAsUnknown:result.summary.backAsUnknown}}:{caseSHA:result.caseSHA})}));}
