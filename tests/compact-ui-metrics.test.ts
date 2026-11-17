import assert from 'node:assert/strict';
import test from 'node:test';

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
    check(result.version==='compact-ui-metrics/1.7','usefulness measurement has version 1.7');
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

const moduleURL = new URL('../tools/compact-ui-metrics.mjs', import.meta.url).href;
const {measureCompactUI} = await import(moduleURL) as {measureCompactUI: (options?: object) => Promise<unknown>};

test('compact UI measurement and real-DOM fixture serialize as standalone browser functions', () => {
  const restored = new Function(`return (${measureCompactUI.toString()})`)();
  assert.equal(restored.name, 'measureCompactUI');
  assert.equal(restored.constructor.name, 'AsyncFunction');
  assert.equal(new Function(`return (${compactMetricsBrowserTest})`)().constructor.name, 'AsyncFunction');
  assert.equal(new Function(`return (${compactUsefulnessBrowserTest})`)().constructor.name, 'AsyncFunction');
});

// Browser ownership belongs to the supervisor. Supply the websocket URL of a
// dedicated scratch page to run real Range geometry, without browser packages.
test('compact UI measurement against real Chrome DOM ranges', async context => {
  const endpoint = process.env.COMPACT_UI_METRICS_CDP_WS;
  if (!endpoint) { context.skip('Requires supervisor-owned scratch Chrome page; export compactMetricsBrowserTest for direct evaluation.'); return; }
  const url = new URL(endpoint);
  assert.ok(['ws:', 'wss:'].includes(url.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
  const socket = new WebSocket(url);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const message = await new Promise<{result?: {result?: {value?: {checks: string[]}}; exceptionDetails?: unknown}; error?: unknown}>((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Scratch Chrome test timed out')), 15000);
      socket.addEventListener('error', () => reject(new Error('Could not connect to scratch Chrome page')));
      socket.addEventListener('open', () => socket.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{
        expression:`(async()=>{const results=[];results.push(await (${compactMetricsBrowserTest})(${JSON.stringify(measureCompactUI.toString())}));results.push(await (${compactUsefulnessBrowserTest})(${JSON.stringify(measureCompactUI.toString())}));return {checks:results.flatMap(result=>result.checks)};})()`,
        awaitPromise:true,returnByValue:true,
      }})));
      socket.addEventListener('message', event => {
        const value = JSON.parse(String(event.data));
        if (value.id === 1) resolve(value);
      });
    });
    assert.equal(message.error, undefined);
    assert.equal(message.result?.exceptionDetails, undefined, JSON.stringify(message.result?.exceptionDetails));
    assert.equal(message.result?.result?.value?.checks.length, 46);
  } finally { clearTimeout(timer); socket.close(); }
});
