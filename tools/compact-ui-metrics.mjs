/**
 * Read-only browser measurement. Keep every dependency inside this function:
 * Chrome runners can evaluate `(${measureCompactUI.toString()})()` unchanged.
 * This measures layout rectangles, not rasterized glyphs or OCR accuracy.
 */
export async function measureCompactUI(options = {}) {
  const version = 'compact-ui-metrics/1.13';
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
  // Fixed/stuck overlays are paint obstructions, not overflow. Subtract their
  // actual paint bounds from usefulness geometry; never mutate pointer-events
  // or scroll to obtain a hit test. A transparent positioning wrapper is not
  // itself a painted rectangle. Semi-transparent paint is conservatively
  // excluded rather than assumed readable through the overlay.
  const overlayLimits = new Set();
  const alpha = color => {
    if (!color || color === 'transparent') return 0;
    const match = /(?:rgba?|color)\([^)]*[,/]\s*([\d.]+)(%)?\s*\)$/u.exec(color);
    return match && (color.startsWith('rgba') || color.includes('/')) ? Number(match[1]) / (match[2] ? 100 : 1) : 1;
  };
  const isContext = element => {
    const css = style(element), parent = element.parentElement && style(element.parentElement);
    return element === document.documentElement || ['fixed','sticky'].includes(css.position)
      || css.zIndex !== 'auto' && (css.position !== 'static' || /flex|grid/u.test(parent?.display ?? ''))
      || Number(css.opacity) < 1 || css.transform !== 'none' || css.perspective !== 'none'
      || css.filter !== 'none' || css.backdropFilter && css.backdropFilter !== 'none'
      || css.isolation === 'isolate' || css.mixBlendMode !== 'normal'
      || /paint|layout|strict|content/u.test(css.contain) || /transform|opacity|filter/u.test(css.willChange);
  };
  const contextChain = element => {
    const chain = [];
    for (let e = element; e; e = e.parentElement) if (isContext(e)) chain.unshift(e);
    return chain;
  };
  const topLayer = element => {
    for (let e = element; e; e = e.parentElement) {
      try { if (e.matches(':modal,:popover-open')) return e; } catch { /* Unsupported selector is not evidence. */ }
    }
    return null;
  };
  const above = (owner, target) => {
    if (owner === target || owner.contains(target) || target.contains(owner)) return false;
    const aTop = topLayer(owner), bTop = topLayer(target);
    if (aTop !== bTop) return !!aTop;
    const a = contextChain(owner), b = contextChain(target); let i = 0;
    while (a[i] && a[i] === b[i]) i++;
    const left = a[i] ?? owner, right = b[i] ?? target, common = a[i-1];
    const level = (branch, original, context) => {
      if (context) { const z = Number.parseInt(style(branch).zIndex,10); return [Number.isFinite(z) ? z : 0, 1]; }
      let positioned = false;
      for (let e = original; e && e !== common; e = e.parentElement) positioned ||= style(e).position !== 'static';
      return [0, positioned ? 1 : 0];
    };
    const [az,ap] = level(left,owner,!!a[i]), [bz,bp] = level(right,target,!!b[i]);
    if (az !== bz) return az > bz;
    if (ap !== bp) return ap > bp;
    return !!(right.compareDocumentPosition(left) & Node.DOCUMENT_POSITION_FOLLOWING);
  };
  const subtract = (source, cover) => {
    const hit = intersect(source,cover); if (!nonempty(hit)) return [source];
    return [rect({left:source.left,right:source.right,top:source.top,bottom:hit.top}),
      rect({left:source.left,right:source.right,top:hit.bottom,bottom:source.bottom}),
      rect({left:source.left,right:hit.left,top:hit.top,bottom:hit.bottom}),
      rect({left:hit.right,right:source.right,top:hit.top,bottom:hit.bottom})].filter(nonempty);
  };
  const overlayRoots = query('*').filter(element => {
    const css = style(element); if (!['fixed','sticky'].includes(css.position) || !displayed(element)) return false;
    // A transformed/filter containing block makes fixed descendants local to
    // scrolling content; do not incorrectly repeat them at viewport edges.
    for (let e = element.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      const s = style(e);
      if (s.transform !== 'none' || s.perspective !== 'none' || s.filter !== 'none' || /paint|layout|strict|content/u.test(s.contain)) {
        overlayLimits.add('Locally contained fixed/sticky elements are not modeled as viewport overlays.'); return false;
      }
    }
    if (css.position === 'sticky') {
      const bounds = element.getBoundingClientRect(), top = Number.parseFloat(css.top), bottom = Number.parseFloat(css.bottom);
      if (!(Number.isFinite(top) && Math.abs(bounds.top-top) <= 1 || Number.isFinite(bottom) && Math.abs(bounds.bottom-(innerHeight-bottom)) <= 1)) return false;
    }
    return true;
  });
  const overlayRegions = [];
  for (const root of overlayRoots) for (const owner of [root,...root.querySelectorAll('*')]) {
    if (!displayed(owner) || overlayRoots.some(other => other !== root && root.contains(other) && other.contains(owner))) continue;
    const css = style(owner), bounds = rect(owner.getBoundingClientRect()), paints = [];
    if (alpha(css.backgroundColor) > 0 || css.backgroundImage !== 'none' || owner.matches('img,canvas,video,svg')) paints.push({kind:'painted-box',bounds});
    else for (const [side,raw] of [['top',css.borderTopWidth],['right',css.borderRightWidth],['bottom',css.borderBottomWidth],['left',css.borderLeftWidth]]) {
      const width = Number.parseFloat(raw), color = css['border'+side[0].toUpperCase()+side.slice(1)+'Color'];
      if (!(width > 0 && alpha(color) > 0)) continue;
      paints.push({kind:'border',bounds:rect({...bounds,
        ...(side==='top'?{bottom:bounds.top+width}:side==='bottom'?{top:bounds.bottom-width}:side==='left'?{right:bounds.left+width}:{left:bounds.right-width})})});
    }
    if (alpha(css.color) > 0) for (const node of owner.childNodes) if (node.nodeType === Node.TEXT_NODE && /\S/u.test(node.textContent ?? '')) {
      const range = document.createRange(); range.selectNodeContents(node);
      for (const bounds of [...range.getClientRects()].map(rect).filter(nonempty)) paints.push({kind:'text',bounds});
    }
    for (const paint of paints) for (const bounds of clipRects([paint.bounds],owner).map(r=>intersect(r,viewportRect)).filter(nonempty))
      overlayRegions.push({root,owner,kind:paint.kind,bounds});
    if (css.clipPath !== 'none' || css.maskImage && css.maskImage !== 'none') overlayLimits.add('Overlay clip paths/masks use conservative paint bounds.');
    if (css.boxShadow !== 'none') overlayLimits.add('Overlay shadows outside layout paint bounds are not resolved.');
    for (const pseudo of ['::before','::after']) {
      const value = getComputedStyle(owner,pseudo);
      if (value.content !== 'none' && value.content !== 'normal') overlayLimits.add('Generated overlay pseudo-elements have no independently measurable DOM paint box.');
    }
  }
  const subtractOverlays = (rectangles,target,twoScreens=false) => {
    let result = rectangles;
    for (const region of overlayRegions) {
      if (!above(region.owner,target)) continue;
      for (const shift of twoScreens ? [-scrollY,innerHeight-scrollY] : [0]) {
        const cover = rect({...region.bounds,top:region.bounds.top+shift,bottom:region.bounds.bottom+shift});
        result = result.flatMap(r=>subtract(r,cover));
      }
    }
    return result;
  };
  const fixedOverlayOcclusion = {version:'fixed-overlay-paint-bounds/1',
    regions:overlayRegions.map(({root,owner,kind,bounds})=>({root:{...describe(root),id:root.id||null},owner:{...describe(owner),id:owner.id||null},kind,bounds:outputRect(bounds)})),
    limitations:['Conservative layout paint bounds, not raster alpha/readability: any nonzero-alpha overlay paint is excluded. Transparent unpainted wrappers do not cover their whole boxes.',
      'CSS stacking contexts and DOM paint order distinguish overlays above from behind a target, including pointer-events:none. Own ancestors/descendants never occlude their own physical representation.',
      'Fixed/currently-stuck viewport overlays repeat at each of the first two document screen positions. No scrolling or DOM/style mutation is performed.',...overlayLimits]};

  // Usefulness is a separate, stricter paint-candidate measurement. Never infer
  // correct facts from DOM text: the caller freezes the eligible denominator and
  // supplies the production selector's qualified property/role projection.
  const usefulnessLimits = new Set([
    'Fixed/stuck overlay paint bounds are excluded conservatively; other pixel-level occlusion, clip-path, rounded corners and rotated clipping remain unresolved.',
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
    return subtractOverlays(clipped.map(r => intersect(r, windowRect)).filter(nonempty),element,windowRect===pageWindow);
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
  const categoryColorMatch = (cell,property) => {
    const literal=cell.getAttribute('data-compact-category-value'),declaredColor=cell.getAttribute('data-compact-category-color');
    const actual=style(cell).backgroundColor;
    return displayed(cell) && cell.getAttribute('data-compact-property')===property.propertyId
      && property.rawValue!==undefined && String(property.rawValue)===literal
      && !!declaredColor && !/^(transparent|rgba\([^)]*,\s*0(?:\.0+)?\))$/u.test(actual)
      && cssColor(declaredColor)===cssColor(actual);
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
        const textAttempts = elements.map(element => {
          const cell=element.closest('[data-compact-category-color]');
          const expected=cell && root.contains(cell) && categoryColorMatch(cell,property) && property.displayedLabel
            ? property.displayedLabel : property.text;
          return {role:property.role,source,...textPaint(element,expected)};
        });
        const categoryAttempts=[root,...root.querySelectorAll('[data-compact-category-color]')]
          .filter(cell=>cell.hasAttribute('data-compact-category-color')&&categoryColorMatch(cell,property)).map(cell=>{
            const raw=rect(cell.getBoundingClientRect()),paint=usefulnessClip([raw],cell,pageWindow);
            return {role:property.role,source:'qualified-authored-category-color-cell',exposed:paint.some(r=>r.width>=0.5&&r.height>=0.5),
              reason:paint.length?'visible-known-category-color':'category-color-offscreen',rects:[outputRect(raw)],paintRects:paint.map(outputRect)};
          });
        return [...textAttempts,...categoryAttempts];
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
  const physicalElements = physicalCandidates.filter(element => !physicalCandidates.some(other => other !== element
    && other.contains(element) && other.matches('.piece-face-values,.real-piece,.gb-pile-chip')));
  const physicalSurfaces = physicalElements.map(element => {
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

  // General text diagnostics use direct text owners, so a badge counts once
  // without also counting its card, button, pane, and page ancestors.
  const geometryTolerance = 0.5;
  const clientBox = element => {
    const b = element.getBoundingClientRect();
    const sx = element.offsetWidth ? b.width / element.offsetWidth : 1;
    const sy = element.offsetHeight ? b.height / element.offsetHeight : 1;
    return rect({left:b.left + element.clientLeft * sx, top:b.top + element.clientTop * sy,
      right:b.left + (element.clientLeft + element.clientWidth) * sx,
      bottom:b.top + (element.clientTop + element.clientHeight) * sy});
  };
  const directTextRects = element => [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && /\S/u.test(node.textContent ?? ''))
    .flatMap(node => {
      const literal = node.textContent ?? '', start = literal.search(/\S/u), end = literal.search(/\s*$/u);
      const range = document.createRange();range.setStart(node,start);range.setEnd(node,end);
      return [...range.getClientRects()].map(rect).filter(nonempty);
    });
  const transparentColor = color => color === 'transparent' || /rgba\([^)]*,\s*0(?:\.0+)?\)$/u.test(color);
  const textVisible = element => {
    if(parseFloat(style(element).fontSize)===0||transparentColor(style(element).color))return false;
    if(displayed(element))return true;
    // display:contents has no element box, but its direct text still paints.
    // Keep the old displayed() contract unchanged for historical metrics.
    if(style(element).display!=='contents'||!element.isConnected||element.closest('option,template,script,style'))return false;
    for(let current=element;current;current=current.parentElement){
      const css=style(current);
      if(css.display==='none'||css.visibility==='hidden'||css.visibility==='collapse'||css.contentVisibility==='hidden'||Number(css.opacity)===0)return false;
      if(current.tagName==='DETAILS'&&!current.open){
        const summary=[...current.children].find(child=>child.tagName==='SUMMARY');
        if(!summary?.contains(element))return false;
      }
    }
    return directTextRects(element).some(nonempty);
  };
  const inlineContent = container => [...container.children].every(child=>{
    if(style(child).display==='none')return true;
    if(style(child).display==='contents')return inlineContent(child);
    return style(child).display==='inline'&&inlineContent(child);
  });
  const sameInlineContext = (owner,container) => {
    for(let current=owner;current&&current!==container;current=current.parentElement){
      if(!['inline','contents'].includes(style(current).display))return false;
    }
    return container===owner||container.contains(owner);
  };
  const clampTruncationFragment = container => textNodes(container).some(({node})=>{
    if(!textVisible(node.parentElement))return false;
    const range=document.createRange();range.selectNodeContents(node);
    const rectangles=[...range.getClientRects()].map(rect).filter(nonempty);
    // Chrome normalizes legacy box display values. Its active truncation adds
    // a shorter overlapping fragment inside the SAME text-node Range. Avoid
    // ancestor-range duplicate inline boxes and nonoverlapping bidi fragments.
    return rectangles.some((a,i)=>rectangles.slice(i+1).some(b=>
      Math.abs(a.top-b.top)<=geometryTolerance&&Math.abs(a.bottom-b.bottom)<=geometryTolerance
      &&(Math.abs(a.left-b.left)<=geometryTolerance||Math.abs(a.right-b.right)<=geometryTolerance)
      &&Math.abs(a.width-b.width)>geometryTolerance&&nonempty(intersect(a,b))));
  });
  const inlineLegacyBoxEvidence = element => {
    const declared=element.style.getPropertyValue('display').trim(),css=style(element);
    if(!['-webkit-box','-webkit-inline-box'].includes(declared))return false;
    const expected=declared==='-webkit-box'?'flow-root':'inline-block';
    if(css.display!==expected||css.animationName.split(',').some(name=>name.trim()!=='none'))return false;
    if(css.transitionDuration.split(',').some(value=>parseFloat(value)>0)
      &&css.transitionProperty.split(',').some(value=>['all','display'].includes(value.trim())))return false;
    let uncertain=false;
    const inlineImportant=element.style.getPropertyPriority('display')==='important';
    const inspect = rules => {
      for(const rule of rules){
        if(rule.style?.getPropertyPriority('display')==='important'&&!inlineImportant){
          try{if(rule.selectorText&&element.matches(rule.selectorText)
            &&rule.style.getPropertyValue('display').trim()!==declared)uncertain=true;}
          catch{uncertain=true;}
        }
        // A nonmatching media condition cannot compete. Other grouping rules
        // are inspected conservatively without attempting a cascade engine.
        if(rule.media&&!matchMedia(rule.media.mediaText).matches)continue;
        try{if(rule.styleSheet)inspect(rule.styleSheet.cssRules);else if(rule.cssRules)inspect(rule.cssRules);}
        catch{uncertain=true;}
      }
    };
    for(const sheet of [...document.styleSheets,...(document.adoptedStyleSheets??[])]){
      if(sheet.disabled||sheet.media?.mediaText&&!matchMedia(sheet.media.mediaText).matches)continue;
      try{inspect(sheet.cssRules);}catch{uncertain=true;}
    }
    return !uncertain;
  };
  const ellipsisStyle = (element,owner=element) => {
    const css=style(element),clamp=Number.parseInt(css.getPropertyValue('-webkit-line-clamp')||css.getPropertyValue('line-clamp'),10);
    const declaredClamp=Number.isFinite(clamp)&&clamp>0?clamp:null;
    const sameContext=sameInlineContext(owner,element)&&inlineContent(element);
    // CSS declarations alone do not prove an ellipsis mechanism is active.
    // Nested blocks/atomic inline boxes are not this container's line content.
    const blockContainer=['block','flow-root','inline-block','list-item','table-cell','table-caption'].includes(css.display);
    const textActive=css.textOverflow==='ellipsis'&&blockContainer&&/^(nowrap|pre)$/u.test(css.whiteSpace)&&sameContext;
    const legacyBox=['-webkit-box','-webkit-inline-box'].includes(css.display);
    const normalizedBox=['flow-root','inline-block'].includes(css.display);
    const truncationFragment=declaredClamp!==null&&normalizedBox&&css.textOverflow!=='ellipsis'
      &&css.getPropertyValue('-webkit-box-orient')==='vertical'&&sameContext&&clampTruncationFragment(element);
    const inlineAuthoredBox=declaredClamp!==null&&normalizedBox&&sameContext&&inlineLegacyBoxEvidence(element);
    const clampActive=declaredClamp!==null&&(legacyBox||truncationFragment||inlineAuthoredBox)
      &&css.getPropertyValue('-webkit-box-orient')==='vertical'&&sameContext;
    return {textOverflow:textActive,lineClamp:clampActive?declaredClamp:null,truncationFragment,inlineAuthoredBox,
      declaredTextOverflow:css.textOverflow==='ellipsis',declaredLineClamp:declaredClamp,
      activeInlineContext:sameContext,display:css.display,whiteSpace:css.whiteSpace,boxOrient:css.getPropertyValue('-webkit-box-orient')};
  };
  // No viewport boundary here: ordinary offscreen page text remains reachable.
  // A nested scroll boundary is recorded separately from a fixed lost glyph.
  const textOwners = query('*').filter(element => !element.matches('textarea') && textVisible(element)
    && [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && /\S/u.test(node.textContent ?? '')));
  const generalTextElements = textOwners.map((element,index) => {
    const raw = directTextRects(element), css = style(element), own = overflow(element);
    const ownX = element.clientWidth > 0 && element.scrollWidth > element.clientWidth;
    const ownY = element.clientHeight > 0 && element.scrollHeight > element.clientHeight;
    const ownStyle = ellipsisStyle(element), losses = [];
    let remaining = raw;
    for (let current = element; current; current = current.parentElement) {
      if (current === document.scrollingElement || current === document.documentElement || current === document.body) continue;
      const currentStyle = style(current), box = clientBox(current), intended = ellipsisStyle(current,element);
      // A non-replaced inline does not establish an overflow clipping box.
      if (currentStyle.display === 'contents' || currentStyle.display === 'inline' && current.clientWidth === 0 && current.clientHeight === 0) continue;
      const xKind = /^(hidden|clip)$/.test(currentStyle.overflowX) ? 'fixed' : /^(auto|scroll)$/.test(currentStyle.overflowX) ? 'reachable-scroll' : null;
      const yKind = /^(hidden|clip)$/.test(currentStyle.overflowY) ? 'fixed' : /^(auto|scroll)$/.test(currentStyle.overflowY) ? 'reachable-scroll' : null;
      if (!xKind && !yKind) continue;
      const xLoss = xKind && remaining.some(r => r.left < box.left - geometryTolerance || r.right > box.right + geometryTolerance);
      const yLoss = yKind && remaining.some(r => r.top < box.top - geometryTolerance || r.bottom > box.bottom + geometryTolerance);
      if (xLoss || yLoss) losses.push({...describe(current),id:current.id || null,self:current===element,
        kind:xLoss && xKind === 'fixed' || yLoss && yKind === 'fixed' ? 'fixed' : 'reachable-scroll',
        x:xLoss ? xKind : null,y:yLoss ? yKind : null,
        intentionalX:!!xLoss && intended.textOverflow && xKind === 'fixed',
        intentionalY:!!yLoss && intended.lineClamp !== null && yKind === 'fixed',
        ellipsis:intended,box:outputRect(box),beforeRects:remaining.map(outputRect),
        afterRects:remaining.map(r=>intersect(r,box,!!xKind,!!yKind)).filter(nonempty).map(outputRect)});
      remaining = remaining.map(r=>intersect(r,box,!!xKind,!!yKind)).filter(nonempty);
    }
    const fixedGlyphClipping = losses.some(loss=>loss.x==='fixed'||loss.y==='fixed');
    const accidentalGlyphClipping = losses.some(loss=>loss.x==='fixed'&&!loss.intentionalX || loss.y==='fixed'&&!loss.intentionalY);
    const intentionalEllipsis = losses.some(loss=>loss.intentionalX||loss.intentionalY)
      || ownX && ownStyle.textOverflow && /^(hidden|clip)$/.test(css.overflowX)
      || ownY && ownStyle.lineClamp !== null && /^(hidden|clip)$/.test(css.overflowY);
    const ownAccidental = ownX && !(ownStyle.textOverflow && /^(hidden|clip)$/.test(css.overflowX))
      || ownY && !(ownStyle.lineClamp !== null && /^(hidden|clip)$/.test(css.overflowY));
    return {index,...describe(element),id:element.id||null,text:clean([...element.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join('')),
      rect:outputRect(rect(element.getBoundingClientRect())),rects:raw.map(outputRect),paintCandidateRects:remaining.map(outputRect),
      inInitialViewport:raw.some(r=>nonempty(intersect(r,viewportRect))),
      ownScroll:{...own,horizontal:ownX,vertical:ownY,widthDifference:element.scrollWidth-element.clientWidth,heightDifference:element.scrollHeight-element.clientHeight,
        widthMeasurable:element.clientWidth>0,heightMeasurable:element.clientHeight>0},
      fixedGlyphClipping,accidentalGlyphClipping,intentionalEllipsis,
      reachableScrollClipping:losses.some(loss=>loss.x==='reachable-scroll'||loss.y==='reachable-scroll'),
      generalTextOverflow:!!ownAccidental||accidentalGlyphClipping,losses};
  });
  for(const element of query('input:not([type="hidden"]),textarea,select').filter(displayed)){
    if(element.matches('input[type="checkbox"],input[type="radio"],input[type="range"],input[type="color"],input[type="file"],input[type="image"]'))continue;
    const selected=element.tagName==='SELECT'?[...element.selectedOptions].map(option=>option.label||option.textContent).join(' '):null;
    const value=selected??element.value??'',placeholder=element.getAttribute('placeholder')??'';
    const literal=String(value||placeholder);if(!clean(literal))continue;
    const css=style(element),own=overflow(element),intended=ellipsisStyle(element);
    const x=element.clientWidth>0&&element.scrollWidth>element.clientWidth,y=element.clientHeight>0&&element.scrollHeight>element.clientHeight;
    const intentionalX=x&&intended.textOverflow&&/^(hidden|clip)$/.test(css.overflowX);
    const intentionalY=y&&intended.lineClamp!==null&&/^(hidden|clip)$/.test(css.overflowY);
    const rectangle=rect(element.getBoundingClientRect());
    generalTextElements.push({index:generalTextElements.length,...describe(element),id:element.id||null,
      text:element.matches('input[type="password"]')?'[masked password: '+literal.length+' characters]':clean(literal),
      nativeTextSource:selected!==null?'selected-options':value?'current-value':'placeholder',nativeGlyphClipping:'unverified-no-dom-range',
      rect:outputRect(rectangle),rects:[],paintCandidateRects:[],inInitialViewport:nonempty(intersect(rectangle,viewportRect)),
      ownScroll:{...own,horizontal:x,vertical:y,widthDifference:element.scrollWidth-element.clientWidth,heightDifference:element.scrollHeight-element.clientHeight,
        widthMeasurable:element.clientWidth>0,heightMeasurable:element.clientHeight>0},
      fixedGlyphClipping:false,accidentalGlyphClipping:false,intentionalEllipsis:!!intentionalX||!!intentionalY,
      reachableScrollClipping:false,generalTextOverflow:x&&!intentionalX||y&&!intentionalY,losses:[]});
  }
  const generalTextOverflow = {count:generalTextElements.filter(item=>item.generalTextOverflow).length,
    checkedElements:generalTextElements.length,ownScrollOverflow:generalTextElements.filter(item=>item.ownScroll.horizontal||item.ownScroll.vertical).length,
    fixedGlyphClipping:generalTextElements.filter(item=>item.fixedGlyphClipping).length,
    accidentalGlyphClipping:generalTextElements.filter(item=>item.accidentalGlyphClipping).length,
    intentionalEllipsis:generalTextElements.filter(item=>item.intentionalEllipsis).length,
    reachableScrollClipping:generalTextElements.filter(item=>item.reachableScrollClipping).length,
    geometryTolerancePx:geometryTolerance,elements:generalTextElements,
    limitations:['Direct text-owner elements are units. Visible native input current value/placeholder, textarea current value and selected option labels use own scroll/client dimensions; native glyph/ancestor clipping is unverified because no DOM Range exists.',
      'Native controls without own scroll excess can still truncate native text; placeholder/selected label glyph visibility cannot be proved. CSS generated text is excluded; password contents are masked.',
      'Range rectangles describe font layout bounds, not exact painted glyph pixels. Clip-path, rounded corners, masks, occlusion and transforms can differ.',
      'Own scroll differences are exact positive integers; zero-client inline and display:contents text owners use Range geometry instead.',
      'Intentional ellipsis is conservative: active nonwrapping block text-overflow or vertical legacy box line-clamp in the same inline formatting context. Chrome normalized flow-root/inline-block additionally needs a shorter overlapping truncation fragment within one text-node Range, or explicit inline legacy-box display with no unresolved important stylesheet/animation competition. Inaccessible CSS or class-only no-fragment evidence stays uncertain; inline ancestor duplicates and nonoverlapping bidi fragments cannot excuse clipping.',
      'Ordinary page/viewport offscreen content is checked. Nested reachable scrolling is recorded separately; fixed hidden/clip losses remain failures.']};
  // Blank area is an area-weighted DOM approximation, independent of the old
  // empty-face boolean and the viewport vertical-union content ratio.
  const layoutClip = (rectangles,element) => {
    let result = rectangles;
    for(let current=element;current;current=current.parentElement){
      if(current===document.scrollingElement||current===document.documentElement||current===document.body)continue;
      const css=style(current),x=/^(hidden|clip|auto|scroll)$/.test(css.overflowX),y=/^(hidden|clip|auto|scroll)$/.test(css.overflowY);
      if(!x&&!y)continue;
      if(css.display==='contents'||css.display==='inline'&&current.clientWidth===0&&current.clientHeight===0)continue;
      const box=clientBox(current);result=result.map(r=>intersect(r,box,x,y)).filter(nonempty);
    }
    return result;
  };
  const svgBounds = element => {
    if(element instanceof SVGGraphicsElement){try{
      const b=element.getBBox(),m=element.getScreenCTM();
      if(m&&b.width>0&&b.height>0){const points=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(m));
        return rect({left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))});}
    }catch{/* The fallback and limitation are explicit below. */}}
    return rect(element.getBoundingClientRect());
  };
  const blankFaces = physicalElements.map((element,index) => {
    const box=rect(element.getBoundingClientRect()),faceRects=layoutClip([box],element);
    const regions=[];
    const add=(kind,source,raw,owner,details={})=>{
      const paint=layoutClip(raw,owner).flatMap(r=>faceRects.map(face=>intersect(r,face))).filter(nonempty);
      if(paint.length)regions.push({kind,...details,...describe(owner),id:owner.id||null,source,rects:raw.map(outputRect),paintRects:paint.map(outputRect)});
    };
    for(const owner of textOwners.filter(owner=>element===owner||element.contains(owner)))add('text','direct-nonwhitespace-text-ranges',directTextRects(owner),owner);
    const arts=[...(element.matches('svg,img')?[element]:[]),...element.querySelectorAll('svg,img')]
      .filter(art=>displayed(art)&&!art.closest('.piece-face-art[aria-hidden="true"]'));
    for(const art of arts.filter(art=>!arts.some(other=>other!==art&&other.contains(art))))add('icon','svg-getBBox-or-image-layout-bounds',[svgBounds(art)],art);
    const key=bindingFor(element).qualifiedKey,properties=presentation[key]?.properties??[];
    for(const property of properties.filter(property=>property.role==='color')){
      for(const face of [element,...element.querySelectorAll('.piece-face-values')].filter(face=>face.matches('.piece-face-values.is-compact-face'))){
        const css=style(face),gradient=/^linear-gradient\(90deg,\s*(rgba?\([^)]*\)|[^,\s]+)/u.exec(css.backgroundImage)?.[1];
        if(!property.color||cssColor(css.getPropertyValue('--piece-color').trim())!==cssColor(property.color)||cssColor(gradient)!==cssColor(property.color)||!/\b4px\b/u.test(css.backgroundImage))continue;
        const b=face.getBoundingClientRect(),sx=face.offsetWidth?b.width/face.offsetWidth:1,sy=face.offsetHeight?b.height/face.offsetHeight:1;
        const strip=rect({left:b.left+face.clientLeft*sx,top:b.top+face.clientTop*sy,right:Math.min(b.right-face.clientLeft*sx,b.left+(face.clientLeft+4)*sx),bottom:b.bottom-face.clientTop*sy});
        add('known-color','exact-qualified-presentation-color-band',[strip],face,{propertyId:property.propertyId,color:property.color});
      }
    }
    for(const cell of [element,...element.querySelectorAll('[data-compact-category-color]')].filter(cell=>cell.hasAttribute('data-compact-category-color')&&displayed(cell))){
      const propertyId=cell.getAttribute('data-compact-property'),literal=cell.getAttribute('data-compact-category-value'),declaredColor=cell.getAttribute('data-compact-category-color'),actualColor=style(cell).backgroundColor;
      const property=properties.find(property=>property.propertyId===propertyId&&categoryColorMatch(cell,property));
      if(!property||!declaredColor||transparentColor(actualColor)||cssColor(declaredColor)!==cssColor(actualColor))continue;
      add('known-category-color','qualified-authored-category-color-cell',[rect(cell.getBoundingClientRect())],cell,{propertyId,literal,color:actualColor});
    }
    const faceArea=unionArea(faceRects),informationArea=unionArea(regions.flatMap(region=>region.paintRects)),blank=Math.max(0,faceArea-informationArea);
    const firstRects=subtractOverlays(faceRects.map(r=>intersect(r,viewportRect)).filter(nonempty),element),firstInformation=regions.flatMap(region=>subtractOverlays(region.paintRects.map(r=>intersect(r,viewportRect)).filter(nonempty),element));
    return {index,...describe(element),box:outputRect(box),faceRects:faceRects.map(outputRect),faceAreaPx:round(faceArea),informationAreaPx:round(informationArea),blankAreaPx:round(blank),blankAreaRatio:faceArea?round(blank/faceArea):null,
      firstViewport:{faceAreaPx:round(unionArea(firstRects)),informationAreaPx:round(unionArea(firstInformation)),blankAreaPx:round(Math.max(0,unionArea(firstRects)-unionArea(firstInformation)))},regions};
  });
  const sumFace = key => blankFaces.reduce((sum,face)=>sum+face[key],0);
  const totalFaceArea=sumFace('faceAreaPx'),totalBlankArea=sumFace('blankAreaPx');
  const firstFaceArea=blankFaces.reduce((sum,face)=>sum+face.firstViewport.faceAreaPx,0),firstBlankArea=blankFaces.reduce((sum,face)=>sum+face.firstViewport.blankAreaPx,0);
  const physicalFaceBlankArea = {ratio:totalFaceArea?round(totalBlankArea/totalFaceArea):null,faceAreaPx:round(totalFaceArea),informationAreaPx:round(sumFace('informationAreaPx')),blankAreaPx:round(totalBlankArea),
    firstViewport:{ratio:firstFaceArea?round(firstBlankArea/firstFaceArea):null,faceAreaPx:round(firstFaceArea),blankAreaPx:round(firstBlankArea)},faces:blankFaces,
    limitations:['DOM area approximation, not painted pixel density: text uses Range layout boxes and icons use SVG bounds or image element boxes.',
      'Plain backgrounds, borders, shadows and whole content containers are not information. Known exact-qualified color strips and authored category color cells are.',
      'All displayed page-layout faces are included; page offscreen position does not remove them. Nested overflow is clipped at initial offsets; a separate firstViewport aggregate is reported.',
      'Face areas are summed per physical face; overlapping separate faces remain separate physical surfaces. Regions within each face use an area union.',
      'Ellipsis glyphs, CSS generated icons, clip-path, rounded corners, occlusion, image object-fit whitespace and SVG bounds containing internal empty space are not pixel-resolved.']};

  // Category palettes are supplied from exact declarations/effective values.
  // This is application coverage, never a photo-recognition score. Do not
  // resolve aliases or infer a category from a background color in this tool.
  const categoryMetadataProvided = Object.values(presentation).some(metadata=>Array.isArray(metadata?.categories));
  const categoryCandidates = query('[data-compact-property],[data-compact-identity],[data-compact-category]').filter(displayed).flatMap(element=>{
    const identity=describe(element),qualifiedKey=JSON.stringify([identity.assertionId,identity.pieceId]);
    const propertyId=element.getAttribute('data-compact-property')??element.getAttribute('data-compact-identity')??element.getAttribute('data-compact-category');
    const rows=(presentation[qualifiedKey]?.categories??[]).filter(row=>row.propertyId===propertyId&&['known','unknown'].includes(row.status));
    if(!rows.length)return [];
    const literal=element.getAttribute('data-compact-category-value');
    const exact=rows.filter(row=>literal!==null&&String(row.rawValue)===literal);
    const category=exact.length===1?exact[0]:rows.length===1?rows[0]:null;
    return category?[{element,category,qualifiedKey,propertyId}]:[];
  });
  const categoryCells = categoryCandidates.filter(candidate=>!categoryCandidates.some(other=>other!==candidate
    &&other.qualifiedKey===candidate.qualifiedKey&&other.propertyId===candidate.propertyId&&other.element.contains(candidate.element)))
    .map(({element,category,qualifiedKey,propertyId},index)=>{
      const literal=element.getAttribute('data-compact-category-value'),marker=element.getAttribute('data-compact-category-color');
      const actualColor=style(element).backgroundColor,expectedColor=category.color??null;
      const literalMatches=literal!==null&&String(category.rawValue)===literal;
      const markerMatches=!!marker&&!!expectedColor&&cssColor(marker)!==null&&cssColor(marker)===cssColor(expectedColor);
      const backgroundMatches=!!expectedColor&&!transparentColor(actualColor)&&cssColor(actualColor)===cssColor(expectedColor);
      const colored=category.status==='known'&&category.paletteDeclared===true&&literalMatches&&markerMatches&&backgroundMatches;
      const reason=category.status==='unknown'?'unknown-value':colored?'exact-category-color-applied':!category.paletteDeclared?'no-declared-palette':!expectedColor?'palette-declared-unmatched-literal'
        :!literalMatches?'original-literal-marker-missing-or-mismatched':!markerMatches?'expected-color-marker-missing-or-mismatched':'expected-background-color-missing-or-mismatched';
      return {index,...describe(element),id:element.id||null,qualifiedKey,propertyId,rawValue:category.rawValue??null,
        status:category.status,paletteDeclared:category.paletteDeclared===true,label:category.label??null,expectedColor,
        colored,reason,displayedText:visibleText(element),literalMarker:literal,colorMarker:marker,actualBackgroundColor:actualColor,
        literalMatches,markerMatches,backgroundMatches,rect:outputRect(rect(element.getBoundingClientRect()))};
    });
  const categoryColorApplication = {metadataProvided:categoryMetadataProvided,total:categoryCells.length,
    knownColored:categoryCells.filter(cell=>cell.status==='known'&&cell.colored).length,
    knownUncolored:categoryCells.filter(cell=>cell.status==='known'&&!cell.colored).length,
    unknown:categoryCells.filter(cell=>cell.status==='unknown').length,
    knownUncoloredNoPalette:categoryCells.filter(cell=>cell.status==='known'&&!cell.colored&&!cell.paletteDeclared).length,
    knownUncoloredUnmatchedLiteral:categoryCells.filter(cell=>cell.status==='known'&&!cell.colored&&cell.paletteDeclared&&!cell.expectedColor).length,
    knownUncoloredExpectedColorMissingOrWrong:categoryCells.filter(cell=>cell.status==='known'&&!cell.colored&&cell.paletteDeclared&&cell.expectedColor).length,
    cells:categoryCells,limitations:[
      'Only exact qualified metadata categories with displayed property/identity DOM cells are counted; no metadata yields zero category counts.',
      'A same-property semantic parent and its descendant text form one cell. Distinct sibling or repeated physical renderings remain separate cells.',
      'Displayed scope matches existing metrics: ordinary offscreen/scrollable content can count. This is computed CSS application coverage, not viewport exposure, raster occlusion or recognition accuracy.',
      'Expected colors and alias resolution are supplied externally from exact declarations/effective values; this tool performs no color or text alias inference.']};

  // Full board extent is independent of the fitted/panning wrapper's own box.
  const boardViewportSelector='[data-board-viewport],.gb-workbench,.restoration-scene-pan,.photo-layout-row-pan';
  const horizontalClip = (element, includeSelf=false) => {
    let left=0,right=innerWidth;const ancestors=[];
    for(let current=includeSelf?element:element.parentElement;current;current=current.parentElement){
      const css=style(current);if(!/^(hidden|clip|auto|scroll)$/.test(css.overflowX))continue;
      const b=current.getBoundingClientRect(),sx=current.offsetWidth?b.width/current.offsetWidth:1;
      const l=b.left+(current.clientLeft||0)*sx,r=l+(current.clientWidth||b.width/sx)*sx;
      left=Math.max(left,l);right=Math.min(right,r);ancestors.push({...describe(current),left:round(l),right:round(r),overflowX:css.overflowX});
    }
    return {left,right:Math.max(left,right),ancestors};
  };
  const boardGeometryRect = element => {
    if(element instanceof SVGGraphicsElement){try{const b=element.getBBox(),m=element.getScreenCTM();if(m&&b.width>0&&b.height>0){const ps=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(m));return rect({left:Math.min(...ps.map(p=>p.x)),right:Math.max(...ps.map(p=>p.x)),top:Math.min(...ps.map(p=>p.y)),bottom:Math.max(...ps.map(p=>p.y))});}}catch{}}
    return rect(element.getBoundingClientRect());
  };
  const horizontalLoss=(b,clip)=>{const visible=Math.max(0,Math.min(b.right,clip.right)-Math.max(b.left,clip.left));return {leftClipPx:round(Math.min(b.width,Math.max(0,clip.left-b.left))),rightClipPx:round(Math.min(b.width,Math.max(0,b.right-clip.right))),hiddenWidthPx:round(Math.max(0,b.width-visible)),visibleWidthPx:round(visible),visibleWidthRatio:b.width?round(visible/b.width):null};};
  const boardViewports=query(boardViewportSelector).filter(displayed).filter(e=>!e.parentElement?.closest(boardViewportSelector));
  const boardHorizontalRows=boardViewports.map((element,index)=>{
    const roots=[...element.querySelectorAll('[data-board-geometry],.gb-working-surface,.restoration-scene-canvas,.photo-layout-canvas')].filter(e=>!e.parentElement?.closest('[data-board-geometry],.gb-working-surface,.restoration-scene-canvas,.photo-layout-canvas'));
    if(!roots.length)roots.push(element);
    const candidates=[...new Set(roots.flatMap(root=>[root,...root.querySelectorAll('*')]))].filter(e=>displayed(e)&&!e.closest('[data-board-crop-background]'));
    const geometry=candidates.map(e=>({element:e,bounds:boardGeometryRect(e)})).filter(r=>nonempty(r.bounds));
    const full=geometry.length?rect({left:Math.min(...geometry.map(r=>r.bounds.left)),right:Math.max(...geometry.map(r=>r.bounds.right)),top:Math.min(...geometry.map(r=>r.bounds.top)),bottom:Math.max(...geometry.map(r=>r.bounds.bottom))}):rect(element.getBoundingClientRect());
    const clip=horizontalClip(element,true),pane=rect(element.getBoundingClientRect()),wrap=element.closest('.gb-workbench-wrap')??element;
    const controls=[...wrap.querySelectorAll('button,input,select,a,[role="button"]')].filter(displayed).map(e=>{const b=rect(e.getBoundingClientRect()),c=horizontalClip(e,true);return {...describe(e),label:e.getAttribute('aria-label')??visibleText(e),bounds:outputRect(b),...horizontalLoss(b,c)};});
    const texts=[];for(const {element:e}of geometry){const nodes=[...e.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE&&clean(n.textContent));if(!nodes.length)continue;const ranges=nodes.flatMap(n=>{const r=document.createRange();r.selectNodeContents(n);return [...r.getClientRects()].map(rect).filter(nonempty);});if(!ranges.length)continue;const b=rect({left:Math.min(...ranges.map(r=>r.left)),right:Math.max(...ranges.map(r=>r.right)),top:Math.min(...ranges.map(r=>r.top)),bottom:Math.max(...ranges.map(r=>r.bottom))}),c=horizontalClip(e,true),scale=e.offsetWidth?e.getBoundingClientRect().width/e.offsetWidth:1;const computed=parseFloat(style(e).fontSize)||0;texts.push({...describe(e),text:clean(nodes.map(n=>n.textContent).join('')),bounds:outputRect(b),computedFontPx:round(computed),renderedFontPx:round(computed*scale),...horizontalLoss(b,c)});}
    return {index,id:element.id||null,...describe(element),pane:outputRect(pane),fullBounds:outputRect(full),clipBounds:{left:round(clip.left),right:round(clip.right)},overflowAncestors:clip.ancestors,...horizontalLoss(full,clip),inInitialViewport:nonempty(intersect(pane,viewportRect)),descendantGeometryCount:geometry.length,excludedCroppedBackgrounds:element.querySelectorAll('[data-board-crop-background]').length,geometry:geometry.map(r=>({...describe(r.element),bounds:outputRect(r.bounds)})),texts,controls};
  });
  const boardHorizontalClipping={version:'board-horizontal-bounds/1',boardCount:boardHorizontalRows.length,clippedBoards:boardHorizontalRows.filter(r=>r.hiddenWidthPx>tolerance).length,initiallyVisibleClippedBoards:boardHorizontalRows.filter(r=>r.inInitialViewport&&r.hiddenWidthPx>tolerance).length,hiddenWidthPx:round(boardHorizontalRows.reduce((n,r)=>n+r.hiddenWidthPx,0)),clippedTextNodes:boardHorizontalRows.flatMap(r=>r.texts).filter(r=>r.hiddenWidthPx>tolerance).length,clippedControls:boardHorizontalRows.flatMap(r=>r.controls).filter(r=>r.hiddenWidthPx>tolerance).length,smallestRenderedFontPx:Math.min(Infinity,...boardHorizontalRows.flatMap(r=>r.texts.map(t=>t.renderedFontPx)))===Infinity?null:Math.min(...boardHorizontalRows.flatMap(r=>r.texts.map(t=>t.renderedFontPx))),boards:boardHorizontalRows,limitations:['Full extent unions actual descendant DOM/SVG geometry before wrapper clipping; horizontal loss intersects the document viewport and every overflow ancestor. Vertical visibility is reported separately.','An explicitly marked data-board-crop-background is a canonical cropped backdrop, not additional board extent; its declared geometry root still contributes.','Static text inside an img/SVG resource is not DOM text; no OCR, occlusion, rounded-corner or raster readability claim.']};

  // Registered display indicators describe actual paint/geometry, not recognition accuracy.
  const registeredRows=query('[data-registered-structure]').filter(displayed).map(surface=>{
    const root=surface.closest('.is-fit-board'),scaleRoot=surface.closest('.gb-working-surface'),scale=scaleRoot?scaleRoot.getBoundingClientRect().width/(parseFloat(style(scaleRoot).width)||1):1;
    const cells=[...surface.querySelectorAll('[data-template-cell]')].map(cell=>{
      const source=options.registeredCellMembers?.[cell.getAttribute('data-template-cell')],reported=cell.hasAttribute('data-occupied-members')?Number(cell.getAttribute('data-occupied-members')):null;
      const members=Array.isArray(source)?source.length:reported;
      const strokes=[...cell.querySelectorAll('.gb-occupancy-outline rect,.gb-occupancy-outline polygon,.gb-occupancy-outline path')].filter(e=>!e.closest('defs')).map(e=>({shape:e.tagName.toLowerCase(),path:e.getAttribute('d'),boundaryEdges:e.hasAttribute('data-boundary-edges')?Number(e.getAttribute('data-boundary-edges')):null,color:style(e).stroke,renderedWidthPx:round((parseFloat(style(e).strokeWidth)||0)*scale)}));
      const outline=style(cell);if(parseFloat(outline.outlineWidth)>0&&outline.outlineStyle!=='none')strokes.push({color:outline.outlineColor,renderedWidthPx:round(parseFloat(outline.outlineWidth)*scale)});
      return {id:cell.getAttribute('data-template-cell'),state:cell.getAttribute('data-template-state'),sourceMemberCount:members,reportedMemberCount:reported,memberSource:Array.isArray(source)?'frozen-display-members':reported===null?'unavailable':'source-qualified-dom-count',occupied:members===null?null:members>0,strokes,rect:outputRect(rect(cell.getBoundingClientRect()))};
    });
    const labels=[...surface.querySelectorAll('[data-board-landmark-label],.gb-track-outline text')].map(e=>{
      const box=rect(e.getBoundingClientRect()),visible=displayed(e),ctm=e instanceof SVGElement&&typeof e.getScreenCTM==='function'?e.getScreenCTM():null,fontScale=ctm?Math.hypot(ctm.a,ctm.b):scale;
      return {id:e.getAttribute('data-landmark-id'),text:clean(e.textContent),displayed:visible,hiddenReason:e.getAttribute('data-landmark-hidden'),priority:Number(e.getAttribute('data-landmark-priority')??0),renderedFontPx:round((parseFloat(style(e).fontSize)||0)*fontScale),rect:outputRect(box),inViewport:visible&&box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight};
    });
    const visible=labels.filter(l=>l.displayed),collisions=[];for(let i=0;i<visible.length;i++)for(let j=i+1;j<visible.length;j++){const a=visible[i].rect,b=visible[j].rect;if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)collisions.push([visible[i].id??visible[i].text,visible[j].id??visible[j].text]);}
    return {kind:surface.getAttribute('data-registered-structure'),scale:round(scale),rect:outputRect(rect(surface.getBoundingClientRect())),printedBackgroundOpacities:[...surface.querySelectorAll('img[data-board-crop-background]')].map(e=>Number(style(e).opacity)),cells,labels,visibleLabels:visible.length,hiddenPriorityLabels:labels.filter(l=>!l.displayed&&l.priority>0).length,minimumRenderedLandmarkFontPx:visible.length?Math.min(...visible.map(l=>l.renderedFontPx)):null,collisions};
  });
  const registeredBoardDisplay={version:'registered-board-display/1',boards:registeredRows,limits:['Occupancy comes from frozen supplied cell members or explicit source-qualified DOM count; unavailable members remain null. Printed geometry and occupied state alone never establish members.','Stroke widths/opacity are quantitative display indicators, not raster contrast/occlusion or restoration accuracy.','Rendered landmark fonts include the complete board CSS/SVG scale; hidden collision labels and viewport visibility are separate. Raster backdrop lettering is not measurable without OCR.']};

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
    firstScreenContentRatio: 'Vertical union of actual physical face/art rectangles clipped to initial viewport and ancestor client boxes with fixed/stuck overlay paint bounds subtracted, divided by viewport height. Excludes board containers and empty layout space.',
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
    emptyFaces: faces.filter(face => face.empty).length, compactFaces: faces.length,
    generalTextOverflow:generalTextOverflow.count, generalTextIntentionalEllipsis:generalTextOverflow.intentionalEllipsis,
    generalTextFixedGlyphClipping:generalTextOverflow.fixedGlyphClipping, generalTextReachableScrollClipping:generalTextOverflow.reachableScrollClipping},
  board: {selector: boardSelector, viewportAreaRatio: round(boardArea / Math.max(1, innerWidth * innerHeight)),
    areaPx: round(boardArea), viewportAreaPx: innerWidth * innerHeight,
    regions: boards.map(board => ({...board, rects: board.rects.map(outputRect)}))},
  coreInformationExposure, firstScreenContentRatio, generalTextOverflow, physicalFaceBlankArea, categoryColorApplication, boardHorizontalClipping, registeredBoardDisplay, fixedOverlayOcclusion,
  names, values, statuses, actions, exceptionNotices, faces, chips, nonApplicableUnknowns};
}
