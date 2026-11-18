import type {GamePack} from '../types';
import type {PropertySpec} from './types';
import {readoutDefinitionFor} from './dataSource';
import {componentPresentationDefinitionFor} from './componentPresentationSource';
import {matchesGamePresentation} from './componentPresentationTypes';
/** Exact current declaration only; no inferred face and no mutation of saved facts. */
export function declaredBackPropertyIds(pack:GamePack,componentId:string|null):readonly string[]{
 const declaration=componentPresentationDefinitionFor(pack);
 return matchesGamePresentation(declaration,pack,readoutDefinitionFor(pack))?declaration.components.find(c=>c.componentId===componentId)?.facePresentation?.backPropertyIds??[]:[];
}
/** Preserve legacy front values; the declared opposite side is additionally editable and valid. */
export function readoutFieldVisibleOnFace(pack:GamePack,componentId:string|null,field:PropertySpec,face:unknown):boolean{
 return !field.faceOnly||face==='front'||face==='back'&&declaredBackPropertyIds(pack,componentId).includes(field.id);
}
