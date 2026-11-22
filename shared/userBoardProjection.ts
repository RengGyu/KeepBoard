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

/** Only the actual four taps define this registration. */
function boardTransform(points: GeometryPoint[]) {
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
  return transform(points);
}

function projectedCell(
  center: GeometryPoint,
  matrix: readonly number[],
  question: BoardQuestion,
  modelAddress: string | undefined,
) {
  let p: GeometryPoint;
  try {
    p = projectPhotoPoint(matrix, center);
  } catch {
    return null;
  }
  const { rows, columns } = question.template;
  const x = p.x * columns,
    y = p.y * rows,
    column = Math.floor(x),
    row = Math.floor(y);
  if (column < 0 || column >= columns || row < 0 || row >= rows) return null;
  const index = row * columns + column;
  const cell = question.cells.find(
    (cell) => cell.row === row + 1 && cell.column === column + 1,
  );
  if (!cell) return null;
  if (modelAddress !== undefined && modelAddress === cell.address)
    return { index, reason: "model-and-user-agree" as const };
  if (
    x - column <= cellInset ||
    column + 1 - x <= cellInset ||
    y - row <= cellInset ||
    row + 1 - y <= cellInset
  )
    return null;
  return { index, reason: "user-geometry-inset" as const };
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
  const matrix = boardTransform(input.corners);
  const { rows, columns } = question.template;
  const claims = new Map<number, BoardQuestion["objects"]>();
  const occupied = new Map<string, BoardQuestion["objects"]>();
  const reasons = new Map<string, NonNullable<RegisteredCell["reason"]>>();
  for (const object of question.objects) {
    if (!object.center) continue;
    if (object.occupiedAddresses?.length) {
      // Include a prior occupant when it may be on the board the user actually tapped.
      let withinSelectedBoard = false;
      try {
        const p = projectPhotoPoint(matrix, object.center);
        withinSelectedBoard = p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
      } catch {
        /* Preserve an unlocated original on its existing fallback. */
      }
      if (withinSelectedBoard)
        for (const address of new Set(object.occupiedAddresses)) {
          const existing = occupied.get(address) ?? [];
          existing.push(object);
          occupied.set(address, existing);
        }
      continue;
    }
    if (!object.eligible) continue;
    const projected = projectedCell(
      object.center,
      matrix,
      question,
      object.modelAddress,
    );
    if (!projected) continue;
    const { index, reason } = projected;
    reasons.set(object.ref, reason);
    const list = claims.get(index) ?? [];
    list.push(object);
    claims.set(index, list);
  }
  const cells: RegisteredCell[] = [];
  for (const cell of question.cells) {
    const group = claims.get((cell.row - 1) * columns + cell.column - 1) ?? [];
    if (!group.length) continue;
    const demand =
      spatialSlotDemand(
        [...group, ...(occupied.get(cell.address) ?? [])].map((o) => ({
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
          reason: reasons.get(object.ref)!,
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
