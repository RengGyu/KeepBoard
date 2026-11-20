import assert from 'node:assert/strict';
import test from 'node:test';
import {fixedOverlayMetricsBrowserTest} from './fixtures/fixedOverlayMetrics';

// JavaScript source deliberately avoids TS transpiler helpers. The supervisor
// can run this unchanged in a scratch Chrome page with measureCompactUI source.
export const compactMetricsBrowserTest = String.raw`async function (measureSource) {
  const kindCases = [
    {field:'kind',value:'Action'}, {field:'TYPE',value:'Resource'},
    {field:'cardType',value:' establishment '}, {field:'component_type',value:'Production'},
    {field:'category',value:'Special'}
  ];
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:600px;border:0;z-index:2147483647';
  frame.srcdoc = '<!doctype html><meta charset="utf-8"><style>' +
    'html,body{margin:0}body{font:16px/20px Arial}strong{font-weight:400}' +
    '[data-compact-name],.gb-template-pile-heading>strong{display:block;width:80px;line-height:20px;overflow-wrap:anywhere}' +
    '.nowrap{white-space:nowrap;overflow:hidden!important;width:40px!important}' +
    '.boundary{word-break:keep-all;overflow-wrap:normal!important;width:50px!important}' +
    '.restoration-scene-pan{position:fixed;right:0;bottom:0;width:200px;height:100px;overflow:hidden}' +
    '.gb-workbench{width:100px;height:100px}' +
    '</style><strong data-compact-name>ABCDEFGHIJKLMNOPQRSTUVWXYZ</strong>' +
    '<strong data-compact-name><span>Al</span><span>pha</span></strong>' +
    '<strong data-compact-name><span>ABCDEFGHIJ</span><span>KLMNOPQRST</span></strong>' +
    '<strong data-compact-name class="nowrap">CLIPPEDUNBROKEN</strong>' +
    '<strong data-compact-name class="boundary">alpha beta</strong>' +
    '<div class="is-card" data-drawing-piece="piece" data-assertion-id="assertion"><strong data-compact-name>Property Card</strong></div>' +
    '<div class="gb-template-pile-heading"><strong>Pile label</strong></div>' +
    '<details><summary>판독 근거</summary><p>확인 필요 hidden</p><button>고치기</button></details>' +
    '<p>역할 미확정</p><p>확인 <em>필요</em></p><p hidden>근거 hidden</p>' +
    '<button>수정</button><button disabled>확인</button>' +
    '<aside data-photo-reading-notice><span>사진 판독 안내</span><button>다시 찍기</button><button>닫기</button></aside>' +
    '<span class="piece-face-values is-compact-face"><strong data-compact-name>이름 미확인</strong></span>' +
    '<span class="piece-face-values is-compact-face"><strong data-compact-value="primary">104</strong></span>' +
    '<div class="restoration-scene-pan"><div class="gb-workbench"></div></div>' +
    kindCases.map((item,index) => '<div class="is-card" data-drawing-piece="kind-' + index + '" data-assertion-id="assertion"><strong data-compact-name>' + item.value.trim().toUpperCase() + '</strong></div>').join('') +
    '<div class="is-card" data-drawing-piece="piece" data-assertion-id="assertion"><strong data-compact-name>property</strong><strong data-compact-name>card</strong></div>' +
    '<div class="is-card" data-drawing-piece="excluded" data-assertion-id="assertion"><strong data-compact-name>Archived</strong><strong data-compact-name>PrintedOnly</strong><strong data-compact-name>Wrapped</strong></div>' +
    '<span class="piece-face-values is-compact-face" style="display:inline-block;width:80px;min-height:20px"><span data-compact-identity="cardType">establishment</span></span>' +
    '<span class="piece-face-values is-compact-face" style="display:inline-block;width:80px;min-height:20px"><span data-compact-identity="cardType">  </span></span>' +
    '<span class="piece-face-values is-compact-face" style="display:inline-block;width:80px;min-height:20px"><span hidden data-compact-identity="cardType">hidden information</span></span>' +
    '<div data-drawing-piece="piece" data-assertion-id="assertion"><span data-compact-identity="category">same</span><span data-compact-identity="category">same</span><span hidden data-compact-identity="category">same</span><span data-compact-identity="other">same</span>' +
    '<span class="compact-unknowns" data-compact-unknown-properties="[&quot;activationNumber&quot;,&quot;other&quot;]">미확인 2</span><span hidden class="compact-unknowns" data-compact-unknown-properties="[&quot;activationNumber&quot;]">hidden</span></div>' +
    '<span class="piece-face-values is-compact-face"><strong data-compact-preserved-name="printedName">retained literal</strong></span>' +
    '<div data-drawing-piece="legacy" data-assertion-id="assertion"><span class="compact-unknowns">미확인 1</span></div>';
  const loaded = new Promise(resolve => frame.onload = resolve);
  document.body.append(frame);
  try {
    await loaded;
    const run = frame.contentWindow.eval('(' + measureSource + ')');
    const before = frame.contentDocument.body.innerHTML;
    const result = await run({fetchSession:false, displayDeclarations:{
      '["assertion","piece"]':{nonApplicablePropertyIds:['activationNumber']},
      '["assertion","legacy"]':{nonApplicablePropertyIds:['activationNumber'],baselineUnknownBadgePropertyIds:['activationNumber']}
    },sessionView:{
      pack:{runtime:{components:[{id:'property',kind:'card',name:'Property Card'}]}},
      session:{assertions:[{id:'assertion',value:{pieces:[{id:'piece',componentId:'property'},{id:'legacy',componentId:'property'},
        ...kindCases.map((item,index) => ({id:'kind-' + index,componentId:'property',readout:{values:{[item.field]:item.value}}})),
        {id:'excluded',componentId:'property',readout:{values:{cardType:null,printedName:'PrintedOnly',prototypeType:'PrintedOnly',type:{value:'Wrapped'},category:false},previousValues:{cardType:'Archived'}}}
      ]}}]}
    }});
    const checks = [];
    function check(condition, name) { if (!condition) throw new Error(name); checks.push(name); }
    function name(text) { return result.names.find(item => item.text === text); }
    check(name('ABCDEFGHIJKLMNOPQRSTUVWXYZ').wordSplit === 1, 'one broken non-whitespace word counts once');
    check(name('Alpha').words[0].rects.length >= 2 && name('Alpha').wordSplit === 0, 'same-line inline fragments are not word splits');
    check(name('ABCDEFGHIJKLMNOPQRST').wordSplit === 1, 'word ranges cross descendant text-node boundaries');
    check(name('CLIPPEDUNBROKEN').wordSplit === 0 && name('CLIPPEDUNBROKEN').words[0].clipped, 'clipping is separate from word splitting');
    check(name('alpha beta').wordSplit === 0 && name('alpha beta').words.length === 2, 'whitespace is the only word boundary');
    check(name('Property Card').kindAsCardTitle && result.counts.kindAsCardTitle === 8, 'qualified DOM pieces bind to component declarations and literal kind values');
    check(!!name('Pile label'), 'legacy pile-heading names are included');
    check(result.counts.questionLikeVisibleTotal === 3 && result.counts.questionLikeStatuses === 2 && result.counts.closedDisclosureLabels === 1, 'all visible statuses include closed disclosure labels, with a separate subset');
    check(result.counts.conventionalActions === 1, 'hidden and disabled actions are excluded');
    check(result.counts.exceptionNotices === 1 && result.counts.exceptionButtons === 2, 'photo notices and their two controls are preserved');
    check(result.counts.emptyFaces === 3, 'unknown and empty or hidden-chip faces are distinct from known numeric and identity-chip faces');
    check(result.board.areaPx === 20000 && Math.abs(result.board.viewportAreaRatio - 0.083) < 0.001, 'board viewport union does not double-count nested containers');
    check(before === frame.contentDocument.body.innerHTML, 'measurement does not mutate the DOM');
    check(kindCases.every(item => name(item.value.trim().toUpperCase()).kindAsCardTitle), 'all five generic kind field IDs match current literals');
    check(name('property').declaredTitleMatches.includes('id') && name('card').declaredTitleMatches.includes('kind'), 'declared component id and kind both count');
    check(name('ESTABLISHMENT').kindValueTitleMatches.some(item => item.source === 'readout.values' && item.fieldId === 'cardType' && item.value === ' establishment '), 'literal matches retain exact source fields and values while comparing normalized text');
    check(['Archived','PrintedOnly','Wrapped'].every(text => !name(text).kindAsCardTitle && name(text).kindValueCandidates.length === 0), 'null, nonstring, unrelated field IDs and historical values are excluded');
    check(result.faces.some(face => !face.empty && face.identityChips.some(chip => chip.fieldId === 'cardType' && chip.text === 'establishment')), 'visible identity chips are recorded as known face information');
    check(result.counts.chipRepetitions === 1, 'only second and later same-component field/literal chips repeat; hidden and different fields excluded');
    check(result.counts.nonApplicableUnknown === 2, 'only visible exact nonapplicable field IDs count');
    check(result.nonApplicableUnknowns.some(item => item.source === 'displayed-dom-property-ids'), 'updated DOM field provenance is explicit');
    check(result.nonApplicableUnknowns.some(item => item.source === 'frozen-baseline-projection'), 'legacy baseline projection provenance is explicit');
    check(result.nonApplicableUnknowns.every(item => item.fieldId === 'activationNumber'), 'applicable unknown fields never count as nonapplicable');
    check(result.faces.some(face => !face.empty && face.preservedNames.includes('retained literal')), 'retained known names count as visible face information');
    frame.contentDocument.body.insertAdjacentHTML('beforeend',
      '<span class="piece-face-values is-compact-face" data-part-fixture="mixed"><span data-compact-part="first"><strong data-compact-name class="is-unconfirmed">첫 절반 지형 미확인</strong></span><span data-compact-part="second"><strong data-compact-name>wheat field</strong></span></span>' +
      '<span class="piece-face-values is-compact-face" data-part-fixture="unknown"><span data-compact-part="first"><strong data-compact-name class="is-unconfirmed">첫 절반 지형 미확인</strong></span><span data-compact-part="second"><strong data-compact-name class="is-unconfirmed">둘째 절반 지형 미확인</strong></span></span>');
    const partResult = await run({fetchSession:false});
    check(partResult.faces.some(face => !face.empty && face.knownPartNames.length === 1 && face.knownPartNames[0] === 'wheat field'), 'unknown first declared part and known second part form a nonempty face');
    check(partResult.faces.some(face => face.text.includes('둘째 절반 지형 미확인') && face.empty && face.knownPartNames.length === 0), 'all unknown declared part names leave the face empty');
    return {checks, counts:result.counts, board:result.board, version:result.version};
  } finally { frame.remove(); }
}`;

