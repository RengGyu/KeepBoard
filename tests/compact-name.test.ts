import assert from 'node:assert/strict';
import test from 'node:test';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {fitCompactName} from '../src/compact-name-fit';

register('../docs/board-story/feedback/skip-css.mjs', import.meta.url);
const {CompactName} = await import('../src/CompactName');
const metricsURL = new URL('../tools/compact-ui-metrics.mjs', import.meta.url).href;
const {measureCompactUI} = await import(metricsURL);
const render = (children: string, props: Omit<React.ComponentProps<typeof CompactName>, 'children'> = {}) =>
  renderToStaticMarkup(React.createElement(CompactName, {...props, children}));

test('compact names retain the complete accessible name, attributes and deterministic SSR markup', () => {
  const value = 'colored patterned side';
  const markup = render(value, {className: 'piece-card-title', id: 'face', 'aria-describedby': 'details'});
  assert.equal(render(value, {className: 'piece-card-title', id: 'face', 'aria-describedby': 'details'}), markup);
  assert.match(markup, /^<strong /);
  assert.match(markup, /class="compact-name piece-card-title"/);
  assert.match(markup, /title="colored patterned side"/);
  assert.match(markup, /aria-label="colored patterned side"/);
  assert.match(markup, /aria-describedby="details"/);
  assert.equal((markup.match(/data-compact-word=/g) ?? []).length, 3);
  assert.equal(markup.replace(/<[^>]*>/g, ''), value);
  assert.match(markup, /word-break:keep-all;overflow-wrap:normal/);
});

test('word spans preserve Korean, punctuation, emoji, numeric strings and original whitespace', () => {
  for (const value of ['FAMILIENRESTAURANT', '한글단어연속', '🧑‍🚀🌙', 'alpha-beta', '104', '  alpha\tbeta\n한글  ']) {
    const markup = render(value);
    assert.equal((markup.match(/data-compact-word=/g) ?? []).length, (value.match(/\S+/gu) ?? []).length);
    assert.equal(markup.replace(/<[^>]*>/g, ''), value);
  }
  const numeric = render('104', {style: {fontSize: 22}, title: '104 · 칸 규칙', 'aria-label': '전체 숫자 104'});
  assert.match(numeric, /font-size:22px/);
  assert.match(numeric, /title="104 · 칸 규칙"/);
  assert.match(numeric, /aria-label="전체 숫자 104"/);
});

test('name text remains escaped text, including in title and aria attributes', () => {
  const markup = render('<script>alert("x")</script> & 이름');
  assert(!markup.includes('<script>'));
  assert.match(markup, /&lt;script&gt;/);
  assert.match(markup, /&amp;/);
});

// Controlled geometry tests verify the fitting decision itself. They are not
// reported as real layout evidence; the exported fixture below uses Chrome DOM.
function geometry(wordsAt20px: number[], width: number, base = 20) {
  let assigned = '';
  const element = {
    clientWidth: width,
    style: {get fontSize() { return assigned; }, set fontSize(value: string) { assigned = value; },
      removeProperty() { assigned = ''; }},
    ownerDocument: {defaultView: {getComputedStyle: () => ({fontSize: `${Number.parseFloat(assigned) || base}px`, paddingLeft: '0px', paddingRight: '0px'})}},
    querySelectorAll: () => wordsAt20px.map(size => ({get scrollWidth() { return Math.round(size * (Number.parseFloat(assigned) || base) / 20); }})),
  };
  return element;
}

test('fitter shrinks an overwide word, re-expands on resize and responds to changed text', () => {
  const words = [160, 50], element = geometry(words, 100);
  const first = fitCompactName(element as unknown as HTMLElement);
  assert(first.fontSize >= 10 && first.fontSize < 20);
  assert(first.widestWordWidth <= first.availableWidth);
  assert.equal(first.ellipsized, false);
  element.clientWidth = 200;
  assert.equal(fitCompactName(element as unknown as HTMLElement).fontSize, 20);
  element.clientWidth = 100;
  words[0] = 60;
  assert.equal(fitCompactName(element as unknown as HTMLElement).fontSize, 20);
});

test('fitter floors at 10px then reports ellipsis and retains readable numeric size when it fits', () => {
  const tiny = fitCompactName(geometry([400], 50) as unknown as HTMLElement);
  assert.equal(tiny.fontSize, 10);
  assert.equal(tiny.ellipsized, true);
  assert.equal(fitCompactName(geometry([36], 60, 22) as unknown as HTMLElement).fontSize, 22);
  assert.equal(fitCompactName(geometry([400], 0) as unknown as HTMLElement).fontSize, 20);
});

