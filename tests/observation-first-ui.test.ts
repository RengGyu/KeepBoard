import {templateSurfaceNodes} from './helpers/template-pile-ui';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {register} from 'node:module';
import {fixture,item} from './fixtures/spatial/builders';
import {compileStateTemplate,selectStateTemplate,stateTemplateSHA,validateStateTemplateFilling} from '../shared/stateTemplate';
import {projectStateTemplate,manualStateTemplateSlot} from '../shared/stateTemplateProjection';
import {decodeLiteralObservationPayload} from '../server/ai/geminiGameReader';
import {assembleObservations} from '../server/ai/observationAssembly';
import {TERRA_HIGH_IDENTITY} from '../server/ai/terraGameReader';
import {stateTemplateDisplay} from '../src/stateTemplateView';
import {observedStructureWire} from '../shared/observedStructure';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
(globalThis as any).window={addEventListener(){},removeEventListener(){}};
const {GameBoardTemplateSurface,GameBoardRecord,BoardWorkbench}=await import('../src/GameBoardRecord');
const {LightweightReaderControls,stateTemplateReadingSelection}=await import('../src/LightweightReaderControls');
const nodes=(v:any):any[]=>!v||typeof v!=='object'?[]:Array.isArray(v)?v.flatMap(nodes):[v,...nodes(v.props?.children)];

// Synthetic contract: five physical structures and ten values, deliberately unrelated to the four label slots.
function observedFixture(structures=true){
 const f=fixture('sagrada','window'),bytes=readFileSync('public/game-art/real-boards/sagrada/board.json'),board={...JSON.parse(bytes.toString()),assetSHA:createHash('sha256').update(bytes).digest('hex'),variant:'base'},template=compileStateTemplate(f.pack,{id:'sagrada/board.json',sha256:board.assetSHA,data:board},{},f.definition);
 delete template.boardTypes;template.slots=template.slots.filter(s=>s.allowedComponentIds.includes('dice')&&!s.container).slice(0,4);template.rules=[{kind:'capacity'},{kind:'allowed'}];template.templateSHA=stateTemplateSHA(template);f.pack.restorationProfile!.stateTemplate=template;f.request.stateTemplate={...selectStateTemplate(f.pack,f.request)!,observationFirst:true};
 const label=f.request.stateTemplate.template.slots[0],raw=decodeLiteralObservationPayload({items:Array.from({length:10},(_,i)=>({...item('dice',[{id:'dieColor',valueJson:'"blue"',unknownReason:null},{id:'dieValue',valueJson:String(i%6+1),unknownReason:null}]),quantity:i===0?5:null}))},f.request,f.definition),kinds=['row','column','grid','cluster','pile'] as const;
 const wire={version:'state-template-filling-v3',templateSHA:f.request.stateTemplate.template.templateSHA,instances:[],slots:[{instanceId:null,slotId:label.id,state:'occupied',observationRefs:['item-1'],reason:null}],relativePlacements:[],structures:structures?kinds.map((kind,i)=>({id:'physical-'+i,kind,imageIndex:0,box_1000:null,memberRefs:['item-'+(i*2+1),'item-'+(i*2+2)],order:kind==='pile'?'unknown':'observed',grid:kind==='grid'?{rows:2,columns:3,cells:[{observationRef:'item-5',row:2,column:3}]}:null,instanceId:null,labelSlotId:i===0?label.id:null})):[]};
 raw.stateTemplate=validateStateTemplateFilling(wire,f.request,raw);assert.equal(raw.stateTemplate.structures?.length,structures?5:0);assert.deepEqual(raw.stateTemplate.deferred,[]);
 const assembled=assembleObservations({request:f.request,result:raw,definition:f.definition,pack:f.pack,reader:TERRA_HIGH_IDENTITY,turnInstanceId:'turn'}),assertions=assembled.assertions.map(a=>({...a,status:'accepted' as const})),photo:any={id:f.request.images[0].evidenceId,kind:'photo',scope:'public',captureEpoch:f.request.scope.captureEpoch,url:'/synthetic'},session:any={id:'observed-ui',gamePackId:f.pack.id,gamePackVersion:f.pack.version,gamePack:f.pack,stage:'record',captureEpoch:f.request.scope.captureEpoch,turnInstanceId:'turn',players:[],assertions,evidence:[photo],preservations:[],snapshots:[],notes:{},activity:[]};
 return {...f,template,board,label,session,assets:{board,symbols:[],variants:[],selectedVariant:'base'},view:{session,pack:f.pack,questions:[],missing:[]}};
}
const project=(f:ReturnType<typeof observedFixture>)=>projectStateTemplate({pack:f.pack,assertions:f.session.assertions,evidence:f.session.evidence});
const display=(f:ReturnType<typeof observedFixture>)=>stateTemplateDisplay(project(f),f.pack,f.assets,f.session.assertions,'public');