// Independent fixed-geometry fixture for the stricter v1.6 usefulness contract.
// This is exported for the supervisor's existing real Chrome runner as well.
export const compactUsefulnessBrowserTest = String.raw`async function (measureSource) {
  const frame = document.createElement('iframe');
  frame.style.cssText='position:fixed;left:0;top:0;width:400px;height:600px;border:0;z-index:2147483647';
  const piece=(id,content,css='')=>'<div data-assertion-id="a" data-drawing-piece="'+id+'" style="position:absolute;left:10px;'+css+'">'+content+'</div>';
  frame.srcdoc='<!doctype html><meta charset="utf-8"><style>html,body{margin:0}body{font:16px/20px Arial;height:1500px}'+
    '.piece-face-values{display:block;width:100px;height:100px;background:white;border:0;box-sizing:border-box}'+
    '.is-compact-face{background:linear-gradient(90deg,var(--piece-color) 0 4px,#fff 4px)}'+
    '.clip{width:12px;overflow:hidden;white-space:nowrap}.clamp{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden;width:55px;max-height:20px}'+
    '</style><div class="gb-workbench" style="position:absolute;inset:0;width:400px;height:600px"></div>'+
    piece('equal','<span data-compact-value="primary">7</span><span data-compact-value="auxiliary" hidden>7</span>','top:10px')+
    piece('label','<span data-compact-value="primary" aria-label="42" title="42">?</span>','top:35px')+
    piece('paint','<span data-compact-property="score" data-compact-value="primary">42</span>','top:60px')+
    piece('preserved','<span data-compact-preserved-name="printedName">Preserved literal</span>','top:550px')+
    piece('clip','<span class="clip" style="display:block" data-compact-value="primary">123456789</span>','top:85px')+
    piece('horizontal','<span data-compact-value="primary">88</span>','top:110px;left:450px')+
    piece('second','<span data-compact-value="primary">99</span>','top:900px')+
    piece('third','<span data-compact-value="primary">101</span>','top:1250px')+
    piece('color','<span class="piece-face-values is-compact-face" style="--piece-color:#ff0000"></span>','top:200px')+
    piece('overlap','<span class="piece-face-values"></span>','top:250px')+
    piece('separate','<span class="piece-face-values"><svg class="real-piece" width="50" height="50"><rect width="50" height="50"/></svg></span>','top:400px')+
    piece('clamp','<span class="clamp" data-compact-value="primary">alpha beta gamma</span>','top:135px')+
    piece('part','<span data-compact-property="crowns" data-compact-value="primary">2</span><span data-compact-property="score" data-compact-value="primary">2</span>','top:160px')+
    '<div style="position:absolute;top:1000px;left:200px;height:30px;width:100px;overflow:auto">'+piece('nested','<span data-compact-value="primary">77</span>','top:50px')+'</div>'+
    '<div style="position:absolute;left:150px;top:200px;width:30px;height:40px;overflow:hidden">'+piece('clipped-surface','<span class="piece-face-values"></span>','top:0;left:0')+'</div>'+
    '<details>'+piece('hidden','<span data-compact-value="primary">123</span>','top:0')+'</details>';
  const loaded=new Promise(resolve=>frame.onload=resolve); document.body.append(frame);
  try {
    await loaded;
    const run=frame.contentWindow.eval('('+measureSource+')');
    const metadata={},facts=[];
    const add=(pieceId,propertyId,role,text,color)=>{
      const key=JSON.stringify(['a',pieceId]);
      (metadata[key]??={properties:[]}).properties.push({propertyId,role,text,color});
      facts.push({id:pieceId+':'+propertyId,candidates:[{assertionId:'a',pieceId,propertyId}]});
    };
    add('equal','wrong','auxiliary','7'); add('equal','right','primary','7');
    add('label','score','primary','42'); add('paint','score','primary','42');
    add('preserved','printedName','preservedName','Preserved literal');
    add('clip','score','primary','123456789'); add('horizontal','score','primary','88');
    add('second','score','primary','99'); add('third','score','primary','101');
    add('color','color','color','red','#ff0000'); add('clamp','name','primary','alpha beta gamma');
    add('part','crowns','primary','2'); add('nested','score','primary','77');add('hidden','score','primary','123');
    facts.push({id:'same-number-wrong-property',candidates:[{assertionId:'a',pieceId:'part',propertyId:'unpainted'}]});
    metadata['["a","part"]'].properties.push({propertyId:'unpainted',role:'auxiliary',text:'2'});
    facts.push({id:'alternatives',candidates:[{assertionId:'a',pieceId:'third',propertyId:'score'},{assertionId:'a',pieceId:'paint',propertyId:'score'}]});
    const before=frame.contentDocument.body.innerHTML;
    const result=await run({fetchSession:false,coreFacts:facts,presentationMetadata:metadata});
    const checks=[];function check(ok,label){if(!ok)throw new Error(label);checks.push(label);}
    const fact=id=>result.coreInformationExposure.facts.find(item=>item.id===id);
    check(result.version==='compact-ui-metrics/1.13','usefulness measurement has version 1.13');
    check(result.registeredBoardDisplay.version==='registered-board-display/1'&&result.registeredBoardDisplay.boards.length===0,'ordinary physical pieces do not create a registered board');
    check(!fact('equal:wrong').exposed&&fact('equal:right').exposed,'same numeral in another role cannot expose a property');
    check(!fact('label:score').exposed,'aria label and title do not substitute for painted text');
    check(fact('paint:score').exposed,'qualified exact DOM property literal counts');
    check(fact('preserved:printedName').exposed,'visible preservedName literal counts through its exact property selector');
    check(!fact('clip:score').exposed,'partially clipped word is not exposed');
    check(!fact('horizontal:score').exposed,'offscreen horizontal content is not exposed');
    check(fact('second:score').exposed&&!fact('third:score').exposed,'first two document screens include second screen and exclude third');
    check(fact('color:color').exposed,'known CSS four-pixel color strip counts');
    check(!fact('clamp:name').exposed,'line-clamped literal is not fully exposed');
    check(fact('part:crowns').exposed&&!fact('same-number-wrong-property').exposed,'part property IDs disambiguate equal numerals');
    check(!fact('nested:score').exposed&&result.coreInformationExposure.limitations.some(s=>s.includes('Nested vertical')),'nested scroll clipping and page-scroll limitation are explicit');
    check(!fact('hidden:score').exposed,'closed details never expose their facts');
    check(fact('alternatives').exposed,'one qualified original candidate suffices for a fact');
    check(result.coreInformationExposure.denominator===16&&result.coreInformationExposure.numerator===7,'frozen facts supply denominator and each fact counts once');
    check(result.firstScreenContentRatio.paintedHeightPx===250&&Math.abs(result.firstScreenContentRatio.ratio-250/600)<0.001,'physical surface vertical union excludes empty board space and overlap');
    check(JSON.stringify(result.firstScreenContentRatio.intervals)==='[[200,350],[400,500]]','surface intervals retain raw union evidence');
    check(result.firstScreenContentRatio.surfaces.filter(item=>item.pieceId==='separate').length===1,'nested art inside physical face is not double counted');
    check(result.firstScreenContentRatio.surfaces.find(item=>item.pieceId==='clipped-surface').paintRects[0].height===40,'ancestor clipping applies to actual physical surfaces');
    check(before===frame.contentDocument.body.innerHTML&&frame.contentWindow.scrollX===0&&frame.contentWindow.scrollY===0,'usefulness measurement does not mutate DOM or scroll');
    return {checks,coreInformationExposure:result.coreInformationExposure,firstScreenContentRatio:result.firstScreenContentRatio};
  } finally {frame.remove();}
}`;

