import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdtemp,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import generated from '../shared/readouts/component-presentation.generated.json';
import {GAME_READOUTS} from '../shared/readouts/catalog';
import {componentPresentation,displayNonApplicablePropertyIds} from '../shared/readouts/componentPresentation';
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
   const ids=[...c.identityPropertyIds,...c.categoryPropertyIds];assert.equal(new Set(ids).size,ids.length);
   for(const id of ids){const f=original.fields.find(f=>f.id===id);assert(f?.acquisition==='visible');assert(['text','enum','integer','boolean'].includes(f.type));}
   if(!c.identityPropertyIds.length)assert(c.undeclaredReasons.some(s=>s.startsWith('identity:')));
   if(!c.categoryPropertyIds.length)assert(c.undeclaredReasons.some(s=>s.startsWith('category:')));
   for(const e of c.evidence){assert(e.ruleId);assert.equal(generated.inputs.find(i=>i.file===e.source.file)?.sha256,e.source.sha256);const content=files.get(e.source.file);if(e.source.pointer!==undefined){let value=content;for(const key of e.source.pointer.split('/').slice(1))value=value?.[key.replaceAll('~1','/').replaceAll('~0','~')];assert.notEqual(value,undefined,`${g.gameId}/${c.componentId} ${e.source.pointer}`);}if(e.source.line!==undefined)assert.match(content[e.source.line-1],new RegExp('^'+g.gameId+'/'+c.componentId+'\\|'));}
  }
 }
 const cock=componentPresentation(packFor(games.find(g=>g.gameId==='cockroach-poker')!),'cards')!;assert.deepEqual(cock.identityPropertyIds,['creature']);assert.equal(cock.status,'explicit');
 const printedOnly=games.flatMap(g=>g.components.map(c=>({g,c}))).find(({g,c})=>g.gameId==='dominion'&&c.componentId==='cards')!;
 assert.deepEqual(printedOnly.c.identityPropertyIds,[]);assert.deepEqual(printedOnly.c.categoryPropertyIds,['cardType']);assert(printedOnly.c.undeclaredReasons.some(s=>s.includes('base printedName')));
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
 assert.equal(await readFile(path.join(temp,'a/generated-list.json'),'utf8'),await readFile(path.join(temp,'b/generated-list.json'),'utf8'));assert.equal(await readFile(path.join(temp,'a/generated-list.json'),'utf8'),await readFile('docs/identity-declarations-20261117/generated-list.json','utf8'));
 for(const [f,h] of hashes)assert.equal(hash(await readFile(f)),h,f+' modified');
});
