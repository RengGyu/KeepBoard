import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {auditCatalog,type AuditCase} from '../tools/compact-face-audit';
import {componentPresentation} from '../shared/readouts/componentPresentation';
import {effectiveRuleValues} from '../shared/ruleValues';
import type {GamePack} from '../shared/types';
import {compactFaceForPiece,compactFaceContexts,pieceFaceValues} from '../src/pieceFaceValues';
import {bc68514CompactFaceContent} from './fixtures/compact-face-bc68514';
import {withUndeclaredComponentPresentation} from './fixtures/undeclared-component-presentation';
import {PRE_P7_DECLARED,P7_APPROVED,P5_TRIAL_APPROVED,UNDECLARED_BASELINE_PINS as PINS,ADDED_AFTER_FREEZE} from './fixtures/p7-undeclared-cohorts';

const stable=(v:unknown):string=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable((v as Record<string,unknown>)[k])).join(',')+'}':JSON.stringify(v);
const hash=(v:unknown)=>createHash('sha256').update(stable(v)).digest('hex');
const key=(game:string,component:string)=>game+':'+component;
const oldDeclared = new Set<string>(PRE_P7_DECLARED);
const addedLater = new Set<string>(ADDED_AFTER_FREEZE);
const allApprovals = [...P7_APPROVED, ...P5_TRIAL_APPROVED];
type Approval = typeof allApprovals[number];
function withOmittedPresentations<T>(packs: ReadonlyMap<string, GamePack>, omit: readonly Approval[], run: () => T): T {
 function apply(index: number): T {
  if (index === omit.length) return run();
  const [game, component] = omit[index].key.split(':');
  return withUndeclaredComponentPresentation(packs.get(game)!, component, () => apply(index + 1));
 }
 return apply(0);
}
/** The original oracle and every pre-existing comparison remain intact. */
function compareLegacy(pack:GamePack,fixture:AuditCase){
 const before=JSON.stringify(fixture.piece),effectiveValues=effectiveRuleValues({piece:fixture.piece,valueDomains:pack.restorationProfile?.stateTemplate?.valueDomains[fixture.componentId]}),context=compactFaceContexts(pack,[{piece:fixture.piece}]).get(fixture.componentId),rows=pieceFaceValues(pack,fixture.piece,fixture.requested,effectiveValues),face=effectiveValues.face?.status==='known'?effectiveValues.face.value:null;
 const legacy=bc68514CompactFaceContent(rows,fixture.card,context,face),actual=compactFaceForPiece(pack,fixture.piece,{requestedPropertyIds:fixture.requested,effectiveValues,context});
 for(const k of ['title','identityText','identityChip','numericTitle','main','unknowns','unknownBadges','back'] as const)assert.deepEqual(actual[k],legacy[k],fixture.id+': '+k);
 if(actual.preservedName){assert(!legacy.title&&!legacy.main&&!legacy.identityChip&&!legacy.auxiliary.length&&!legacy.back,fixture.id);assert(!actual.preservedName.unknown&&!actual.preservedName.absent);assert.equal(actual.auxiliary[0],actual.preservedName);}else assert.deepEqual(actual.auxiliary,legacy.auxiliary,fixture.id);
 assert.equal(actual.categoryChip,false);assert.deepEqual(actual.nonApplicablePropertyIds,[]);assert.equal(JSON.stringify(fixture.piece),before);return Number(!!actual.preservedName);
}

test('all original 392×5 undeclared inputs retain their index/hash and frozen bc68514 comparisons under the pre-P7 declaration boundary',()=>{
 const current=auditCatalog(),packs=new Map(current.entries.map(entry=>[entry.pack.id,entry.pack]));
 withOmittedPresentations(packs,allApprovals,()=>{const catalog=auditCatalog(),fixtures=catalog.cases.filter(c=>!oldDeclared.has(key(c.gameId,c.componentId))&&!addedLater.has(key(c.gameId,c.componentId)));assert.equal(catalog.denominators.photoIndexSHA,PINS.indexSHA);assert.equal(hash(fixtures),PINS.historical392x5SHA,'exact original frozen inputs; never regenerate this hash from current output');const kinds=new Set<string>();let supplements=0;
  for(const fixture of fixtures){const pack=packs.get(fixture.gameId)!;assert.equal(componentPresentation(pack,fixture.componentId)?.identityPropertyIds,undefined);supplements+=compareLegacy(pack,fixture);kinds.add(key(fixture.gameId,fixture.componentId));}
  assert.equal(kinds.size,392);assert.equal(fixtures.length,1960);assert(supplements>0,'already-improved literal-only faces remain informative');
 });
});

