import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeSpatialSlotRecord} from '../../../shared/spatialSlotRecord';
import {spatialSlotDeclarations} from '../../../server/spatialSlotDeclarations';
import {compileObservationTask} from '../../../shared/lightweightRecognition';
import {publicSceneTarget} from '../../../shared/restoration';
import {attachSpatialReading} from '../../../server/spatialReading';
import {spatialFixture,assemble,board,placement,spatial,item,image} from './builders';
import type {GenericRecord} from '../../../shared/genericRecord';
import type {Evidence} from '../../../shared/types';

export function overlapFixture(){
 const f=spatialFixture('space-base','sectors'),target=publicSceneTarget(f.pack)!;
 assert.equal(target.mode,'public-scene');
 if(target.mode!=='public-scene')throw Error('public target required');
 f.request=attachSpatialReading(compileObservationTask({pack:f.pack,definition:f.definition,areaId:target.areaIds[0],readingTarget:target,taskId:f.request.taskId,scope:{...f.request.scope,partition:'common_public'},images:f.request.images}),f.pack,f.definition);
 const frame=f.request.spatial!.frames[0],areas=frame.areas.filter(a=>a.id.startsWith('sector-')).slice(0,5),credit=frame.areas.find(a=>a.id==='track-credits')!;
 const items=areas.map((_,i)=>({...item('ships',[{id:'printedName',valueJson:JSON.stringify('Synthetic station '+i),unknownReason:null}]),quantity:1,sourceAreaId:'sectors',box_1000:[40+i*100,400,120+i*100,650]}));
 const rows=areas.map((a,i)=>placement(a.id,a.addresses[0].address,{observationRef:'item-'+(i+1),boardRotationDegrees:0}));
 items.push({...item('markers'),quantity:1,sourceAreaId:'tracks',box_1000:[500,800,520,820]});
 rows.push(placement(credit.id,credit.addresses[4].address,{observationRef:'item-6'}));
 for(const index of[0,2,3]){items.push({...item('ships',[{id:'visibleAbility',valueJson:JSON.stringify('1'),unknownReason:null}]),quantity:1,sourceAreaId:'sectors',box_1000:[45+index*100,330,120+index*100,380]});rows.push(placement(areas[index].id,areas[index].addresses[0].address,{observationRef:'item-'+items.length,boardRotationDegrees:180,coverageComplete:false}));}
 const b=board(f.request);b.templateAreaIds=[...areas.map(a=>a.id),credit.id];
 const out=assemble(f,{items,spatial:spatial([b],rows)}),a=out.assembled.assertions.find(a=>a.field==='__photo.public')!;
 assert(a);const original=a.value as unknown as GenericRecord,record=normalizeSpatialSlotRecord(original,spatialSlotDeclarations(f.request));
 a.value=record as any;
 const assets=JSON.parse(readFileSync('public/game-art/real-boards/space-base/board.json','utf8'));
 const real={...assets,assetSHA:frame.sourceSHA};
 const evidence:Evidence={id:image.evidenceId,url:'/uploads/synthetic.jpg',kind:'photo',scope:'public',capturedAt:'synthetic',captureEpoch:f.request.scope.captureEpoch,label:'Synthetic source',width:1000,height:800};
 return {...f,frame,areas,record,assertion:a,real,evidence};
}