// All-text overflow and physical-face blank area use deliberately independent
// fixtures: no compact-title selector is needed to detect a clipped badge.
export const generalPaintBrowserTest = String.raw`async function (measureSource) {
  const frame=document.createElement('iframe');
  frame.style.cssText='position:fixed;left:0;top:0;width:400px;height:600px;border:0;z-index:2147483647';
  frame.srcdoc='<!doctype html><meta charset="utf-8"><style>html,body{margin:0}body{font:16px/24px Arial;height:1500px}'+
    '.own{display:block;width:30px;height:24px;white-space:nowrap;overflow:hidden}.normalized-but-inactive{display:flow-root!important}'+
    '.piece-face-values{position:absolute;display:block;width:100px;height:100px;border:0;background:white;box-sizing:border-box}'+
    '.is-compact-face{background:linear-gradient(90deg,var(--piece-color,#eef1f4) 0 4px,#fff 4px)}'+
    '</style><span id="badge" class="own">미확인 12345</span>'+
    '<div id="ancestor" style="width:30px;overflow:hidden;white-space:nowrap"><span id="unknown">지형 미확인 123</span></div>'+
    '<span id="ellipsis" class="own" style="text-overflow:ellipsis">intentional ellipsis label</span>'+
    '<span id="onePixel" style="display:block;width:80px;height:19px;line-height:20px;overflow:hidden">X</span>'+
    '<div style="width:40px;overflow:auto;white-space:nowrap"><span id="reachable">scroll accessible long literal</span></div>'+
    '<div id="clamp" style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden;line-height:20px;height:20px;width:55px">alpha beta gamma delta</div>'+
    '<div style="width:30px;overflow:hidden;white-space:nowrap"><span id="contents" style="display:contents">clipped visible badge</span></div>'+
    '<div id="inactiveClamp" style="display:block;-webkit-line-clamp:1;overflow:hidden;line-height:20px;height:10px;width:120px">plain text line</div>'+
    '<div id="inactiveFlowRoot" style="display:flow-root;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden;line-height:20px;height:20px;width:55px">alpha beta gamma delta</div>'+
    '<div id="inactiveImportant" class="normalized-but-inactive" style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:20px;height:40px;width:55px">alpha beta gamma delta</div>'+
    '<div id="inactiveInlineDup" style="display:flow-root;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden;line-height:20px;height:20px;width:55px">alpha<span> beta gamma </span>delta</div>'+
    '<div id="inactiveBidi" dir="rtl" style="display:flow-root;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden;line-height:20px;height:20px;width:55px">אבג abc דהו def</div>'+
    '<div style="width:20px;overflow:hidden;text-overflow:ellipsis"><div id="nestedBlock" style="width:200px;white-space:nowrap">nested block literal</div></div>'+
    '<div id="twoLineClamp" style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:20px;height:40px;width:55px">alpha beta gamma delta epsilon zeta</div>'+
    '<div style="display:block;width:35px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><span id="inlineEllipsis">inline ancestor ellipsis</span></div>'+
    '<div id="mixed">direct <strong id="nested">nested</strong></div>'+
    '<span id="offscreen" style="position:absolute;top:1100px;left:700px;white-space:nowrap">ordinary offscreen page</span>'+
    '<span hidden id="hidden">hidden text</span><details><summary>details label</summary><span id="closed">closed text</span></details>'+
    '<input id="nativeInput" style="width:40px" value="Native input long overflow literal 123456789"><textarea id="nativeArea" style="width:50px;height:20px">stale old value</textarea>'+
    '<input id="nativePlaceholder" placeholder="Visible placeholder"><select id="nativeSelect"><option>unselected old</option><option selected>selected current</option></select><input id="nativeHidden" type="hidden" value="not visible">'+
    '<div data-drawing-piece="blank" data-assertion-id="a"><span id="blank" class="piece-face-values" style="top:300px;left:0"></span></div>'+
    '<div data-drawing-piece="color" data-assertion-id="a"><span id="color" class="piece-face-values is-compact-face" style="top:300px;left:110px;--piece-color:#ff0000"></span></div>'+
    '<div data-drawing-piece="category" data-assertion-id="a"><span id="category" class="piece-face-values" style="top:410px;left:0"><span data-compact-category-color="#00aa00" data-compact-property="terrain" data-compact-category-value="wheat field" style="display:block;width:50px;height:50px;background:#00aa00"></span></span></div>'+
    '<div data-drawing-piece="background" data-assertion-id="a"><span id="background" class="piece-face-values" style="top:410px;left:110px"><span style="display:block;width:100px;height:100px;background:#00aa00"></span></span></div>'+
    '<div data-drawing-piece="unknownFace" data-assertion-id="a"><span id="unknownFace" class="piece-face-values" style="top:520px;left:0">미확인</span></div>'+
    '<div data-drawing-piece="icon" data-assertion-id="a"><span id="icon" class="piece-face-values" style="top:520px;left:110px"><svg width="20" height="20"><rect x="5" y="5" width="10" height="10"/></svg></span></div>'+
    '<div data-drawing-piece="offscreenFace" data-assertion-id="a"><span id="offscreenFace" class="piece-face-values" style="top:1000px;left:0"></span></div>'+
    '<div data-drawing-piece="wrong" data-assertion-id="a"><span id="wrong" class="piece-face-values" style="top:630px;left:110px"><span data-compact-category-color="#00aa00" data-compact-property="other" data-compact-category-value="wheat field" style="display:block;width:50px;height:50px;background:#00aa00"></span></span></div>';
  const loaded=new Promise(resolve=>frame.onload=resolve);document.body.append(frame);
  try{
    await loaded;const run=frame.contentWindow.eval('('+measureSource+')');
    frame.contentDocument.getElementById('nativeArea').value='current textarea line one\nline two\nline three';
    const metadata={'["a","color"]':{properties:[{propertyId:'observedColor',role:'color',text:'red',color:'#ff0000'}]},
      '["a","category"]':{properties:[{propertyId:'terrain',role:'part',text:'wheat field',rawValue:'wheat field',displayedLabel:'field'}]},
      '["a","wrong"]':{properties:[{propertyId:'terrain',role:'part',text:'wheat field',rawValue:'wheat field',displayedLabel:'field'}]}};
    const before=frame.contentDocument.body.innerHTML;
    const result=await run({fetchSession:false,presentationMetadata:metadata,coreFacts:[{id:'category',candidates:[{assertionId:'a',pieceId:'category',propertyId:'terrain'}]}]});
    const checks=[];function check(ok,label){if(!ok)throw new Error(label);checks.push(label);}
    const text=id=>result.generalTextOverflow.elements.find(item=>item.id===id),face=id=>result.physicalFaceBlankArea.faces.find(item=>item.pieceId===id);
    check(result.version==='compact-ui-metrics/1.13','general paint metrics have version 1.13');
    check(text('badge').generalTextOverflow&&text('badge').ownScroll.horizontal,'non-title unknown badge own scroll overflow is measured');
    check(text('unknown').accidentalGlyphClipping&&text('unknown').losses.some(loss=>loss.id==='ancestor'),'ancestor-clipped unknown badge is measured through direct-text glyph ranges');
    check(text('unknown').ownScroll.widthMeasurable===false&&!text('unknown').ownScroll.horizontal,'zero-client inline does not get bogus own-scroll overflow');
    check(text('onePixel').ownScroll.heightDifference===1&&text('onePixel').generalTextOverflow,'strict one-pixel own scroll excess is not suppressed');
    check(text('ellipsis').intentionalEllipsis&&!text('ellipsis').generalTextOverflow,'real intentional text ellipsis remains separate from accidental clipping');
    check(text('clamp').intentionalEllipsis&&!text('clamp').generalTextOverflow,'active line clamp remains an intentional truncation candidate');
    check(text('contents')&&text('contents').accidentalGlyphClipping&&text('contents').generalTextOverflow,'display contents direct text is measured through real Range clipping');
    check(['inactiveClamp','inactiveFlowRoot','inactiveInlineDup','inactiveBidi','inactiveImportant'].every(id=>text(id).generalTextOverflow&&!text(id).intentionalEllipsis),'inactive block/flow-root clamp, important display override, inline duplicates and bidi fragments cannot suppress clipping');
    check(text('nestedBlock').generalTextOverflow&&!text('nestedBlock').intentionalEllipsis,'ellipsis ancestor cannot excuse a separately formatted nested block');
    check(text('twoLineClamp').intentionalEllipsis&&!text('twoLineClamp').generalTextOverflow,'genuine active two-line vertical webkit box clamp stays intentional');
    check(text('inlineEllipsis').intentionalEllipsis&&!text('inlineEllipsis').generalTextOverflow,'active nowrap ellipsis ancestor still handles its inline text content');
    check(text('reachable').reachableScrollClipping&&!text('reachable').generalTextOverflow,'reachable horizontal ancestor scrolling is recorded separately');
    check(text('offscreen')&&!text('offscreen').inInitialViewport&&!text('offscreen').generalTextOverflow,'ordinary page offscreen text is checked without viewport clipping');
    check(!text('hidden')&&!text('closed'),'hidden and closed disclosure text are excluded');
    check(text('mixed').text==='direct'&&text('nested').text==='nested','direct text owners avoid descendant-text ancestor duplication');
    check(text('nativeInput').ownScroll.horizontal&&text('nativeInput').generalTextOverflow&&text('nativeInput').nativeGlyphClipping==='unverified-no-dom-range','native input text overflow uses exact own scroll dimensions with glyph uncertainty');
    check(text('nativeArea').ownScroll.vertical&&text('nativeArea').text.startsWith('current textarea')&&result.generalTextOverflow.elements.filter(item=>item.id==='nativeArea').length===1,'textarea uses current value once instead of stale default text');
    check(text('nativePlaceholder').nativeTextSource==='placeholder'&&text('nativePlaceholder').text==='Visible placeholder','native visible placeholder is included with no Range claim');
    check(text('nativeSelect').nativeTextSource==='selected-options'&&text('nativeSelect').text==='selected current','only selected native option text is included');
    check(!text('nativeHidden'),'hidden native input is excluded');
    check(face('blank').blankAreaRatio===1&&face('blank').informationAreaPx===0,'blank white physical background is entirely blank area');
    check(face('color').informationAreaPx===400&&face('color').blankAreaPx===9600,'known exact color band counts only its actual four-pixel region');
    check(face('category').informationAreaPx===2500&&face('category').blankAreaPx===7500,'authored exact-property category color counts its semantic region');
    check(face('background').informationAreaPx===0&&face('wrong').informationAreaPx===0,'plain colored containers and wrong property markers do not count as information');
    check(face('unknownFace').informationAreaPx>0&&face('unknownFace').informationAreaPx<10000,'visible unknown label counts text bounds rather than its whole container');
    check(face('icon').informationAreaPx===100,'SVG icon getBBox excludes empty SVG viewport area');
    check(face('offscreenFace').faceAreaPx===10000&&face('offscreenFace').firstViewport.faceAreaPx===0,'full-layout and first-viewport blank areas are separate');
    check(result.coreInformationExposure.numerator===1,'exact authored property/literal color can expose the matching frozen fact');
    check(before===frame.contentDocument.body.innerHTML&&frame.contentWindow.scrollY===0,'general paint measurement does not mutate DOM or scroll');
    return {checks,generalTextOverflow:result.generalTextOverflow,physicalFaceBlankArea:result.physicalFaceBlankArea};
  }finally{frame.remove();}
}`;

