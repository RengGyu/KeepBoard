import type {RegisteredBoardStructure, RegisteredStructureRecipe} from './registeredStructures';
import type {StateTemplate, StateTemplateSlot} from './stateTemplate';
import type {StateTemplateBoardType} from './stateTemplateInstances';

interface GridAssetArea {
 id:string;
 bounds:[number,number,number,number];
 slots:{id:string;x:number;y:number}[];
}

/** Use the pinned slot geometry to find row/column; never use array order or a photo bbox. */
export function registeredFixedGrid(template:StateTemplate,areas:GridAssetArea[],recipe:RegisteredStructureRecipe):StateTemplateBoardType {
 const areaIndex=areas.findIndex(area=>area.id===recipe.areaId);
 const area=areas[areaIndex],grid=recipe.grid;
 if(!area||!grid||!Number.isSafeInteger(grid.rows)||!Number.isSafeInteger(grid.columns)||grid.rows<1||grid.columns<1||!grid.orientation) throw Error('등록 격자 크기와 방향을 확인하세요.');
 const xs=[...new Set(area.slots.map(slot=>slot.x))].sort((a,b)=>a-b);
 const ys=[...new Set(area.slots.map(slot=>slot.y))].sort((a,b)=>a-b);
 if(xs.length!==grid.columns||ys.length!==grid.rows||area.slots.length!==xs.length*ys.length||[...xs,...ys].some(v=>!Number.isFinite(v))) throw Error('등록 격자의 자산 행·열 수가 다릅니다.');
 const originals=new Map(template.slots.filter(slot=>slot.areaId===area.id).map(slot=>[slot.assetSlotId,slot]));
 const typeId='registered-fixed-grid',seen=new Set<string>();
 const slots:StateTemplateSlot[]=area.slots.map(assetSlot=>{
  const original=originals.get(assetSlot.id);
  const row=ys.indexOf(assetSlot.y)+1,column=xs.indexOf(assetSlot.x)+1,id=`r${row}c${column}`;
  if(!original||seen.has(id)) throw Error('등록 격자 칸의 원본 또는 고유 주소를 확인하세요.');
  seen.add(id);
  // A printed pattern is not a photographed tile or a die value.
  const {fixedValues, ...slot}=structuredClone(original);
  return {...slot,id,name:`${row}행 ${column}열`,playerLabel:null,boardGroup:typeId,addressKind:'anonymous',registeredAddress:{kind:'grid-cell',row,column}};
 });
 const [x,y,width,height]=area.bounds;
 const pointer=`/areas/${areaIndex}/slots`;
 const registration:RegisteredBoardStructure={kind:'fixed-grid',label:recipe.label,sourcePointers:[pointer],grid:{rows:grid.rows,columns:grid.columns}};
 return {id:typeId,name:recipe.label,registration,slots,assetBounds:{x,y,width,height},
  addressing:{kind:'anonymous-instance',unit:'square-cell',sourcePointer:pointer,referenceCues:[grid.orientation,'Rows and columns start at 1. Link visible physical items to their cells. Printed spaces alone are not items. Record each separate visible grid as its own instance.']}};
}
