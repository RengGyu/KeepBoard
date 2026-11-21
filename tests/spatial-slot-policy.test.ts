import test from "node:test";
import assert from "node:assert/strict";
import {
  compileSpatialSlotDeclarations,
  spatialSlotIssues,
  type SlotClaim,
} from "../shared/spatialSlotPolicy";
import {
  validateSpatialResult,
  validateStoredSpatialResult,
} from "../shared/spatialObservation";
import { normalizeSpatialSlotRecord } from "../shared/spatialSlotRecord";
import { spatialSlotDeclarations } from "../server/spatialSlotDeclarations";
import {
  spatialFixture,
  board,
  placement,
  spatial,
  item,
  assemble,
} from "./fixtures/spatial/builders";
import { validateObservationResult } from "../shared/lightweightRecognition";
import { assembleObservations } from "../server/ai/observationAssembly";
import { collectSceneContexts } from "../shared/sceneStructure";
import { recompute } from "../server/engine";
import { resumeSnapshot } from "../server/runtimeResume";
import { publicSceneTarget } from "../shared/restoration";
import { compileObservationTask } from "../shared/lightweightRecognition";
import { attachSpatialReading } from "../server/spatialReading";

const provenance = {
  assetPath: "synthetic/board.json",
  assetSHA: "a".repeat(64),
  contentSHA: "b".repeat(64),
};
const asset = {
  gameId: "synthetic",
  areas: [
    {
      id: "slots",
      field: "board.scene",
      slots: [{ id: "one", x: 10, y: 10, w: 20, h: 20, capacity: 1 }],
      zones: { top: { slotId: "one", orientation: "upright" } },
    },
  ],
};
const declarations = compileSpatialSlotDeclarations(asset, provenance);
const claim = (key: string, rotation: number | null = 0): SlotClaim => ({
  key,
  observationRef: key,
  boardKey: "board-1",
  quantity: 1,
  componentId: "piece",
  rotation,
  targets: [{ declaration: declarations[0], address: "r1c1" }],
});

test("no capacity declaration means no new policy; only exact namespaced slot references establish direction", () => {
  const noCapacity = structuredClone(asset) as any;
  delete noCapacity.areas[0].slots[0].capacity;
  assert.deepEqual(compileSpatialSlotDeclarations(noCapacity, provenance), []);
  const namespaced = structuredClone(asset);
  namespaced.areas[0].slots[0].id = "synthetic-one";
  const policy = compileSpatialSlotDeclarations(namespaced, provenance)[0];
  assert.equal(policy.direction, 0);
  assert.equal(
    policy.provenance.directionReferenceForm,
    "asset-namespace-prefix",
  );
  namespaced.areas[0].zones.top.slotId = "foreign-one";
  assert.equal(
    compileSpatialSlotDeclarations(namespaced, provenance)[0].direction,
    undefined,
  );
  assert.equal(policy.provenance.capacityPointer, "/areas/0/slots/0/capacity");
});

test("known opposite direction is excluded before capacity; unknown or tilted orientation is never invented", () => {
  const issues = spatialSlotIssues([claim("upright"), claim("opposite", 180)]);
  assert.equal(issues.has("upright"), false);
  assert.equal(
    issues.get("opposite")?.[0].reason,
    "slot-direction-incompatible",
  );
  for (const angle of [null, 5, 60, 90, 270])
    assert.equal(spatialSlotIssues([claim("one", angle)]).size, 0);
  const ambiguous = spatialSlotIssues([claim("one", null), claim("two", null)]);
  assert.equal(ambiguous.size, 2);
  assert(
    [...ambiguous.values()].every(
      (rows) => rows[0].reason === "capacity-exceeded",
    ),
  );
});

