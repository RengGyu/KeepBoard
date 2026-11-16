/** Existing saved-screen regression; no photo grading and no retired 18-region score. */
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {withRestoration} from '../../../gamepacks/catalog';
import {projectStateTemplate} from '../../../shared/stateTemplateProjection';
const inputs=JSON.parse(await fs.readFile('/Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/before/review-inputs.json','utf8'));
const sha=(v:string|Uint8Array)=>createHash('sha256').update(v).digest('hex');
const rows=[];
for(const input of inputs){
 const bytes=await fs.readFile(input.savedSession),v=JSON.parse(bytes.toString()),raw=JSON.stringify(v.session),view=projectStateTemplate({pack:withRestoration(v.pack),...v.session}),structures=view.observedStructures??[];
 const ids=structures.flatMap(g=>(g.allMembers??g.members).map(m=>JSON.stringify([m.assertionId,m.pieceId]))),unique=[...new Set(ids)];
 const expected:Record<string,number>={'six-nimmt':20,'machi-koro':40,'cockroach-poker':21};assert.equal(unique.length,expected[v.pack.id]);
 if(v.pack.id==='six-nimmt'){assert.equal(structures.length,4);for(const g of structures){assert.equal(g.displayOrder?.axis,'y');assert.equal(g.displayOrder?.basis,'rule-direction');const values=g.displayMembers.map(m=>m.effectiveValues?.number?.value);assert.deepEqual(values,[...values].sort((a:any,b:any)=>a-b));assert(!g.issues.some(i=>i.reason==='observed-order-differs-declaration'));}}
 assert.equal(JSON.stringify(v.session),raw);assert.deepEqual(await fs.readFile(input.savedSession),bytes);
 const questions=(view as any).userQuestions??null,diagnostics=(view as any).diagnostics??[];
 rows.push({gameId:v.pack.id,inputSHA256:sha(bytes),rawSessionUnchanged:true,uniqueOriginalIDs:unique.length,questions:questions?.length??null,diagnostics:diagnostics.length,diagnosticReasons:diagnostics.map((d:any)=>d.reason),structures:structures.map(g=>({id:g.structure.id,declaredPartition:g.declaredPartition??null,semanticRegionId:g.semanticRegionId??null,rawRefs:g.structure.memberRefs,displayIDs:g.displayMembers.map(m=>m.pieceId),displayValues:g.displayMembers.map(m=>Object.fromEntries(Object.entries(m.effectiveValues??{}).map(([id,value])=>[id,value.value]))),order:g.displayOrder,questions:((g as any).userQuestions??[]).length}))});
}
await fs.writeFile(new URL('./saved-displays.json',import.meta.url),JSON.stringify({scope:'saved product displays only; no accuracy or region score',paidCalls:0,rows},null,2)+'\n');
console.log(JSON.stringify(rows.map(({structures,...r})=>r)));
