import declarations from '../gamepacks/policies/photo-board-corners.json';
import type {ObservationRequest} from './lightweightRecognition';
import type {BoardQuestion,RegistrationTemplate} from './userBoardTypes';

interface RequestTemplate {
 template:RegistrationTemplate;
 frameId:string;
 frameSHA:string;
 areaIds:string[];
 componentIds:string[];
 cells:BoardQuestion['cells'];
}

/** Physical grid boundaries are a declaration. A whole-table schematic is never a photo calibration. */
export function templatesForRequest(request:ObservationRequest):RequestTemplate[] {
 const output:RequestTemplate[]=[];
 for(const frame of request.spatial?.frames ?? []) {
  for(const declaration of declarations) {
   if(declaration.frameSHA!==frame.sourceSHA || declaration.frameId!==frame.id) continue;
   const areas=frame.areas.filter(area=>declaration.areaIds.includes(area.id));
   if(!areas.length || areas.some(area=>area.mode!=='slot' || area.addressing.kind!=='row-column')) continue;
   const componentIds=declaration.componentIds.filter(id=>request.allowedComponents.includes(id) && areas.every(area=>area.acceptedComponents.includes(id)));
   if(!componentIds.length) continue;
   const {id,label,reference,rows,columns,capacity}=declaration;
   const cells:BoardQuestion['cells']=[];
   for(let row=1;row<=rows;row++) for(let column=1;column<=columns;column++) {
    const address=String(areas[0].addressing.address).replace('{row}',String(row)).replace('{column}',String(column));
    const slots=areas.map(area=>area.addresses.find(slot=>slot.address===address));
    if(slots.every(slot=>slot!==undefined)) {
     const ids=new Set(slots.map(slot=>slot!.slotId));
     cells.push({row,column,address,slotId:ids.size===1?slots[0]!.slotId:null,capacity});
    }
   }
   if(cells.length===rows*columns) output.push({template:{id,label,reference,rows,columns},frameId:frame.id,frameSHA:frame.sourceSHA,areaIds:areas.map(area=>area.id),componentIds,cells});
  }
 }
 return output;
}
