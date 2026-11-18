import assert from 'node:assert/strict';
import type {GamePack} from '../../shared/types';
import {componentPresentationDefinitionFor} from '../../shared/readouts/componentPresentationSource';
import {componentPresentation} from '../../shared/readouts/componentPresentation';

/** Synchronous test-only omission; catalog adoption cannot silently change an undeclared fixture. */
export function withUndeclaredComponentPresentation<T>(pack:GamePack,componentId:string,run:()=>T):T{
 const definition=componentPresentationDefinitionFor(pack);assert(definition);const index=definition.components.findIndex(c=>c.componentId===componentId);assert(index>=0);const before=JSON.stringify(definition),[declaration]=definition.components.splice(index,1);
 try{assert.equal(componentPresentation(pack,componentId),undefined);return run();}
 finally{definition.components.splice(index,0,declaration);assert.equal(JSON.stringify(definition),before,'restore the exact declaration after fixture use');}
}
