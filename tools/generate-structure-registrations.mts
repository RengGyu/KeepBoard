import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {catalogPacks} from '../gamepacks/catalog';
import {photoDefinition} from '../server/photoDefinitions';
import {selectRegisteredStructureTemplate} from '../server/registeredStructures';
import {compileObservationTask} from '../shared/lightweightRecognition';
import {publicSceneTarget} from '../shared/restoration';
import {sceneCanonical} from '../shared/restorationIdentity';
const source=JSON.parse(await readFile('gamepacks/structure-registrations/source.json','utf8'));
if(source.version!=='registered-structures-source-v1')throw Error('구조 등록 source 버전을 확인하세요.');
const templates=[];
for(const row of source.entries){
 const pack=catalogPacks.find(p=>p.id===row.packId)!;if(!pack)throw Error('구조 등록 팩을 확인하세요.');
 const bytes=await readFile(row.assetPath);if(createHash('sha256').update(bytes).digest('hex')!==row.assetSHA||createHash('sha256').update(sceneCanonical(JSON.parse(bytes.toString()))).digest('hex')!==row.assetContentSHA)throw Error('구조 등록 자산의 exact pin을 확인하세요.');
 const definition=photoDefinition(pack),target=publicSceneTarget(pack)!;if(target.mode!=='public-scene')throw Error('공개 장면 선언을 확인하세요.');
 const request=compileObservationTask({pack,definition,areaId:target.areaIds[0],readingTarget:target,taskId:'registered-structure-reproduction',scope:{partition:'common_public',ownerId:null,captureEpoch:'synthetic'},images:[{evidenceId:'synthetic',inputId:'synthetic',sha256:'a'.repeat(64),width:100,height:100,transformId:null}]});
 templates.push(await selectRegisteredStructureTemplate(pack,request,definition));
}
const output=JSON.stringify(templates,null,2)+'\n';
if(process.argv[2]){const target=path.resolve(process.argv[2]),relative=path.relative(process.cwd(),target);if(!relative.startsWith('..'+path.sep))throw Error('큰 예상 출력은 저장소 밖 private 경로에만 보존하세요.');await writeFile(target,output);}
console.log(JSON.stringify({entries:templates.length,boardTypes:templates.reduce((n,t)=>n+(t.template.boardTypes?.length??0),0),slots:templates.reduce((n,t)=>n+(t.template.boardTypes??[]).reduce((n,b)=>n+b.slots.length,0),0),outputSHA:createHash('sha256').update(output).digest('hex'),templateSHAs:templates.map(t=>[t.template.packId,t.template.templateSHA])}));