test('explicit observation-first setting uses the real reader selection; off/legacy bytes and read intent stay separate',()=>{
 assert.deepEqual(stateTemplateReadingSelection(false),{});assert.deepEqual(stateTemplateReadingSelection(true),{stateTemplate:true});assert.deepEqual(stateTemplateReadingSelection('observation-first'),{stateTemplate:'observation-first'});
 const modes:any[]=[],reads:any[]=[],tree=LightweightReaderControls({mode:'terra',onMode(){},available:false,terraAvailable:true,busy:false,hasDefinition:true,hasPhotos:true,onRead:()=>reads.push(true),stateTemplateReading:true,onStateTemplateReading:v=>modes.push(v)}),select=nodes(tree).find(n=>n.props?.['aria-label']==='판 배치 읽기 기준')!;select.props.onChange({target:{value:'observation-first'}});assert.deepEqual(modes,['observation-first']);assert.deepEqual(reads,[]);assert.equal(select.props.value,'template');
});

test('registered-board default follows the scope and keeps an explicit reader choice',async()=>{
 const {selectedTemplateMode}=await import('../src/LightweightReaderControls');
 assert.equal(selectedTemplateMode(undefined,true),'registered-structures');
 assert.equal(selectedTemplateMode(undefined,true,false),false,'no automatic switch on a targeted crop');
 assert.equal(selectedTemplateMode(undefined,false),false);
 assert.equal(selectedTemplateMode(false,true),false,'explicit opt-out');
 assert.equal(selectedTemplateMode('observation-first',true),'observation-first');
 assert.equal(selectedTemplateMode('registered-structures',false),false);
});

test('only registered editions expose the optional physical board reading choice',async()=>{
 const {catalogPacks}=await import('../gamepacks/catalog');
 const {registeredStructureDeclaration}=await import('../shared/registeredStructureDeclaration');
 const {selectedTemplateMode}=await import('../src/LightweightReaderControls');
 const eligible=catalogPacks.filter(pack=>registeredStructureDeclaration(pack));
 assert.deepEqual(eligible.map(pack=>pack.id).sort(),['azul','codenames','kingdomino','pandemic','patchwork','sagrada','seven-wonders','ticket-to-ride','wingspan']);
 assert.deepEqual(eligible.filter(pack=>registeredStructureDeclaration(pack)?.defaultEnabled).map(pack=>pack.id).sort(),['codenames','kingdomino','pandemic','patchwork','seven-wonders','ticket-to-ride','wingspan']);
 assert.equal(selectedTemplateMode(undefined,true,true,false),false);
 assert.equal(selectedTemplateMode('registered-structures',true,true,false),'registered-structures');
 const old=structuredClone(eligible[0]);old.version+='-old';assert.equal(registeredStructureDeclaration(old),undefined);
 const modes:any[]=[];
 const props={mode:'terra' as const,onMode(){},available:false,terraAvailable:true,busy:false,hasDefinition:true,hasPhotos:true,onRead(){},stateTemplateReading:true as const,onStateTemplateReading:(mode:unknown)=>modes.push(mode)};
 for(const registeredStructuresAvailable of [false,true]){
  const tree=LightweightReaderControls({...props,registeredStructuresAvailable});
  const selector=nodes(tree).find(node=>node.props?.['aria-label']==='판 배치 읽기 기준');
  assert.equal(nodes(selector).some(node=>node.type==='option'&&node.props.value==='registered-structures'),registeredStructuresAvailable);
  selector.props.onChange({target:{value:'registered-structures'}});
 }
 assert.deepEqual(modes,[true,'registered-structures']);
 assert.deepEqual(stateTemplateReadingSelection('registered-structures'),{stateTemplate:'registered-structures'});
});


