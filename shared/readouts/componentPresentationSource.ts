import generated from './component-presentation.generated.json';
import type {GamePack} from '../types';
import type {GamePresentationDefinition} from './componentPresentationTypes';
/** Node-only complete source; the selected-game Vite adapter substitutes the sparse browser cache. */
export function componentPresentationDefinitionFor(pack:GamePack):GamePresentationDefinition|undefined{
 const s=pack.runtime?.source;if(!s)return;
 return (generated.games as GamePresentationDefinition[]).find(d=>d.packId===pack.id&&d.packVersion===pack.version&&d.gameId===s.gameId&&d.editionId===s.editionId&&d.sourceSHA===s.sha256);
}
