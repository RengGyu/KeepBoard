import { capacityComponentsForTemplate, countsTowardCapacity } from "./slotCapacityLayers";
import {
  photoFrameTransform,
  projectPhotoPoint,
  type GeometryPoint,
} from "./photoGeometry";
import { spatialSlotDemand } from "./spatialSlotPolicy";
import type {
  BoardAnswerInput,
  BoardQuestion,
  RegisteredCell,
  UserBoardDecision,
} from "./userBoardTypes";

const unitSquare: GeometryPoint[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];
const tapTolerance = 0.03;
const cellInset = 0.1;

function clockwiseConvex(points: GeometryPoint[]) {
  return points.every((a, i) => {
    const b = points[(i + 1) % 4],
      c = points[(i + 2) % 4];
    return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 1e-8;
  });
}

function transform(corners: GeometryPoint[]) {
  return photoFrameTransform({
    correspondences: corners.map((photoPointNormalized, i) => ({
      photoPointNormalized,
      canonicalPoint: unitSquare[i],
    })),
  }).forwardMatrix;
}

/** The perturbations and cell margins are frozen in the round protocol. */
function boardTransforms(points: GeometryPoint[]) {
  if (
    !Array.isArray(points) ||
    points.length !== 4 ||
    !points.every(
      (p) =>
        p &&
        Object.keys(p).length === 2 &&
        Number.isFinite(p.x) &&
        Number.isFinite(p.y) &&
        p.x >= 0 &&
        p.x <= 1 &&
        p.y >= 0 &&
        p.y <= 1,
    ) ||
    !clockwiseConvex(points)
  ) {
    throw Error(
      "기준 그림의 왼쪽 위부터 네 모서리를 시계 방향으로 눌러 주세요.",
    );
  }
  const x = points.map((p) => p.x),
    y = points.map((p) => p.y);
  const dx = (Math.max(...x) - Math.min(...x)) * tapTolerance,
    dy = (Math.max(...y) - Math.min(...y)) * tapTolerance;
  const matrices = [transform(points)];
  for (let mask = 0; mask < 256; mask++) {
    const moved = points.map((p, i) => ({
      x: p.x + (mask & (1 << (2 * i)) ? dx : -dx),
      y: p.y + (mask & (1 << (2 * i + 1)) ? dy : -dy),
    }));
    if (!clockwiseConvex(moved)) return [];
    try {
      matrices.push(transform(moved));
    } catch {
      return [];
    }
  }
  return matrices;
}

function stableCell(
  center: GeometryPoint,
  matrices: readonly number[][],
  rows: number,
  columns: number,
) {
  let selected = -1;
  for (const matrix of matrices) {
    let p: GeometryPoint;
    try {
      p = projectPhotoPoint(matrix, center);
    } catch {
      return -1;
    }
    const x = p.x * columns,
      y = p.y * rows,
      column = Math.floor(x),
      row = Math.floor(y);
    if (
      column < 0 ||
      column >= columns ||
      row < 0 ||
      row >= rows ||
      x - column <= cellInset ||
      column + 1 - x <= cellInset ||
      y - row <= cellInset ||
      row + 1 - y <= cellInset
    )
      return -1;
    const index = row * columns + column;
    if (selected !== -1 && selected !== index) return -1;
    selected = index;
  }
  return selected;
}

/** Corroboration never assigns a nearest cell or repairs a missing model anchor. */
function agreeingModelCell(
  object: BoardQuestion["objects"][number],
  question: BoardQuestion,
  matrix: readonly number[],
) {
  if (
    !object.eligible ||
    object.quantity !== 1 ||
    !object.center ||
    object.occupiedAddresses?.length ||
    object.modelAddress === undefined
  )
    return null;
  let p: GeometryPoint;
  try {
    p = projectPhotoPoint(matrix, object.center);
  } catch {
    return null;
  }
  const { rows, columns } = question.template,
    column = Math.floor(p.x * columns),
    row = Math.floor(p.y * rows);
  if (column < 0 || column >= columns || row < 0 || row >= rows) return null;
  const cell = question.cells.find(
    (cell) => cell.row === row + 1 && cell.column === column + 1,
  );
  return cell?.address === object.modelAddress ? row * columns + column : null;
}