test('five actual structures stay five workbenches, with original sequence, sparse grid and one button per physical ID',()=>{
 const f=observedFixture(),before=JSON.stringify(f.session),p=project(f),shown=display(f);assert.equal(p.observationFirst,true);assert.equal(shown.length,5,'four optional labels do not chunk five observed structures');assert.deepEqual(shown.map(d=>d.observed?.kind),['row','column','grid','cluster','pile']);assert(p.slots.every(v=>v.observationLabelOnly));
 const selected:any[]=[],bodies=shown.map(d=>GameBoardTemplateSurface({display:d,pack:f.pack,busy:false,onSelect:r=>selected.push(r)})),buttons=bodies.flatMap(b=>templateSurfaceNodes(b,true)).filter(n=>n.props?.['data-drawing-piece']);assert.equal(buttons.length,10);assert(bodies.every(b=>b?.type===BoardWorkbench));assert(!bodies.flatMap(nodes).some(n=>n.type==='img'),'an optional label does not invent a board');buttons.forEach(b=>b.props.onClick());assert.equal(new Set(selected.map(r=>JSON.stringify([r.assertionId,r.pieceId]))).size,10);
 assert.deepEqual(shown[0].cells.map(c=>c.pieces[0].ref.pieceId),p.observedStructures![0].members.map(m=>m.pieceId));assert.deepEqual(shown[2].cells[0].bounds,[2,1,1,1]);assert.equal(shown[2].cells.length,2,'one addressed member plus one unresolved collection, no empty grid population');assert.equal(shown[2].cells[1].slotId,null);assert.equal(shown[4].note,'');assert.equal(p.observedStructures![4].userQuestions?.length,0);assert.equal(p.observedStructures![4].structure.order,'unknown');assert.equal(shown[4].cells[0].pieces.length,2);assert.equal(shown[0].cells[0].pieces[0].piece.quantity,5,'quantity never duplicates buttons');assert.equal(stateTemplateDisplay(p,f.pack,null,f.session.assertions,'public').length,5);assert.deepEqual(stateTemplateDisplay(p,f.pack,null,f.session.assertions,'another-owner'),[]);assert.equal(JSON.stringify(f.session),before);
});

test('missing structures never revive template labels; explicit manual and old-only views remain usable',()=>{
 const f=observedFixture(false);assert.equal(project(f).observationFirst,true);assert.deepEqual(display(f),[]);
 const a=f.session.assertions[0],piece=a.value.pieces[0];piece.stateTemplatePlacement=manualStateTemplateSlot(f.template,f.label.id);const manual=display(f);assert.equal(manual.length,1);assert.equal(manual[0].observed,undefined);assert.equal(manual[0].cells.flatMap(c=>c.pieces).length,1);
 delete piece.stateTemplatePlacement;for(const receipt of a.observationReceipts){delete receipt.request.stateTemplate.observationFirst;receipt.result.stateTemplate=validateStateTemplateFilling({version:'state-template-filling-v1',templateSHA:receipt.request.stateTemplate.template.templateSHA,slots:[{slotId:f.label.id,state:'occupied',observationRefs:['item-1'],reason:null}]},receipt.request,receipt.result);}const legacy=display(f);assert.equal(legacy.length,1);assert.equal(legacy[0].cells.length,4);assert.equal(legacy[0].cells.flatMap(c=>c.pieces).length,1);
});

