import {mountWithHooks} from './current-board-record';

/** Execute the real pile chip state/events; other component boundaries stay untouched. */
export function templateSurfaceNodes(tree:any,expanded=false):any[]{
 if(!tree||typeof tree!=='object')return [];
 if(Array.isArray(tree))return tree.flatMap(n=>templateSurfaceNodes(n,expanded));
 if(tree.type?.name==='TemplatePileChip'){
  const ui=mountWithHooks(tree.type,tree.props);
  try{let body=ui.render();if(expanded){templateSurfaceNodes(body).find(n=>n.props?.className==='gb-pile-chip')!.props.onClick();body=ui.render();}return templateSurfaceNodes(body);}finally{ui.dispose();}
 }
 return [tree,...templateSurfaceNodes(tree.props?.children,expanded)];
}
