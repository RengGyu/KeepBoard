import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';import {register} from 'node:module';import {renderToStaticMarkup} from 'react-dom/server';
import {catalogPacks} from '../gamepacks/catalog';import {emptyGameReadout,setReadoutValue} from '../shared/readouts/registry';
import {pieceFaceValues,requestedFaceProperties} from '../src/pieceFaceValues';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {GenericPieceArt}=await import('../src/GenericPieceArt');
const fixture=(game:string,componentId:string,values:Record<string,any>)=>{const pack=catalogPacks.find(p=>p.id===game)!;let readout=emptyGameReadout(pack,componentId);for(const [id,value] of Object.entries(values))readout=setReadoutValue(pack,readout,id,value);return {pack,piece:{id:'same-id',componentId,variant:null,quantity:1,label:'',anchor:'',evidenceId:null,region:null,readout}};};
const compactNames=(markup:string)=>[...markup.matchAll(/<strong\b(?=[^>]*data-compact-name)[^>]*>([\s\S]*?)<\/strong>/g)].map(m=>m[1].replace(/<[^>]*>/g,''));
test('generic card faces visibly show actual name/color/number instead of an aria-only category picture',()=>{
 const f=fixture('lost-cities','cards',{face:'front',suit:'yellow',number:6}),before=structuredClone(f.piece),rows=pieceFaceValues(f.pack,f.piece,['suit','number','printedName']);
 assert.equal(rows.find(r=>r.id==='printedName')!.text,'?');assert(!rows.some(r=>['face','cardArea','investments'].includes(r.id)));
 const html=renderToStaticMarkup(React.createElement(GenericPieceArt,{...f,requestedPropertyIds:['suit','number','printedName']}));assert.match(html,/>6<\/strong>/);assert.match(html,/>노랑<\/strong>/);assert.match(html,/>속성 미확인<\/strong>/);assert.match(html,/#ffc935/);assert.deepEqual(f.piece,before);
 const seven=fixture('seven-wonders','age-cards',{face:'front',printedName:'APOTHECARY',cardColor:'green'});const visible=renderToStaticMarkup(React.createElement(GenericPieceArt,seven));assert.match(visible,/>APOTHECARY<\/strong>/);assert.match(visible,/>초록<\/strong>/);
});
test('requested-only unknowns retain literal null/zero and manual values; no unrequested placement/owner guesses appear',()=>{
 const f=fixture('lost-cities','cards',{face:'front',number:0,suit:null}),before=structuredClone(f.piece),rows=pieceFaceValues(f.pack,f.piece,['number','suit','cardArea']);assert.equal(rows.find(r=>r.id==='number')!.text,'0');assert.equal(rows.find(r=>r.id==='suit')!.text,'?');assert(!rows.some(r=>r.id==='cardArea'));assert.deepEqual(f.piece,before);
 const a:any={observationReceipts:[{componentRefs:{r:'same-id'},request:{allowedPropertyIds:{cards:['number','suit']},propertyApplicability:{frontOnlyPropertyIds:{}}},result:{observations:[{ref:'r',componentId:'cards',face:'front',properties:{}}]}}]};assert.deepEqual(requestedFaceProperties(a,'same-id'),['number','suit']);assert.deepEqual(requestedFaceProperties(a,'deleted'),[]);
});

test('compact artwork keeps literal color and zero readable, folds auxiliary absence, and never translates a card name as color',()=>{
 const f=fixture('lost-cities','cards',{face:'front',printedName:'Blue',suit:'blue',number:0,investments:false}),before=JSON.stringify(f.piece);
 const compact=renderToStaticMarkup(React.createElement(GenericPieceArt,{...f,compact:true,symbols:['piece-cards-card']}));
 assert.match(compact,/#piece-cards-card/);assert.match(compact,/class="is-number is-primary"[^>]*><small>.*?<\/small><strong[^>]*>0<\/strong>/);assert.match(compact,/#3388dd/);assert(!compact.includes('>파랑<'));assert.deepEqual(compactNames(compact),['Blue']);assert(!compact.includes('>없음<'));
 const detailed=renderToStaticMarkup(React.createElement(GenericPieceArt,f));assert.match(detailed,/>없음<\/strong>/);assert.equal(JSON.stringify(f.piece),before);
 const coin=fixture('seven-wonders','coins',{observedColor:'silver',nominalValue:3}),coinBefore=JSON.stringify(coin.piece),html=renderToStaticMarkup(React.createElement(GenericPieceArt,{...coin,compact:true,symbols:['piece-coins-coin']}));assert.match(html,/aria-label="[^"]*은색/);assert(!html.includes('>은색<'));assert.match(html,/>3<\/strong>/);assert.match(html,/#b7c0ca/);assert.match(html,/#piece-coins-coin/);assert.equal(JSON.stringify(coin.piece),coinBefore);
});

test('compact numeric name duplicates appear once while requested unreadable card number stays visible as unknown',()=>{
 const known=fixture('hanabi','cards',{face:'front',printedName:'4',suit:'yellow',number:4}),unknown=fixture('hanabi','cards',{face:'front',printedName:null,suit:'green',number:null}),before=JSON.stringify([known.piece,unknown.piece]);
 const html=renderToStaticMarkup(React.createElement(GenericPieceArt,{...known,compact:true}));assert.deepEqual(compactNames(html),['4']);assert.equal((html.match(/data-compact-value="primary"/g)??[]).length,1);assert.match(html,/#ffc935/);assert(!html.includes('>노랑<'));
 const full=renderToStaticMarkup(React.createElement(GenericPieceArt,known));assert.equal((full.match(/>4<\/strong>/g)??[]).length,2,'detail representation retains both original fields');
 const requested=renderToStaticMarkup(React.createElement(GenericPieceArt,{...unknown,compact:true,requestedPropertyIds:['number','suit']}));assert.match(requested,/#46aa6a/);assert(!requested.includes('>초록<'));assert.match(requested,/class="is-unknown compact-unknowns"[^>]*aria-label="[^"]*미확인/);assert.match(requested,/>미확인 1<\/strong>/);assert(requested.includes('허용된 화면에서 본 숫자 미확인'));
 const named=renderToStaticMarkup(React.createElement(GenericPieceArt,{...unknown,compact:true,requestedPropertyIds:['printedName','number','suit']}));assert.deepEqual(compactNames(named),['이름 미확인']);assert.match(named,/>미확인 1<\/strong>/);assert(named.includes('허용된 화면에서 본 숫자 미확인'));assert(!named.includes('>미확인 2<'));const multiple=renderToStaticMarkup(React.createElement(GenericPieceArt,{...fixture('hanabi','cards',{face:'front',suit:null,number:null}),compact:true,requestedPropertyIds:['number','suit']}));assert.match(multiple,/>미확인 2<\/strong>/);
 const unasked=renderToStaticMarkup(React.createElement(GenericPieceArt,{...unknown,compact:true}));assert(!unasked.includes('compact-unknowns'));assert.equal(JSON.stringify([known.piece,unknown.piece]),before);
});
