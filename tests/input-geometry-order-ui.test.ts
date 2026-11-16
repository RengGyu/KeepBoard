import test from 'node:test';import assert from 'node:assert/strict';
import {observationFixture}from'./observation-first.test';
import {projectStateTemplate}from'../shared/stateTemplateProjection';
import {stateTemplateDisplay}from'../src/stateTemplateView';
import {register}from'node:module';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {GameBoardTemplateSurface}=await import('../src/GameBoardRecord');
const nodes=(v:any):any[]=>!v?[]:Array.isArray(v)?v.flatMap(nodes):typeof v==='object'?[v,...nodes(v.props?.children)]:[];
test('geometry display keeps model unknown and original qualified IDs; surface exposes basis and JSON reopening retains raw receipts',async()=>{
 const f=await observationFixture(),w=structuredClone(f.wire);w.items=w.items.slice(0,3);w.items.forEach((r:any,i:number)=>{const x=[700,100,400][i];r.b=[100,x,200,x+80];r.a[0].v=JSON.stringify([1,3,2][i]);});w.stateTemplate.structures=[{...w.stateTemplate.structures[0],order:'unknown'}];
 const x=f.make(w),raw=JSON.stringify(x.session),project=()=>projectStateTemplate({pack:f.pack,...x.session});
 const v=project(),g=v.observedStructures![0];assert.equal(g.structure.order,'unknown');assert.deepEqual(g.structure.memberRefs,['item-1','item-2','item-3']);assert.equal(g.displayOrder?.basis,'input-geometry');
 const shown=stateTemplateDisplay(v,f.pack,null,x.session.assertions,'public')[0];assert.match(shown.note!,/입력 위치/);assert.equal(shown.observed?.displayOrder?.basis,'input-geometry');
 const ids=g.displayMembers.map(m=>m.pieceId),pieces=shown.cells.flatMap(c=>c.pieces);assert.deepEqual(pieces.map(p=>p.ref.pieceId),ids);assert.deepEqual(g.displayMembers.map(m=>m.effectiveValues![f.prop.id].value),[3,2,1]);
 const tree=GameBoardTemplateSurface({display:shown,pack:f.pack,busy:false,onSelect(){}});assert(nodes(tree).some(n=>n.props?.['data-observed-order-basis']==='input-geometry'));const buttons=nodes(tree).filter(n=>n.props?.['data-drawing-piece']);assert.equal(buttons.length,3);assert.deepEqual(buttons.map(n=>n.props['data-drawing-piece']),ids);
 assert.equal(JSON.stringify(x.session),raw);const reopened=JSON.parse(JSON.stringify(x.session)),again=projectStateTemplate({pack:f.pack,...reopened});assert.deepEqual(again.observedStructures,v.observedStructures);assert.equal(JSON.stringify(reopened),raw);
});
test('model nonmonotonic order stays visible as a question and is never relabeled geometry evidence',async()=>{
 const f=await observationFixture(),w=structuredClone(f.wire);w.items=w.items.slice(0,3);w.items.forEach((r:any,i:number)=>{const x=[700,100,400][i];r.b=[100,x,200,x+80];});w.stateTemplate.structures=[w.stateTemplate.structures[0]];
 const x=f.make(w),v=projectStateTemplate({pack:f.pack,...x.session}),g=v.observedStructures![0],shown=stateTemplateDisplay(v,f.pack,null,x.session.assertions,'public')[0];assert.equal(g.displayOrder?.status,'conflict');assert.notEqual(g.displayOrder?.basis,'input-geometry');assert.deepEqual(g.displayMembers.map(m=>m.observationRef),g.structure.memberRefs);assert.match(shown.note!,/모델 순서와 입력 위치/);assert(g.issues.length);
});
