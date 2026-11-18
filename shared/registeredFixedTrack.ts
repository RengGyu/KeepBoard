import type {RegisteredStructureRecipe} from './registeredStructures';
import type {StateTemplate} from './stateTemplate';
import type {StateTemplateBoardType} from './stateTemplateInstances';

type Rectangle = [number, number, number, number];
interface TrackVariant {
 viewBox: Rectangle;
 boardBounds: Rectangle;
 order: string;
 stages: {id:string;index:number;capacity:number;builtCardBox:Rectangle}[];
}
function rectangle(values:Rectangle) {
 if(!Array.isArray(values)||values.length!==4||!values.every(Number.isFinite)||values[2]<=0||values[3]<=0)
  throw Error('단계 트랙의 자산 좌표를 확인하세요.');
 const [x,y,width,height]=values;
 return {x,y,width,height};
}

/** Each variant represents one complete, visible printed track; its slots hold observed attachments only. */
export function registeredFixedTracks(template:StateTemplate,variants:Record<string,TrackVariant>,recipe:RegisteredStructureRecipe):StateTemplateBoardType[] {
 const sample=template.slots.find(slot=>slot.areaId===recipe.areaId);
 const component=recipe.componentId,track=recipe.track;
 if(!sample||!component||!sample.allowedComponentIds.includes(component)||!track||!variants||!Object.keys(variants).length)
  throw Error('단계 트랙의 원본 영역과 실물을 확인하세요.');
 return Object.entries(variants).map(([key,variant])=>{
  const count=Number(key),typeId='registered-track-'+key;
  if(!Number.isSafeInteger(count)||count<1||String(count)!==key||variant.stages.length!==count||variant.order!=='left-to-right')
   throw Error('인쇄된 단계 수와 방향이 자산과 다릅니다.');
  const extent=rectangle(variant.viewBox),outline=rectangle(variant.boardBounds);
  let lastRight=extent.x;
  const slots=variant.stages.map((stage,index)=>{
   const box=rectangle(stage.builtCardBox);
   if(stage.index!==index+1||stage.capacity!==1||stage.id!=='stage-'+stage.index||box.x<lastRight||box.y<extent.y||
    box.x+box.width>extent.x+extent.width||box.y+box.height>extent.y+extent.height)
    throw Error('단계 위치와 수용 수를 확인하세요.');
   lastRight=box.x+box.width;
   return {...structuredClone(sample),id:stage.id,assetSlotId:null,name:stage.index+'단계',playerLabel:null,boardGroup:typeId,
    addressKind:'anonymous' as const,allowedComponentIds:[component],allowedPropertyIds:{[component]:sample.allowedPropertyIds?.[component]??[]},
    box,capacity:1,container:false,ordered:true,order:index,registeredAddress:{kind:'track-stage' as const,stageIndex:stage.index,stageCount:count}};
  });
  const label=recipe.label+' · '+count+'단계',pointer='/tableModel/'+track.modelKey+'/templates/'+key;
  return {id:typeId,name:label,assetBounds:extent,slots,registration:{kind:'fixed-track',label,outline,sourcePointers:[pointer]},
   addressing:{kind:'anonymous-instance',unit:'ordered-position',sourcePointer:pointer,referenceCues:[track.orientation,
    'Choose the variant by the visible number of printed stages. Bind only directly observed physical attachments to a stage. The printed stage or expected construction order alone does not establish occupancy.']}};
 });
}
