import source from '../gamepacks/structure-registrations/source.json';
import {createHash} from 'node:crypto';
import {sceneCanonical} from '../shared/restorationIdentity';
import {buildRegisteredStructureTypes,registeredStructureDataSHA,registeredStructureTemplate,type RegisteredStructureData,type RegisteredStructureRecipe} from '../shared/registeredStructures';
import {selectStateTemplate} from '../shared/stateTemplate';
import type {StateTemplate} from '../shared/stateTemplate';
import type {GamePack} from '../shared/types';
import type {ObservationRequest,PhotoDefinition} from '../shared/lightweightRecognition';

const templates=new Map<string,StateTemplate>();
export async function selectRegisteredStructureTemplate(pack:GamePack,request:ObservationRequest,definition:PhotoDefinition){
 const current=pack.restorationProfile?.stateTemplate,row=source.entries.find(row=>row.packId===pack.id&&row.packVersion===pack.version&&row.sourceSHA===request.sourceSHA&&row.editionId===request.editionId);
 if(!current||!row||row.assetSHA!==current.asset.sha256||row.baseTemplateSHA!==current.templateSHA)throw Error('이 판본에는 등록 구조 판독 선언이 없습니다.');
 const key=createHash('sha256').update(sceneCanonical([current.templateSHA,row])).digest('hex');let registered=templates.get(key);
 if(!registered){
  const asset=(await import('./registeredStructureAssets')).registeredStructureAsset(row.assetPath);
  if(createHash('sha256').update(sceneCanonical(asset)).digest('hex')!==row.assetContentSHA)throw Error('등록 구조 자산의 내용 pin을 확인하세요.');
  const data:RegisteredStructureData={version:'registered-structures-v1',packId:row.packId,packVersion:row.packVersion,sourceSHA:row.sourceSHA,editionId:row.editionId,assetSHA:row.assetSHA,baseTemplateSHA:row.baseTemplateSHA,declarationSHA:'',evidence:row.evidence,boardTypes:buildRegisteredStructureTypes(current,asset,row.recipe as RegisteredStructureRecipe)};
  data.declarationSHA=registeredStructureDataSHA(data);registered=registeredStructureTemplate(current,data);templates.set(key,registered);
 }
 const template=selectStateTemplate(pack,request,definition,{template:registered});
 if(!template?.template.boardTypes?.length)throw Error('선택한 촬영 영역에는 등록 구조가 없습니다.');
 return template;
}