export function makeBoardDecision(
  question: BoardQuestion,
  input: BoardAnswerInput,
): UserBoardDecision | null {
  if (input.action === "clear") return null;
  const source = {
    source: "user-registration" as const,
    questionKey: question.key,
    evidenceId: question.evidenceId,
    photoSHA: question.photoSHA,
    taskId: question.taskId,
    templateId: question.template.id,
    frameSHA: question.frameSHA,
  };
  if (input.action === "skip") return { ...source, status: "skipped" };
  if (input.action !== "register") throw Error("판 확인 동작을 선택하세요.");
  const matrices = boardTransforms(input.corners);
  const { rows, columns } = question.template;
  const claims = new Map<number, BoardQuestion["objects"]>();
  const occupied = new Map<string, BoardQuestion["objects"]>();
  const agreements = new Map<BoardQuestion["objects"][number], number>();
  // The legacy matrices still decide every non-corroborated claim and prior occupant.
  // A failed synthetic extreme does not discard a valid actual transform for (a).
  let nominalMatrix: readonly number[] | null = null;
  if (question.objects.some((object) => object.modelAddress !== undefined)) {
    nominalMatrix = matrices[0] ?? transform(input.corners);
    for (const object of question.objects) {
      const index = agreeingModelCell(object, question, nominalMatrix);
      if (index !== null) agreements.set(object, index);
    }
  }
  // If only a synthetic transform failed, a new corroborated claim must still
  // respect an original/manual occupant on the actual board. With no (a), this
  // is exactly the legacy empty-matrix path.
  const occupancyMatrices = matrices.length
    ? matrices
    : agreements.size && nominalMatrix
      ? [nominalMatrix]
      : [];
  for (const object of question.objects) {
    if (!object.center) continue;
    if (object.occupiedAddresses?.length && occupancyMatrices.length) {
      // Include a prior occupant when it may be on the board the user actually tapped.
      const withinSelectedBoard = occupancyMatrices.some((matrix) => {
        try {
          const p = projectPhotoPoint(matrix, object.center!);
          return p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
        } catch {
          return false;
        }
      });
      if (withinSelectedBoard)
        for (const address of new Set(object.occupiedAddresses)) {
          const existing = occupied.get(address) ?? [];
          existing.push(object);
          occupied.set(address, existing);
        }
      continue;
    }
    if (!object.eligible) continue;
    const index =
      agreements.get(object) ??
      stableCell(object.center, matrices, rows, columns);
    if (index < 0) continue;
    const list = claims.get(index) ?? [];
    list.push(object);
    claims.set(index, list);
  }
  const cells: RegisteredCell[] = [],
    layer = capacityComponentsForTemplate(question.template.id);
  for (const cell of question.cells) {
    const group = claims.get((cell.row - 1) * columns + cell.column - 1) ?? [];
    if (!group.length) continue;
    const demand =
      spatialSlotDemand(
        [...group, ...(occupied.get(cell.address) ?? [])].filter((o) => countsTowardCapacity(layer, o.componentId)).map((o) => ({
          key: o.ref,
          physicalKey: o.pieceId,
          quantity: o.quantity,
        })),
      ) + BigInt(cell.occupiedCount ?? 0);
    if (cell.capacity !== null && demand > BigInt(cell.capacity)) continue;
    for (const object of group)
      if (object.quantity === 1)
        cells.push({
          ref: object.ref,
          pieceId: object.pieceId,
          row: cell.row,
          column: cell.column,
          address: cell.address,
          slotId: cell.slotId,
          ...(agreements.has(object)
            ? { reason: "model-and-user-agree" as const }
            : {}),
        });
  }
  const accepted = new Set(cells.map((c) => c.ref));
  return {
    ...source,
    status: "registered",
    corners: structuredClone(input.corners),
    cells,
    unresolvedRefs: question.objects
      .filter((o) => !accepted.has(o.ref))
      .map((o) => o.ref),
  };
}
