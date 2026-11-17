import test from 'node:test';
import assert from 'node:assert/strict';
import {auditCatalog} from '../tools/compact-face-audit';
import {componentPresentation} from '../shared/readouts/componentPresentation';
import {effectiveRuleValues} from '../shared/ruleValues';
import {compactFaceForPiece,compactFaceContexts,pieceFaceValues} from '../src/pieceFaceValues';
import {bc68514CompactFaceContent} from './fixtures/compact-face-bc68514';

test('all 392 undeclared kinds retain frozen bc68514 title, chip, number, back and unknown selection across five cases',()=>{
 const catalog=auditCatalog(),packs=new Map(catalog.entries.map(entry=>[entry.pack.id,entry.pack]));let kinds=new Set<string>(),cases=0,supplements=0;
 for(const fixture of catalog.cases){const pack=packs.get(fixture.gameId)!;if(componentPresentation(pack,fixture.componentId)?.identityPropertyIds!==undefined)continue;
  const before=JSON.stringify(fixture.piece),effectiveValues=effectiveRuleValues({piece:fixture.piece,valueDomains:pack.restorationProfile?.stateTemplate?.valueDomains[fixture.componentId]}),context=compactFaceContexts(pack,[{piece:fixture.piece}]).get(fixture.componentId),rows=pieceFaceValues(pack,fixture.piece,fixture.requested,effectiveValues),face=effectiveValues.face?.status==='known'?effectiveValues.face.value:null;
  const legacy=bc68514CompactFaceContent(rows,fixture.card,context,face),actual=compactFaceForPiece(pack,fixture.piece,{requestedPropertyIds:fixture.requested,effectiveValues,context});
  for(const key of ['title','identityText','identityChip','numericTitle','main','unknowns','unknownBadges','back'] as const)assert.deepEqual(actual[key],legacy[key],fixture.id+': '+key);
  if(actual.preservedName){assert(!legacy.title&&!legacy.main&&!legacy.identityChip&&!legacy.auxiliary.length&&!legacy.back,fixture.id);assert(!actual.preservedName.unknown&&!actual.preservedName.absent);assert.equal(actual.auxiliary[0],actual.preservedName);supplements++;}else assert.deepEqual(actual.auxiliary,legacy.auxiliary,fixture.id);
  assert.equal(actual.categoryChip,false);assert.deepEqual(actual.nonApplicablePropertyIds,[]);assert.equal(JSON.stringify(fixture.piece),before);kinds.add(fixture.gameId+':'+fixture.componentId);cases++;
 }
 assert.equal(kinds.size,392);assert.equal(cases,1960);assert(supplements>0,'already-improved literal-only faces remain informative');
});
