import test from 'node:test';
import assert from 'node:assert/strict';
import {auditCatalog,makeAuditCase,typedAuditValue,auditOne,summarize,type AuditResult,AUDIT_DEFINITION} from '../tools/compact-face-audit';
import {validateGameReadout} from '../shared/readouts/registry';
import type {GameReadout,PropertySpec} from '../shared/readouts/types';
import {pieceFaceValues,compactFaceForPiece,compactFaceContexts} from '../src/pieceFaceValues';
import {effectiveRuleValues} from '../shared/ruleValues';
const field=(type:PropertySpec['type'],extra:Partial<PropertySpec>={}):PropertySpec=>({id:'test',label:'검사 라벨',type,acquisition:'visible',sourceText:'synthetic contract fixture',...extra});

test('prescribed values are uniform and typed, domain departures are explicit rather than silently invalid',()=>{
 assert.equal(typedAuditValue(field('enum',{options:[{value:'first',label:'첫 값'},{value:'second',label:'다른 값'}]})).value,'first');
 assert.equal(typedAuditValue(field('integer')).value,3);assert.equal(typedAuditValue(field('text')).value,'검사 라벨');assert.equal(typedAuditValue(field('boolean')).value,true);
 assert.deepEqual(typedAuditValue(field('integer',{min:5})),{value:5,note:'test: 3 outside declared domain; used 5'});assert.equal(typedAuditValue(field('integer',{max:2})).value,2);assert(typedAuditValue(field('enum')).note);
 assert.deepEqual(typedAuditValue(field('reference')).value,{pieceId:'audit-reference-target',featureId:null});assert.deepEqual(typedAuditValue(field('marks')).value,[{symbol:'검사 라벨',value:3}]);assert(Array.isArray(typedAuditValue(field('features')).value));assert.equal(typedAuditValue(field('player')).value,'audit-player');
});
test('authoritative 120 definitions split into exact 117 loaded readouts plus 3 dedicated paths; every component has all fixed cases plus explicit subtype fixtures',()=>{
 const c=auditCatalog();assert.equal(c.denominators.photoDefinitions,120);assert.equal(c.denominators.catalogPacks,120);assert.equal(c.denominators.commonReadoutContracts,117);assert.equal(c.entries.length,117);assert.deepEqual(c.denominators.excluded.map(e=>e.packId).sort(),['catan-base','rummikub','splendor']);assert.equal(c.denominators.baseCases,c.denominators.components*AUDIT_DEFINITION.cases.length);assert.equal(c.cases.length,c.denominators.baseCases+c.denominators.nonApplicableCases);assert.equal(new Set(c.cases.map(x=>x.id)).size,c.cases.length);
 for(const {pack,definition}of c.entries)for(const component of definition.components){const rows=c.cases.filter(c=>c.gameId===pack.id&&c.componentId===component.id&&!c.nonApplicableFixture);assert.deepEqual(rows.map(r=>r.kind),[...AUDIT_DEFINITION.cases]);for(const row of rows)assert.doesNotThrow(()=>validateGameReadout(row.piece.readout,pack,component.id,row.piece.evidenceId,{playerIds:['audit-player']}));}
});
test('unknown/name/back construction retains property identity and does not invent unavailable name/back semantics',()=>{
 const c=auditCatalog();for(const {pack,definition}of c.entries)for(const component of definition.components){const filled=makeAuditCase(pack,definition,component,'filled'),unknown=makeAuditCase(pack,definition,component,'unknown'),name=makeAuditCase(pack,definition,component,'name-unknown'),back=makeAuditCase(pack,definition,component,'back'),v=(row:typeof filled)=>(row.piece.readout as any).values;
  assert.deepEqual(Object.keys(v(unknown)),component.fields.map(f=>f.id));assert(Object.values(v(unknown)).every(x=>x===null));for(const f of component.fields)if(name.nameFields.includes(f.id))assert.equal(v(name)[f.id],null);else assert.deepEqual(v(name)[f.id],v(filled)[f.id]);
  if(back.applicable){assert.equal(v(back).face,'back');for(const f of component.fields)if(f.faceOnly)assert.equal(v(back)[f.id],null);}else {assert(back.limitations.length);assert(!Object.hasOwn(v(back),'face')||v(back).face===null);}
 }
});
test('actual renderer and wrapper consume the same independent singleton context without changing pieces or source-pinned definitions',async()=>{
 const c=auditCatalog(),entry=c.entries.find(e=>e.definition.components.some(x=>e.pack.runtime?.components.find(r=>r.id===x.id)?.kind==='card'))!,component=entry.definition.components.find(x=>entry.pack.runtime?.components.find(r=>r.id===x.id)?.kind==='card')!,packBefore=JSON.stringify(entry.pack),definitionBefore=JSON.stringify(entry.definition);
 for(const kind of AUDIT_DEFINITION.cases){const row=makeAuditCase(entry.pack,entry.definition,component,kind),before=JSON.stringify(row),result=await auditOne(entry.pack,row),values=effectiveRuleValues({piece:row.piece,valueDomains:entry.pack.restorationProfile?.stateTemplate?.valueDomains[component.id]}),rows=pieceFaceValues(entry.pack,row.piece,row.requested,values),context=compactFaceContexts(entry.pack,[{piece:row.piece,requestedPropertyIds:row.requested,effectiveValues:values}]).get(component.id);assert.equal(context?.componentId,component.id);assert.deepEqual(result.rows,rows);assert.deepEqual(result.selection,compactFaceForPiece(entry.pack,row.piece,{requestedPropertyIds:row.requested,effectiveValues:values,context}));if(kind==='back'&&row.applicable){assert.equal(result.visibleText,'뒷면');assert.equal(result.selection.back,true);}assert(result.html.includes('piece-face-content'));assert.equal(result.id,row.id);assert.equal(JSON.stringify(row),before);assert.equal(result.knownButEmpty,result.knownIds.length>0&&result.visibleText==='');assert.equal(result.nameUnknownOnly,result.knownIds.length>0&&result.visibleText==='이름 미확인');}
 assert.equal(JSON.stringify(entry.pack),packBefore);assert.equal(JSON.stringify(entry.definition),definitionBefore);
});
test('summary keeps card/non-card, color-only, hidden-text and supported back denominators separate',()=>{
 const base={id:'a',gameId:'a',componentId:'one',case:'filled',applicable:true,card:true,runtimeKind:'card',visibleText:'이름 미확인',shownIds:[],knownIds:['creature'],knownColorIds:[],unknownIds:[],hiddenText:[{id:'creature',label:'생물',text:'곤충'}],knownButEmpty:false,knownButNoDisplayedValue:true,nameUnknownOnly:true,colorOnlyInformation:false,backAsUnknown:false,limitations:[],substitutions:[],rows:[],selection:{},html:'',inputSHA:'x'} as unknown as AuditResult;
 const rows=[base,{...base,id:'b',gameId:'b',componentId:'token',card:false,visibleText:'',knownButEmpty:true,nameUnknownOnly:false,colorOnlyInformation:true,hiddenText:[]},{...base,id:'c',case:'back',backAsUnknown:true,hiddenText:[]},{...base,id:'d',case:'back',applicable:false,backAsUnknown:false,hiddenText:[]} ] as AuditResult[],before=JSON.stringify(rows),s=summarize(rows);assert.equal(s.components,2);assert.equal(s.cases,4);assert.equal(s.card.components,1);assert.equal(s.nonCard.components,1);assert.equal(s.card.nameUnknownOnly,1);assert.equal(s.nonCard.colorOnly,1);assert.equal(s.backApplicable,1);assert.equal(s.backAsUnknown,1);assert.deepEqual(s.hiddenText,[{id:'creature',label:'생물',componentCases:1,games:['a']}]);assert.equal(JSON.stringify(rows),before);
});

