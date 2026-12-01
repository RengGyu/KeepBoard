// KeepBoard UI 지표 + 화면 캡처.
// 사용: node docs/ui-overhaul/metrics.mjs <출력폴더> [기본주소]
//   예) node docs/ui-overhaul/metrics.mjs docs/ui-overhaul/before http://localhost:4317
// 앱은 AI 키가 없는 별도 데이터 폴더(KEEPBOARD_DATA_DIR)로 띄워 둔다. 유료 판독은 하지 않는다.
// 결과: <출력폴더>/<크기>/<화면>.png, <출력폴더>/metrics.json, <출력폴더>/metrics.md
import { createRequire } from 'node:module';
// 사전 설치된 전역 Playwright를 쓴다(require 경로로 찾음).
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const out = path.resolve(process.argv[2] || 'docs/ui-overhaul/before');
const base = process.argv[3] || 'http://localhost:4317';
const SIZES = [{ name: '390x844', width: 390, height: 844 }, { name: '844x390', width: 844, height: 390 }];

// 질문형·불확실 상태 문구. 이름표가 아니라 "모르겠다"를 말하는 글.
const QUESTION_WORDS = ['모름', '미확정', '미확인', '확인 필요', '미기록', '추정', '확인해 주세요', '알 수 없', '불확실'];

/** 브라우저 안에서 실행되는 측정 함수 */
function measure(questionWords) {
  const vw = innerWidth, vh = innerHeight;
  // 대화상자가 열려 있으면 그 안만 센다(뒤 화면은 사용자가 지금 다룰 수 없다).
  const root = document.querySelector('[role=dialog]') || document.body;
  const visible = el => {
    if (!el || !el.isConnected) return false;
    // 닫힌 <details> 안의 내용은 사용자에게 보이지 않는다.
    const closed = el.closest('details:not([open])');
    if (closed && !el.closest('summary') && el !== closed) return false;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const inView = r => r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw;
  const label = el => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);

  // 1) 보이는 문구(텍스트 노드) 수
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const texts = [];
  for (let n; (n = walker.nextNode());) {
    const el = n.parentElement;
    if (!el || ['SCRIPT', 'STYLE', 'OPTION', 'TITLE'].includes(el.tagName) || el.closest('svg title') || !visible(el)) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    texts.push({ node: n, el, text: n.textContent.trim().replace(/\s+/g, ' '), inView: inView(r) });
  }

  // 2) 단어 중간 끊김: 공백으로 나눈 한 단어가 두 줄 이상에 걸치면 끊김
  const brokenWords = [];
  for (const t of texts) {
    const raw = t.node.textContent;
    const re = /\S+/g;
    for (let m; (m = re.exec(raw));) {
      if (m[0].length < 2) continue;
      const range = document.createRange();
      range.setStart(t.node, m.index); range.setEnd(t.node, m.index + m[0].length);
      const tops = new Set([...range.getClientRects()].filter(r => r.width > 0.5).map(r => Math.round(r.top)));
      if (tops.size > 1) brokenWords.push(m[0]);
    }
  }

  // 3) 질문형 상태 문구 (보이는 글 + 입력칸 placeholder + 선택 상자의 현재 값)
  const extra = [...root.querySelectorAll('input[placeholder],textarea[placeholder]')].filter(visible).map(e => e.placeholder)
    .concat([...root.querySelectorAll('select')].filter(visible).map(s => s.selectedOptions[0]?.textContent || ''));
  const questionHits = [];
  for (const s of texts.map(t => t.text).concat(extra)) {
    for (const w of questionWords) if (s.includes(w)) questionHits.push(s.slice(0, 40));
    if (/[가-힣]\s*\?$/.test(s) || /(나요|까요|가요|세요)\?/.test(s)) questionHits.push(s.slice(0, 40));
  }

  // 4) 칩·배지처럼 생긴 요소의 반복: 작고 둥근, 배경/테두리가 있는 짧은 이름표
  const chipLike = [...root.querySelectorAll('*')].filter(el => {
    if (!visible(el) || el.closest('svg') || el.children.length > 2) return false;
    const text = el.textContent.trim();
    if (!text || text.length > 14) return false;
    const r = el.getBoundingClientRect();
    if (r.height > 34 || r.height < 12 || r.width > 180) return false;
    const s = getComputedStyle(el);
    const filled = s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent';
    const bordered = parseFloat(s.borderTopWidth) > 0;
    return (filled || bordered) && parseFloat(s.borderTopLeftRadius) >= 5 && !['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName);
  });
  const chipGroups = {};
  for (const el of chipLike) { const key = el.tagName + '.' + (el.className?.baseVal ?? el.className); chipGroups[key] = (chipGroups[key] || 0) + 1; }
  const chipRepeated = Object.values(chipGroups).filter(n => n >= 2).reduce((a, b) => a + b, 0);

  // 5) 글자 잘림: 글을 가진 요소가 내용보다 좁거나 낮아 잘림(말줄임 포함)
  const clipped = [];
  for (const el of new Set(texts.map(t => t.el))) {
    const s = getComputedStyle(el);
    const hides = /hidden|clip/.test(s.overflowX + s.overflowY) || s.textOverflow === 'ellipsis' || +s.webkitLineClamp > 0;
    if (hides && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2)) clipped.push(label(el));
  }

  // 6) 44px 미만 탭 대상 (보드 SVG 안의 부품은 확대 가능하므로 따로 센다)
  const tappable = [...root.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=option]')].filter(visible);
  const small = [], smallInBoard = [];
  for (const el of tappable) {
    if (el.tagName === 'INPUT' && el.closest('label') && ['checkbox', 'radio'].includes(el.type)) {
      const lr = el.closest('label').getBoundingClientRect(); if (lr.width >= 44 && lr.height >= 44) continue;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 44 || r.height < 44) (el.closest('svg') ? smallInBoard : small).push(`${label(el)} (${Math.round(r.width)}×${Math.round(r.height)})`);
  }

  // 7) 입력칸 글자 16px 미만 (iOS 자동 확대 원인)
  const smallInputs = [...root.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=color]):not([type=range]), select, textarea')].filter(visible).filter(el => parseFloat(getComputedStyle(el).fontSize) < 16).length;

  const overflowX = Math.max(0, document.documentElement.scrollWidth - vw);
  return {
    textsVisible: texts.length,
    textsInViewport: texts.filter(t => t.inView).length,
    brokenWords: brokenWords.length, brokenWordSamples: [...new Set(brokenWords)].slice(0, 8),
    questionPhrases: questionHits.length, questionSamples: [...new Set(questionHits)].slice(0, 8),
    chipLike: chipLike.length, chipRepeated,
    clipped: clipped.length, clippedSamples: [...new Set(clipped)].slice(0, 8),
    smallTargets: small.length, smallTargetSamples: small.slice(0, 10), smallTargetsInBoard: smallInBoard.length,
    smallInputs, overflowX,
  };
}

