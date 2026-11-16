/** Free export from saved sessions. No transport, credentials or photo bytes. */
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {decodeTerraGameObservation} from '../../../server/ai/terraGameReader';
import {createHash}from'node:crypto';
import {propertyMetrics} from './propertyMetrics';
import{withRestoration}from'../../../gamepacks/catalog';import{projectStateTemplate}from'../../../shared/stateTemplateProjection';
const run=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);assert(out.startsWith('/Users/jeonggyuju/KeepBoard-private/'));
const read=async(p:string)=>JSON.parse(await fs.readFile(p,'utf8'));await fs.mkdir(out,{recursive:true});
const result=await read(path.join(run,'result.json')),rows=[];
for(const row of result.rows){
 const id=row.id,v=await read(path.join(run,id+'.reopened.json')),decoded=await read(path.join(run,id+'.decoded.json')),request=await read(path.join(run,id+'.request.json'));
 const native=await read(path.join(run,id+'.native.json')),fresh=decodeTerraGameObservation(native,request.request,request.definition,request.transforms,request.identity.adapterVersion);
 assert.deepEqual(fresh.raw.observations,decoded.raw.observations,'fresh decoder must preserve saved literal rows');
 const beforeReceipt=JSON.stringify(v.session.assertions);
 const projection=projectStateTemplate({pack:withRestoration(v.pack),assertions:v.session.assertions,evidence:v.session.evidence});
 assert.equal(JSON.stringify(v.session.assertions),beforeReceipt);
 const props=fresh.raw.observations.flatMap((o:any)=>Object.values(o.properties) as any[]),unknown=props.filter((p:any)=>p.state==='unknown');
 const st=decoded.hostedWire?.stateTemplate??{},refs:any[]=[];
 for(const r of st.instances??[])refs.push(r.literalObservationRef);
 for(const r of st.slots??[])refs.push(...r.observationRefs);
 for(const r of st.relativePlacements??[])refs.push(r.observationRef,r.anchorObservationRef);
 for(const r of st.structures??[]){refs.push(...r.memberRefs);for(const c of r.grid?.cells??[])refs.push(c.observationRef);}
 const referenceFormats:Record<string,number>={'item-N':0,'item:N':0,'/items/N':0,other:0,null:0};
 for(const ref of refs){const k=ref===null?'null':/^item-[1-9][0-9]*$/.test(ref)?'item-N':/^item:[0-9]+$/.test(ref)?'item:N':/^\/items\/[0-9]+$/.test(ref)?'/items/N':'other';referenceFormats[k]++;}
 const summary={id,gameId:v.pack.id,known:props.filter((p:any)=>p.state==='observed').length,unknown:unknown.length,
  formatInvalidProperties:unknown.filter((p:any)=>p.reason==='format-invalid').length,
  formatInvalidWireProperties:new Set((decoded.hostedWire?.deferred??[]).filter((d:any)=>d.reason==='format-invalid').map((d:any)=>d.ref+'\0'+d.property)).size,
  propertyMetrics:propertyMetrics(decoded.raw.observations),
  rawStructures:st.structures?.length??0,projectedStructures:projection.observedStructures?.length??0,
  deferredStructures:fresh.raw.stateTemplate?.deferred??[],freshLiteralRowsIdentical:true,originalAssertionsPreserved:true,referenceFormats,providerMs:row.measurements?.[0]?.providerMs??null,elapsedMs:row.elapsedMs,
  sourceSHA:request.sourceSHA,inputSHA:request.inputSHA,jobStatus:row.status};
 await fs.writeFile(path.join(out,id+'.json'),JSON.stringify({summary,raw:decoded.raw,projection,definition:request.definition,request:request.request},null,2)+'\n',{mode:0o600});rows.push(summary);
}
await fs.writeFile(path.join(out,'summary.json'),JSON.stringify({providerCalls:result.providerCalls,retries:result.retries,rows},null,2)+'\n',{mode:0o600});console.log(JSON.stringify(rows));
