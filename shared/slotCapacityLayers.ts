import layers from '../gamepacks/policies/slot-capacity-layers.json';
/** Components that use up a cell's declared capacity; null means every accepted component counts (the default). */
export function capacityComponentsForArea(gameId:unknown,areaId:string):string[]|null{
 const e=layers.entries.find(e=>e.gameId===gameId&&e.areaId===areaId);return e?[...e.capacityComponentIds]:null;
}
export function capacityComponentsForTemplate(templateId:string):string[]|null{
 const e=layers.entries.find(e=>e.templateIds.includes(templateId));return e?[...e.capacityComponentIds]:null;
}
/** An unknown component counts conservatively. */
export const countsTowardCapacity=(layer:readonly string[]|null|undefined,componentId:string|null|undefined)=>!layer||componentId==null||layer.includes(componentId);