test("overflow rejects every group member independent of order, quantities and duplicate fused observations", () => {
  for (const rows of [
    [claim("a"), claim("b")],
    [claim("b"), claim("a")],
  ]) {
    const issues = spatialSlotIssues(rows);
    assert.equal(issues.size, 2);
    for (const row of rows)
      assert.deepEqual(issues.get(row.key)?.[0].claimRefs, ["a", "b"]);
  }
  const grouped = claim("group");
  grouped.quantity = 3;
  assert.equal(
    spatialSlotIssues([grouped]).get("group")?.[0].observedDemand,
    3,
  );
  grouped.quantity = 1e20;
  assert.equal(
    spatialSlotIssues([grouped]).get("group")?.[0].observedDemandIsLowerBound,
    true,
  );
  const same = [claim("source-a"), claim("source-b")].map((row) => ({
    ...row,
    physicalKey: "one-real-id",
  }));
  assert.equal(spatialSlotIssues(same).size, 0);
  const second = { ...declarations[0], slotId: "two" },
    chain = [claim("a"), claim("b"), claim("c")];
  chain[0].targets.push({ declaration: second, address: "r1c2" });
  chain[2].targets = [{ declaration: second, address: "r1c2" }];
  assert.equal(spatialSlotIssues(chain).size, 3);
});

function fixture() {
  const f = spatialFixture("space-base", "sectors"),
    target = publicSceneTarget(f.pack)!;
  assert.equal(target.mode, "public-scene");
  if (target.mode !== "public-scene")
    throw Error("public-scene target required");
  f.request = attachSpatialReading(
    compileObservationTask({
      pack: f.pack,
      definition: f.definition,
      areaId: target.areaIds[0],
      readingTarget: target,
      taskId: f.request.taskId,
      scope: { ...f.request.scope, partition: "common_public" },
      images: f.request.images,
    }),
    f.pack,
    f.definition,
  );
  const frame = f.request.spatial!.frames[0],
    areas = frame.areas.filter((a) => a.id.startsWith("sector-")).slice(0, 5),
    credit = frame.areas.find((a) => a.id === "track-credits")!;
  const rows = areas.map((area, index) =>
    placement(area.id, area.addresses[0].address, {
      observationRef: "item-" + (index + 1),
      boardRotationDegrees: 0,
    }),
  );
  const items = rows.map(() => ({
    ...item("ships"),
    quantity: 1,
    sourceAreaId: "sectors",
  }));
  items.push({ ...item("markers"), quantity: 1, sourceAreaId: "tracks" });
  rows.push(
    placement(credit.id, credit.addresses[4].address, {
      observationRef: "item-6",
      coverageComplete: false,
    }),
  );
  const wrong = areas.filter((_, index) => [0, 2, 3].includes(index));
  wrong.forEach((area) => {
    items.push({ ...item("ships"), quantity: 1, sourceAreaId: "sectors" });
    rows.push(
      placement(area.id, area.addresses[0].address, {
        observationRef: "item-" + items.length,
        boardRotationDegrees: 180,
        coverageComplete: false,
      }),
    );
  });
  const b = board(f.request);
  b.templateAreaIds = [...areas.map((a) => a.id), credit.id];
  return { ...f, rows, items, b, areas };
}

test("existing declared upright station keeps its real object; only three upside-down claims lose fixed anchors", () => {
  const f = fixture(),
    before = JSON.stringify(f.request),
    raw = spatial([f.b], f.rows),
    old = assemble(f, { items: f.items, spatial: raw });
  const result = validateSpatialResult(
    raw,
    f.request,
    old.result,
    spatialSlotDeclarations(f.request),
  );
  assert.equal(
    result.placements.filter((p) => p.anchorAddress !== null).length,
    6,
  );
  assert.deepEqual(
    result.slotValidation?.map((v) => v.observationRef),
    ["item-7", "item-8", "item-9"],
  );
  assert(
    result.slotValidation?.every(
      (v) => v.issues[0].reason === "slot-direction-incompatible",
    ),
  );
  assert.deepEqual(
    result.placements.slice(0, 6),
    old.result.spatial!.placements.slice(0, 6),
  );
  assert.equal(JSON.stringify(f.request), before);
  assert.equal(
    (raw.placements[5] as any).anchorAddress,
    f.rows[5].anchorAddress,
  );
  const stored = assembleObservations({
    request: f.request,
    result: old.result,
    pack: f.pack,
    definition: f.definition,
    reader: { kind: "terra-high-game-observation-v1" } as any,
    turnInstanceId: "turn",
    slotDeclarations: spatialSlotDeclarations(f.request),
  });
  const pieces = (stored.assertions[0].value as any).pieces;
  assert.equal(pieces.length, 9);
  assert.equal(pieces.filter((p: any) => p.spatial.slotValidation).length, 3);
  assert.equal(pieces[6].spatial.placement.boardRotationDegrees, 180);
  assert.equal(
    pieces[6].spatial.slotValidation.issues[0].declaration.assetSHA,
    f.request.spatial!.frames[0].sourceSHA,
  );
});

