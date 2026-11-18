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
/** Exact display lookup only. This never normalizes a request or stored value. */
export function resolveCategoryColor(decl:ComponentPresentation|undefined,propertyId:string,literal:unknown):{color:string;label:string}|undefined{
 const colors=decl?.categoryColors;
 if(typeof literal!=='string'||!colors||!Object.hasOwn(colors,propertyId))return;
 const palette=colors[propertyId];
 if(Object.hasOwn(palette,literal))return palette[literal];
 const aliases=decl?.categoryColorAliases;
 if(!aliases||!Object.hasOwn(aliases,propertyId)||!Object.hasOwn(aliases[propertyId],literal))return;
 const canonical=aliases[propertyId][literal];
 return Object.hasOwn(palette,canonical)?palette[canonical]:undefined;
}
/** Authored no-identity names and exact known subtype exclusions affect display only. */
export function displayNonApplicablePropertyIds(decl:ComponentPresentation|undefined,effectiveValues:Readonly<Record<string,Pick<EffectiveRuleValue,'status'|'value'>&Partial<Pick<EffectiveRuleValue,'basis'|'rawValue'>>>>,namePropertyIds:readonly string[]=[]):string[]{
 return [...new Set([...(presentationIdentityState(decl)==='none'?namePropertyIds:[]),...(decl?.propertyApplicability?.nonApplicableWhen??[]).flatMap(rule=>{
  const value=effectiveValues[rule.propertyId];
  return value?.status==='known'&&value.value!==null&&rule.values.some(literal=>literal===value.value)?rule.propertyIds.filter(id=>{
   if(!rule.unconfirmedOnly)return true;
   const target=effectiveValues[id];
   return target?.basis!=='manual'&&target?.status!=='known'&&target?.value==null&&target?.rawValue==null;
  }):[];
 })])];
}
