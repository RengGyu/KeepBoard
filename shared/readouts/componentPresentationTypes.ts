import type {GamePack} from '../types';
import type {GameReadoutDefinition} from './types';

export interface PresentationEvidence {ruleId:string;propertyIds:string[];reason:string;source:{file:string;sha256:string;pointer?:string;line?:number}}
/** Exact display groups within one physical component; membership is authored, never inferred from IDs. */
export interface ComponentPresentationPart {id:string;label:string;categoryPropertyIds:string[];numericPropertyIds:string[]}
export interface ComponentPresentation {
 /** Omitted: legacy fallback. Empty: explicitly no identity. Populated: identity priority. */
 componentId:string;identityPropertyIds?:string[];categoryPropertyIds:string[];
 parts?:ComponentPresentationPart[];
 /** Only exact authored known literals receive a display color and short label. */
 categoryColors?:Record<string,Record<string,{color:string;label:string}>>;
 /** Canonical request literals only; compatibility aliases never extend this set. */
 allowedValues?:Record<string,string[]>;
 /** Exact one-hop legacy display aliases. Stored values are never rewritten. */
 categoryColorAliases?:Record<string,Record<string,string>>;
 /** Authored physical side labels; opt-in back content never changes stored face values. */
 facePresentation?:{frontLabel:string;backLabel:string;showBackValues:true;backPropertyIds:string[]};
 propertyApplicability?:{nonApplicableWhen:{propertyId:string;values:(string|number|boolean)[];propertyIds:string[];unconfirmedOnly?:true}[]};
 status:'explicit'|'draft'|'undeclared';evidence:PresentationEvidence[];undeclaredReasons:string[];
}
export interface GamePresentationDefinition {
 version:'component-presentation-v1';packId:string;packVersion:string;gameId:string;editionId:string;sourceSHA:string;schema:string;
 components:ComponentPresentation[];
}
/** Exact pins select additive component metadata; stored readout fields and schema stay unchanged. */
export function matchesGamePresentation(d:GamePresentationDefinition|undefined|null,pack:GamePack,readout:GameReadoutDefinition|undefined|null):d is GamePresentationDefinition{
 const s=pack.runtime?.source;
 return !!d&&!!s&&!!readout&&d.version==='component-presentation-v1'&&d.packId===pack.id&&d.packVersion===pack.version&&d.gameId===s.gameId&&d.editionId===s.editionId&&d.sourceSHA===s.sha256&&d.schema===readout.schema&&readout.runtimePackId===pack.id&&readout.packVersion===pack.version&&readout.gameId===s.gameId&&readout.editionId===s.editionId&&readout.sourceSHA===s.sha256&&Array.isArray(d.components);
}