async function api(route, method = 'GET', body) {
  const r = await fetch(base + '/api' + route, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`${method} ${route} → ${r.status}`);
  return r.json();
}

// 세로 화면은 아래 메뉴, 가로 화면은 넓은 화면 메뉴로 연다.
async function openFrom(page, ...selectors) { for (const s of selectors) { const l = page.locator(s).first(); if (await l.isVisible()) return l.click(); } throw new Error('열 버튼 없음: ' + selectors.join(', ')); }
const settle = page => page.waitForTimeout(450);
const results = [];
const blocked = [];

const example = await api('/sessions', 'POST', { example: true });
const sid = example.session.id;
const playerId = example.session.players[0]?.id;

const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
for (const size of SIZES) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', permissions: ['camera'] });
  const page = await context.newPage();
  const dir = path.join(out, size.name);
  await mkdir(dir, { recursive: true });

  async function shot(name, { full = false } = {}) {
    await settle(page);
    const m = await page.evaluate(measure, QUESTION_WORDS);
    await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: full });
    results.push({ size: size.name, screen: name, ...m });
    console.log(size.name, name, `문구 ${m.textsVisible} 끊김 ${m.brokenWords} 질문형 ${m.questionPhrases} 칩반복 ${m.chipRepeated} 잘림 ${m.clipped} 작은탭 ${m.smallTargets} 가로넘침 ${m.overflowX}`);
  }
  async function step(name, fn) {
    try { await fn(); } catch (e) { blocked.push(`${size.name} ${name}: ${e.message.split('\n')[0]}`); console.warn('막힘', name, e.message.split('\n')[0]); }
  }

  await step('01-home', async () => { await page.goto(base + '/'); await page.waitForSelector('.home-head, .home-hero, .boards-section'); await shot('01-home', { full: true }); });
  await step('02-home-empty', async () => { const tab = page.locator('.filter-tabs button', { hasText: '저장한 판' }); if (await tab.count()) await tab.first().click(); else { await page.locator('.board-menu summary').click(); await page.getByRole('button', { name: '저장한 판만' }).click(); } await shot('02-home-empty'); });
  await step('03-new-board', async () => { await page.goto(base + '/'); await page.waitForSelector('.home-head, .boards-section'); await openFrom(page, '.mobile-nav button:has-text("새 기록")', '.home-hero button:has-text("새 판")', '.home-new'); await page.waitForSelector('[role=dialog]'); await shot('03-new-board'); });
  await step('04-game-list', async () => { await page.keyboard.press('Escape'); if (await page.locator('.board-menu .menu-panel').count()) { await page.locator('.board-menu summary').click(); await page.locator('.menu-panel button', { hasText: '게임 목록' }).click(); } else await openFrom(page, '.mobile-nav button:has-text("게임팩")', '.sidebar button:has-text("게임 목록")'); await page.waitForSelector('[role=dialog]'); await shot('04-game-list'); await page.keyboard.press('Escape'); });
  await step('05-session', async () => { await page.goto(`${base}/?session=${sid}`); await page.waitForSelector('.correction-workspace'); await shot('05-session'); await shot('05-session-full', { full: true }); });
  await step('06-board', async () => { await page.locator('.scene-workspace').scrollIntoViewIfNeeded(); await page.evaluate(() => document.querySelector('.scene-workspace')?.scrollIntoView({ block: 'start' })); await shot('06-board'); });
  await step('07-correction-sheet', async () => {
    const piece = page.locator('.se-board .se-piece--settlement, .se-board .se-piece--number-token').first();
    await piece.waitFor({ timeout: 4000 });
    await piece.scrollIntoViewIfNeeded();
    await piece.tap({ force: true });
    await page.waitForSelector('.se-inspector', { timeout: 4000 });
    await shot('07-correction-sheet');
  });
  await step('08-original-photo', async () => {
    await page.goto(`${base}/?session=${sid}`); await page.waitForSelector('.scene-workspace');
    await page.getByRole('tab', { name: /원본|사진/ }).click();
    await shot('08-original-photo');
  });
  await step('09-camera', async () => {
    await page.goto(`${base}/?session=${sid}`); await page.waitForSelector('.correction-workspace');
    await page.getByRole('button', { name: /판 스캔|판 찍기/ }).click();
    await page.waitForSelector('[role=dialog]');
    await page.waitForTimeout(1200);
    await shot('09-camera');
    await page.keyboard.press('Escape');
  });
  await step('10-player-view', async () => { await page.goto(`${base}/?session=${sid}&player=${playerId}`); await page.waitForSelector('.correction-workspace'); await shot('10-player-view'); await shot('10-player-view-full', { full: true }); });
  await context.close();
}
await browser.close();

