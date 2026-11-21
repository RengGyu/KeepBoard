import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {register} from 'node:module';
import {readFile} from 'node:fs/promises';
import {renderToStaticMarkup} from 'react-dom/server';
import {overlapFixture} from './fixtures/spatial/overlap';
import {spatialOverlapZone} from '../shared/spatialOverlapZones';
import {setReadoutValue,type GameReadout} from '../shared/readouts/registry';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {SpatialOverlapZoneLayer}=await import('../src/SpatialOverlapZoneLayer');
const {SpatialPieceDetails,UnplacedSlotReview}=await import('../src/SpatialPieceDetails');
const {GameBoardRecord}=await import('../src/GameBoardRecord');
const {loadRealAssets}=await import('../src/realBoards');
const nodes=(t:any):any[]=>!t||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];

function mount(component:any,props:any){
 const i=(React as any).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,slots:any[]=[];let cursor=0,tree:any,pending:(()=>void)[]=[];
 const effect=(fn:()=>any,deps?:any[])=>{const n=cursor++,old=slots[n];if(!old||!deps||deps.some((v,j)=>!Object.is(v,old.deps?.[j])))pending.push(()=>{old?.cleanup?.();slots[n]={deps,cleanup:fn()};});};
 const dispatcher={useMemo(fn:()=>any){cursor++;return fn();},useState(v:any){const n=cursor++;if(!(n in slots))slots[n]=typeof v==='function'?v():v;return[slots[n],(v:any)=>slots[n]=typeof v==='function'?v(slots[n]):v];},useRef(v:any){const n=cursor++;return slots[n]??={current:v};},useEffect:effect,useLayoutEffect:effect};
 return {props,render(){cursor=0;pending=[];const old=i.H;i.H=dispatcher;try{tree=component(this.props);}finally{i.H=old;}pending.forEach(f=>f());return tree;},dispose(){slots.forEach(s=>s?.cleanup?.());}};
}

test('overlap layer renders each original qualified ID and observed value, with visible180degrees and unknown order',()=>{
 const f=overlapFixture(),members=f.record.pieces.flatMap(piece=>{const zone=spatialOverlapZone(piece);return zone?[{piece,zone,assertionId:f.assertion.id,instanceKey:'synthetic-instance'}]:[];}),selected:string[]=[];
 assert.equal(members.length,3);const props={members,bounds:[0,0,1000,1000]as[number,number,number,number],pack:f.pack,busy:false,onSelect:(id:string)=>selected.push(id)};
 const html=renderToStaticMarkup(React.createElement(SpatialOverlapZoneLayer,props));
 for(const member of members){assert(html.includes('data-drawing-piece="'+member.piece.id+'"'));assert(html.includes('data-assertion-id="'+f.assertion.id+'"'));assert(html.includes('data-overlap-zone="'+member.zone.id+'"'));}
 assert.equal((html.match(/data-compact-property="visibleAbility"/g)??[]).length,3);assert.match(html,/180°/);assert.match(html,/겹침 순서 미확인/);
 const renderedText=html.replace(/<[^>]*>/g,'');assert.doesNotMatch(renderedText,/station-card|Synthetic station/);
 const buttons=nodes(SpatialOverlapZoneLayer(props)).filter(n=>n.type==='button');assert.equal(buttons.length,3);buttons[1].props.onClick();assert.equal(selected[0],members[1].piece.id);
});

test('two visible cards in one sector retain separate observation references',()=>{
 const f=overlapFixture();
 const piece=f.record.pieces.find(p=>spatialOverlapZone(p))!;
 const zone=spatialOverlapZone(piece)!;
 const members=[{piece,zone,instanceKey:'one-board'},{piece:{...piece,id:'second-piece'},instanceKey:'one-board',zone:{...zone,source:{...zone.source,observationRef:'second-ref'}}}];
 const buttons=nodes(SpatialOverlapZoneLayer({members,bounds:[0,0,1000,1000],pack:f.pack,busy:false,onSelect(){}})).filter(n=>n.type==='button');
 assert.deepEqual(buttons.map(b=>[b.props['data-drawing-piece'],b.props['data-source-observation']]),[[piece.id,zone.source.observationRef],['second-piece','second-ref']]);
});

