import assert from "node:assert/strict";
import test from "node:test";
import { registrationModelAddress } from "../shared/userBoardModelAddress";
import { makeBoardDecision } from "../shared/userBoardProjection";
import {
  questionsForReceipt,
  validUserBoardDecision,
} from "../shared/userBoardQuestions";
import type { ObservationReceipt } from "../shared/lightweightRecognition";
import type {
  BoardQuestion,
  RegistrationObject,
} from "../shared/userBoardTypes";
import {
  spatialFixture,
  board,
  placement,
  spatial,
  item,
  assemble,
} from "./fixtures/spatial/builders";

function receiptFixture() {
  const f = spatialFixture("azul", "wall");
  const area = f.request.spatial!.frames[0].areas.find(
    (a) => a.id === "wall-p1",
  )!;
  const b = { ...board(f.request, area.id), orientationDegrees: null };
  const raw = spatial([b], [placement(area.id, "r1c1")]);
  const items = [{ ...item("tiles"), quantity: 1 }];
  const decoded = assemble(f, { items, spatial: raw });
  const receipt: ObservationReceipt = {
    ...decoded.assembled.observationReceipts![0],
    hostedWire: {
      id: "terra-game-wire-v3",
      items,
      physicalUnits: { "item-1": "single" },
      spatial: raw,
      deferred: [],
    },
  };
  return { receipt, area, raw: receipt.hostedWire!.spatial as any };
}
const address = (
  receipt: ObservationReceipt,
  refs = ["board-1"],
  areas = ["wall-p1"],
) => registrationModelAddress(receipt, "item-1", areas, refs);

test("an explicit canonical or exact declared-slot anchor is qualified from the original source without mutation", () => {
  const f = receiptFixture(),
    before = JSON.stringify(f.receipt);
  assert.equal(address(f.receipt), "r1c1");
  assert.equal(JSON.stringify(f.receipt), before);
  f.raw.placements[0].anchorAddress = f.area.addresses.find(
    (a) => a.address === "r1c1",
  )!.slotId;
  f.raw.placements[0].coveredAddresses = [f.raw.placements[0].anchorAddress];
  const aliasBefore = JSON.stringify(f.receipt);
  assert.equal(address(f.receipt), "r1c1");
  assert.equal(JSON.stringify(f.receipt), aliasBefore);
  f.raw.placements[0].coveredAddresses = null;
  f.raw.placements[0].coverageComplete = null;
  assert.equal(
    address(f.receipt),
    "r1c1",
    "a known anchor does not require fabricating its covered mask",
  );
});

