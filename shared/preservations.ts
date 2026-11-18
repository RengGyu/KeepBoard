import type {Preservation} from './types';

/** Legacy edits and restoreOrder addressed the first row. Array order is not an edit timestamp. */
export function normalizePreservations(items:readonly Preservation[]):Preservation[]{
 const result=new Map<string,Preservation>();
 for(const item of items){
  const key=JSON.stringify([item.ownerId??null,item.id]),previous=result.get(key);
  if(!previous){result.set(key,structuredClone(item));continue;}
  const state=(p:{container:string;packed:boolean;restored:boolean})=>({container:p.container,packed:p.packed,restored:p.restored});
  const states=new Map<string,ReturnType<typeof state>>();
  for(const candidate of [...(previous.legacyStates??[state(previous)]),state(item),...(item.legacyStates??[])]){const value=state(candidate);states.set(JSON.stringify(value),value);}
  // Include the effective original too: a later explicit location edit must not erase duplicate source evidence.
  if(states.size>1)previous.legacyStates=[...states.values()];else delete previous.legacyStates;
 }
 return [...result.values()];
}
