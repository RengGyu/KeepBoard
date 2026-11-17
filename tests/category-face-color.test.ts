import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {register} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';
import {compactFaceContent,compactFaceForPiece,compactFaceHeight,type FaceRow} from '../src/pieceFaceValues';
import {componentPresentation,type ComponentPresentation} from '../shared/readouts/componentPresentation';
import {catalogPacks} from '../gamepacks/catalog';
import {emptyGameReadout,setReadoutValue} from '../shared/readouts/registry';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {compactFaceParts,categoryFaceAttributes}=await import('../src/CompactFaceParts');
const {GenericPieceArt}=await import('../src/GenericPieceArt');
const row=(id:string,text:string|null,numeric=false):FaceRow=>({id,label:id,type:numeric?'integer':'enum',literalNumberText:false,text:text??'?',rawText:numeric?null:text,unknown:text===null,absent:false,numeric,color:undefined});
const declaration:ComponentPresentation={componentId:'tile',identityPropertyIds:[],categoryPropertyIds:['a','b'],parts:[{id:'left',label:'왼쪽',categoryPropertyIds:['a'],numericPropertyIds:['n']},{id:'right',label:'오른쪽',categoryPropertyIds:['b'],numericPropertyIds:[]}],categoryColors:{a:{forest:{color:'#397450',label:'숲'}},b:{lake:{color:'#5A9FCC',label:'호수'}}},status:'explicit',evidence:[],undeclaredReasons:[]};
test('exact known authored categories color their semantic part and keep the original audit property/literal',()=>{
 const rows=[row('a','forest'),row('b','lake'),row('n','0',true)],before=JSON.stringify(rows),content=compactFaceContent(rows,false,undefined,'front',declaration),markup=renderToStaticMarkup(compactFaceParts(content.parts));
 assert.equal(content.parts[0].categories[0].text,'forest');assert.equal(content.parts[0].categories[0].rawText,'forest');assert.equal(content.parts[0].categories[0].categoryPresentation?.label,'숲');
 assert.equal(categoryFaceAttributes(content.parts[0].categories[0]).style?.color,'#ffffff');assert.equal(categoryFaceAttributes(content.parts[1].categories[0]).style?.color,'#16305c');
 assert.match(markup,/data-compact-category-color="#397450" data-compact-property="a" data-compact-category-value="forest"/);assert.match(markup,/background-color:#397450/);assert.match(markup,/>숲</);assert.match(markup,/>호수</);assert.match(markup,/data-compact-property="n">0</);
 assert.equal(JSON.stringify(rows),before);assert.equal(compactFaceHeight(content),64,'one category plus number has no 96px blank minimum');
});
test('unknown, exact-unmapped, inherited and undeclared categories remain neutral without changing fallback text',()=>{
 for(const value of [null,'Forest',' forest','constructor','__proto__','water']){
  const content=compactFaceContent([row('a',value)],false,undefined,'front',declaration),category=content.parts[0].categories[0],markup=renderToStaticMarkup(compactFaceParts(content.parts));
  assert.equal(category.categoryPresentation,undefined);assert(!markup.includes('data-compact-category-color'));assert.equal(category.rawText,value);
 }
 const inherited={...declaration,categoryColors:{a:Object.create({forest:{color:'#397450',label:'숲'}})}};assert.equal(compactFaceContent([row('a','forest')],false,undefined,'front',inherited).parts[0].categories[0].categoryPresentation,undefined);
 const omitted={...declaration,identityPropertyIds:undefined};assert.equal(compactFaceContent([row('a','forest')],false,undefined,'front',omitted).parts[0].categories[0].categoryPresentation,undefined);
 assert.deepEqual(compactFaceContent([row('a','forest')],false,undefined,'back',declaration).parts,[]);
});
test('the real renderer binds translated colors to original fields and a current manual null stays unknown',()=>{
 const pack=catalogPacks.find(p=>p.id==='kingdomino')!;let readout=emptyGameReadout(pack,'dominoes');for(const [id,value]of Object.entries({face:'front',firstTerrain:'forest',secondTerrain:'lake',firstCrowns:0,secondCrowns:2}))readout=setReadoutValue(pack,readout,id,value);
 const piece={id:'one-physical-piece',componentId:'dominoes',variant:null,quantity:null,label:'',anchor:'',evidenceId:'photo',region:null,readout},before=JSON.stringify(piece),render=()=>renderToStaticMarkup(React.createElement(GenericPieceArt,{pack,piece,compact:true}));
 const markup=render();assert.equal((markup.match(/data-compact-part=/g)??[]).length,2);for(const id of ['firstTerrain','secondTerrain','firstCrowns','secondCrowns'])assert(markup.includes(`data-compact-property="${id}"`));assert.match(markup,/data-compact-category-value="forest"/);assert.equal(JSON.stringify(piece),before);
 readout.values.firstTerrain=null;readout.sources.firstTerrain='user';const manualBefore=JSON.stringify(piece),content=compactFaceForPiece(pack,piece),next=render();assert.equal(content.parts[0].categories[0].unknown,true);assert.equal(content.parts[0].categories[0].categoryPresentation,undefined);assert(!next.includes('data-compact-category-value="forest"'));assert.equal(readout.sources.firstTerrain,'user');assert.equal(JSON.stringify(piece),manualBefore);
});

test('legacy terrain aliases keep exact display and raw saved values; unrelated unknown number remains applicable',()=>{
 const pack=catalogPacks.find(p=>p.id==='kingdomino')!,decl=componentPresentation(pack,'dominoes')!,legacy=Object.keys(decl.categoryColorAliases!.firstTerrain);
 for(const literal of legacy){
  let readout=emptyGameReadout(pack,'dominoes');for(const [id,value]of Object.entries({face:'front',firstTerrain:literal,secondTerrain:'lake',firstCrowns:0,secondCrowns:2}))readout=setReadoutValue(pack,readout,id,value);
  const piece={id:'legacy',componentId:'dominoes',variant:null,quantity:null,label:'',anchor:'',evidenceId:null,region:null,readout},before=JSON.stringify(piece),content=compactFaceForPiece(pack,piece,{requestedPropertyIds:['printedName','tileNumber']});
  const category=content.parts[0].categories[0];assert(category.categoryPresentation);assert.equal(category.rawText,literal);assert.equal(category.categoryPresentation.literal,literal);assert.equal(readout.values.firstTerrain,literal);assert.equal(JSON.stringify(piece),before);
  assert.deepEqual(content.unknownBadges.map(row=>row.id),['tileNumber']);assert(!content.nonApplicablePropertyIds.includes('tileNumber'));
 }
});
