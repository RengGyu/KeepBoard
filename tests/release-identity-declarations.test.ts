import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {catalogPacks} from '../gamepacks/catalog';import {componentPresentation,presentationIdentityState} from '../shared/readouts/componentPresentation';import {emptyGameReadout,setReadoutValue} from '../shared/readouts/registry';import {compactFaceForPiece} from '../src/pieceFaceValues';
const expected=[['coup','roles',['visibleRole'],[]],['coup','coins',[],[]],['love-letter','cards',['character'],[]],['love-letter','tokens',[],['tokenType']],['seven-wonders','age-cards',['printedName'],[]],['seven-wonders','wonder',['printedName'],[]],['seven-wonders','coins',[],[]],['seven-wonders','military',[],['resultType']],['skull','discs',['discType'],[]],['skull','mats',[],[]]] as const;
test('six release-priority titles map every current kind:ten confirmed additions,one existing creature identity,one unresolved tile identity',async()=>{
 const author=JSON.parse(await readFile('tools/readouts/component-presentation.source.json','utf8')),rows=author.components.filter((r:any)=>r.provenance?.scope==='goal-mode-p7-release-source-only');assert.equal(rows.length,10);
 for(const [gameId,id,identity,category] of expected){const pack=catalogPacks.find(p=>p.id===gameId)!,d=componentPresentation(pack,id)!,a=rows.find((r:any)=>r.gameId===gameId&&r.componentId===id);assert.deepEqual(d.identityPropertyIds,identity);assert.deepEqual(d.categoryPropertyIds,category);assert.equal(d.propertyApplicability,undefined);assert.equal(d.facePresentation,undefined);assert.equal(a.provenance.kind,'official-material-declaration');assert.match(a.provenance.sources[0].sha256,/^[0-9a-f]{64}$/);assert(a.provenance.sources[0].section);assert(a.provenance.undeclared.subtype);}
 const cock=catalogPacks.find(p=>p.id==='cockroach-poker')!;assert.deepEqual(componentPresentation(cock,'cards')?.identityPropertyIds,['creature']);const code=catalogPacks.find(p=>p.id==='davinci-code')!;assert.equal(presentationIdentityState(componentPresentation(code,'tiles')),'undeclared');
 for(const gameId of ['cockroach-poker','coup','davinci-code','love-letter','seven-wonders','skull']){const pack=catalogPacks.find(p=>p.id===gameId)!;assert.equal(pack.runtime!.components.length,expected.filter(([g])=>g===gameId).length+(gameId==='cockroach-poker'||gameId==='davinci-code'?1:0));}
});
test('new face identities preserve supplied literals and every raw/manual state without turning rank,owner or counts into identity',()=>{
 for(const [gameId,kind,key,value] of [['coup','roles','visibleRole','Duke'],['love-letter','cards','character','Princess'],['seven-wonders','age-cards','printedName','SCHOOL'],['seven-wonders','wonder','printedName','ALEXANDRIA'],['skull','discs','discType','flower']] as const){const pack=catalogPacks.find(p=>p.id===gameId)!;let readout=emptyGameReadout(pack,kind);if(Object.hasOwn(readout.values,'face'))readout=setReadoutValue(pack,readout,'face','front');readout=setReadoutValue(pack,readout,key,value);const piece={id:'same-piece',componentId:kind,variant:null,quantity:0,label:'manual label',anchor:'manual place',evidenceId:null,region:null,readout},before=JSON.stringify(piece),face=compactFaceForPiece(pack,piece);assert.equal(face.title?.id,key);assert.equal(face.title?.rawText,value);assert.equal(JSON.stringify(piece),before);assert.equal(face.identityState,'declared');}
});

test('a known face attribute remains visible under its own label when the declared identity is unreadable', () => {
 const cases = [
  ['concordia', 'cards', 'godSymbol', 'Mars'],
  ['seven-wonders', 'age-cards', 'ageLabel', 'II'],
  ['seven-wonders', 'wonder', 'sideLabel', 'B'],
 ] as const;
 for (const [gameId, kind, property, value] of cases) {
  const pack = catalogPacks.find(pack => pack.id === gameId)!;
  const readout = setReadoutValue(pack, emptyGameReadout(pack, kind), property, value);
  const piece = {id:'original', componentId:kind, variant:null, quantity:1, label:'', anchor:'', evidenceId:null, region:null, readout};
  const raw = JSON.stringify(piece);
  const face = compactFaceForPiece(pack, piece);
  assert.equal(face.title, undefined);
  assert.equal(face.identityChip, undefined);
  assert(face.auxiliary.some(row => row.id === property && row.rawText === value));
  assert.equal(JSON.stringify(piece), raw);
 }
});