const keys = ['textsVisible', 'textsInViewport', 'brokenWords', 'questionPhrases', 'chipLike', 'chipRepeated', 'clipped', 'smallTargets', 'smallTargetsInBoard', 'smallInputs', 'overflowX'];
const total = Object.fromEntries(keys.map(k => [k, results.filter(r => !r.screen.endsWith('-full')).reduce((a, r) => a + (r[k] || 0), 0)]));
await writeFile(path.join(out, 'metrics.json'), JSON.stringify({ base, measuredAt: new Date().toISOString(), total, blocked, results }, null, 2));
const head = '| 크기 | 화면 | 문구 | 화면 안 문구 | 단어 끊김 | 질문형 | 칩 | 칩 반복 | 글자 잘림 | 44px 미만 | (판 안) | 입력 16px 미만 | 가로 넘침 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n';
const rows = results.map(r => `| ${r.size} | ${r.screen} | ${keys.map(k => r[k]).join(' | ')} |`).join('\n');
const sum = `| **합계** | (-full 제외) | ${keys.map(k => total[k]).join(' | ')} |`;
const samples = results.filter(r => !r.screen.endsWith('-full')).map(r => `- ${r.size} ${r.screen}: 질문형 ${JSON.stringify(r.questionSamples)} · 끊김 ${JSON.stringify(r.brokenWordSamples)} · 잘림 ${JSON.stringify(r.clippedSamples)} · 작은 탭 ${JSON.stringify(r.smallTargetSamples.slice(0, 5))}`).join('\n');
await writeFile(path.join(out, 'metrics.md'), `# UI 지표 (${new Date().toISOString().slice(0, 10)})\n\n${head}${rows}\n${sum}\n\n막힌 화면: ${blocked.length ? blocked.join('; ') : '없음'}\n\n## 예시\n${samples}\n`);
console.log('합계', total, '막힘', blocked);
