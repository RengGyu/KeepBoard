import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {register} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';
import {catalogPacks} from '../gamepacks/catalog';
import {emptyGameReadout} from '../shared/readouts/registry';
import {compactFaceForPiece,compactFaceContent} from '../src/pieceFaceValues';
import {componentPresentation,displayNonApplicablePropertyIds} from '../shared/readouts/componentPresentation';
import type {GameReadout} from '../shared/readouts/types';
import type {GenericPiece} from '../shared/genericRecord';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {GenericPieceArt}=await import('../src/GenericPieceArt');
const pack=catalogPacks.find(p=>p.id==='kingdomino')!,requested=['printedName','tileNumber','firstTerrain','firstCrowns','secondTerrain','secondCrowns'];
function piece(face:'front'|'back'|null,number:number|null,manual=false):GenericPiece&{readout:GameReadout}{
 const readout=emptyGameReadout(pack,'dominoes');Object.assign(readout.values,{face,tileNumber:number});Object.assign(readout.sources,{face:face===null?null:'observation',tileNumber:manual?'user':number===null?null:'observation'});
 return {id:'physical-domino',componentId:'dominoes',variant:null,quantity:null,label:'',anchor:'',evidenceId:null,region:null,readout};
}
const render=(p:GenericPiece)=>renderToStaticMarkup(React.createElement(GenericPieceArt,{pack,piece:p,compact:true,requestedPropertyIds:requested}));
test('declared exact terrain front hides only an unconfirmed non-manual number and leaves original data unchanged',()=>{
 const p=piece('front',null),before=JSON.stringify(p);Object.assign(p.readout!.values,{firstTerrain:'forest',firstCrowns:0,secondTerrain:'lake',secondCrowns:2});
 const raw=JSON.stringify(p),content=compactFaceForPiece(pack,p,{requestedPropertyIds:requested}),markup=render(p);
 assert(content.nonApplicablePropertyIds.includes('tileNumber'));assert(!content.rows.some(r=>r.id==='tileNumber'));assert(!markup.includes('data-compact-unknown-properties="[&quot;tileNumber&quot;]'));
 assert.match(markup,/data-compact-category-value="forest"/);assert.match(markup,/data-compact-property="firstCrowns">0</);assert.equal(JSON.stringify(p),raw);assert.notEqual(raw,before);
});
test('positive or zero contradictory numbers, manual numbers and manual null remain visible on terrain front',()=>{
 for(const [value,manual] of [[17,false],[0,false],[17,true],[0,true],[null,true]] as const){
  const p=piece('front',value,manual),before=JSON.stringify(p),content=compactFaceForPiece(pack,p,{requestedPropertyIds:requested});
  assert(!content.nonApplicablePropertyIds.includes('tileNumber'));assert.equal(content.rows.find(r=>r.id==='tileNumber')?.unknown,value===null);assert.equal(JSON.stringify(p),before);
  if(value===null)assert(content.unknownBadges.some(r=>r.id==='tileNumber'));else assert.equal(content.main?.id,'tileNumber');
 }
});
test('numbered back exposes the known number with its authored side label without changing stored side or manual values',()=>{
 for(const manual of [false,true]){
  const p=piece('back',47,manual),before=JSON.stringify(p),content=compactFaceForPiece(pack,p,{requestedPropertyIds:requested}),markup=render(p);
  assert.equal(content.back,false);assert.equal(content.identityText,'번호면(뒷면)');assert.equal(content.main?.id,'tileNumber');assert.equal(content.main?.text,'47');assert.deepEqual(content.parts,[]);assert(!content.unknownBadges.length);assert.match(markup,/>번호면\(뒷면\)</);assert.match(markup,/data-compact-property="tileNumber"[^>]*>47</);assert.equal(JSON.stringify(p),before);
 }
 const manualNull=piece('back',null,true);assert(compactFaceForPiece(pack,manualNull,{requestedPropertyIds:requested}).unknownBadges.some(r=>r.id==='tileNumber'));
 const contradiction=piece('back',12);contradiction.readout!.values.firstTerrain='forest';contradiction.readout!.sources.firstTerrain='user';const original=JSON.stringify(contradiction),content=compactFaceForPiece(pack,contradiction,{requestedPropertyIds:requested});assert(content.rows.some(r=>r.id==='firstTerrain'&&!r.unknown));assert.equal(JSON.stringify(contradiction),original);
});
test('unknown, ambiguous and invalid sides never derive front from known terrain or suppress an unknown number',()=>{
 const p=piece(null,null);p.readout!.values.firstTerrain='forest';const before=JSON.stringify(p),content=compactFaceForPiece(pack,p,{requestedPropertyIds:requested});assert(content.unknownBadges.some(r=>r.id==='tileNumber'));assert.equal(p.readout!.values.face,null);assert.equal(JSON.stringify(p),before);
 const decl=componentPresentation(pack,'dominoes')!;
 for(const status of ['unknown','ambiguous','invalid'] as const)assert.deepEqual(displayNonApplicablePropertyIds(decl,{face:{status,value:'front'},tileNumber:{status:'unknown',value:null}}),[]);
 assert.deepEqual(displayNonApplicablePropertyIds(decl,{face:{status:'known',value:'front'},tileNumber:{status:'invalid',value:99,rawValue:99}}),[]);
 assert.deepEqual(displayNonApplicablePropertyIds(decl,{face:{status:'known',value:'front'},tileNumber:{status:'unknown',value:null,rawValue:99}}),[]);
});
test('authored side convention is opt-in; other kinds retain generic back display',()=>{
 const declaration=componentPresentation(pack,'dominoes')!;assert.deepEqual(declaration.facePresentation,{frontLabel:'지형면',backLabel:'번호면',showBackValues:true,backPropertyIds:['tileNumber']});assert.equal(compactFaceContent([],false,undefined,'back').back,true);assert.equal(compactFaceContent([],false,undefined,'back').identityText,'뒷면');
 for(const gameId of ['ticket-to-ride','wingspan','machi-koro']){const game=catalogPacks.find(p=>p.id===gameId)!;for(const c of game.runtime!.components)assert.equal(componentPresentation(game,c.id)?.facePresentation,undefined);}
});