export const categoryColorBrowserTest = String.raw`async function (measureSource) {
  const frame=document.createElement('iframe');frame.style.cssText='position:fixed;left:0;top:0;width:400px;height:600px;border:0;z-index:2147483647';
  const cell=(id,pieceId,literal,color,background,content,extra='')=>'<div '+extra+' data-assertion-id="a" data-drawing-piece="'+pieceId+'"><span id="'+id+'" data-compact-property="terrain"'+(literal===null?'':' data-compact-category-value="'+literal+'"')+(color?' data-compact-category-color="'+color+'"':'')+' style="display:block;width:100px;min-height:24px;'+(background?'background:'+background:'')+'">'+content+'</span></div>';
  frame.srcdoc='<!doctype html><meta charset="utf-8"><style>body{font:16px/24px Arial}</style>'+
    cell('canonical','canonical','wheat field','#00aa00','#00aa00','<span data-compact-name data-compact-property="terrain" data-compact-category-value="wheat field">field</span>')+
    cell('canonicalSibling','canonical','wheat field','#00aa00','#00aa00','field')+
    cell('alias','alias','wheat-field','#00aa00','#00aa00','field')+
    cell('noPalette','noPalette','forest',null,'#8844ff','forest')+
    cell('unmapped','unmapped','unlisted terrain',null,null,'unlisted terrain')+
    cell('unknown','unknown',null,null,null,'terrain 미확인')+
    cell('foreignColor','foreignColor','wheat field','#ff0000','#ff0000','field')+
    cell('wrongBackground','wrongBackground','wheat field','#00aa00','#ff0000','field')+
    cell('missingColor','missingColor','wheat field',null,null,'field')+
    cell('wrongAliasCase','wrongAliasCase','WHEAT-FIELD','#00aa00','#00aa00','field')+
    cell('hidden','hidden','wheat field','#00aa00','#00aa00','field','hidden')+
    '<div data-assertion-id="foreign" data-drawing-piece="canonical"><span id="foreignBinding" data-compact-property="terrain" data-compact-category-value="wheat field" data-compact-category-color="#00aa00" style="background:#00aa00">field</span></div>';
  const loaded=new Promise(resolve=>frame.onload=resolve);document.body.append(frame);
  try{
    await loaded;const run=frame.contentWindow.eval('('+measureSource+')');
    const metadata={};
    const category=(pieceId,rawValue,status,paletteDeclared,color)=>metadata[JSON.stringify(['a',pieceId])]={categories:[{propertyId:'terrain',rawValue,status,paletteDeclared,color,label:color?'field':undefined}]};
    category('canonical','wheat field','known',true,'#00aa00');category('alias','wheat-field','known',true,'#00aa00');
    category('noPalette','forest','known',false);category('unmapped','unlisted terrain','known',true);category('unknown',null,'unknown',true);
    for(const id of ['foreignColor','wrongBackground','missingColor','hidden'])category(id,'wheat field','known',true,'#00aa00');
    category('wrongAliasCase','wheat-field','known',true,'#00aa00');
    const before=frame.contentDocument.body.innerHTML,noMetadata=await run({fetchSession:false}),result=await run({fetchSession:false,presentationMetadata:metadata});
    const report=result.categoryColorApplication,find=id=>report.cells.find(item=>item.id===id),checks=[];
    function check(ok,label){if(!ok)throw new Error(label);checks.push(label);}
    check(result.version==='compact-ui-metrics/1.13','category application has additive version 1.13');
    check(!noMetadata.categoryColorApplication.metadataProvided&&noMetadata.categoryColorApplication.total===0,'no metadata produces no inferred category cells');
    check(JSON.stringify(noMetadata.counts)===JSON.stringify(result.counts),'optional category metadata preserves all existing metric counts');
    check(report.metadataProvided&&report.total===10,'only actual displayed qualified category cells count');
    check(report.knownColored===3&&report.knownUncolored===6&&report.unknown===1,'known colored, known uncolored and unknown totals remain separate');
    check(report.cells.filter(item=>item.pieceId==='canonical').length===2,'semantic color parent and nested property label deduplicate while sibling cells remain distinct');
    check(find('canonical').colored&&find('alias').colored&&find('alias').rawValue==='wheat-field','canonical and externally resolved exact alias colors both count');
    check(report.knownUncoloredNoPalette===1&&find('noPalette').reason==='no-declared-palette','undeclared palette is not treated as unmatched or recognition error');
    check(report.knownUncoloredUnmatchedLiteral===1&&find('unmapped').reason==='palette-declared-unmatched-literal','palette-present unmatched literal remains a distinct application gap');
    check(report.knownUncoloredExpectedColorMissingOrWrong===4,'missing or incorrect expected colors form a separate gap count');
    check(find('unknown').status==='unknown'&&!find('unknown').colored&&!find('hidden')&&!find('foreignBinding'),'unknown is separate and hidden or foreign qualified cells are excluded');
    check(!find('foreignColor').colored&&!find('wrongBackground').colored&&find('wrongBackground').reason==='expected-background-color-missing-or-mismatched','foreign marker and foreign actual background cannot count as correct color');
    check(!find('wrongAliasCase').colored&&find('wrongAliasCase').reason==='original-literal-marker-missing-or-mismatched','metric does not case-fold or invent aliases for original literal markers');
    check(!find('noPalette').colored&&find('noPalette').actualBackgroundColor!=='rgba(0, 0, 0, 0)','arbitrary colored background does not establish a declared category color');
    check(before===frame.contentDocument.body.innerHTML&&frame.contentWindow.scrollY===0,'category application measurement does not mutate DOM or scroll');
    return {checks,categoryColorApplication:report};
  }finally{frame.remove();}
}`;

