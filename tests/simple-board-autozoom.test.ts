import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {AUTO_ZOOM,BOARD_ZOOM,ZOOM_STEPS,autoZoomFor,autoZoomRestore}=await import('../src/SimpleBoardView');

test('자동 확대: 조각 하위 25% 너비가 목표(44px) 이상이 되는 가장 작은 단계', () => {
 assert.equal(AUTO_ZOOM.targetPx, 44);
 assert.equal(autoZoomFor([15, 15, 15]), 3);        // 15*3=45
 assert.equal(autoZoomFor([22, 23, 24]), 2);        // 22*2=44
 assert.equal(autoZoomFor([44, 50]), BOARD_ZOOM.min); // 이미 충분하면 확대 안 함
});

test('자동 확대: 1.5단계와 최대 한도', () => {
 assert.equal(autoZoomFor([30, 30]), 1.5);
 assert.equal(autoZoomFor([5, 6]), BOARD_ZOOM.max);   // 너무 작아도 최대 4배까지
 for (const w of [8, 12, 15, 21, 29, 40]) assert.ok((ZOOM_STEPS as readonly number[]).includes(autoZoomFor([w])));
});

test('자동 확대: 조각이 없거나 너비 0이면 확대하지 않는다', () => {
 assert.equal(autoZoomFor([]), BOARD_ZOOM.min);
 assert.equal(autoZoomFor([0, 0]), BOARD_ZOOM.min);
});

test('자동 확대: 하위 25% 기준이라 큰 타일이 많아도 작은 말을 기준으로 하고, 이상하게 작은 하나에는 끌려가지 않는다', () => {
 assert.equal(autoZoomFor([...Array(15).fill(13.6), ...Array(19).fill(54.1)]), 4); // 13.6*3=40.8 < 44 → 4배
 assert.equal(autoZoomFor([4, 30, 30, 32, 40, 50, 60, 60]), 1.5);           // 하위 25% = 30
});

test('복원: 자동 확대한 그대로면 원래 배율로, 사용자가 바꿨으면 그대로 둔다', () => {
 const auto = {saved: 1, zoom: 3};
 assert.equal(autoZoomRestore(auto, 3), 1);
 assert.equal(autoZoomRestore(auto, 2), null);   // 수동 변경
 assert.equal(autoZoomRestore(auto, 4), null);
 assert.equal(autoZoomRestore(null, 3), null);   // 자동 확대하지 않았음
 assert.equal(autoZoomRestore({saved: 1.5, zoom: 3}, 3), 1.5);
});
