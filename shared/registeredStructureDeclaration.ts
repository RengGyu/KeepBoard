import registry from '../gamepacks/structure-registrations/source.json';
import type {GamePack} from './types';

/** Availability is tied to the same edition, board asset and template as the request. */
export function registeredStructureDeclaration(pack:GamePack){
 const template=pack.restorationProfile?.stateTemplate,source=pack.runtime?.source;
 if(!template||!source)return undefined;
 return registry.entries.find(row=>row.packId===pack.id&&row.packVersion===pack.version
  &&row.sourceSHA===source.sha256&&row.editionId===source.editionId
  &&row.assetSHA===template.asset.sha256&&row.baseTemplateSHA===template.templateSHA);
}
