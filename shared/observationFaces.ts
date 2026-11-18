import type {ObservationRequest} from './lightweightRecognition';
export interface ObservationFaceConvention {version:'declared-back-properties-v1';frontLabel:string;backLabel:string;backPropertyIds:string[]}
/** Read only the saved request pin. Historical requests never consult current declarations. */
export function pinnedBackProperty(request:Pick<ObservationRequest,'allowedPropertyIds'|'faceConventions'>,componentId:string,propertyId:string):boolean{
 const rule=request.faceConventions?.[componentId];if(!rule)return false;
 if(rule.version!=='declared-back-properties-v1'||typeof rule.frontLabel!=='string'||!rule.frontLabel||typeof rule.backLabel!=='string'||!rule.backLabel||!Array.isArray(rule.backPropertyIds)||!rule.backPropertyIds.length||new Set(rule.backPropertyIds).size!==rule.backPropertyIds.length||rule.backPropertyIds.some(id=>typeof id!=='string'||!request.allowedPropertyIds[componentId]?.includes(id)))throw Error('요청에 고정된 면 관례를 확인하세요.');
 return rule.backPropertyIds.includes(propertyId);
}
export function observedPropertyFaceAllowed(request:Pick<ObservationRequest,'allowedPropertyIds'|'faceConventions'>,componentId:string,propertyId:string,face:unknown,frontOnly:boolean):boolean{
 return pinnedBackProperty(request,componentId,propertyId)?face==='back':!frontOnly||face==='front';
}
