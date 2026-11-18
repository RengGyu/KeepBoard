import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdtemp,readdir,cp,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import generated from '../shared/readouts/component-presentation.generated.json';
import {GAME_READOUTS} from '../shared/readouts/catalog';
import {componentPresentation,displayNonApplicablePropertyIds,presentationIdentityState,resolveCategoryColor} from '../shared/readouts/componentPresentation';
import {matchesGamePresentation,type GamePresentationDefinition} from '../shared/readouts/componentPresentationTypes';
import type {GamePack} from '../shared/types';
const games=generated.games as GamePresentationDefinition[];
const packFor=(d:GamePresentationDefinition)=>({id:d.packId,version:d.packVersion,runtime:{source:{gameId:d.gameId,editionId:d.editionId,sha256:d.sourceSHA}}} as GamePack);
const hash=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex');

test('117 exact games / 421 components have conservative valid literal declarations, real evidence pointers and missing reasons',async()=>{
 assert.equal(games.length,117);assert.equal(new Set(games.map(g=>g.gameId)).size,117);assert.equal(games.flatMap(g=>g.components).length,421);
 const files=new Map<string,any>();
 for(const input of generated.inputs){const bytes=await readFile(input.file);assert.equal(hash(bytes),input.sha256);files.set(input.file,input.file.endsWith('.json')?JSON.parse(bytes.toString()):bytes.toString().split('\n'));}
 for(const g of games){const d=GAME_READOUTS[g.gameId],pack=packFor(g);assert(matchesGamePresentation(g,pack,d));assert.deepEqual(g.components.map(c=>c.componentId),d.components.map(c=>c.id));
  for(const c of g.components){assert.deepEqual(componentPresentation(pack,c.componentId),c);const original=d.components.find(x=>x.id===c.componentId)!;
   const ids=[...(c.identityPropertyIds??[]),...c.categoryPropertyIds];assert.equal(new Set(ids).size,ids.length);
   for(const id of ids){const f=original.fields.find(f=>f.id===id);assert(f?.acquisition==='visible');assert(['text','enum','integer','boolean'].includes(f.type));}
   if(c.identityPropertyIds===undefined)assert(c.undeclaredReasons.some(s=>s.startsWith('identity:')));
   else assert(!c.undeclaredReasons.some(s=>s.startsWith('identity:')));
   if(!c.categoryPropertyIds.length)assert(c.undeclaredReasons.some(s=>s.startsWith('category:')));
   for(const e of c.evidence){assert(e.ruleId);assert.equal(generated.inputs.find(i=>i.file===e.source.file)?.sha256,e.source.sha256);const content=files.get(e.source.file);if(e.source.pointer!==undefined){let value=content;for(const key of e.source.pointer.split('/').slice(1))value=value?.[key.replaceAll('~1','/').replaceAll('~0','~')];assert.notEqual(value,undefined,`${g.gameId}/${c.componentId} ${e.source.pointer}`);}if(e.source.line!==undefined)assert.match(content[e.source.line-1],new RegExp('^'+g.gameId+'/'+c.componentId+'\\|'));}
  }
 }
 const cock=componentPresentation(packFor(games.find(g=>g.gameId==='cockroach-poker')!),'cards')!;assert.deepEqual(cock.identityPropertyIds,['creature']);assert.equal(cock.status,'explicit');
 const printedOnly=games.flatMap(g=>g.components.map(c=>({g,c}))).find(({g,c})=>g.gameId==='dominion'&&c.componentId==='cards')!;
 assert.equal(printedOnly.c.identityPropertyIds,undefined);assert(!Object.hasOwn(printedOnly.c,'identityPropertyIds'));assert.deepEqual(printedOnly.c.categoryPropertyIds,['cardType']);assert(printedOnly.c.undeclaredReasons.some(s=>s.includes('base printedName')));
 assert.deepEqual(componentPresentation(packFor(games.find(g=>g.gameId==='aeons-end')!),'mages')?.identityPropertyIds,['mageName']);
});

