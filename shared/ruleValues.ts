import type {DetailValue} from './readouts/types';import type {StateTemplateValueDomain,StateTemplateRule} from './stateTemplate';
export interface EffectiveRuleValue {value:DetailValue;rawValue:DetailValue;basis:'manual'|'observation'|'rule'|'normalized'|'unknown';status:'known'|'unknown'|'ambiguous'|'invalid';reason?:string;rawConflict?:boolean;source?:{templateSHA:string;assetSHA:string;slotId:string;propertyId:string;declaration:'fixed-arrangement'|'value-domain'}}
const key=(v:string)=>v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export function normalizeDeclaredValue(raw:DetailValue,domain?:StateTemplateValueDomain):EffectiveRuleValue{
 if(raw===null)return {value:null,rawValue:raw,basis:'unknown',status:'unknown'};
 if(!domain?.options)return {value:raw,rawValue:raw,basis:'observation',status:'known'};
 if(domain.options.includes(raw as string|number))return {value:raw,rawValue:raw,basis:'observation',status:'known'};
 if(typeof raw!=='string')return {value:raw,rawValue:raw,basis:'observation',status:'invalid',reason:'outside-declared-domain'};
 const matches=domain.options.filter(v=>[String(v),...(domain.aliases?.[String(v)]??[])].some(label=>key(label)===key(raw)));
 return matches.length===1?{value:matches[0],rawValue:raw,basis:'normalized',status:'known'}:{value:raw,rawValue:raw,basis:'observation',status:matches.length?'ambiguous':'invalid',reason:matches.length?'ambiguous-declared-correspondence':'outside-declared-domain'};
}
export function effectiveRuleValues(input:{piece:{readout?:any};fixedValues?:Record<string,DetailValue>;valueDomains?:Record<string,StateTemplateValueDomain>;manualNullPropertyIds?:string[]}):Record<string,EffectiveRuleValue>{
 const values=input.piece.readout?.values??{},sources=input.piece.readout?.sources??{},out:Record<string,EffectiveRuleValue>={};
 for(const id of new Set([...Object.keys(values),...Object.keys(input.fixedValues??{})])){const raw=values[id]??null,manual=sources[id]==='user'||input.manualNullPropertyIds?.includes(id);if(manual){const checked=normalizeDeclaredValue(raw,input.valueDomains?.[id]);out[id]={...checked,value:raw,basis:'manual',status:raw===null?'unknown':input.valueDomains?.[id]?.options&&!input.valueDomains[id].options!.includes(raw)?'invalid':'known'};}
  else if(Object.hasOwn(input.fixedValues??{},id)){const value=input.fixedValues![id],normalized=normalizeDeclaredValue(raw,input.valueDomains?.[id]);out[id]={value,rawValue:raw,basis:'rule',status:'known',reason:'declared-fixed-slot',rawConflict:raw!==null&&JSON.stringify(normalized.value)!==JSON.stringify(value)};}
  else out[id]=normalizeDeclaredValue(raw,input.valueDomains?.[id]);
 }return out;
}
export interface RuleDisplayGroup<T>{id:string;kind:'single-color-column';members:T[];basis:'rule'}
export function ruleDisplayStructure<T extends {effectiveValues?:Record<string,EffectiveRuleValue>}>(members:readonly T[],rule:Extract<StateTemplateRule,{kind:'order'}>|undefined,manual=false):{displayMembers:T[];ruleGroups:RuleDisplayGroup<T>[];gaps:string[]}{
 const original=[...members];if(!rule||manual)return {displayMembers:original,ruleGroups:[],gaps:[]};const gaps:string[]=[],buckets=new Map<string,T[]>();
 for(const m of members){const color=rule.groupByProperty?m.effectiveValues?.[rule.groupByProperty]:undefined;if(rule.groupByProperty&&(!color||color.status!=='known'||color.value===null)){gaps.push('column-value-unconfirmed');continue;}const id=JSON.stringify(color?.value??null);buckets.set(id,[...(buckets.get(id)??[]),m]);}
 if(gaps.length)return {displayMembers:original,ruleGroups:[],gaps:[...new Set(gaps)]};
 const groups:RuleDisplayGroup<T>[]=[];for(const [id,items]of buckets){const rank=(m:T):number|null=>{const prefix=rule.prefixWhen?m.effectiveValues?.[rule.prefixWhen.propertyId]:undefined;if(rule.prefixWhen&&(!prefix||prefix.status!=='known'))return null;if(rule.prefixWhen&&prefix?.value===rule.prefixWhen.value)return Number.NEGATIVE_INFINITY;const value=m.effectiveValues?.[rule.propertyId];return value?.status==='known'&&typeof value.value==='number'?value.value:null;};if(items.some(m=>rank(m)===null)){gaps.push('order-value-unconfirmed');groups.push({id,kind:'single-color-column',members:[...items],basis:'rule'});continue;}groups.push({id,kind:'single-color-column',members:[...items].sort((a,b)=>{const x=rank(a)!,y=rank(b)!;return x===y?0:x===Number.NEGATIVE_INFINITY?-1:y===Number.NEGATIVE_INFINITY?1:rule.direction==='ascending'?x-y:y-x;}),basis:'rule'});}
 return {displayMembers:groups.flatMap(g=>g.members),ruleGroups:groups,gaps:[...new Set(gaps)]};
}
/** Declared fixed fields are requested as occupancy only when a unique confirmed slot claim supplies them. */
export function fixedTemplateProperties(request:import('./lightweightRecognition').ObservationRequest,result:import('./lightweightRecognition').ObservationResult,ref:string):Record<string,DetailValue>{
 const t=request.stateTemplate?.template,f=result.stateTemplate,o=result.observations.find(o=>o.ref===ref);if(!t||!f||!o?.componentId)return {};const claims=[...f.slots.filter(s=>s.state==='occupied'&&s.observationRefs.includes(ref)),...(f.version==='state-template-filling-v3'?(f.structures??[]).filter(s=>s.labelSlotId&&s.memberRefs.includes(ref)).map(s=>({slotId:s.labelSlotId!,instanceId:s.instanceId})):[])],unique=[...new Map(claims.map(s=>[JSON.stringify([s.instanceId??null,s.slotId]),s])).values()];if(unique.length!==1)return {};const row=unique[0],instance=row.instanceId?(f.instances??[]).find(i=>i.instanceId===row.instanceId&&i.sourceRegion):undefined,slot=row.instanceId?t.boardTypes?.find(b=>b.id===instance?.typeId)?.slots.find(s=>s.id===row.slotId):t.slots.find(s=>s.id===row.slotId);return slot?.fixedValues?.[o.componentId]??{};
}
