import test from 'node:test';import assert from 'node:assert/strict';
import {observationFixture}from'./observation-first.test';
import {stateTemplateSHA}from'../shared/stateTemplate';
import {projectStateTemplate}from'../shared/stateTemplateProjection';
import {stateTemplateDisplay}from'../src/stateTemplateView';
import {register}from'node:module';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {GameBoardTemplateSurface}=await import('../src/GameBoardRecord');
const nodes=(v:any):any[]=>!v?[]:Array.isArray(v)?v.flatMap(nodes):typeof v==='object'?[v,...nodes(v.props?.children)]:[];
test('geometry display keeps model unknown and original qualified IDs; surface exposes basis and JSON reopening retains raw receipts',async()=>{
 const f=await observationFixture(),w=structuredClone(f.wire);w.items=w.items.slice(0,3);w.items.forEach((r:any,i:number)=>{const x=[700,100,400][i];r.b=[100,x,200,x+80];r.a[0].v=JSON.stringify([1,3,2][i]);});w.stateTemplate.structures=[{...w.stateTemplate.structures[0],order:'unknown'}];
 delete f.pack.restorationProfile;f.t.rules=f.t.rules.filter(r=>r.kind!=='order');f.t.observation!.regions.forEach(r=>r.checks=r.checks.filter(c=>c.kind!=='order'));f.t.templateSHA=stateTemplateSHA(f.t);w.stateTemplate.templateSHA=f.t.templateSHA;
 const x=f.make(w),raw=JSON.stringify(x.session),project=()=>projectStateTemplate({pack:f.pack,...x.session});
 const v=project(),g=v.observedStructures![0];assert.equal(g.structure.order,'unknown');assert.deepEqual(g.structure.memberRefs,['item-1','item-2','item-3']);assert.equal(g.displayOrder?.basis,'input-geometry');
 const shown=stateTemplateDisplay(v,f.pack,null,x.session.assertions,'public')[0];assert.equal(shown.note,'');assert.equal(g.userQuestions?.length,0);assert(g.diagnostics?.length);assert.equal(shown.observed?.displayOrder?.basis,'input-geometry');
 const ids=g.displayMembers.map(m=>m.pieceId),pieces=shown.cells.flatMap(c=>c.pieces);assert.deepEqual(pieces.map(p=>p.ref.pieceId),ids);assert.deepEqual(g.displayMembers.map(m=>m.effectiveValues![f.prop.id].value),[3,2,1]);
 const tree=GameBoardTemplateSurface({display:shown,pack:f.pack,busy:false,onSelect(){}});assert(nodes(tree).some(n=>n.props?.['data-observed-order-basis']==='input-geometry'));const buttons=nodes(tree).filter(n=>n.props?.['data-drawing-piece']);assert.equal(buttons.length,3);assert.deepEqual(buttons.map(n=>n.props['data-drawing-piece']),ids);
 assert.equal(JSON.stringify(x.session),raw);const reopened=JSON.parse(JSON.stringify(x.session)),again=projectStateTemplate({pack:f.pack,...reopened});assert.deepEqual(again.observedStructures,v.observedStructures);assert.equal(JSON.stringify(reopened),raw);
});
test('model nonmonotonic order stays visible as a question and is never relabeled geometry evidence',async()=>{
 const f=await observationFixture(),w=structuredClone(f.wire);w.items=w.items.slice(0,3);w.items.forEach((r:any,i:number)=>{const x=[700,100,400][i];r.b=[100,x,200,x+80];});w.stateTemplate.structures=[w.stateTemplate.structures[0]];
 const x=f.make(w),v=projectStateTemplate({pack:f.pack,...x.session}),g=v.observedStructures![0],shown=stateTemplateDisplay(v,f.pack,null,x.session.assertions,'public')[0];assert.equal(g.displayOrder?.status,'conflict');assert.notEqual(g.displayOrder?.basis,'input-geometry');assert.deepEqual(g.displayMembers.map(m=>m.observationRef),g.structure.memberRefs);assert.equal(shown.note,'');assert.equal(g.userQuestions?.length,0);assert(g.diagnostics?.length);assert(g.issues.length);
});

test('physical y axis and declared reverse line direction reach the existing surface without changing raw row label, values or IDs',async()=>{
 const f=await observationFixture(),w=structuredClone(f.wire);w.items=w.items.slice(0,3);w.items.forEach((r:any,i:number)=>{const y=100+i*250;r.b=[y,300,y+100,380];r.a[0].v=JSON.stringify([3,2,1][i]);});w.stateTemplate.structures=[{...w.stateTemplate.structures[0],kind:'row',order:'observed'}];
 const x=f.make(w),before=JSON.stringify(x.session),v=projectStateTemplate({pack:f.pack,...x.session}),g=v.observedStructures![0];assert.equal(g.displayOrder?.axis,'y');assert.equal(g.displayOrder?.basis,'rule-direction');assert.equal(g.lineDirection?.orientation,'reverse');assert.deepEqual(g.displayMembers.map(m=>m.effectiveValues![f.prop.id].value),[1,2,3]);assert(!g.issues.some(i=>i.reason==='observed-order-differs-declaration'));
 const shown=stateTemplateDisplay(v,f.pack,null,x.session.assertions,'public')[0];assert.equal(shown.note,'');assert.equal(g.userQuestions?.length,0);assert.equal(shown.observed?.kind,'row');assert.equal(shown.observed?.lineDirection?.basis,'rule-direction');assert.deepEqual(shown.cells.map(c=>c.bounds),[[0,0,1,1],[1,0,1,1],[2,0,1,1]]);
 const tree=GameBoardTemplateSurface({display:shown,pack:f.pack,busy:false,onSelect(){}});assert(nodes(tree).some(n=>n.props?.['data-observed-axis']==='y'&&n.props?.['data-observed-line-direction']==='reverse'));const buttons=nodes(tree).filter(n=>n.props?.['data-drawing-piece']);assert.deepEqual(buttons.map(n=>n.props['data-drawing-piece']),g.displayMembers.map(m=>m.pieceId));assert.equal(new Set(buttons.map(n=>n.props['data-drawing-piece'])).size,3);assert(nodes(tree).some(n=>n.props?.size===88),'observed full-card values get a readable face size');assert.equal(JSON.stringify(x.session),before);assert.deepEqual(projectStateTemplate({pack:f.pack,...JSON.parse(before)}).observedStructures,v.observedStructures);
});
