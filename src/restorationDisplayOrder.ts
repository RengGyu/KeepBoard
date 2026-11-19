import type {BoardTemplateDisplay} from './GameBoardRecord';

/** Prefer occupied restoration surfaces to their shared containers, without changing saved order. */
export function restorationDisplayOrder(displays:readonly BoardTemplateDisplay[]):BoardTemplateDisplay[]{
  const priority=(display:BoardTemplateDisplay)=>{
    if(!display.cells.some(cell=>cell.pieces.length>0))return 2;
    return display.registered?.kind==='container'?1:0;
  };
  return [...displays].sort((left,right)=>priority(left)-priority(right));
}
