import type {GamePack} from '../types';
import type {EffectiveRuleValue} from '../ruleValues';
import {readoutDefinition} from './registry';
import {componentPresentationDefinitionFor} from './componentPresentationSource.ts';
import {matchesGamePresentation,type ComponentPresentation} from './componentPresentationTypes';
export type {ComponentPresentation,ComponentPresentationPart,GamePresentationDefinition,PresentationEvidence} from './componentPresentationTypes';

export function componentPresentation(pack:GamePack,componentId:string|null):ComponentPresentation|undefined{
 const definition=componentPresentationDefinitionFor(pack);
 return matchesGamePresentation(definition,pack,readoutDefinition(pack))?definition.components.find(c=>c.componentId===componentId):undefined;
}
export function presentationIdentityState(decl:ComponentPresentation|undefined):'undeclared'|'none'|'declared'{
 return decl?.identityPropertyIds===undefined?'undeclared':decl.identityPropertyIds.length?'declared':'none';
}
/** Authored no-identity names and exact known subtype exclusions affect display only. */
export function displayNonApplicablePropertyIds(decl:ComponentPresentation|undefined,effectiveValues:Readonly<Record<string,Pick<EffectiveRuleValue,'status'|'value'>>>,namePropertyIds:readonly string[]=[]):string[]{
 return [...new Set([...(presentationIdentityState(decl)==='none'?namePropertyIds:[]),...(decl?.propertyApplicability?.nonApplicableWhen??[]).flatMap(rule=>{
  const value=effectiveValues[rule.propertyId];
  return value?.status==='known'&&value.value!==null&&rule.values.some(literal=>literal===value.value)?rule.propertyIds:[];
 })])];
}