test('all exact pin dimensions and schema must match; unknown old packs do not receive current declarations',()=>{
 const g=games.find(g=>g.gameId==='machi-koro')!,p=packFor(g);assert.deepEqual(componentPresentation(p,'cards')?.identityPropertyIds,['printedName']);assert.deepEqual(componentPresentation(p,'cards')?.categoryPropertyIds,['cardType']);assert.equal(componentPresentation(p,'unknown'),undefined);
 for(const key of ['id','version'] as const)assert.equal(componentPresentation({...p,[key]:'other'},'cards'),undefined);
 for(const key of ['gameId','editionId','sha256'] as const)assert.equal(componentPresentation({...p,runtime:{...p.runtime!,source:{...p.runtime!.source,[key]:'other'}}},'cards'),undefined);
 assert.equal(componentPresentation({...p,runtime:undefined},'cards'),undefined);
 assert.equal(matchesGamePresentation({...g,schema:'other'},p,GAME_READOUTS[g.gameId]),false);
 assert.equal(matchesGamePresentation(g,p,{...GAME_READOUTS[g.gameId],schema:'other'}),false);
});

test('display applicability requires an exact known subtype, never name-based or unknown/back inference; inputs unchanged',()=>{
 const c=componentPresentation(packFor(games.find(g=>g.gameId==='machi-koro')!),'cards')!;
 for(const literal of ['landmark','랜드마크'])assert.deepEqual(displayNonApplicablePropertyIds(c,{cardType:{status:'known',value:literal}}),['activationNumber']);
 for(const value of ['Landmark','landmark card','establishment',null,0,false])assert.deepEqual(displayNonApplicablePropertyIds(c,{cardType:{status:'known',value}}),[]);
 for(const status of ['unknown','ambiguous','invalid'] as const)assert.deepEqual(displayNonApplicablePropertyIds(c,{cardType:{status,value:'landmark'}}),[]);
 assert.deepEqual(displayNonApplicablePropertyIds(c,{printedName:{status:'known',value:'landmark'},face:{status:'known',value:'back'}}),[]);
 const effective={cardType:{status:'known' as const,value:'landmark'},activationNumber:{status:'known' as const,value:0}},before=JSON.stringify(effective);assert.deepEqual(displayNonApplicablePropertyIds(c,effective),['activationNumber']);assert.equal(JSON.stringify(effective),before);assert.deepEqual(displayNonApplicablePropertyIds(undefined,effective),[]);
});

test('presentation-only regeneration is byte reproducible and preserves every existing catalog/contract/runtime pin',async()=>{
 const protectedFiles=['shared/readouts/types.ts','shared/readouts/registry.ts','shared/readouts/presentation.ts','shared/readouts/catalog.ts','shared/readouts/dataSource.ts','shared/readouts/identity.ts','shared/observationGaps.ts','shared/lightweightRecognition.ts',...(await readdir('shared/readouts/catalogs')).map(f=>'shared/readouts/catalogs/'+f),...(await readdir('shared/readouts/contracts')).map(f=>'shared/readouts/contracts/'+f),...(await readdir('game-photo-definitions')).filter(f=>f.endsWith('.json')).map(f=>'game-photo-definitions/'+f),'gamepacks/generated/game-essentials.json','gamepacks/generated/restoration-profiles.json','gamepacks/generated/release-reading.json'];
 const hashes=await Promise.all(protectedFiles.map(async f=>[f,hash(await readFile(f))] as const));const temp=await mkdtemp(path.join(tmpdir(),'kb-presentation-'));
 for(const label of ['a','b'])execFileSync('python3',['tools/readouts/generate.py','--presentation-only','--presentation-output',path.join(temp,label+'.json'),'--report-dir',path.join(temp,label)],{stdio:'pipe'});
 assert.equal(await readFile(path.join(temp,'a.json'),'utf8'),await readFile(path.join(temp,'b.json'),'utf8'));assert.equal(await readFile(path.join(temp,'a.json'),'utf8'),await readFile('shared/readouts/component-presentation.generated.json','utf8'));
 const report=await readFile(path.join(temp,'a/generated-list.json'));assert.equal(report.toString(),await readFile(path.join(temp,'b/generated-list.json'),'utf8'));assert.equal(hash(report),'fb8bf09d624994c4f3d268e5e75d36eaf44f4f13f32fc389ef7fb6a8cba3dcf8');
 const previous=JSON.parse(await readFile('docs/general-usefulness-20261117/declarations-list.json','utf8'));assert.equal(previous.version,'private-report-pointer-v1');assert.equal(previous.sha256,'a130d9c873c3cf22db31fafcb041be23630314aee31021b1e51e969116d02320');assert.equal(previous.bytes,283761);assert.match(previous.privatePath,/previous-declarations-list\.json$/);
 for(const [f,h] of hashes)assert.equal(hash(await readFile(f)),h,f+' modified');
});


