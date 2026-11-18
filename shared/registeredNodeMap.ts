import type {StateTemplate} from './stateTemplate';
import type {StateTemplateBoardType} from './stateTemplateInstances';
import type {RegisteredStructureRecipe} from './registeredStructures';

interface NodeAsset {id:string;label:string;x:number;y:number;r:number}
interface NodeMapAsset {
 areas:{id:string;bounds:[number,number,number,number]}[];
 tableModel:Record<string,{cities:NodeAsset[]}>;
}

/** A printed place can hold several different observed pieces; no expected cubes, pawns or counts are generated. */
export function registeredNodeMap(template:StateTemplate,asset:NodeMapAsset,recipe:RegisteredStructureRecipe):StateTemplateBoardType {
 const map=recipe.nodeMap,area=asset.areas.find(a=>a.id===recipe.areaId);
 const sample=template.slots.find(s=>s.areaId===area?.id);
 const nodes=map&&asset.tableModel?.[map.modelKey]?.cities;
 if(!area||!sample||!map||!nodes?.length||!map.orientation||!sample.allowedComponentIds.length)
  throw Error('공식 판의 도시 영역과 원래 구성물을 확인하세요.');
 const [x,y,width,height]=area.bounds,seen=new Set<string>(),typeId='registered-node-map';
 const slots=nodes.map(node=>{
  if(!node.id||!node.label||seen.has(node.id)||![node.x,node.y,node.r].every(Number.isFinite)||node.r<=0||
   node.x-node.r<x||node.x+node.r>x+width||node.y-node.r<y||node.y+node.r>y+height)throw Error('지도 노드의 고유 주소와 판 범위를 확인하세요.');
  seen.add(node.id);
  return {...structuredClone(sample),id:node.id,assetSlotId:null,name:node.label,playerLabel:null,boardGroup:typeId,addressKind:'fixed' as const,
   capacity:null,container:true,ordered:false,box:{x:node.x-node.r,y:node.y-node.r,width:2*node.r,height:2*node.r},
   registeredAddress:{kind:'map-node' as const,nodeId:node.id,label:node.label}};
 });
 const pointer='/tableModel/'+map.modelKey+'/cities';
 return {id:typeId,name:recipe.label,assetBounds:{x,y,width,height},slots,
  registration:{kind:'node-map',label:recipe.label,sourcePointers:[pointer]},
  addressing:{kind:'anonymous-instance',unit:'local-position',sourcePointer:pointer,
   referenceCues:[map.orientation,'Match directly observed physical members to the printed city. List distinct items in the same city together. A city colour, adjacency or legal inventory is never proof of a member, its colour or a player.']}}
}
