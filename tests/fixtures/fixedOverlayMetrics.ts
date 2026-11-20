export const fixedOverlayMetricsBrowserTest = String.raw`async function(measureSource) {
 const frame=document.createElement('iframe');frame.style.cssText='position:fixed;left:0;top:0;width:400px;height:600px;border:0;z-index:2147483647';
 const piece=(id,top,extra='',height=40,textTop=0)=>'<div data-assertion-id="a" data-drawing-piece="'+id+'" style="position:absolute;left:200px;top:'+top+'px;'+extra+'"><div class="piece-face-values" style="position:relative;width:80px;height:'+height+'px;background:#ddd"><span data-compact-property="name" style="position:absolute;top:'+textTop+'px">'+id+'</span></div></div>';
 frame.srcdoc='<!doctype html><style>html,body{margin:0}body{font:16px/20px Arial;height:1500px}</style>'+
  piece('visible',200)+piece('covered',540)+piece('partial',480,'',60,40)+piece('above',60,'z-index:200')+piece('transparent',150)+piece('own',360,'position:fixed;z-index:500')+piece('second-covered',1140)+piece('second-visible',900)+
  '<div id="footer" style="position:fixed;left:0;right:0;bottom:0;height:100px;background:rgba(255,255,255,.9);z-index:100;pointer-events:none"></div>'+
  '<div id="behind" style="position:fixed;left:0;right:0;top:50px;height:60px;background:#fff;z-index:10"></div>'+
  '<div id="transparent-wrapper" style="position:fixed;left:0;right:0;top:100px;height:120px;z-index:300"><div style="width:40px;height:20px;background:#f00"></div></div>'+
  '<div style="position:fixed;left:0;top:200px;width:400px;height:40px;background:red;opacity:0;z-index:999"></div>'+
  '<div style="position:fixed;left:0;top:200px;z-index:-2"><div style="position:relative;z-index:999;width:400px;height:40px;background:red"></div></div>';
 const loaded=new Promise(r=>frame.onload=r);document.body.append(frame);
 try{await loaded;const run=frame.contentWindow.eval('('+measureSource+')'),metadata={},facts=[];
  for(const id of ['visible','covered','partial','above','transparent','own','second-covered','second-visible']){metadata[JSON.stringify(['a',id])]={properties:[{propertyId:'name',role:'title',text:id}]};facts.push({id,candidates:[{assertionId:'a',pieceId:id,propertyId:'name'}]});}
  const before=frame.contentDocument.body.innerHTML,result=await run({fetchSession:false,presentationMetadata:metadata,coreFacts:facts}),checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);},fact=id=>result.coreInformationExposure.facts.find(f=>f.id===id),face=id=>result.physicalFaceBlankArea.faces.find(f=>f.pieceId===id);
  check(result.version==='compact-ui-metrics/1.13','fixed overlay correction has its own version');
  check(fact('visible').exposed&&!fact('covered').exposed,'pointer-events:none semi-transparent footer removes covered source-qualified text');
  check(!fact('partial').exposed&&face('partial').firstViewport.faceAreaPx===1600,'partial footer coverage removes only its overlapping face rectangle');
  check(face('covered').firstViewport.faceAreaPx===0&&face('covered').firstViewport.informationAreaPx===0,'hidden face and information are both removed from first-viewport blank area');
  check(fact('above').exposed,'higher stacking-context target survives an overlay behind it');
  check(fact('transparent').exposed,'unpainted fixed positioning wrapper does not obscure its entire bounds');
  check(fact('own').exposed,'fixed physical representation never occludes itself');
  check(!fact('second-covered').exposed&&fact('second-visible').exposed,'fixed footer repeats at the second document screen without scrolling');
  check(result.coreInformationExposure.denominator===8&&result.coreInformationExposure.numerator===5,'original frozen denominator is retained under exclusion');
  check(result.firstScreenContentRatio.paintedHeightPx===180,'physical vertical union excludes footer paint, not the entire viewport band of a transparent wrapper');
  check(result.fixedOverlayOcclusion.regions.some(r=>r.root.id==='footer'),'raw overlay region evidence is retained');
  check(!result.fixedOverlayOcclusion.regions.some(r=>r.owner.id==='transparent-wrapper'),'transparent wrapper itself has no paint region');
  check(face('covered').faceAreaPx===3200,'all-page layout blank-area basis stays separate from viewport occlusion');
  check(before===frame.contentDocument.body.innerHTML&&frame.contentWindow.scrollY===0,'measurement changes neither DOM, styles nor scroll');
  return{checks,coreInformationExposure:result.coreInformationExposure,firstScreenContentRatio:result.firstScreenContentRatio,fixedOverlayOcclusion:result.fixedOverlayOcclusion};
 }finally{frame.remove();}
}`;
