import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);(globalThis as any).window??={addEventListener(){},removeEventListener(){}};
const {AUTO_ZOOM,BOARD_ZOOM,ZOOM_STEPS,autoZoomFor,autoZoomRestore,softenZoom,fixingZoomFor,MOVE_ZOOM,pieceAnchor,centerScroll}=await import('../src/SimpleBoardView');
const {toFraction}=await import('../src/boardPlaces');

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

test('확대 세기 반으로(사용자 결정 2026-12-18): 1배를 넘는 만큼을 반으로, 가까운 위 단계로', () => {
 assert.equal(AUTO_ZOOM.strength, 0.5);
 assert.deepEqual([1, 1.5, 2, 3, 4].map(z => softenZoom(z)), [1, 1.5, 1.5, 2, 3]);
 for (const z of ZOOM_STEPS) assert.ok((ZOOM_STEPS as readonly number[]).includes(softenZoom(z)));
 assert.equal(MOVE_ZOOM, 1.5);                                   // 자리 옮기기: 2배 → 1.5배
 assert.equal(fixingZoomFor([...Array(15).fill(13.6), ...Array(19).fill(54.1)]), 3); // TI4 작은 말: 4배 → 3배
 assert.equal(fixingZoomFor([15, 15, 15]), 2);                    // 3배 → 2배
 assert.equal(fixingZoomFor([44, 50]), BOARD_ZOOM.min);           // 확대 안 함은 그대로
});

test('누른 조각의 가운데: 그림·사진은 사진 비율 좌표, 판 보기는 표준 판 좌표를 표면 비율로', () => {
 const pin = {box: {x: .75, y: .125, width: .0625, height: .125}};
 assert.deepEqual(pieceAnchor('art', pin, null), {x: .78125, y: .1875});
 assert.deepEqual(pieceAnchor('photo', pin, null), {x: .78125, y: .1875});
 // 판 보기는 사진 좌표가 아니라 판 위 자리(원점 칸 = 판 가운데 근처)를 쓴다.
 const spot = {x: 0, y: 0};
 assert.deepEqual(pieceAnchor('board', pin, spot), toFraction(spot));
 assert.notDeepEqual(pieceAnchor('board', pin, spot), {x: .78125, y: .1875});
 assert.equal(pieceAnchor('board', pin, null), null);
});

test('가운데 스크롤: 비율 좌표가 보기 칸 가운데에 오고, 가장자리에서는 끝까지만', () => {
 const el = {scrollWidth: 750, scrollHeight: 600, clientWidth: 375, clientHeight: 300}; // 2배
 assert.deepEqual(centerScroll({x: .5, y: .5}, el), {left: 187.5, top: 150});
 assert.deepEqual(centerScroll({x: .6, y: .4}, el), {left: 262.5, top: 90});
 assert.deepEqual(centerScroll({x: .98, y: .02}, el), {left: 375, top: 0});   // 끝에 걸림
 assert.deepEqual(centerScroll({x: .5, y: .5}, {scrollWidth: 375, scrollHeight: 300, clientWidth: 375, clientHeight: 300}), {left: 0, top: 0});
});