const moduleURL = new URL('../tools/compact-ui-metrics.mjs', import.meta.url).href;
const {measureCompactUI} = await import(moduleURL) as {measureCompactUI: (options?: object) => Promise<unknown>};

test('compact UI measurement and real-DOM fixture serialize as standalone browser functions', () => {
  const restored = new Function(`return (${measureCompactUI.toString()})`)();
  assert.equal(restored.name, 'measureCompactUI');
  assert.equal(restored.constructor.name, 'AsyncFunction');
  assert.equal(new Function(`return (${compactMetricsBrowserTest})`)().constructor.name, 'AsyncFunction');
  assert.equal(new Function(`return (${compactUsefulnessBrowserTest})`)().constructor.name, 'AsyncFunction');
  assert.equal(new Function(`return (${generalPaintBrowserTest})`)().constructor.name, 'AsyncFunction');
  assert.equal(new Function(`return (${categoryColorBrowserTest})`)().constructor.name, 'AsyncFunction');
});

// Browser ownership belongs to the supervisor. Supply the websocket URL of a
// dedicated scratch page to run real Range geometry, without browser packages.
test('compact UI measurement against real Chrome DOM ranges', async context => {
  const endpoint = process.env.COMPACT_UI_METRICS_CDP_WS;
  if (!endpoint) { context.skip('Requires supervisor-owned scratch Chrome page; export compactMetricsBrowserTest for direct evaluation.'); return; }
  const url = new URL(endpoint);
  assert.ok(['ws:', 'wss:'].includes(url.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
  const measurementSource = JSON.stringify(measureCompactUI.toString());
  const fixtures = [compactMetricsBrowserTest, compactUsefulnessBrowserTest, generalPaintBrowserTest, categoryColorBrowserTest, registeredContourMetricsBrowserTest, fixedOverlayMetricsBrowserTest];
  const evaluations = fixtures.map(fixture => `results.push(await (${fixture})(${measurementSource}));`).join('');
  const socket = new WebSocket(url);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const message = await new Promise<{result?: {result?: {value?: {checks: string[]}}; exceptionDetails?: unknown}; error?: unknown}>((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Scratch Chrome test timed out')), 15000);
      socket.addEventListener('error', () => reject(new Error('Could not connect to scratch Chrome page')));
      socket.addEventListener('open', () => socket.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{
        expression:`(async()=>{const results=[];${evaluations}return {checks:results.flatMap(result=>result.checks)};})()`,
        awaitPromise:true,returnByValue:true,
      }})));
      socket.addEventListener('message', event => {
        const value = JSON.parse(String(event.data));
        if (value.id === 1) resolve(value);
      });
    });
    assert.equal(message.error, undefined);
    assert.equal(message.result?.exceptionDetails, undefined, JSON.stringify(message.result?.exceptionDetails));
    assert.equal(message.result?.result?.value?.checks.length, 110);
  } finally { clearTimeout(timer); socket.close(); }
});