test("missing, foreign, duplicate, grouped or contradictory source chains never corroborate an anchor", () => {
  const changes: Array<(f: ReturnType<typeof receiptFixture>) => void> = [
    (f) => {
      f.raw.boardInstances = [];
    },
    (f) => {
      f.raw.placements = [];
    },
    (f) => {
      f.raw.placements.push(structuredClone(f.raw.placements[0]));
    },
    (f) => {
      f.raw.boardInstances.push(structuredClone(f.raw.boardInstances[0]));
    },
    (f) => {
      f.raw.placements[0].boardInstanceRef = "foreign";
    },
    (f) => {
      f.raw.placements[0].areaId = "wall-p2";
    },
    (f) => {
      f.raw.boardInstances[0].templateFrameId = "foreign";
    },
    (f) => {
      f.raw.boardInstances[0].templateAreaIds = [];
    },
    (f) => {
      f.raw.boardInstances[0].bindingBasis = "unknown";
    },
    (f) => {
      f.raw.boardInstances[0].orientationDegrees = "null";
    },
    (f) => {
      f.raw.placements[0].anchorAddress = "r99c99";
    },
    (f) => {
      f.raw.placements[0].namespace = "photo-local";
    },
    (f) => {
      f.raw.placements[0].coveredAddresses = ["r1c1", "r1c2"];
    },
    (f) => {
      f.raw.placements[0].coveredAddresses = ["r1c2"];
    },
    (f) => {
      f.raw.placements[0].coverageComplete = false;
    },
    (f) => {
      f.raw.placements[0].unknowns.push({
        field: "anchorAddress",
        reason: "not observed",
      });
    },
    (f) => {
      f.receipt.result.observations.push(
        structuredClone(f.receipt.result.observations[0]),
      );
    },
    (f) => {
      f.receipt.result.observations[0].imageIndex = 1;
    },
    (f) => {
      f.receipt.result.observations[0].componentId = "foreign";
    },
    (f) => {
      f.receipt.result.observations[0].quantity = 2;
    },
    (f) => {
      f.receipt.result.observations[0].bbox = null;
    },
    (f) => {
      f.receipt.hostedWire!.physicalUnits!["item-1"] = "group";
    },
    (f) => {
      delete f.receipt.componentRefs["item-1"];
    },
    (f) => {
      f.receipt.componentRefs["foreign-ref"] =
        f.receipt.componentRefs["item-1"];
    },
    (f) => {
      f.receipt.sourceImageSHA = "b".repeat(64);
    },
    (f) => {
      f.receipt.request.images[0].transformId = "missing-transform";
    },
  ];
  for (const [index, change] of changes.entries()) {
    const f = receiptFixture();
    change(f);
    const before = JSON.stringify(f.receipt);
    assert.equal(address(f.receipt), null, "unqualified chain " + index);
    assert.equal(
      JSON.stringify(f.receipt),
      before,
      "source bytes changed " + index,
    );
  }
  assert.equal(address(receiptFixture().receipt, []), null);
  assert.equal(address(receiptFixture().receipt, ["board-1"], []), null);
});

const corners = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];
const object = (
  ref: string,
  x: number,
  y: number,
  modelAddress?: string,
): RegistrationObject => ({
  ref,
  pieceId: "piece-" + ref,
  label: ref,
  componentId: "token",
  quantity: 1,
  eligible: true,
  center: { x, y },
  ...(modelAddress === undefined ? {} : { modelAddress }),
});
const question = (objects: RegistrationObject[]): BoardQuestion => ({
  key: "question",
  reason: "missing-direction",
  evidenceId: "photo",
  photoSHA: "a".repeat(64),
  taskId: "task",
  frameSHA: "b".repeat(64),
  template: {
    id: "grid",
    label: "grid",
    reference: "top",
    rows: 2,
    columns: 2,
  },
  objects,
  cells: Array.from({ length: 4 }, (_, index) => ({
    row: Math.floor(index / 2) + 1,
    column: (index % 2) + 1,
    address: "r" + (Math.floor(index / 2) + 1) + "c" + ((index % 2) + 1),
    slotId: null,
    capacity: 1,
  })),
});
function register(q: BoardQuestion) {
  const answer = makeBoardDecision(q, { action: "register", corners });
  assert(answer?.status === "registered");
  return answer;
}

test("agreement accepts only the actual in-bounds cell; absent or different anchors retain the legacy stability test", () => {
  const cases = [
    {
      x: 0.01,
      y: 0.25,
      model: "r1c1",
      accepted: true,
      reason: "model-and-user-agree",
    },
    { x: 0.01, y: 0.25, model: undefined, accepted: false },
    { x: 0.01, y: 0.25, model: "r1c2", accepted: false },
    {
      x: 0.25,
      y: 0.25,
      model: undefined,
      accepted: true,
      reason: undefined,
    },
    {
      x: 0.25,
      y: 0.25,
      model: "r1c2",
      accepted: true,
      reason: undefined,
    },
    {
      x: 0.5,
      y: 0.25,
      model: "r1c2",
      accepted: true,
      reason: "model-and-user-agree",
    },
    {
      x: 0,
      y: 0.25,
      model: "r1c1",
      accepted: true,
      reason: "model-and-user-agree",
    },
    { x: -0.001, y: 0.25, model: "r1c1", accepted: false },
    { x: 1, y: 0.25, model: "r1c2", accepted: false },
    { x: 0.25, y: 1, model: "r2c1", accepted: false },
    { x: 0.25, y: -0.001, model: "r1c1", accepted: false },
  ];
  for (const c of cases) {
    const q = question([object("one", c.x, c.y, c.model)]),
      before = JSON.stringify(q),
      result = register(q);
    assert.equal(result.cells.length, c.accepted ? 1 : 0, JSON.stringify(c));
    if (c.accepted) assert.equal(result.cells[0].reason, c.reason);
    assert.equal(JSON.stringify(q), before);
  }
  assert.equal(
    register(question([object("at-inset", 0.05, 0.25)])).cells.length,
    0,
    "exactly10% is still held",
  );
  assert.equal(
    register(question([object("inside", 0.050001, 0.25)])).cells.length,
    0,
    "nominal inset alone no longer overrides the frozen stability test",
  );
});