test("capacity metadata survives all normalized re-entry without removing unrelated relations or valid cells", () => {
  const f = fixture(),
    raw = spatial([f.b], f.rows, {
      relations: [
        {
          fromRef: "item-1",
          toRef: "item-2",
          kind: "before",
          basis: "observed-visible-relation",
          partial: true,
        },
      ],
      cellStates: [
        {
          boardInstanceRef: f.b.ref,
          areaId: f.areas[1].id,
          address: f.areas[1].addresses[0].address,
          state: "occupied",
          observedObjectRefs: ["item-2"],
          fullyVisible: true,
          reason: null,
        },
      ],
    }),
    decoded = assemble(f, { items: f.items, spatial: raw });
  decoded.result.spatial = validateSpatialResult(
    raw,
    f.request,
    decoded.result,
    spatialSlotDeclarations(f.request),
  );
  const checked = validateObservationResult(
    decoded.result,
    f.request,
    f.definition,
  );
  const again = validateStoredSpatialResult(
    checked.spatial!,
    f.request,
    checked,
  );
  assert.equal(again.relations.length, 1);
  assert.equal(again.cellStates[0].state, "occupied");
  assert.equal(again.slotValidation?.length, 3);
  const rejectedRaw = structuredClone(raw);
  (rejectedRaw.cellStates[0] as any).observedObjectRefs = ["item-7"];
  assert.equal(
    validateSpatialResult(
      rejectedRaw,
      f.request,
      decoded.result,
      spatialSlotDeclarations(f.request),
    ).cellStates[0].state,
    "unknown",
  );
});

test("stored projection is stable and explicit manual rotation can correct eligibility without changing source claims", () => {
  const f = fixture(),
    decoded = assemble(f, { items: f.items, spatial: spatial([f.b], f.rows) }),
    record = decoded.assembled.assertions[0].value as any,
    before = JSON.stringify(record),
    policies = spatialSlotDeclarations(f.request);
  const normalized = normalizeSpatialSlotRecord(record, policies);
  assert.equal(JSON.stringify(record), before);
  assert.equal(
    normalized.pieces.filter((p: any) => p.spatial.slotValidation).length,
    3,
  );
  assert.equal(normalizeSpatialSlotRecord(normalized, policies), normalized);
  const withinCapacity = { ...record, pieces: record.pieces.slice(0, 6) };
  assert.equal(
    normalizeSpatialSlotRecord(withinCapacity, policies),
    withinCapacity,
  );
  assert.equal(normalizeSpatialSlotRecord(record, []), record);
  assert(
    normalized.pieces
      .slice(0, 6)
      .every((piece: any, index: number) => piece === record.pieces[index]),
  );
  const corrected = structuredClone(normalized);
  corrected.pieces[6].spatial!.manualRotationDegrees = 0;
  // The valid station still occupies this slot, so neither claimant is arbitrarily preferred.
  const collision = normalizeSpatialSlotRecord(corrected, policies);
  assert.equal(
    collision.pieces[0].spatial!.slotValidation!.issues[0].reason,
    "capacity-exceeded",
  );
  assert.equal(
    collision.pieces[6].spatial!.slotValidation!.issues[0].reason,
    "capacity-exceeded",
  );
  corrected.pieces[0].spatial!.manualAnchor = null;
  corrected.pieces[0].spatial!.manualCovered = null;
  const fixed = normalizeSpatialSlotRecord(corrected, policies);
  assert.equal(fixed.pieces[6].spatial!.slotValidation, undefined);
  assert(fixed.pieces[6].spatial!.resolved!.anchor);
  assert.equal(record.pieces[6].spatial.placement.boardRotationDegrees, 180);
});

