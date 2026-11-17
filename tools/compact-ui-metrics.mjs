/**
 * Read-only browser measurement. Keep every dependency inside this function:
 * Chrome runners can evaluate `(${measureCompactUI.toString()})()` unchanged.
 * This measures layout rectangles, not rasterized glyphs or OCR accuracy.
 */
export async function measureCompactUI(options = {}) {
  const version = 'compact-ui-metrics/1.7';
  const tolerance = 1;
  const round = value => Math.round(value * 1000) / 1000;
  const clean = value => String(value ?? '').replace(/\s+/gu, ' ').trim();
  const normalized = value => clean(value).toLocaleLowerCase('en-US');
  const rect = value => ({left: value.left, top: value.top, right: value.right, bottom: value.bottom,
    width: value.right - value.left, height: value.bottom - value.top});
  const outputRect = value => Object.fromEntries(Object.entries(value).map(([key, n]) => [key, round(n)]));
  const nonempty = value => value.width > 0.01 && value.height > 0.01;
  const intersect = (a, b, x = true, y = true) => rect({
    left: x ? Math.max(a.left, b.left) : a.left, right: x ? Math.min(a.right, b.right) : a.right,
    top: y ? Math.max(a.top, b.top) : a.top, bottom: y ? Math.min(a.bottom, b.bottom) : a.bottom,
  });
  const query = selector => [...document.querySelectorAll(selector)];
  const describe = element => ({tag: element.tagName.toLowerCase(),
    className: typeof element.className === 'string' ? element.className : '',
    pieceId: element.closest('[data-drawing-piece]')?.getAttribute('data-drawing-piece') ?? null,
    assertionId: element.closest('[data-assertion-id]')?.getAttribute('data-assertion-id') ?? null});
  const styleCache = new WeakMap();
  const style = element => {
    if (!styleCache.has(element)) styleCache.set(element, getComputedStyle(element));
    return styleCache.get(element);
  };
  // Offscreen scrollable content counts. Closed details, hidden trees and the
  // unselected options in native selects do not count as displayed content.
  const displayed = element => {
    if (!element || !element.isConnected || element.closest('option,template,script,style')) return false;
    for (let current = element; current; current = current.parentElement) {
      const css = style(current);
      if (css.display === 'none' || css.visibility === 'hidden' || css.visibility === 'collapse'
        || css.contentVisibility === 'hidden' || Number(css.opacity) === 0) return false;
      if (current.tagName === 'DETAILS' && !current.open) {
        const summary = [...current.children].find(child => child.tagName === 'SUMMARY');
        if (!summary?.contains(element)) return false;
      }
    }
    return [...element.getClientRects()].some(r => r.width > 0 && r.height > 0);
  };
  const clipRects = (rectangles, element) => {
    let clipped = rectangles;
    for (let current = element; current; current = current.parentElement) {
      const css = style(current);
      const clipX = /^(hidden|clip|auto|scroll)$/.test(css.overflowX);
      const clipY = /^(hidden|clip|auto|scroll)$/.test(css.overflowY);
      if (!clipX && !clipY) continue;
      const bounds = current.getBoundingClientRect();
      // client box excludes borders and scrollbars. Axis-aligned scaling is
      // handled; rotated/skewed clips remain bounding-box approximations.
      const scaleX = current.offsetWidth ? bounds.width / current.offsetWidth : 1;
      const scaleY = current.offsetHeight ? bounds.height / current.offsetHeight : 1;
      const box = rect({left: bounds.left + current.clientLeft * scaleX,
        top: bounds.top + current.clientTop * scaleY,
        right: bounds.left + (current.clientLeft + current.clientWidth) * scaleX,
        bottom: bounds.top + (current.clientTop + current.clientHeight) * scaleY});
      clipped = clipped.map(r => intersect(r, box, clipX, clipY)).filter(nonempty);
    }
    return clipped;
  };
  // Bidi and nested inline markup can produce multiple rectangles on one line.
  // Compare vertical positions, never rect count. Fixed anchor avoids a tall
  // fragment transitively joining two genuinely different lines.
  const lines = rectangles => {
    const groups = [];
    for (const r of [...rectangles].filter(nonempty).sort((a, b) => a.top - b.top || a.left - b.left)) {
      const center = (r.top + r.bottom) / 2;
      const line = groups.find(group => Math.abs(group.anchor - center) <= Math.max(tolerance, Math.min(group.height, r.height) * 0.35));
      if (line) line.rects.push(r);
      else groups.push({anchor: center, height: r.height, rects: [r]});
    }
    return groups;
  };
  const textNodes = element => {
    const result = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let offset = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const length = node.textContent?.length ?? 0;
      if (length) { result.push({node, start: offset, end: offset + length}); offset += length; }
    }
    return result;
  };
  const rangeFor = (nodes, start, end) => {
    const first = nodes.find(item => item.end > start);
    const last = [...nodes].reverse().find(item => item.start < end);
    if (!first || !last) return null;
    const range = document.createRange();
    range.setStart(first.node, start - first.start);
    range.setEnd(last.node, end - last.start);
    return range;
  };
  const visibleText = element => clean(textNodes(element).filter(({node}) => displayed(node.parentElement))
    .map(({node}) => node.textContent).join(''));
  const overflow = element => ({horizontal: element.scrollWidth > element.clientWidth + tolerance,
    vertical: element.scrollHeight > element.clientHeight + tolerance,
    clientWidth: element.clientWidth, scrollWidth: element.scrollWidth,
    clientHeight: element.clientHeight, scrollHeight: element.scrollHeight});
  const unionArea = rectangles => {
    const xs = [...new Set(rectangles.flatMap(r => [r.left, r.right]))].sort((a, b) => a - b);
    let area = 0;
    for (let index = 1; index < xs.length; index++) {
      const left = xs[index - 1], right = xs[index];
      const intervals = rectangles.filter(r => r.left < right && r.right > left)
        .map(r => [r.top, r.bottom]).sort((a, b) => a[0] - b[0]);
      let height = 0, bottom = -Infinity;
      for (const [top, end] of intervals) { height += Math.max(0, end - Math.max(top, bottom)); bottom = Math.max(bottom, end); }
      area += (right - left) * height;
    }
    return area;
  };

  const settleTimeout = Number.isFinite(options.settleTimeoutMs) ? Math.max(0, options.settleTimeoutMs) : 2500;
  const bounded = async promise => {
    let timer;
    try { return await Promise.race([promise.then(() => 'ready', () => 'error'),
      new Promise(resolve => { timer = setTimeout(() => resolve('timeout'), settleTimeout); })]); }
    finally { clearTimeout(timer); }
  };
  const fonts = document.fonts ? await bounded(document.fonts.ready) : 'unavailable';
  const frames = await bounded(new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  let sessionView = options.sessionView ?? null;
  let sessionSource = sessionView ? 'provided' : 'disabled';
  if (!sessionView && options.fetchSession !== false) {
    const sessionId = new URL(location.href).searchParams.get('session');
    sessionSource = sessionId ? 'unavailable' : 'no-session-in-url';
    if (sessionId) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const url = new URL(`/api/sessions/${encodeURIComponent(sessionId)}`, location.origin);
        const response = await fetch(url, {method: 'GET', mode: 'same-origin', credentials: 'same-origin',
          cache: 'no-store', redirect: 'error', signal: controller.signal});
        if (response.ok) { sessionView = await response.json(); sessionSource = 'same-origin-session'; }
        else sessionSource = `http-${response.status}`;
      } catch (error) { sessionSource = error?.name === 'AbortError' ? 'timeout' : 'fetch-error'; }
      finally { clearTimeout(timer); }
    }
  }
  const components = new Map((sessionView?.pack?.runtime?.components ?? []).map(component => [component.id, component]));
  const pieces = new Map();
  const unqualifiedPieces = new Map();
  for (const assertion of sessionView?.session?.assertions ?? []) {
    for (const piece of assertion.value?.pieces ?? []) {
      pieces.set(JSON.stringify([assertion.id, piece.id]), piece);
      if (!unqualifiedPieces.has(piece.id)) unqualifiedPieces.set(piece.id, []);
      unqualifiedPieces.get(piece.id).push(piece);
    }
  }
  const bindingFor = element => {
    let {assertionId, pieceId} = describe(element);
    if (!pieceId) {
      try { [assertionId, pieceId] = JSON.parse(element.closest('[data-pile-members]')?.getAttribute('data-pile-members') ?? '[]')[0] ?? []; }
      catch { /* Malformed DOM metadata stays unbound. */ }
    }
    const candidates = unqualifiedPieces.get(pieceId) ?? [];
    const piece = pieces.get(JSON.stringify([assertionId, pieceId])) ?? (candidates.length === 1 ? candidates[0] : null);
    return {piece, component: components.get(piece?.componentId) ?? null, qualifiedKey: JSON.stringify([assertionId, pieceId])};
  };
  const kindFieldIds = new Set(['kind', 'type', 'cardtype', 'componenttype', 'category']);
  const kindValuesFor = piece => Object.entries(piece?.readout?.values ?? {})
    .filter(([fieldId, value]) => kindFieldIds.has(fieldId.toLowerCase().replace(/[\s_-]+/gu, ''))
      && typeof value === 'string' && clean(value) !== '')
    .map(([fieldId, value]) => ({source: 'readout.values', fieldId, value}));
  const viewport = {width: innerWidth, height: innerHeight, deviceScaleFactor: devicePixelRatio,
    scrollX, scrollY, visualWidth: visualViewport?.width ?? innerWidth, visualHeight: visualViewport?.height ?? innerHeight};
  const viewportRect = rect({left: 0, top: 0, right: innerWidth, bottom: innerHeight});
  const names = query('[data-compact-name], .gb-template-pile-heading > strong').filter(displayed).map((element, index) => {
    const nodes = textNodes(element);
    const text = nodes.map(item => item.node.textContent).join('');
    const words = [...text.matchAll(/\S+/gu)].map(match => {
      const range = rangeFor(nodes, match.index, match.index + match[0].length);
      const rectangles = [...(range?.getClientRects() ?? [])].map(rect).filter(nonempty);
      const candidatePaintRects = clipRects(rectangles, element);
      const layoutLines = lines(rectangles);
      const candidatePaintLines = lines(candidatePaintRects);
      return {text: match[0], start: match.index, end: match.index + match[0].length,
        lineCount: layoutLines.length, split: layoutLines.length > 1,
        candidatePaintLineCount: candidatePaintLines.length,
        candidatePaintSplit: candidatePaintLines.length > 1,
        clipped: unionArea(candidatePaintRects) + tolerance < unionArea(rectangles),
        inViewport: candidatePaintRects.some(r => nonempty(intersect(r, viewportRect))),
        rects: rectangles.map(outputRect), candidatePaintRects: candidatePaintRects.map(outputRect)};
    });
    const {piece, component} = bindingFor(element);
    const isCard = component?.kind === 'card' || !!element.closest('.is-card-face,.is-card');
    const matches = component ? ['id', 'kind', 'name'].filter(key => clean(component[key]) !== '' && normalized(text) === normalized(component[key])) : [];
    const kindValueCandidates = kindValuesFor(piece);
    const kindValueTitleMatches = kindValueCandidates.filter(item => normalized(text) === normalized(item.value));
    const kindTitleMatches = [
      ...matches.map(fieldId => ({source: 'component', fieldId, value: component[fieldId]})),
      ...kindValueTitleMatches,
    ];
    const css = style(element);
    return {index, ...describe(element), text, title: element.getAttribute('title'),
      ariaLabel: element.getAttribute('aria-label'), fontSize: css.fontSize,
      wordBreak: css.wordBreak, overflowWrap: css.overflowWrap, whiteSpace: css.whiteSpace,
      lineClamp: css.getPropertyValue('-webkit-line-clamp') || css.getPropertyValue('line-clamp'),
      rect: outputRect(rect(element.getBoundingClientRect())), overflow: overflow(element), words,
      wordSplit: words.filter(word => word.split).length,
      candidatePaintWordSplit: words.filter(word => word.candidatePaintSplit).length,
      component: component ? {id: component.id, kind: component.kind, name: component.name} : null,
      isCard, componentLookup: component ? 'bound' : 'unbound', kindAsCardTitle: isCard && kindTitleMatches.length > 0,
      declaredTitleMatches: isCard ? matches : [], kindValueCandidates,
      kindValueTitleMatches: isCard ? kindValueTitleMatches : [], kindTitleMatches: isCard ? kindTitleMatches : []};
  });
  const values = query('[data-compact-value]').filter(displayed).map(element => ({...describe(element),
    text: visibleText(element), kind: element.getAttribute('data-compact-value'), overflow: overflow(element)}));
  const statusPattern = /확인\s*필요|미확정|근거/u;
  const statusCandidates = query('p,small,span,strong,label,summary,h1,h2,h3,h4,h5,h6,[role="status"]')
    .filter(element => displayed(element) && statusPattern.test(visibleText(element)));
  const leafStatuses = statusCandidates.filter(element => !statusCandidates.some(other => other !== element && element.contains(other)));
  const statuses = leafStatuses.map(element => ({...describe(element), text: visibleText(element),
    closedDisclosureLabel: !!element.closest('details:not([open]) > summary'),
    isControl: !!element.closest('button,[role="button"],summary')}));
  const controls = query('button,[role="button"],input[type="button"],input[type="submit"]')
    .filter(element => displayed(element) && !element.matches(':disabled,[aria-disabled="true"]'));
  const actions = controls.map(element => ({...describe(element),
    label: clean(element.getAttribute('aria-label') || visibleText(element) || element.getAttribute('value')),
    exception: !!element.closest('[data-photo-reading-notice]')}))
    .filter(item => !item.exception && /수정|고치기|연결|확인/u.test(item.label)
      && !/미확인|확인됨|확인된|미확정/u.test(item.label)
      && !/보기|펼치기|접기|이동|저장|사진|구역/u.test(item.label));
  const exceptionNotices = query('[data-photo-reading-notice]').filter(displayed).map(element => ({
    text: visibleText(element), buttons: [...element.querySelectorAll('button')].filter(displayed)
      .map(button => ({text: visibleText(button), disabled: button.disabled}))}));
  // The baseline runner supplies exact qualified projection metadata because the
  // earlier UI had no field IDs on its aggregate unknown badge. Updated UI emits
  // the actually displayed IDs. Neither path infers applicability from photos.
  const declarations = options.displayDeclarations ?? {};
  const chips = query('[data-compact-identity]').filter(displayed).map(element => {
    const binding = bindingFor(element), bounds = element.getBoundingClientRect();
    const parent = element.parentElement, box = parent.getBoundingClientRect(), css = style(parent);
    const sx = parent.offsetWidth ? box.width / parent.offsetWidth : 1;
    const sy = parent.offsetHeight ? box.height / parent.offsetHeight : 1;
    const contentBox = {left:box.left + (parent.clientLeft + parseFloat(css.paddingLeft || 0)) * sx,
      right:box.left + (parent.clientLeft + parent.clientWidth - parseFloat(css.paddingRight || 0)) * sx,
      top:box.top + (parent.clientTop + parseFloat(css.paddingTop || 0)) * sy,
      bottom:box.top + (parent.clientTop + parent.clientHeight - parseFloat(css.paddingBottom || 0)) * sy};
    return {...describe(element), componentId:binding.piece?.componentId ?? null,
      fieldId:element.getAttribute('data-compact-identity'), text:visibleText(element),
      category:element.hasAttribute('data-compact-category'), rect:outputRect(rect(bounds)),
      paddingOverflow:bounds.left < contentBox.left - tolerance || bounds.right > contentBox.right + tolerance
        || bounds.top < contentBox.top - tolerance || bounds.bottom > contentBox.bottom + tolerance};
  }).filter(chip => chip.text !== '');
  const chipGroups = new Map();
  for (const chip of chips) {
    const key = JSON.stringify([chip.componentId, chip.fieldId, chip.text]);
    chip.repeated = !!chip.componentId && chipGroups.has(key);
    if (chip.componentId) chipGroups.set(key, true);
  }
  const nonApplicableUnknowns = query('.compact-unknowns').filter(displayed).flatMap(element => {
    const {qualifiedKey} = bindingFor(element), metadata = declarations[qualifiedKey];
    const attribute = element.getAttribute('data-compact-unknown-properties');
    let ids = [];
    try { ids = attribute === null ? metadata?.baselineUnknownBadgePropertyIds ?? [] : JSON.parse(attribute); }
    catch { /* Invalid instrumentation never becomes a guessed property ID. */ }
    if (!Array.isArray(ids)) return [];
    return ids.filter(id => metadata?.nonApplicablePropertyIds?.includes(id)).map(fieldId => ({
      ...describe(element), fieldId, source:attribute === null ? 'frozen-baseline-projection' : 'displayed-dom-property-ids'}));
  });
  const faces = query('.piece-face-values.is-compact-face').filter(displayed).map(element => {
    const text = visibleText(element);
    const name = element.querySelector('[data-compact-name]');
    const knownName = name && !/미확인(?:\s*\d+)?$|^\?$/u.test(clean(name.textContent)) && !!clean(name.textContent);
    const knownValue = [...element.querySelectorAll('[data-compact-value]')].some(value => /\d/u.test(value.textContent ?? ''));
    const color = element.style.getPropertyValue('--piece-color').trim();
    const knownColor = !!color && !['#eef1f4', 'transparent'].includes(color.toLowerCase());
    const identityChips = [...element.querySelectorAll('[data-compact-identity]')].filter(displayed)
      .map(chip => ({fieldId: chip.getAttribute('data-compact-identity'), text: visibleText(chip)})).filter(chip => chip.text !== '');
    const preservedNames=[...element.querySelectorAll('[data-compact-preserved-name]')].filter(displayed).map(value=>visibleText(value)).filter(Boolean);
    const knownPartNames = [...element.querySelectorAll('[data-compact-part] [data-compact-name]')]
      .filter(value => displayed(value) && !value.classList.contains('is-unconfirmed'))
      .map(value => visibleText(value)).filter(value => value && !/미확인(?:\s*\d+)?$|^\?$/u.test(value));
    return {...describe(element), text, identityChips, preservedNames, knownPartNames,
      empty: !element.classList.contains('is-back-face') && !knownName && !knownValue && !knownColor && !identityChips.length && !preservedNames.length && !knownPartNames.length};
  });
  const boardSelector = '.restoration-scene-pan,.gb-workbench,.photo-layout-row-pan,.rt-table,.rt-rack,.restoration-template-piles';
  const boards = query(boardSelector).filter(displayed).map(element => ({...describe(element),
    rects: clipRects([rect(element.getBoundingClientRect())], element.parentElement)
      .map(r => intersect(r, viewportRect)).filter(nonempty)}));
  const boardArea = unionArea(boards.flatMap(board => board.rects));
  // Usefulness is a separate, stricter paint-candidate measurement. Never infer
  // correct facts from DOM text: the caller freezes the eligible denominator and
  // supplies the production selector's qualified property/role projection.
  const usefulnessLimits = new Set([
    'Layout paint candidates do not prove pixel-level occlusion, clip-path, rounded corners, or rotated clipping.',
    'Page scrolling is modeled without mutation; fixed/sticky elements retain their initial positions.',
  ]);
  const pageWindow = rect({left:0, right:innerWidth, top:-scrollY, bottom:2 * innerHeight - scrollY});
  const usefulnessClip = (rectangles, element, windowRect) => {
    let clipped = rectangles;
    for (let current = element; current; current = current.parentElement) {
      const css = style(current);
      const clipX = /^(hidden|clip|auto|scroll)$/.test(css.overflowX);
      // The document's own scrolling can reveal the second screen. A nested
      // scroller cannot: its current client box remains a real paint boundary.
      const pageScroller = current === document.scrollingElement || current === document.documentElement || current === document.body;
      const clipY = !pageScroller && /^(hidden|clip|auto|scroll)$/.test(css.overflowY);
      if (clipY && current.scrollHeight > current.clientHeight + tolerance)
        usefulnessLimits.add('Nested vertical scroll content is measured at its initial scroll offset; page scrolling cannot reveal it.');
      if (!clipX && !clipY) continue;
      const bounds = current.getBoundingClientRect();
      const sx = current.offsetWidth ? bounds.width / current.offsetWidth : 1;
      const sy = current.offsetHeight ? bounds.height / current.offsetHeight : 1;
      const box = rect({left:bounds.left + current.clientLeft * sx, top:bounds.top + current.clientTop * sy,
        right:bounds.left + (current.clientLeft + current.clientWidth) * sx,
        bottom:bounds.top + (current.clientTop + current.clientHeight) * sy});
      clipped = clipped.map(r => intersect(r, box, clipX, clipY)).filter(nonempty);
    }
    return clipped.map(r => intersect(r, windowRect)).filter(nonempty);
  };
  const qualifiedElements = new Map();
  for (const element of query('[data-drawing-piece]')) {
    const identity = describe(element);
    const key = JSON.stringify([identity.assertionId, identity.pieceId]);
    if (!qualifiedElements.has(key)) qualifiedElements.set(key, []);
    qualifiedElements.get(key).push(element);
  }
  const roleElements = (root, property) => {
    const all = [root, ...root.querySelectorAll('*')];
    const exact = all.filter(element => element.getAttribute('data-compact-property') === property.propertyId);
    if (exact.length) return {elements:exact, source:'displayed-dom-property-id'};
    const selectors = {title:'[data-compact-name]', primary:'[data-compact-value="primary"]',
      auxiliary:'[data-compact-value="auxiliary"],[data-compact-preserved-name]',
      identityChip:'[data-compact-identity]', preservedName:'[data-compact-preserved-name]', part:'[data-compact-part]'};
    const selector = selectors[property.role];
    return {source:'frozen-presentation-role', elements:selector ? all.filter(element => {
      if (!element.matches(selector)) return false;
      const explicit = element.getAttribute('data-compact-property');
      if (explicit !== null && explicit !== property.propertyId) return false;
      const id = element.getAttribute('data-compact-preserved-name') ?? element.getAttribute('data-compact-identity')
        ?? element.getAttribute('data-compact-part');
      return id === null || id === property.propertyId;
    }) : []};
  };
  const textPaint = (element, expected) => {
    const empty = reason => ({exposed:false, reason, rects:[], paintRects:[]});
    if (!displayed(element)) return empty('hidden');
    if (parseFloat(style(element).fontSize) === 0 || /^(transparent|rgba\([^)]*,\s*0\))$/u.test(style(element).color))
      return empty('transparent-text');
    const nodes = textNodes(element);
    const literal = nodes.map(item => item.node.textContent).join('');
    if (!clean(expected) || clean(literal) !== clean(expected)) return empty('painted-literal-mismatch');
    const rectangles = [], paint = [];
    for (const word of literal.matchAll(/\S+/gu)) {
      const range = rangeFor(nodes, word.index, word.index + word[0].length);
      const raw = [...(range?.getClientRects() ?? [])].map(rect).filter(nonempty);
      // A range can cross a hidden descendant, which is never painted text.
      const wordNodes = nodes.filter(item => item.end > word.index && item.start < word.index + word[0].length);
      if (wordNodes.some(item => !displayed(item.node.parentElement))) return empty('hidden-text-descendant');
      const clipped = raw.flatMap(r => usefulnessClip([r], element, pageWindow));
      rectangles.push(...raw); paint.push(...clipped);
      if (!raw.length || raw.some(r => {
        const visible = usefulnessClip([r], element, pageWindow);
        return unionArea(visible) + 0.05 < r.width * r.height;
      })) return {exposed:false, reason:'partial-or-offscreen-word', rects:rectangles.map(outputRect), paintRects:paint.map(outputRect)};
    }
    return {exposed:rectangles.length > 0, reason:rectangles.length ? 'fully-painted-literal' : 'no-painted-text',
      rects:rectangles.map(outputRect), paintRects:paint.map(outputRect)};
  };
  const colorContext = document.createElement('canvas').getContext('2d');
  const cssColor = value => {
    if (!colorContext || !CSS.supports('color', String(value ?? ''))) return null;
    colorContext.fillStyle = String(value);
    return colorContext.fillStyle.replace(/\s+/gu, '').toLowerCase();
  };
  const colorPaint = (root, property) => {
    const surfaces = [root,...root.querySelectorAll('.piece-face-values')].filter(element => element.matches('.piece-face-values.is-compact-face'));
    const attempts = surfaces.map(element => {
      const css = style(element), bounds = element.getBoundingClientRect();
      const actual = css.getPropertyValue('--piece-color').trim();
      const expected = property.color;
      // Restrict to the existing explicit horizontal 4px color strip contract.
      const gradient = css.backgroundImage;
      const gradientColor = /^linear-gradient\(90deg,\s*(rgba?\([^)]*\)|[^,\s]+)/u.exec(gradient)?.[1];
      if (!displayed(element) || !expected || cssColor(actual) !== cssColor(expected)
        || cssColor(gradientColor) !== cssColor(expected) || !/\b4px\b/u.test(gradient))
        return {exposed:false,reason:'color-band-mismatch-or-hidden',rects:[],paintRects:[]};
      const sx = element.offsetWidth ? bounds.width / element.offsetWidth : 1;
      const sy = element.offsetHeight ? bounds.height / element.offsetHeight : 1;
      const raw = rect({left:bounds.left + element.clientLeft * sx, top:bounds.top + element.clientTop * sy,
        right:Math.min(bounds.right - element.clientLeft * sx, bounds.left + (element.clientLeft + 4) * sx),
        bottom:bounds.bottom - element.clientTop * sy});
      const paint = usefulnessClip([raw], element, pageWindow);
      return {exposed:paint.some(r => r.width >= 0.5 && r.height >= 0.5),reason:paint.length ? 'visible-known-color-band' : 'color-band-offscreen',
        rects:[outputRect(raw)],paintRects:paint.map(outputRect)};
    });
    return attempts.find(item => item.exposed) ?? attempts[0] ?? {exposed:false,reason:'no-color-band',rects:[],paintRects:[]};
  };
  const presentation = options.presentationMetadata ?? {};
  const coreFacts = (options.coreFacts ?? []).map(fact => {
    const candidates = (fact.candidates ?? []).map(candidate => {
      const qualifiedKey = JSON.stringify([candidate.assertionId, candidate.pieceId]);
      const properties = presentation[qualifiedKey]?.properties?.filter(property => property.propertyId === candidate.propertyId) ?? [];
      const roots = qualifiedElements.get(qualifiedKey) ?? [];
      const attempts = properties.flatMap(property => roots.flatMap(root => {
        if (property.role === 'color') return [{role:property.role,source:'known-css-color-band',...colorPaint(root,property)}];
        const {elements,source} = roleElements(root,property);
        return elements.map(element => ({role:property.role,source,...textPaint(element,property.text)}));
      }));
      const painted = attempts.find(item => item.exposed);
      return {...candidate,qualifiedKey,exposed:!!painted,
        reason:painted?.reason ?? (!properties.length ? 'no-frozen-property-presentation' : !roots.length ? 'qualified-piece-not-rendered' : attempts[0]?.reason ?? 'property-not-rendered'),
        attempts};
    });
    return {id:fact.id,exposed:candidates.some(candidate => candidate.exposed),candidates};
  });
  const coreNumerator = coreFacts.filter(fact => fact.exposed).length;
  const coreInformationExposure = {numerator:coreNumerator,denominator:coreFacts.length,
    ratio:coreFacts.length ? round(coreNumerator / coreFacts.length) : null,
    window:{documentTop:0,documentBottom:2 * innerHeight,initialScrollX:scrollX,initialScrollY:scrollY},facts:coreFacts};
  // Only actual physical face/art surfaces contribute. A large board pane,
  // button hitbox, empty slot, padding or the gap between pieces contributes 0.
  const physicalSelector = '.piece-face-values,.real-piece,.gb-pile-chip,[data-drawing-piece] svg,[data-drawing-piece] img';
  const physicalCandidates = query(physicalSelector).filter(displayed);
  const physicalSurfaces = physicalCandidates.filter(element => !physicalCandidates.some(other => other !== element
    && other.contains(element) && other.matches('.piece-face-values,.real-piece,.gb-pile-chip'))).map(element => {
    let rectangle = rect(element.getBoundingClientRect());
    if (element instanceof SVGGraphicsElement) {
      try {
        const box = element.getBBox(), matrix = element.getScreenCTM();
        if (matrix && box.width > 0 && box.height > 0) {
          const corners = [[box.x,box.y],[box.x+box.width,box.y],[box.x,box.y+box.height],[box.x+box.width,box.y+box.height]]
            .map(([x,y]) => new DOMPoint(x,y).matrixTransform(matrix));
          rectangle = rect({left:Math.min(...corners.map(p=>p.x)),right:Math.max(...corners.map(p=>p.x)),
            top:Math.min(...corners.map(p=>p.y)),bottom:Math.max(...corners.map(p=>p.y))});
        }
      } catch { usefulnessLimits.add('An SVG without getBBox geometry uses its rendered element rectangle.'); }
    }
    const painted = usefulnessClip([rectangle],element,viewportRect);
    return {...describe(element),rect:outputRect(rectangle),paintRects:painted.map(outputRect)};
  });
  const intervals = physicalSurfaces.flatMap(surface => surface.paintRects.map(r => [r.top,r.bottom])).sort((a,b)=>a[0]-b[0]);
  const unionIntervals = [];
  for (const [top,bottom] of intervals) {
    const last = unionIntervals[unionIntervals.length-1];
    if (last && top <= last[1]) last[1] = Math.max(last[1],bottom);
    else unionIntervals.push([top,bottom]);
  }
  const paintedHeight = unionIntervals.reduce((sum,[top,bottom])=>sum+bottom-top,0);
  const firstScreenContentRatio = {ratio:round(paintedHeight / Math.max(1,innerHeight)),paintedHeightPx:round(paintedHeight),
    viewportHeightPx:innerHeight,intervals:unionIntervals.map(interval=>interval.map(round)),surfaces:physicalSurfaces};
  coreInformationExposure.limitations = [...usefulnessLimits];
  firstScreenContentRatio.limitations = [...usefulnessLimits];

  const documentHeight = Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight ?? 0);
  return {version, policy: {
    words: 'Non-whitespace spans across descendant text nodes; UTF-16 offsets.',
    wordSplit: 'All displayed names, including offscreen content. A word occupies more than one geometric line before clipping.',
    sameLine: 'Vertical centers within max(1px, 35% of the smaller fragment height); fixed line anchor.',
    candidatePaint: 'Range rectangles intersected with ancestor overflow client boxes; viewport reported separately.',
    statuses: 'questionLikeVisibleTotal includes every visible phrase matching 확인 필요/미확정/근거, including collapsed disclosure labels; questionLikeStatuses excludes that separately reported subset. Neither is userQuestions.',
    overflow: 'scrollWidth/clientWidth or scrollHeight/clientHeight differs by more than 1 CSS px.',
    boardArea: 'Union of viewport-clipped board container rectangles; overlapping/nested boards counted once.',
    kindAsCardTitle: 'Card title equals component id/name/kind or a current bound piece.readout.values string. Field IDs lowercased with whitespace/_/- removed must equal kind/type/cardtype/componenttype/category. Nonempty literal strings only; title equality collapses whitespace and case-folds. No history, labels, translations or game branches.',
    chipRepetitions: 'Second and later displayed nonempty chips with exactly the same bound component ID, field ID and whitespace-collapsed visible literal. Includes identity/category chips, not titles; no suppression is performed.',
    nonApplicableUnknown: 'Actually displayed unknown-badge field IDs intersect exact-pin display declaration masks from current effective values. Earlier UI uses frozen exact qualified baseline projection IDs, explicitly tagged; no text guessing.',
    chipPaddingOverflow: 'Displayed chip bounding box crosses its immediate parent content box (padding excluded) by more than 1 CSS px, with axis scaling.',
    emptyFaces: 'A displayed nonempty data-compact-identity chip or data-compact-preserved-name literal is known information, alongside the existing name/numeric/color/back-face checks. For declared parts, every displayed nonempty part name without is-unconfirmed or unknown text is also known information.',
    coreInformationExposure: 'Frozen correctly read facts; one exact qualified property/role literal must fully survive initial horizontal and nested overflow clipping in page document interval [0, 2*viewportHeight]. Attribute-only labels never qualify.',
    firstScreenContentRatio: 'Vertical union of actual physical face/art rectangles clipped to initial viewport and ancestor client boxes, divided by viewport height. Excludes board containers and empty layout space.',
    limits: ['Ranges describe layout, including line-clamped or ellipsized text, not exact painted glyphs.',
      'Candidate paint cannot prove occlusion, ellipsis masking, clip-path, border-radius or rotated/skewed clipping.',
      'Empty faces is a DOM content heuristic; native SVG faces are excluded.',
      'Unbound card titles cannot be checked against component declarations.'],
  }, settled: {fonts, frames}, sessionSource, viewport,
  page: {height: documentHeight, width: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0)},
  counts: {names: names.length, words: names.reduce((sum, name) => sum + name.words.length, 0),
    wordSplit: names.reduce((sum, name) => sum + name.wordSplit, 0),
    candidatePaintWordSplit: names.reduce((sum, name) => sum + name.candidatePaintWordSplit, 0),
    clippedWords: names.flatMap(name => name.words).filter(word => word.clipped).length,
    nameOverflow: names.filter(name => name.overflow.horizontal || name.overflow.vertical).length,
    valueOverflow: values.filter(value => value.overflow.horizontal || value.overflow.vertical).length,
    kindAsCardTitle: names.filter(name => name.kindAsCardTitle).length,
    unboundCardTitles: names.filter(name => name.isCard && !name.component).length,
    questionLikeVisibleTotal: statuses.length,
    questionLikeStatuses: statuses.filter(status => !status.closedDisclosureLabel).length,
    closedDisclosureLabels: statuses.filter(status => status.closedDisclosureLabel).length,
    conventionalActions: actions.length, exceptionNotices: exceptionNotices.length,
    exceptionButtons: exceptionNotices.reduce((sum, notice) => sum + notice.buttons.length, 0),
    chipRepetitions: chips.filter(chip => chip.repeated).length, nonApplicableUnknown: nonApplicableUnknowns.length,
    chipPaddingOverflow: chips.filter(chip => chip.paddingOverflow).length,
    emptyFaces: faces.filter(face => face.empty).length, compactFaces: faces.length},
  board: {selector: boardSelector, viewportAreaRatio: round(boardArea / Math.max(1, innerWidth * innerHeight)),
    areaPx: round(boardArea), viewportAreaPx: innerWidth * innerHeight,
    regions: boards.map(board => ({...board, rects: board.rects.map(outputRect)}))},
  coreInformationExposure, firstScreenContentRatio,
  names, values, statuses, actions, exceptionNotices, faces, chips, nonApplicableUnknowns};
}
