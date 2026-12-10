import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {HomeTab} from '../src/HomeTab.tsx';
import type {SessionSummary} from '../shared/sessionSummary.ts';
import type {GameCatalogEntry} from '../shared/gameEssentials.ts';

const packs = [{id: 'catan', title: '카탄'}] as unknown as GameCatalogEntry[];
const board = (id: string, extra: Partial<SessionSummary> = {}) => ({id, name: `보드 ${id}`, gamePackId: 'catan', updatedAt: '2026-12-10T10:00:00Z', saved: true, room: false, ...extra}) as SessionSummary;
const noop = () => {};
const render = (sessions: SessionSummary[]) => renderToStaticMarkup(React.createElement(HomeTab, {sessions, packs, busy: false, onCreate: noop, onJoin: noop, onOpen: noop, onArchive: noop, onExample: noop}));

test('home shows one question, one primary button and only the latest board, not a list', () => {
  const html = render([board('a'), board('b'), board('c'), board('d', {deletedAt: '2026-12-09T00:00:00Z'})]);
  assert.equal(html.match(/<h1/g)?.length, 1);
  assert.equal(html.match(/button primary/g)?.length, 1);
  assert.match(html, /새 보드/);
  assert.equal(html.match(/data-session=/g)?.length, 1, 'only one board to continue');
  assert.match(html, /data-session="a"/);
  assert.doesNotMatch(html, /session-list|session-card|최근 보드/);
  assert.match(html, /보관함에서 2개 더 보기/, 'deleted boards are not counted');
  assert.match(html, /카탄/);
});

test('one board has no archive link; zero boards shows an empty state with the example', () => {
  assert.doesNotMatch(render([board('a')]), /더 보기/);
  const empty = render([board('x', {deletedAt: '2026-12-09T00:00:00Z'})]);
  assert.doesNotMatch(empty, /data-session=/);
  assert.match(empty, /이어 할 판이 아직 없어요/);
  assert.match(empty, /카탄 예시 열기/);
  assert.equal(empty.match(/button primary/g)?.length, 1);
});

test('home styles avoid gradients, resting shadows and eyebrow labels', () => {
  const css = readFileSync(new URL('../src/app-shell.css', import.meta.url), 'utf8');
  const home = css.slice(css.indexOf('/* Home v2'));
  assert.ok(home.length > 100);
  assert.doesNotMatch(home, /gradient|backdrop-filter|text-transform:uppercase/);
  for (const rule of home.match(/[^{}]+\{[^{}]*box-shadow[^{}]*\}/g) ?? []) assert.match(rule, /box-shadow:none/);
});
