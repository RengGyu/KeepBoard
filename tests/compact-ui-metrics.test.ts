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
    return {checks, counts:result.counts, board:result.board, version:result.version};
  } finally { frame.remove(); }
}`;

const moduleURL = new URL('../tools/compact-ui-metrics.mjs', import.meta.url).href;
const {measureCompactUI} = await import(moduleURL) as {measureCompactUI: (options?: object) => Promise<unknown>};

test('compact UI measurement and real-DOM fixture serialize as standalone browser functions', () => {
  const restored = new Function(`return (${measureCompactUI.toString()})`)();
  assert.equal(restored.name, 'measureCompactUI');
  assert.equal(restored.constructor.name, 'AsyncFunction');
  assert.equal(new Function(`return (${compactMetricsBrowserTest})`)().constructor.name, 'AsyncFunction');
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
        expression:`(${compactMetricsBrowserTest})(${JSON.stringify(measureCompactUI.toString())})`,
        awaitPromise:true,returnByValue:true,
      }})));
      socket.addEventListener('message', event => {
        const value = JSON.parse(String(event.data));
        if (value.id === 1) resolve(value);
      });
    });
    assert.equal(message.error, undefined);
    assert.equal(message.result?.exceptionDetails, undefined, JSON.stringify(message.result?.exceptionDetails));
    assert.equal(message.result?.result?.value?.checks.length, 24);
  } finally { clearTimeout(timer); socket.close(); }
});