test('invalid optional names lose only their labels; mixed old/new receipts select each qualified live physical item once',()=>{
 const f=observedFixture(),a=f.session.assertions[0],r=a.observationReceipts[0],before=JSON.stringify(a.value),wire={version:'state-template-filling-v3',templateSHA:r.request.stateTemplate.template.templateSHA,instances:[],slots:[],relativePlacements:[],structures:r.result.stateTemplate.structures!.map((s:any)=>({...observedStructureWire(s),labelSlotId:'not-a-declared-slot'}))};r.result.stateTemplate=validateStateTemplateFilling(wire,r.request,r.result);assert.equal(project(f).observedStructures?.length,5);assert(project(f).observedStructures?.every(s=>s.structure.labelSlotId===null));assert.equal(display(f).flatMap(d=>d.cells.flatMap(c=>c.pieces)).length,10);
 const old=structuredClone(r);delete old.request.stateTemplate.observationFirst;old.request.taskId='old-template-reading';old.result.stateTemplate=validateStateTemplateFilling({version:'state-template-filling-v1',templateSHA:old.request.stateTemplate.template.templateSHA,slots:[{slotId:f.label.id,state:'occupied',observationRefs:['item-1'],reason:null}]},old.request,old.result);a.observationReceipts.unshift(old);
 const p=project(f),shown=stateTemplateDisplay(p,f.pack,f.assets,f.session.assertions,'public'),buttons=shown.flatMap(d=>templateSurfaceNodes(GameBoardTemplateSurface({display:d,pack:f.pack,busy:false,onSelect(){}}),true)).filter(n=>n.props?.['data-drawing-piece']);assert.equal(buttons.length,10,'legacy auto-placement must not render an observed primary member again');assert.equal(new Set(buttons.map(b=>JSON.stringify([b.props['data-assertion-id'],b.props['data-drawing-piece']]))).size,10);assert.equal(p.observedStructures?.length,5);assert.equal(JSON.stringify(a.value),before);assert.equal(a.observationReceipts.length,2);
 const member=p.observedStructures![0].members[0],piece=a.value.pieces.find((p:any)=>p.id===member.pieceId);piece.stateTemplatePlacement=manualStateTemplateSlot(f.template,f.label.id);const manual=display(f),all=manual.flatMap(d=>d.cells.flatMap(c=>c.pieces));assert.equal(all.length,10);assert.equal(all.filter(m=>m.ref.pieceId===member.pieceId&&m.ref.assertionId===member.assertionId).length,1);assert(manual.some(d=>!d.observed&&d.cells.some(c=>c.pieces.some(m=>m.ref.pieceId===member.pieceId))),'explicit manual location wins, not the observed auto row');
});