function checkRemaining(approvals: readonly Approval[], count: number, caseCount: number, frozenHash: string) {
 const catalog = auditCatalog();
 const packs = new Map(catalog.entries.map(entry => [entry.pack.id, entry.pack]));
 const approved = new Set<string>(approvals.map(row => row.key));
 const historicalKeys = catalog.entries.flatMap(e => e.definition.components.map(c => key(e.pack.id, c.id))).filter(k => !oldDeclared.has(k) && !addedLater.has(k));
 const expected = historicalKeys.filter(k => !approved.has(k)).sort();
 const actualKeys = catalog.entries.flatMap(e => e.definition.components.filter(c => componentPresentation(e.pack, c.id)?.identityPropertyIds === undefined).map(c => key(e.pack.id,c.id))).filter(k => !addedLater.has(k)).sort();
 assert.equal(catalog.denominators.photoIndexSHA, PINS.indexSHA);
 assert.deepEqual(actualKeys, expected, 'an unapproved omission/adoption is a regression, even if total count is unchanged');
 assert.equal(actualKeys.length, count);
 const fixtures = catalog.cases.filter(c => actualKeys.includes(key(c.gameId, c.componentId)));
 assert.equal(fixtures.length, caseCount);
 assert.equal(hash(fixtures), frozenHash, 'exact subset of original frozen inputs');
 let supplements = 0;
 for (const fixture of fixtures) supplements += compareLegacy(packs.get(fixture.gameId)!, fixture);
 assert(supplements > 0);
}

test('historical undeclared 365×5 retain the frozen inputs and legacy comparisons at the original 27-approval boundary', () => {
 const packs = new Map(auditCatalog().entries.map(entry => [entry.pack.id, entry.pack]));
 withOmittedPresentations(packs, P5_TRIAL_APPROVED, () => checkRemaining(P7_APPROVED, 365, 1825, PINS.remaining365x5SHA));
});

test('current undeclared 357×5 are exactly the historical cohort minus the 35 approved declarations', () => {
 checkRemaining(allApprovals, 357, 1785, PINS.remaining357x5SHA);
});

test('the exact 27 P7 approvals and eight P5 additions are independently present and applied in all five scenarios',()=>{
 const catalog=auditCatalog(),packs=new Map(catalog.entries.map(entry=>[entry.pack.id,entry.pack]));
 const approved = new Set(allApprovals.map(row => row.key));
 assert.equal(oldDeclared.size,29);
 assert.equal(new Set(P7_APPROVED.map(row => row.key)).size,27);
 assert.equal(P5_TRIAL_APPROVED.length,8);
 assert.equal(approved.size,35);
 assert(allApprovals.every(row=>!oldDeclared.has(row.key)));
 for(const [increment,count]of [['first',7],['release',10],['fixed',10],['p5',8]] as const)assert.equal(allApprovals.filter(row=>row.increment===increment).length,count);
 const actualDeclared=catalog.entries.flatMap(e=>e.definition.components.filter(c=>componentPresentation(e.pack,c.id)?.identityPropertyIds!==undefined).map(c=>key(e.pack.id,c.id))).sort();assert.deepEqual(actualDeclared,[...oldDeclared,...approved].sort(),'only the exact approved delta can leave the historical undeclared cohort');
 const scenarios = {original: 0, p5: 0};
 for (const row of allApprovals) {
  const [game, id] = row.key.split(':');
  const pack = packs.get(game)!;
  const declaration = componentPresentation(pack, id);
  assert(declaration);
  assert.equal(declaration.status, 'explicit');
  assert.deepEqual(declaration.identityPropertyIds, [...row.identity], row.key);
  const fixtures = catalog.cases.filter(c => c.gameId === game && c.componentId === id);
  assert.deepEqual(fixtures.map(c => c.kind), ['filled', 'name-unknown', 'unknown', 'back', 'identity-unknown']);
  for (const fixture of fixtures) {
   const before = JSON.stringify(fixture.piece);
   const effectiveValues = effectiveRuleValues({piece: fixture.piece, valueDomains: pack.restorationProfile?.stateTemplate?.valueDomains[id]});
   const selection = compactFaceForPiece(pack, fixture.piece, {requestedPropertyIds: fixture.requested, effectiveValues});
   assert.equal(selection.identityState, row.identity.length ? 'declared' : 'none');
   if (!selection.back) {
    if (row.identity.length) {
     const expected = row.identity.find(property => selection.rows.some(r => r.id === property && !r.unknown && !r.absent));
     assert.equal(selection.title?.id, expected, row.key + ': ' + fixture.kind);
     if (expected) assert.equal(selection.identityChip, undefined);
    } else {
     assert(!selection.identityText?.includes('이름 미확인'));
     if (selection.title) assert(declaration.categoryPropertyIds.includes(selection.title.id));
    }
   }
   assert.equal(JSON.stringify(fixture.piece), before);
   scenarios[row.increment === 'p5' ? 'p5' : 'original']++;
  }
 }
 assert.deepEqual(scenarios, {original: 135, p5: 40});
});
