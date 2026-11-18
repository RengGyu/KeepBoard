import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

register('../docs/board-story/feedback/skip-css.mjs', import.meta.url);
const {observedMaskContour, GameBoardTemplateSurface} = await import('../src/GameBoardRecord');
const {nodes} = await import('./helpers/current-board-record');

const member = (id: string) => ({
  ref: {assertionId: 'original-assertion', pieceId: id, field: 'field', ownerId: null},
  piece: {id, componentId: 'patches', quantity: 1, label: id, variant: null, anchor: '', evidenceId: null, region: null},
});
const cell = (id: string, points: number[][]) => ({
  id, areaId: 'grid', slotId: null, state: 'occupied' as const,
  bounds: [0, 0, 9, 9] as [number, number, number, number],
  observedFootprint: true as const,
  footprint: points.map(([x, y]) => [x, y, 1, 1] as [number, number, number, number]),
  pieces: [member(id)],
});

function segments(path: string) {
  return path.split('M ').filter(Boolean).flatMap(loop => {
    const vertices = loop.replace(' Z', '').split(' L ').map(vertex => vertex.split(' ').map(Number));
    return vertices.slice(1).map((end, i) => [vertices[i], end]);
  });
}
function signedArea(path: string) {
  return segments(path).reduce((sum, [a, b]) => sum + a[0] * b[1] - b[0] * a[1], 0) / 2;
}

test('adjacent pieces keep their outer edges and remove their own shared cell edges', () => {
  const left = cell('a', [[0, 0], [0, 1], [1, 1]]);
  const right = cell('b', [[1, 0], [2, 0], [2, 1]]);
  const original = JSON.stringify([left, right]);
  for (const piece of [left, right]) {
    const contour = observedMaskContour(piece)!;
    assert.equal(contour.edgeCount, 8);
    assert.equal(segments(contour.path).length, 8);
    assert.equal(signedArea(contour.path), 3);
  }
  const edges = segments(observedMaskContour(left)!.path);
  assert(!edges.some(([a, b]) => a[1] === 1 && b[1] === 1 && Math.min(a[0], b[0]) === 0));
  assert.equal(JSON.stringify([left, right]), original);
});

test('a concave outline and a separate enclosed hole retain their original cells', () => {
  const ring = cell('ring', [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]]);
  const contour = observedMaskContour(ring)!;
  assert.equal(contour.edgeCount, 16);
  assert.equal(contour.path.split('M ').length - 1, 2);
  assert.equal(signedArea(contour.path), 8);
  const concave = observedMaskContour(cell('L', [[0, 0], [0, 1], [1, 1]]))!;
  assert(segments(concave.path).some(([a, b]) => a[0] === 1 && b[0] === 1 && Math.min(a[1], b[1]) === 0));
});

test('rotated masks retain their coordinates and both controls select the original piece', () => {
  for (const rotationDegrees of [90, 180]) {
    const points = rotationDegrees === 90 ? [[3, 3], [3, 4], [2, 4]] : [[3, 3], [2, 3], [2, 2]];
    const piece = {...cell('rotated', points), rotationDegrees};
    const original = JSON.stringify(piece);
    const selected: unknown[] = [];
    const tree = GameBoardTemplateSurface({
      display: {id: 'board', registered: {kind: 'relative-grid'}, relative: true, board: null, bounds: [0, 0, 9, 9], areaIds: [], cells: [piece]} as any,
      pack: {id: 'fixture', runtime: {source: {}, components: []}} as any,
      busy: false, onSelect: ref => selected.push(ref),
    });
    const button = nodes(tree).find(node => node.props?.['data-drawing-piece'] === 'rotated')!;
    const path = nodes(tree).find(node => node.props?.['data-observed-mask-contour'])!;
    assert.equal(path.props.d, observedMaskContour(piece)!.path);
    assert.equal(path.props.fillRule, 'evenodd');
    assert.equal(button.props.style.clipPath, undefined);
    assert.equal(path.props['data-mask-piece'], piece.pieces[0].ref.pieceId);
    assert(!nodes(button).some(node => node.props?.style?.transform));
    path.props.onClick();
    button.props.onClick();
    assert.deepEqual(selected, [piece.pieces[0].ref, piece.pieces[0].ref]);
    assert.equal(JSON.stringify(piece), original);
  }
});

test('incomplete, unqualified, duplicate and nonunit masks keep the existing display', () => {
  const partial = cell('partial', [[0, 0], [1, 0]]);
  const unsupported = [
    {...partial, observedFootprint: undefined},
    {...partial, pieces: []},
    {...partial, pieces: [...partial.pieces, member('other')]},
    {...partial, footprint: [[0, 0, 2, 1]]},
    {...partial, footprint: [[0, 0, 1, 1], [0, 0, 1, 1]]},
  ];
  for (const input of unsupported) assert.equal(observedMaskContour(input as any), null);
});