test("standalone/within-capacity direction or component mismatch stays outside P1; provenance never contains the raw asset", () => {
  const opposite = claim("only", 180);
  assert.equal(spatialSlotIssues([opposite]).size, 0);
  const wrongComponent = {
    ...claim("only"),
    targets: [
      {
        declaration: { ...declarations[0], componentIds: ["other"] },
        address: "r1c1",
      },
    ],
  };
  assert.equal(spatialSlotIssues([wrongComponent]).size, 0);
  const uncertain = {
    ...wrongComponent,
    key: "unknown-kind",
    observationRef: "unknown-kind",
    componentId: null,
  };
  const compatible = {
    ...wrongComponent,
    key: "known-kind",
    observationRef: "known-kind",
    componentId: "other",
  };
  const uncertainOverflow = spatialSlotIssues([uncertain, compatible]);
  assert.equal(uncertainOverflow.size, 2);
  assert(
    [...uncertainOverflow.values()].every(
      (issues) => issues[0].reason === "capacity-exceeded",
    ),
  );
  const extra = { ...provenance, asset: { large: "not a provenance field" } };
  const policy = compileSpatialSlotDeclarations(asset, extra)[0];
  assert.equal(Object.hasOwn(policy.provenance, "asset"), false);
  assert(JSON.stringify(policy.provenance).length < 1000);
  const accepts = structuredClone(asset) as any;
  accepts.areas[0].slots[0].accepts = ["one"];
  accepts.areas[0].zones.top.accepts = ["one"];
  const paths = compileSpatialSlotDeclarations(accepts, provenance)[0]
    .provenance.componentPointers!;
  assert.deepEqual(paths, [
    "/areas/0/slots/0/accepts",
    "/areas/0/zones/top/accepts",
  ]);
});

test("an occupied cell retains its independently accepted survivor; scene consumers retain unrelated relations and cells", () => {
  const f = fixture(),
    area = f.areas[0],
    raw = spatial([f.b], f.rows, {
      relations: [
        {
          fromRef: "item-1",
          toRef: "item-2",
          kind: "before",
          basis: "observed-visible-relation",
          partial: true,
        },
      ],
      cellStates: [
        {
          boardInstanceRef: f.b.ref,
          areaId: area.id,
          address: area.addresses[0].address,
          state: "occupied",
          observedObjectRefs: ["item-1", "item-7"],
          fullyVisible: true,
          reason: null,
        },
      ],
    }),
    decoded = assemble(f, { items: f.items, spatial: raw });
  const guarded = assembleObservations({
    request: f.request,
    result: decoded.result,
    pack: f.pack,
    definition: f.definition,
    reader: { kind: "terra-high-game-observation-v1" } as any,
    turnInstanceId: "turn",
    slotDeclarations: spatialSlotDeclarations(f.request),
  });
  const spatialResult = guarded.observationReceipts![0].result.spatial!;
  assert.equal(spatialResult.cellStates[0].state, "occupied");
  assert.deepEqual(spatialResult.cellStates[0].observedObjectRefs, ["item-1"]);
  const contexts = collectSceneContexts(
    guarded.assertions,
    [],
    "public",
    [
      {
        id: f.request.images[0].evidenceId,
        captureEpoch: f.request.scope.captureEpoch,
        scope: "public",
      } as any,
    ],
    f.pack,
  );
  assert.equal(contexts.length, 1);
  assert.equal(contexts[0].spatial?.relations.length, 1);
  assert.equal(contexts[0].spatial?.cellStates[0].state, "occupied");
});