test('actual main-screen observed selection edits the qualified original and JSON reopen retains structures, quantities and raw receipts',async()=>{
 const f=observedFixture(),{mountWithHooks}=await import('./helpers/current-board-record'),{GameEssentials}=await import('../src/GameEssentials'),{api}=await import('../src/api'),oldWindow=globalThis.window,oldFetch=globalThis.fetch,oldUpdate=api.update,children:any[]=[],writes:any[]=[],flush:{current:(()=>Promise<void>)|null}={current:null},raw=JSON.stringify(f.session.assertions.map((a:any)=>a.observationReceipts)),initial=JSON.stringify(f.session.assertions.flatMap((a:any)=>a.value.pieces));
 globalThis.window={matchMedia:()=>({matches:true,addEventListener(){},removeEventListener(){}}),addEventListener(){},removeEventListener(){}} as any;globalThis.fetch=async()=>new Response('',{status:404});api.update=async(_id,body)=>{writes.push(body);for(const answer of body.answers??[]){const a=f.session.assertions.find((a:any)=>a.field===answer.field)!;a.value=structuredClone(answer.value);a.basis='user';}return f.view as any;};
 try{const parent=mountWithHooks(GameEssentials,{view:f.view,busy:false,onEvidence(){},mutate:async(task:any)=>{await task();},onReadyToSave:(save:any)=>flush.current=save});children.push(parent);const tree=parent.render(),surface=nodes(tree).find(n=>n.type===GameBoardRecord&&n.props.templateDisplay?.observed)!;assert(surface);const member=surface.props.templateDisplay.cells[0].pieces[0];surface.props.onTemplateSelect(member.ref);await new Promise(r=>setImmediate(r));const generic=nodes(parent.render()).find(n=>n.type?.name==='GenericComponents'&&n.props.externalSelection)!;assert(generic);const editor=mountWithHooks(generic.type,generic.props);children.push(editor);const body=nodes(editor.render()).find(n=>n.type===GameBoardRecord)!;assert.equal(body.props.selected,member.ref.pieceId);const fields=nodes(body.props.editor).find(n=>n.type?.name==='GameDetailFields')!,controls=nodes(fields.type(fields.props)),number=controls.find(n=>n.props?.options?.some((o:any)=>o.value===6)&&n.props.value===1)!;assert(number);number.props.onChange(null);editor.render();await flush.current?.();assert.equal(writes.length,1);
 const saved=JSON.parse(JSON.stringify(f.session)),changed=saved.assertions.flatMap((a:any)=>a.value.pieces).find((p:any)=>p.id===member.ref.pieceId);assert.equal(changed.readout.values.dieValue,null);assert.equal(changed.readout.sources.dieValue,null,'existing explicit-null storage contract');assert.equal(changed.quantity,5);assert.equal(JSON.stringify(saved.assertions.map((a:any)=>a.observationReceipts)),raw);const reopened=projectStateTemplate({pack:f.pack,assertions:saved.assertions,evidence:saved.evidence}),shown=stateTemplateDisplay(reopened,f.pack,null,saved.assertions,'public');assert.equal(shown.length,5);const shownReadout=shown.flatMap(d=>d.cells.flatMap(c=>c.pieces)).find(m=>m.ref.pieceId===changed.id)?.piece.readout;assert(shownReadout&&'values' in shownReadout);assert.equal(shownReadout.values.dieValue,null);const others=saved.assertions.flatMap((a:any)=>a.value.pieces).filter((p:any)=>p.id!==changed.id);assert.deepEqual(others,JSON.parse(initial).filter((p:any)=>p.id!==changed.id));
 }finally{children.reverse().forEach(c=>c.dispose());globalThis.window=oldWindow;globalThis.fetch=oldFetch;api.update=oldUpdate;}
});