test('authored inline size remains the ceiling after a previous fit', () => {
  const element = geometry([160], 100);
  fitCompactName(element as unknown as HTMLElement, '18px');
  element.clientWidth = 200;
  assert.equal(fitCompactName(element as unknown as HTMLElement, '18px').fontSize, 18);
});

export const compactNameDOMFixture = {
  fitSource: fitCompactName.toString(),
  metricsSource: measureCompactUI.toString(),
  css: readFileSync(new URL('../src/compact-name.css', import.meta.url), 'utf8'),
  markup: render('FAMILIENRESTAURANT', {id: 'fit', style: {width: 180, fontSize: 20}})
    + render('SUPERCALIFRAGILISTICEXPIALIDOCIOUS', {id: 'tiny', style: {width: 45, fontSize: 20}})
    + render('colored patterned side', {id: 'multi', style: {width: 130, fontSize: 16}})
    + render('104', {id: 'number', style: {width: 60, fontSize: 22}})
    + '<div style="transform:rotate(15deg) scale(.6);transform-origin:top left">'
    + render('FAMILIENRESTAURANT', {id: 'transformed', style: {width: 180, fontSize: 20}}) + '</div>',
};

/** Run in the supervisor's scratch Chrome page; all iframe DOM is removed. */
export const compactNameBrowserTest = String.raw`async function (fixture) {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:600px;border:0;z-index:2147483647';
  frame.srcdoc = '<!doctype html><meta charset="utf-8"><style>body{margin:0;font:20px/1.2 Arial}strong{font-weight:400}' + fixture.css + '</style>' + fixture.markup;
  const loaded = new Promise(resolve => frame.onload = resolve);
  document.body.append(frame);
  try {
    await loaded;
    const win = frame.contentWindow, doc = frame.contentDocument;
    // tsx/esbuild may annotate nested functions with __name. This identity
    // shim only restores that compiler helper, not the fitting implementation.
    const fit = win.Function('__name', 'return (' + fixture.fitSource + ')')(fn => fn);
    const checks = [];
    function check(condition, label) { if (!condition) throw new Error(label); checks.push(label); }
    const original = doc.getElementById('fit');
    const first = fit(original, '20px');
    check(first.fontSize >= 10 && first.fontSize < 20 && !first.ellipsized, 'overwide word fits by shrinking above the floor');
    check(original.textContent === 'FAMILIENRESTAURANT' && original.title === original.textContent && original.getAttribute('aria-label') === original.textContent, 'fitting preserves full DOM and accessible text');
    const transformed = fit(doc.getElementById('transformed'), '20px');
    check(transformed.fontSize === first.fontSize, 'transforms do not mix viewport and local width units');
    original.style.width = '350px';
    check(fit(original, '20px').fontSize === 20, 'wider layout restores authored font size');
    original.style.width = '90px';
    original.firstElementChild.textContent = 'Short';
    check(fit(original, '20px').fontSize === 20, 'shorter content restores authored font size');
    const tiny = doc.getElementById('tiny'), clipped = fit(tiny, '20px');
    check(clipped.fontSize === 10 && clipped.ellipsized, 'unfittable single word stops at 10px');
    check(win.getComputedStyle(tiny.firstElementChild).textOverflow === 'ellipsis' && tiny.firstElementChild.scrollWidth > tiny.firstElementChild.clientWidth, 'remaining long word uses an ellipsis box');
    const numeric = fit(doc.getElementById('number'), '22px');
    check(numeric.fontSize === 22 && !numeric.ellipsized, 'fitting numeric title stays at 22px');
    const multi = doc.getElementById('multi');
    check(fit(multi, '16px').fontSize === 16, 'multiword name does not shrink when each word fits');
    check(multi.getBoundingClientRect().height <= parseFloat(win.getComputedStyle(multi).lineHeight) * 2 + 1, 'name is capped at two lines');
    // Ellipsis, nested inline content and transformed text can yield several
    // same-line rectangles. Use the frozen measurement's line clustering,
    // never rect-count > 1, to test whether a word actually crosses lines.
    const measure = win.eval('(' + fixture.metricsSource + ')');
    const metrics = await measure({fetchSession:false});
    check(metrics.counts.wordSplit === 0, 'all actual DOM words remain unbroken');
    check(!Array.from(doc.querySelectorAll('[data-compact-name]')).some(el => ['anywhere','break-all'].includes(win.getComputedStyle(el).overflowWrap) || win.getComputedStyle(el).wordBreak === 'break-all'), 'names have no anywhere or break-all style');
    return {checks, first, clipped, numeric, wordSplit:metrics.counts.wordSplit, metricVersion:metrics.version};
  } finally { frame.remove(); }
}`;

test('actual DOM fit fixture is a standalone browser function', () => {
  assert.equal(new Function(`return (${compactNameBrowserTest})`)().constructor.name, 'AsyncFunction');
});