export const registeredContourMetricsBrowserTest = String.raw`async function(measureSource) {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'width:390px;height:844px;border:0';
  frame.srcdoc = '<style>body{margin:0}.gb-template-surface{width:90px;height:90px}.gb-template-cell{width:90px;height:90px}svg{width:90px;height:90px}rect,polygon,path{fill:none;stroke:#142e55;stroke-width:2.5}</style><div class="gb-template-surface" data-registered-structure="relative-grid"><div class="gb-template-cell" data-template-cell="original" data-occupied-members="1"><svg class="gb-occupancy-outline" viewBox="0 0 9 9"><defs><clipPath id="hit"><path d="M0 0H1V1H0Z"/></clipPath></defs><rect x="0" y="0" width="1" height="1"/><polygon points="2,0 3,0 3,1 2,1"/><path data-observed-mask-contour data-boundary-edges="8" d="M 0 2 L 1 2 L 1 3 L 2 3 L 2 4 L 0 4 Z"/></svg></div></div>';
  const loaded = new Promise(resolve => frame.onload = resolve);
  document.body.append(frame);
  try {
    await loaded;
    const run = frame.contentWindow.eval('(' + measureSource + ')');
    const before = frame.contentDocument.body.innerHTML;
    const result = await run({fetchSession:false});
    const strokes = result.registeredBoardDisplay.boards[0].cells[0].strokes;
    const checks = [];
    function check(ok, description) {
      if (!ok) throw Error(description);
      checks.push(description);
    }
    check(strokes.every(s => s.renderedWidthPx === 2.5), 'rect/polygon stroke values preserved');
    check(strokes.length === 3 && strokes.map(s => s.shape).join(',') === 'rect,polygon,path', 'painted contour collected and clip definitions excluded');
    check(strokes[2].boundaryEdges === 8 && strokes[2].path.includes('L 2 3'), 'path geometry and boundary count retained');
    check(before === frame.contentDocument.body.innerHTML, 'measurement leaves the displayed board intact');
    return {checks};
  } finally {
    frame.remove();
  }
}`;
test('registered contour metric fixture remains standalone and retains legacy geometry selectors', () => {
  assert.equal(new Function(`return (${registeredContourMetricsBrowserTest})`)().constructor.name, 'AsyncFunction');
  const source = measureCompactUI.toString();
  assert(source.includes('.gb-occupancy-outline rect,.gb-occupancy-outline polygon,.gb-occupancy-outline path'));
  assert(source.includes("!e.closest('defs')"));
});