test("both paths preserve capacity, original occupancy, manual precedence and single-object policy", () => {
  const a = object("a", 0.01, 0.25, "r1c1"),
    b = object("b", 0.25, 0.25);
  for (const objects of [
    [a, b],
    [b, a],
  ])
    assert.deepEqual(register(question(objects)).cells, []);
  const occupied = question([a]);
  occupied.cells[0].occupiedCount = 1;
  assert.deepEqual(register(occupied).cells, []);
  const manual = { ...b, eligible: false, occupiedAddresses: ["r1c1"] };
  assert.deepEqual(register(question([manual, a])).cells, []);
  assert.deepEqual(register(question([{ ...a, eligible: false }])).cells, []);
  assert.deepEqual(register(question([{ ...a, quantity: 2 }])).cells, []);
  assert.deepEqual(register(question([{ ...a, quantity: null }])).cells, []);
  const unbounded = question([a, b]);
  unbounded.cells[0].capacity = null;
  assert.deepEqual(
    register(unbounded).cells.map((c) => c.reason),
    ["model-and-user-agree", undefined],
  );
  for (const bad of [
    corners.slice().reverse(),
    [corners[0], corners[2], corners[1], corners[3]],
    Array(4).fill(corners[0]),
    [{ x: -0.001, y: 0 }, ...corners.slice(1)],
  ]) {
    assert.throws(() =>
      makeBoardDecision(question([a]), { action: "register", corners: bad }),
    );
  }
});

test("reason survives JSON persistence while older cells without a reason remain valid", () => {
  const current = register(question([object("one", 0.01, 0.25, "r1c1")]));
  const reloaded = JSON.parse(JSON.stringify(current));
  assert(validUserBoardDecision(reloaded));
  assert(reloaded.status === "registered");
  assert.equal(reloaded.cells[0].reason, "model-and-user-agree");
  const historical = structuredClone(reloaded);
  delete historical.cells[0].reason;
  assert(validUserBoardDecision(historical));
  const forged = {
    ...reloaded,
    cells: [{ ...reloaded.cells[0], reason: "forged" }],
  };
  assert.equal(validUserBoardDecision(forged), false);
});

test("qualified raw anchor reaches the saved decision reason through the real receipt question", () => {
  const f = receiptFixture(),
    before = JSON.stringify(f.receipt);
  const q = questionsForReceipt(f.receipt).find(
    (q) => q.template.id === "player-wall",
  )!;
  assert(q);
  assert.equal(q.objects[0].modelAddress, "r1c1");
  const decision = makeBoardDecision(q, { action: "register", corners });
  assert(decision?.status === "registered");
  assert.equal(decision.cells[0].reason, "model-and-user-agree");
  assert.equal(decision.cells[0].pieceId, f.receipt.componentRefs["item-1"]);
  const reloaded = JSON.parse(JSON.stringify(decision));
  assert(validUserBoardDecision(reloaded));
  assert(reloaded.status === "registered");
  assert.equal(reloaded.cells[0].reason, "model-and-user-agree");
  assert.equal(JSON.stringify(f.receipt), before);
});
