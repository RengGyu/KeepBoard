import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {register} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';
import {catalogPacks} from '../gamepacks/catalog';
import {emptyGameReadout,setReadoutValue} from '../shared/readouts/registry';
import type {ComponentPresentation} from '../shared/readouts/componentPresentation';
import {compactFaceContent,compactFaceForPiece,type FaceRow} from '../src/pieceFaceValues';
import type {GenericPiece} from '../shared/genericRecord';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {GenericPieceArt}=await import('../src/GenericPieceArt');

const row=(id:string,text:string,unknown=false):FaceRow=>({id,label:id,type:'text',literalNumberText:false,text:unknown?'?':text,rawText:unknown?null:text,unknown,absent:false,numeric:false,color:undefined});
const none:ComponentPresentation={componentId:'generic',identityPropertyIds:[],categoryPropertyIds:['material'],status:'explicit',evidence:[],undeclaredReasons:[]};
test('missing identity and explicit no identity are different policies independent of game and property prefixes',()=>{
 const rows=[row('printedName',''),row('material','ceramic')];rows[0].unknown=true;
 assert.equal(compactFaceContent(rows,true).identityText,'이름 미확인');
 const explicit=compactFaceContent(rows,true,undefined,null,none);
 assert.equal(explicit.identityState,'none');assert.equal(explicit.identityText,'ceramic');assert.equal(explicit.title?.id,'material');assert.equal(explicit.identityChip,undefined);
 const undeclared=compactFaceContent(rows,true,undefined,null,{...none,identityPropertyIds:undefined});
 assert.equal(undeclared.identityText,'이름 미확인');assert.equal(undeclared.identityChip?.id,'material');
});

function domino(values:Record<string,string|number|null>){
 const pack=catalogPacks.find(p=>p.id==='kingdomino')!;let readout=emptyGameReadout(pack,'dominoes');
 for(const [id,value]of Object.entries({face:'front',...values}))readout=setReadoutValue(pack,readout,id,value);
 const piece:GenericPiece={id:'original-domino',componentId:'dominoes',quantity:1,variant:null,label:'',anchor:'',evidenceId:'photo',region:null,readout};return {pack,piece};
}
test('authored two-part face exposes both terrain and crown values including zero without naming a nameless component',()=>{
 const f=domino({printedName:null,tileNumber:null,firstTerrain:'water',firstCrowns:0,secondTerrain:'forest',secondCrowns:2}),before=JSON.stringify(f.piece),content=compactFaceForPiece(f.pack,f.piece,{requestedPropertyIds:['printedName','tileNumber','firstTerrain','firstCrowns','secondTerrain','secondCrowns']});
 assert.equal(content.identityState,'none');assert.deepEqual(content.parts.map(p=>[p.categories.map(r=>r.id),p.numbers.map(r=>r.id)]),[[['firstTerrain'],['firstCrowns']],[['secondTerrain'],['secondCrowns']]]);
 assert(content.nonApplicablePropertyIds.includes('printedName'));assert(!content.rows.some(r=>r.id==='printedName'));assert(!content.unknownBadges.some(r=>r.id==='printedName'));
 assert(!content.unknownBadges.some(r=>r.id==='tileNumber'),'official exact terrain-side declaration hides only the unconfirmed number');
 const html=renderToStaticMarkup(React.createElement(GenericPieceArt,{...f,compact:true,requestedPropertyIds:['printedName','tileNumber']}));
 // A category's color cell and text share provenance; its literal text still renders once.
 for(const id of ['firstTerrain','firstCrowns','secondTerrain','secondCrowns'])assert.equal((html.match(new RegExp('<strong\\b[^>]*data-compact-property="'+id+'"','g'))??[]).length,1,id+' text rendered exactly once');
 assert.match(html,/data-compact-property="firstCrowns">0</);assert.match(html,/data-compact-property="secondCrowns">2</);assert(!html.includes('이름 미확인'));
 assert.equal(JSON.stringify(f.piece),before);assert.equal(JSON.stringify(JSON.parse(before)),before);
});

test('parts remain authored groups with manual unknown and declared numbered-back semantics; absent parts do not split prefix-like fields',()=>{
 const f=domino({firstTerrain:'water',firstCrowns:null,secondTerrain:'forest',secondCrowns:2});
 const readout=f.piece.readout as ReturnType<typeof emptyGameReadout>;readout.sources.firstCrowns='user';const before=JSON.stringify(f.piece),content=compactFaceForPiece(f.pack,f.piece);
 assert(content.parts[0].numbers[0].unknown);assert(!content.unknownBadges.some(r=>r.id==='firstCrowns'),'part presents its own honest unknown');
 assert.equal(JSON.stringify(f.piece),before);
 const back={...f.piece,readout:setReadoutValue(f.pack,readout,'face','back')},backContent=compactFaceForPiece(f.pack,back);
 assert.equal(backContent.identityText,'번호면(뒷면)');assert.deepEqual(backContent.parts,[]);assert.deepEqual(backContent.unknownBadges,[]);
 const noParts=compactFaceContent([row('firstLabel','a'),row('secondLabel','b')],false,undefined,null,{...none,categoryPropertyIds:['firstLabel','secondLabel']});
 assert.deepEqual(noParts.parts,[],'property ID prefixes alone never create parts');assert.equal(noParts.title?.id,'firstLabel');
});
