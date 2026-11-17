import type {GamePack} from '../types';
import type {EffectiveRuleValue} from '../ruleValues';
import {readoutDefinition} from './registry';
import {componentPresentationDefinitionFor} from './componentPresentationSource.ts';
import {matchesGamePresentation,type ComponentPresentation} from './componentPresentationTypes';
export type {ComponentPresentation,GamePresentationDefinition,PresentationEvidence} from './componentPresentationTypes';

export function componentPresentation(pack:GamePack,componentId:string|null):ComponentPresentation|undefined{
 const definition=componentPresentationDefinitionFor(pack);
 return matchesGamePresentation(definition,pack,readoutDefinition(pack))?definition.components.find(c=>c.componentId===componentId):undefined;
}
/** Exact known discriminator literals only. Unknown, null, invalid and absent values prove nothing. */
export function displayNonApplicablePropertyIds(decl:ComponentPresentation|undefined,effectiveValues:Readonly<Record<string,Pick<EffectiveRuleValue,'status'|'value'>>>):string[]{
 return [...new Set((decl?.propertyApplicability?.nonApplicableWhen??[]).flatMap(rule=>{
  const value=effectiveValues[rule.propertyId];
  return value?.status==='known'&&value.value!==null&&rule.values.some(literal=>literal===value.value)?rule.propertyIds:[];
 }))];
}