test('default GameEssentials groups eight explicit pile displays in one chip row and retains qualified selection/save/reopen',async()=>{
 const f=observedFixture(),a=f.session.assertions[0],r=a.observationReceipts[0],refs=r.result.observations.map((o:any)=>o.ref);let offset=0;
 const structures=Array.from({length:8},(_,i)=>{const count=i<2?2:1,memberRefs=refs.slice(offset,offset+count);offset+=count;return{id:'default-pile-'+i,kind:'pile',imageIndex:0,box_1000:null,memberRefs,order:'unknown',grid:null,instanceId:null,labelSlotId:null};});
 assert.equal(offset,refs.length);r.result.stateTemplate=validateStateTemplateFilling({version:'state-template-filling-v3',templateSHA:r.request.stateTemplate.template.templateSHA,instances:[],slots:[],relativePlacements:[],structures},r.request,r.result);assert.deepEqual(r.result.stateTemplate.deferred,[]);
 const {mountWithHooks}=await import('./helpers/current-board-record'),{GameEssentials}=await import('../src/GameEssentials'),{TemplatePileChip}=await import('../src/GameBoardRecord'),{api}=await import('../src/api'),oldFetch=globalThis.fetch,oldUpdate=api.update,children:any[]=[],writes:any[]=[],flush:{current:(()=>Promise<void>)|null}={current:null},raw=JSON.stringify(f.session.assertions.map((a:any)=>a.observationReceipts)),original=JSON.stringify(f.session.assertions.flatMap((a:any)=>a.value.pieces));
 globalThis.fetch=async()=>new Response('',{status:404});api.update=async(_id,body)=>{writes.push(body);for(const answer of body.answers??[]){const current=f.session.assertions.find((a:any)=>a.field===answer.field)!;current.value=structuredClone(answer.value);}return f.view as any;};
 try{const parent=mountWithHooks(GameEssentials,{view:f.view,busy:false,onEvidence(){},mutate:async(task:any)=>task(),onReadyToSave:(save:any)=>flush.current=save});children.push(parent);let tree=parent.render();const row=nodes(tree).find(n=>n.props?.className==='restoration-template-piles');assert(row);assert.equal(row.props.tabIndex,0);assert.equal(nodes(row).filter(n=>n.props?.className==='restoration-template-pile').length,8);assert(!nodes(tree).some(n=>n.type===GameBoardRecord&&n.props.templateDisplay),'pile-only default does not mount eight full workbenches');const chips=nodes(row).filter(n=>n.type===TemplatePileChip);assert.equal(chips.length,8);
  const expected=stateTemplateDisplay(project(f),f.pack,null,f.session.assertions,'public'),expectedRefs=expected.flatMap(d=>d.cells.flatMap(c=>c.pieces.map(m=>JSON.stringify([m.ref.assertionId,m.ref.pieceId])))),actual=chips.flatMap(n=>n.props.cell.pieces.map((m:any)=>JSON.stringify([m.ref.assertionId,m.ref.pieceId])));assert.deepEqual(actual,expectedRefs);assert.equal(actual.length,10);assert.equal(new Set(actual).size,10);assert.deepEqual(nodes(row).filter(n=>n.type==='h4').map(n=>n.props.children),expected.map(d=>d.label));assert(chips.every(n=>n.props.cell.pileOrder==='unknown'),'display grouping never claims a top card or internal order');assert.equal(templateSurfaceNodes(row).filter(n=>n.props?.['data-drawing-piece']).length,8);assert.equal(templateSurfaceNodes(row,true).filter(n=>n.props?.['data-drawing-piece']).length,10);
  const chip=mountWithHooks(TemplatePileChip,chips[0].props);children.push(chip);let body=chip.render();nodes(body).find(n=>n.props?.className==='gb-pile-chip')!.props.onClick();body=chip.render();const chosen=nodes(body).filter(n=>n.props?.['data-drawing-piece'])[0],member=chips[0].props.cell.pieces[0];assert.equal(chosen.props['data-assertion-id'],member.ref.assertionId);chosen.props.onClick();await new Promise(resolve=>setImmediate(resolve));assert.equal(nodes(chip.render()).find(n=>n.props?.className==='gb-pile-chip')!.props['aria-expanded'],false);
  tree=parent.render();const generic=nodes(tree).find(n=>n.type?.name==='GenericComponents'&&n.props.externalSelection)!;assert(generic);assert.equal(generic.props.externalSelection.assertionId,member.ref.assertionId);assert.equal(generic.props.externalSelection.pieceId,member.ref.pieceId);const editor=mountWithHooks(generic.type,generic.props);children.push(editor);const board=nodes(editor.render()).find(n=>n.type===GameBoardRecord)!;assert.equal(board.props.selected,member.ref.pieceId);const fields=nodes(board.props.editor).find(n=>n.type?.name==='GameDetailFields')!;fields.props.onPatch({label:'manual pile note'});editor.render();await flush.current?.();assert.equal(writes.length,1);
  const reopened=JSON.parse(JSON.stringify(f.session)),changed=reopened.assertions.flatMap((a:any)=>a.value.pieces).find((p:any)=>p.id===member.ref.pieceId);assert.equal(changed.label,'manual pile note');assert.equal(changed.id,member.ref.pieceId);assert.equal(JSON.stringify(reopened.assertions.map((a:any)=>a.observationReceipts)),raw);assert.deepEqual(reopened.assertions.flatMap((a:any)=>a.value.pieces).filter((p:any)=>p.id!==member.ref.pieceId),JSON.parse(original).filter((p:any)=>p.id!==member.ref.pieceId));const after=stateTemplateDisplay(projectStateTemplate({pack:f.pack,assertions:reopened.assertions,evidence:reopened.evidence}),f.pack,null,reopened.assertions,'public');assert.equal(after.length,8);assert.deepEqual(after.flatMap(d=>d.cells.flatMap(c=>c.pieces.map(m=>JSON.stringify([m.ref.assertionId,m.ref.pieceId])))),expectedRefs);
 }finally{children.reverse().forEach(c=>c.dispose());globalThis.fetch=oldFetch;api.update=oldUpdate;}
});