test('declared known identity becomes the actual title with no category chip',async()=>{
 const entry=auditCatalog().entries.find(e=>e.pack.id==='cockroach-poker')!,component=entry.definition.components.find(c=>c.id==='cards')!,fixture=makeAuditCase(entry.pack,entry.definition,component,'name-unknown');
 const result=await auditOne(entry.pack,fixture);
 assert.equal(result.selection.title?.id,'creature');assert.equal(result.selection.identityChip,undefined);
 assert.equal(result.declaredIdentityNotTitle,false);assert(result.shownIds.includes('creature'));
 assert.equal(result.nameUnknownOnly,false);assert.equal(result.knownButNoDisplayedValue,false);
});

test('declaration audit synthesizes each exact nonapplicable discriminator without judgment changes',()=>{
 const rows=auditCatalog().cases.filter(row=>row.nonApplicableFixture);
 for(const row of rows){
  const fixture=row.nonApplicableFixture!,readout=row.piece.readout as GameReadout;
  assert.equal(readout.values[fixture.propertyId],fixture.value);
  for(const id of fixture.propertyIds){
   assert(row.requested.includes(id),`${row.id} did not request ${id}`);
   assert.equal(readout.values[id],null);
  }
 }
 const casesFor=(gameId:string,componentId:string)=>rows.filter(r=>r.gameId===gameId&&r.componentId===componentId).map(r=>r.nonApplicableFixture);
 assert.deepEqual(casesFor('machi-koro','cards'),['landmark','랜드마크'].map(value=>({propertyId:'cardType',value,propertyIds:['activationNumber']})));
 const sides=casesFor('kingdomino','dominoes');
 assert.deepEqual(sides.map(row=>[row!.value,row!.propertyIds]),[
  ['front',['tileNumber']],['back',['firstTerrain','firstCrowns','secondTerrain','secondCrowns']]
 ]);
});

test('paired comparisons expose both worsening and improvement games instead of hiding them in a net total',async()=>{
 const {compareAuditResults}=await import('../tools/compact-face-audit');
 const row=(id:string,gameId:string,value:boolean)=>({id,gameId,inputSHA:id,knownButEmpty:value,knownButNoDisplayedValue:value,nonApplicableUnknownIds:[]} as unknown as AuditResult);
 const before=[row('a','game-a',true),row('b','game-b',false),row('c','game-a',true)],after=[row('a','game-a',false),row('b','game-b',true),row('c','game-a',false)];
 const compared=compareAuditResults(before,after).knownButEmpty;
 assert.equal(compared.before,2);assert.equal(compared.after,1);assert.deepEqual(compared.worsened,{caseCount:1,gameCount:1,caseIds:['b'],gameIds:['game-b']});assert.deepEqual(compared.improved,{caseCount:2,gameCount:1,caseIds:['a','c'],gameIds:['game-a']});
 assert.throws(()=>compareAuditResults(before,after.map(r=>({...r,inputSHA:'changed'}))),/input mismatch/);assert.throws(()=>compareAuditResults(before,after.slice(1)),/case sets/);
});