test('pre-call official declarations cover every component of the three games and retain URL/page/section evidence',async()=>{
 const author=JSON.parse(await readFile('tools/readouts/component-presentation.source.json','utf8'));
 for(const gameId of ['ticket-to-ride','wingspan','kingdomino']){
  const rows=author.components.filter((c:any)=>c.gameId===gameId),expected=GAME_READOUTS[gameId].components;
  assert.deepEqual(rows.map((c:any)=>c.componentId).sort(),expected.map(c=>c.id).sort());
  const d=games.find(g=>g.gameId===gameId)!;
  for(const row of rows){
   const actual=componentPresentation(packFor(d),row.componentId)!;assert.deepEqual(actual.identityPropertyIds,row.identityPropertyIds);assert.deepEqual(actual.categoryPropertyIds,row.categoryPropertyIds);
   assert.equal(row.provenance.kind,'official-material-declaration');assert(row.provenance.reason.length>30);assert(row.provenance.sources.length>0);
   for(const source of row.provenance.sources){assert.match(source.url,/^https:\/\//);assert(source.quotePointer);assert(source.section);if(source.page!==undefined&&source.page!==null)assert(source.page>0);}
   if(!row.identityPropertyIds.length)assert(row.provenance.undeclared.identity);
   if(!row.categoryPropertyIds.length)assert(row.provenance.undeclared.category);
   assert(row.provenance.undeclared.subtype);
  }
 }
 assert.equal(author.components.filter((c:any)=>['ticket-to-ride','wingspan','kingdomino'].includes(c.gameId)).length,12);
});

test('official identity/category choices do not promote manual owner, one ticket endpoint, hidden domino number or cosmetic eggs',()=>{
 const get=(id:string,c:string)=>componentPresentation(packFor(games.find(g=>g.gameId===id)!),c)!;
 assert.deepEqual(get('ticket-to-ride','cards').identityPropertyIds,['trainType']);
 assert.deepEqual(get('wingspan','birds').identityPropertyIds,['printedName']);
 assert.deepEqual(get('wingspan','food').identityPropertyIds,['foodSymbol']);assert.deepEqual(get('wingspan','food').categoryPropertyIds,['itemType']);
 assert.deepEqual(get('kingdomino','dominoes').identityPropertyIds,[]);assert.deepEqual(get('kingdomino','dominoes').categoryPropertyIds,['firstTerrain','secondTerrain']);assert.deepEqual(get('kingdomino','markers').categoryPropertyIds,['markerType']);
 for(const [id,component] of [['ticket-to-ride','tickets'],['ticket-to-ride','map'],['ticket-to-ride','trains'],['ticket-to-ride','score'],['wingspan','eggs'],['wingspan','actions'],['wingspan','goals'],['kingdomino','markers']])assert.deepEqual(get(id,component).identityPropertyIds,[]);
});

test('unproven subtype exclusions remain empty for known and unknown subtype spellings and preserve literal/manual-null values',()=>{
 const values={goalType:{status:'known' as const,value:'bonus card'},selectedSide:{status:'unknown' as const,value:null},itemType:{status:'known' as const,value:'food die'},markerType:{status:'known' as const,value:'castle'},face:{status:'known' as const,value:'back'},tileNumber:{status:'known' as const,value:0},owner:{status:'unknown' as const,value:null}},before=JSON.stringify(values);
 for(const d of games.filter(g=>['ticket-to-ride','wingspan','kingdomino'].includes(g.gameId)))for(const c of d.components){if(d.gameId==='kingdomino'&&c.componentId==='dominoes')continue;assert.equal(c.propertyApplicability,undefined);assert.deepEqual(displayNonApplicablePropertyIds(c,values),[]);assert.deepEqual(displayNonApplicablePropertyIds(c,{goalType:{status:'unknown',value:'bonus card'}}),[]);}
 assert.equal(JSON.stringify(values),before);
});

test('identity absence, explicit none and declared properties remain distinct without mutating values',()=>{
 const base=games.find(g=>g.gameId==='dominion')!.components.find(c=>c.componentId==='cards')!;
 const none={...base,identityPropertyIds:[]},declared={...base,identityPropertyIds:['printedName']};
 assert.equal(presentationIdentityState(undefined),'undeclared');assert.equal(presentationIdentityState(base),'undeclared');assert.equal(presentationIdentityState(none),'none');assert.equal(presentationIdentityState(declared),'declared');
 const values={printedName:{status:'known' as const,value:'literal text'},name:{status:'unknown' as const,value:null},quantity:{status:'known' as const,value:0},owner:{status:'unknown' as const,value:null}},before=JSON.stringify(values),names=['printedName','name','title','printedName'];
 assert.deepEqual(displayNonApplicablePropertyIds(base,values,names),[]);assert.deepEqual(displayNonApplicablePropertyIds(undefined,values,names),[]);assert.deepEqual(displayNonApplicablePropertyIds(declared,values,names),[]);
 assert.deepEqual(displayNonApplicablePropertyIds(none,values,names),['printedName','name','title']);assert.deepEqual(displayNonApplicablePropertyIds(none,values),[]);assert.equal(JSON.stringify(values),before);
 const rows=games.flatMap(g=>g.components);assert.equal(rows.filter(c=>presentationIdentityState(c)==='none').length,19);assert.equal(rows.filter(c=>presentationIdentityState(c)==='undeclared').length,375);assert.equal(rows.filter(c=>presentationIdentityState(c)==='declared').length,27);
 for(const c of rows.filter(c=>presentationIdentityState(c)==='none'))assert.equal(c.status,'explicit');
});

test('parts pair exact visible terrain and numeric properties within the same physical component',()=>{
 const d=games.find(g=>g.gameId==='kingdomino')!,c=componentPresentation(packFor(d),'dominoes')!;
 assert.deepEqual(c.parts,[{id:'first',label:'첫 절반',categoryPropertyIds:['firstTerrain'],numericPropertyIds:['firstCrowns']},{id:'second',label:'둘째 절반',categoryPropertyIds:['secondTerrain'],numericPropertyIds:['secondCrowns']}]);
 for(const g of games)for(const c of g.components){
  const fields=GAME_READOUTS[g.gameId].components.find(d=>d.id===c.componentId)!.fields,members=(c.parts??[]).flatMap(p=>[...p.categoryPropertyIds,...p.numericPropertyIds]);assert.equal(new Set(members).size,members.length);
  for(const part of c.parts??[]){assert(part.id);assert(part.label);for(const id of part.categoryPropertyIds)assert(c.categoryPropertyIds.includes(id));for(const id of part.numericPropertyIds)assert.equal(fields.find(f=>f.id===id)?.type,'integer');for(const id of [...part.categoryPropertyIds,...part.numericPropertyIds])assert.equal(fields.find(f=>f.id===id)?.acquisition,'visible');}
 }
 const values={firstTerrain:{status:'known' as const,value:'forest'},firstCrowns:{status:'known' as const,value:0},secondTerrain:{status:'unknown' as const,value:null},secondCrowns:{status:'unknown' as const,value:null}},before=JSON.stringify(values);
 assert.deepEqual(displayNonApplicablePropertyIds(c,values,['printedName']),['printedName']);assert.equal(JSON.stringify(values),before);
});

test('generator rejects invalid, duplicate, undeclared category and nonnumeric part membership',async()=>{
 const temp=await mkdtemp(path.join(tmpdir(),'kb-presentation-parts-')),root=path.join(temp,'source');await mkdir(path.join(root,'tools/readouts'),{recursive:true});await mkdir(path.join(root,'shared/readouts'),{recursive:true});
 await Promise.all(['profiles.tsv','targets-117.source.json'].map(f=>cp(path.join('tools/readouts',f),path.join(root,'tools/readouts',f))));await cp('shared/readouts/catalogs',path.join(root,'shared/readouts/catalogs'),{recursive:true});
 const author=JSON.parse(await readFile('tools/readouts/component-presentation.source.json','utf8')),authorPath=path.join(root,'tools/readouts/component-presentation.source.json');
 const run=()=>execFileSync('python3',['-c','import sys; from pathlib import Path; sys.path.insert(0,sys.argv[1]); from component_presentation import generate_presentation; generate_presentation(Path(sys.argv[2]),Path(sys.argv[3]),Path(sys.argv[4]))',path.resolve('tools/readouts'),root,path.join(temp,'generated.json'),path.join(temp,'report.json')],{stdio:'pipe'});
 await writeFile(authorPath,JSON.stringify(author));run();
 const changes=[
  (r:any)=>r.parts[0].categoryPropertyIds.push('missingField'),
  (r:any)=>r.parts[0].categoryPropertyIds.push('printedName'),
  (r:any)=>r.parts[0].numericPropertyIds.push('firstTerrain'),
  (r:any)=>{r.parts[0].numericPropertyIds=['printedName'];},
  (r:any)=>r.parts[1].numericPropertyIds.push('firstCrowns'),
  (r:any)=>{r.parts[1].id='first';},
  (r:any)=>{r.parts[1].label=' ';},
 ];
 for(const change of changes){const fixture=structuredClone(author),row=fixture.components.find((c:any)=>c.gameId==='kingdomino'&&c.componentId==='dominoes');change(row);await writeFile(authorPath,JSON.stringify(fixture));assert.throws(run,/display part/);}
});

test('category colors are optional exact literal declarations with Korean labels, independent of identity state',()=>{
 const c=games.find(g=>g.gameId==='kingdomino')!.components.find(c=>c.componentId==='dominoes')!,before=JSON.stringify(c);
 assert.deepEqual(c.categoryColors?.firstTerrain,c.categoryColors?.secondTerrain);assert.deepEqual(c.categoryColors?.firstTerrain.forest,{color:'#397450',label:'숲'});assert.deepEqual(resolveCategoryColor(c,'firstTerrain','밀밭'),{color:'#E8C45A',label:'밀밭'});assert(!Object.hasOwn(c.categoryColors!.firstTerrain,'밀밭'));
 for(const literal of ['Forest',' forest','forestland','wheat','water','unknown','constructor'])assert(!Object.hasOwn(c.categoryColors!.firstTerrain,literal));
 assert.equal(presentationIdentityState(c),'none');assert.equal(JSON.stringify(c),before);
 for(const g of games)for(const row of g.components)if(g.gameId!=='kingdomino'||row.componentId!=='dominoes')assert.equal(row.categoryColors,undefined);
});

test('category color validation accepts contract enum literals and rejects malformed styles or unsupported literal evidence',()=>{
 const enumField=GAME_READOUTS.wyrmspan.components.find(c=>c.id==='resources')!.fields.find(f=>f.id==='resourceType')!,textField=GAME_READOUTS.kingdomino.components.find(c=>c.id==='dominoes')!.fields.find(f=>f.id==='firstTerrain')!;
 const validate=(colors:unknown,visible:unknown,category:unknown,proof:unknown)=>execFileSync('python3',['-c','import json,sys; sys.path.insert(0,sys.argv[1]); from component_presentation import validate_category_colors; validate_category_colors(*json.loads(sys.argv[2]),"contract-test")',path.resolve('tools/readouts'),JSON.stringify([colors,visible,category,proof])],{stdio:'pipe'});
 const style={color:'#E8C45A',label:'금'},enumMap={resourceType:{gold:style}};
 validate(enumMap,{resourceType:enumField},['resourceType'],undefined);
 assert.throws(()=>validate({resourceType:{Gold:style}},{resourceType:enumField},['resourceType'],undefined),/enum mismatch/);
 const colors={firstTerrain:{forest:{color:'#397450',label:'숲'}}},visible={firstTerrain:textField},category=['firstTerrain'],proof={firstTerrain:{basis:'official-material',url:'https://example.org/official-rules',section:'Terrain',literals:['forest']}};
 validate(colors,visible,category,proof);validate(undefined,visible,category,undefined);
 for(const color of ['green','#FFF','#12345678','red;display:none','url(https://example.org/x)',null,4])assert.throws(()=>validate({firstTerrain:{forest:{color,label:'숲'}}},visible,category,proof),/category colors style/);
 for(const label of ['', 'forest','숲숲숲숲숲숲숲',' 숲'])assert.throws(()=>validate({firstTerrain:{forest:{color:'#397450',label}}},visible,category,proof),/category colors style/);
 assert.throws(()=>validate(colors,visible,[],proof),/category colors property/);assert.throws(()=>validate(colors,visible,category,undefined),/literal evidence/);assert.throws(()=>validate(colors,visible,category,{firstTerrain:{...proof.firstTerrain,literals:['lake']}}),/literal evidence/);
});

test('canonical allowed values match palette keys while exact legacy display aliases preserve all seventeen literals',()=>{
 const c=games.find(g=>g.gameId==='kingdomino')!.components.find(c=>c.componentId==='dominoes')!,before=JSON.stringify(c),canonical=['wheat field','forest','lake','grasslands','swamp','mine'];
 const legacy:[string[],{color:string;label:string}][]=[
  [['wheat field','wheat fields','밀밭'],{color:'#E8C45A',label:'밀밭'}],[['forest','forests','숲'],{color:'#397450',label:'숲'}],[['lake','lakes','호수'],{color:'#5A9FCC',label:'호수'}],
  [['grasslands','초원'],{color:'#96BE69',label:'초원'}],[['swamp','swamps','늪'],{color:'#A68B67',label:'늪'}],[['mine','mines','광산'],{color:'#73747C',label:'광산'}],
 ];
 for(const id of ['firstTerrain','secondTerrain']){
  assert.deepEqual(c.allowedValues?.[id],canonical);assert.deepEqual(Object.keys(c.categoryColors![id]),canonical);assert.equal(Object.keys(c.categoryColorAliases![id]).length,11);
  for(const [literals,style] of legacy)for(const literal of literals)assert.deepEqual(resolveCategoryColor(c,id,literal),style,`${id}/${literal}`);
  for(const literal of [null,undefined,0,'Forest',' forest','wheat','water','constructor','__proto__'])assert.equal(resolveCategoryColor(c,id,literal),undefined);
 }
 assert.equal(resolveCategoryColor(c,'missing','forest'),undefined);assert.equal(resolveCategoryColor(undefined,'firstTerrain','forest'),undefined);assert.equal(JSON.stringify(c),before);
 const inherited={...c,categoryColorAliases:{firstTerrain:Object.create({'숲':'forest'})}};assert.equal(resolveCategoryColor(inherited,'firstTerrain','숲'),undefined);
 const chained={...c,categoryColorAliases:{firstTerrain:{'숲':'forests','forests':'forest'}}};assert.equal(resolveCategoryColor(chained,'firstTerrain','숲'),undefined);
 for(const g of games)for(const row of g.components)if(g.gameId!=='kingdomino'||row.componentId!=='dominoes'){assert.equal(row.allowedValues,undefined);assert.equal(row.categoryColorAliases,undefined);}
});

test('canonical and alias authoring rejects duplicate/out-of-palette values, alias chains and missing compatibility evidence',()=>{
 const field=GAME_READOUTS.kingdomino.components.find(c=>c.id==='dominoes')!.fields.find(f=>f.id==='firstTerrain')!,colors={firstTerrain:{forest:{color:'#397450',label:'숲'}}},allowed={firstTerrain:['forest']},aliases={firstTerrain:{'숲':'forest'}},visible={firstTerrain:field},proof={firstTerrain:{basis:'legacy-display-compatibility',sourceSHA:'65a6a9e79aa561e93fe16b7fb8c2a029fc5121de8f9c1d089468e6adb00a01f3',literals:['숲']}};
 const validate=(a:unknown,b:unknown,c:unknown=colors,p:unknown=proof)=>execFileSync('python3',['-c','import json,sys; sys.path.insert(0,sys.argv[1]); from component_presentation import validate_allowed_values; validate_allowed_values(*json.loads(sys.argv[2]),"canonical-test")',path.resolve('tools/readouts'),JSON.stringify([a,b,c,visible,p])],{stdio:'pipe'});
 validate(allowed,aliases);validate(undefined,undefined);
 for(const invalid of [{firstTerrain:[]},{firstTerrain:['forest','forest']},{firstTerrain:['forests']},{firstTerrain:['forest','lake']},{tileNumber:['forest']}])assert.throws(()=>validate(invalid,undefined),/allowed values|Allowed values/);
 assert.throws(()=>validate(allowed,aliases,colors,null),/aliases evidence/);
 for(const invalid of [{firstTerrain:{'숲':'forests'}},{firstTerrain:{forest:'forest'}},{firstTerrain:{'숲':'숲'}}])assert.throws(()=>validate(allowed,invalid),/alias/);
 assert.throws(()=>validate(undefined,aliases),/aliases property/);
});