test('a connected overlap is not called unplaced; immutable original fixed-cell rejection is separately disclosed',()=>{
 const f=overlapFixture();f.assertion.status='accepted';const p=f.record.pieces.find(p=>p.spatial!.observationRef==='item-7')!,before=JSON.stringify(f.assertion);
 assert.equal(renderToStaticMarkup(React.createElement(UnplacedSlotReview,{assertions:[f.assertion],pack:f.pack,evidence:[f.evidence],onEvidence(){}})),'');
 const details=renderToStaticMarkup(React.createElement(SpatialPieceDetails,{piece:p,busy:false,readonly:true,onChange(){throw Error('read-only');}}));assert.match(details,/현재 겹침 자리/);assert.match(details,/space-base-sector-1-deployed-ships/);assert.match(details,/<summary>원래 고정 칸 판정<\/summary>/);assert.equal(JSON.stringify(f.assertion),before);
 const copy=structuredClone(f.assertion),piece=(copy.value as any).pieces.find((v:any)=>v.id===p.id);piece.spatial.manualRotationDegrees=null;
 const unresolved=renderToStaticMarkup(React.createElement(UnplacedSlotReview,{assertions:[copy],pack:f.pack,evidence:[f.evidence],onEvidence(){}}));assert.match(unresolved,/칸에 놓지 않은 실물 1개/);
});

test('an explicit user-corrected reward is displayed while original observation receipt and placement history remain unchanged',()=>{
 const f=overlapFixture(),piece=f.record.pieces.find(p=>p.spatial!.observationRef==='item-7')!,receiptBefore=JSON.stringify(f.assertion.observationReceipts),spatialBefore=JSON.stringify(piece.spatial);
 const original=(piece.readout as GameReadout).values.visibleAbility;assert.equal(original,'1');
 piece.readout=setReadoutValue(f.pack,piece.readout as GameReadout,'visibleAbility','수동 정정 보상');
 const zone=spatialOverlapZone(piece)!;assert(zone);
 const html=renderToStaticMarkup(React.createElement(SpatialOverlapZoneLayer,{members:[{piece,zone,assertionId:f.assertion.id,instanceKey:'synthetic'}],bounds:[0,0,1000,1000],pack:f.pack,busy:false,onSelect(){}}));
 assert.match(html,/수동/);assert.match(html,/정정/);assert.match(html,/보상/);assert.doesNotMatch(html,/보이는 값 미확인/);assert.equal((piece.readout as GameReadout).sources.visibleAbility,'user');
 assert.equal(JSON.stringify(f.assertion.observationReceipts),receiptBefore);assert.equal(JSON.stringify(piece.spatial),spatialBefore);
 const observed=f.assertion.observationReceipts!.flatMap(r=>r.result.observations).find(o=>o.ref==='item-7')!;assert.equal(observed.properties.visibleAbility.value,original);
});

test('normal and readonly GameBoardRecord use the same overlap layer and keep the six ordinary source bodies',async()=>{
 const beforeFetch=globalThis.fetch;globalThis.fetch=async(input:any)=>{const url=String(input);assert(url.startsWith('/game-art/'),'only local art');try{return new Response(await readFile('public'+url),{status:200});}catch{return new Response('',{status:404});}};
 try{
  const f=overlapFixture(),snapshot=JSON.stringify(f.assertion);assert(await loadRealAssets('space-base','base',true));
  for(const readonly of[false,true]){
   const ui=mount(GameBoardRecord,{pack:f.pack,fieldKey:f.assertion.field,record:f.record,assertion:f.assertion,evidence:[f.evidence],busy:false,readonly,bodyOnly:readonly,players:2,onSelect(){}});
   try{let tree=ui.render();for(let i=0;i<3;i++){await new Promise(r=>setImmediate(r));tree=ui.render();}
    const layers=nodes(tree).filter(n=>n.type===SpatialOverlapZoneLayer&&n.props.members.length);assert.equal(layers.length,1);assert.equal(layers[0].props.members.length,3);
    const ids=new Set(layers[0].props.members.map((m:any)=>m.piece.id));const ordinary=nodes(tree).filter(n=>n.type==='button'&&n.props['data-drawing-piece']);assert.equal(ordinary.length,6);assert(ordinary.every(n=>!ids.has(n.props['data-drawing-piece'])),'inverted source cannot still be painted in a station slot');assert.equal(JSON.stringify(f.assertion),snapshot);
   }finally{ui.dispose();}
  }
 }finally{globalThis.fetch=beforeFetch;}
});
