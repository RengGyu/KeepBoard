import test from "node:test";
import assert from "node:assert/strict";
import {
  questionsForReceipt,
  questionsForSession,
  reprojectPhotoBoardDecisions,
  validUserBoardDecision,
} from "../shared/userBoardQuestions";
import { makeBoardDecision } from "../shared/userBoardProjection";
import { templatesForRequest } from "../shared/userBoardTemplates";
import {
  spatialFixture,
  board,
  placement,
  spatial,
  item,
  assemble,
} from "./fixtures/spatial/builders";
import {
  compileObservationTask,
  type ObservationReceipt,
} from "../shared/lightweightRecognition";
import { attachSpatialReading } from "../server/spatialReading";
import { publicSceneTarget } from "../shared/restoration";
import { TERRA_HIGH_IDENTITY } from "../server/ai/terraGameReader";
import {
  refreshRestorationState,
  applySceneCommands,
} from "../server/restorationState";
import { snapshotRestoration } from "../shared/restorationSnapshot";
import { projectRestorationScene } from "../shared/sceneProjection";
import type { Session } from "../shared/types";

function fixture(game = "azul", withBoard = true) {
  const f = spatialFixture(game, game === "azul" ? "wall" : "window"),
    target = publicSceneTarget(f.pack)!;
  assert.equal(target.mode, "public-scene");
  if (target.mode !== "public-scene") throw Error("public scene required");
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
  const declaration = templatesForRequest(f.request)[0];
  assert(declaration);
  const area = f.request.spatial!.frames[0].areas.find(
      (a) => a.id === declaration.areaIds[0],
    )!,
    component = declaration.componentIds[0];
  const b = { ...board(f.request, area.id), orientationDegrees: null };
  const rows = [0, 1, 2].map((index) => ({
    ...item(component),
    quantity: 1,
    box_1000: [355, 80 + index * 200, 395, 120 + index * 200],
  }));
  const raw = spatial(
    withBoard ? [b] : [],
    withBoard
      ? rows.map((_, index) =>
          placement(area.id, area.addresses[index].address, {
            observationRef: "item-" + (index + 1),
          }),
        )
      : [],
  );
  const decoded = assemble(f, { items: rows, spatial: raw }),
    assertion = decoded.assembled.assertions[0];
  const receipt: ObservationReceipt = {
    ...decoded.assembled.observationReceipts![0],
    reader: TERRA_HIGH_IDENTITY,
    hostedWire: {
      id: "terra-game-wire-v3",
      items: rows,
      physicalUnits: Object.fromEntries(
        rows.map((_, i) => ["item-" + (i + 1), "single"]),
      ),
      spatial: raw,
      deferred: [],
    },
  };
  assertion.observationReceipts = [receipt];
  assertion.analysisJobId = "final-job";
  assertion.status = "accepted";
  assertion.basis = "observation";
  const photo = {
    id: f.request.images[0].evidenceId,
    url: "/synthetic",
    capturedAt: "2026-11-21T00:00:00Z",
    captureEpoch: f.request.scope.captureEpoch,
    label: "synthetic",
    scope: "public" as const,
    kind: "photo" as const,
  };
  const intent: any = {
    version: "save-intent-v1",
    id: "save",
    scopeKey: "public",
    captureEpoch: photo.captureEpoch,
    packVersion: f.pack.version,
    sourceSHA: f.request.sourceSHA,
    definitionSHA: f.request.definitionSHA,
    reader: {
      kind: TERRA_HIGH_IDENTITY.kind,
      areaId: f.request.areaId,
      definitionSHA: f.request.definitionSHA,
    },
    evidenceIds: [photo.id],
    completionSnapshotId: "completed",
    jobId: "final-job",
    staged: {
      strategy: "terra-low-high-v1",
      final: {
        jobId: "final-job",
        sources: ["high"],
        completedAt: "2026-11-21T00:00:00Z",
      },
    },
  };
  const session: Session = {
    id: "session",
    name: "synthetic",
    createdAt: "now",
    updatedAt: "now",
    gamePackId: f.pack.id,
    gamePackVersion: f.pack.version,
    gamePack: f.pack,
    captureEpoch: photo.captureEpoch,
    turnInstanceId: assertion.turnInstanceId!,
    stage: "saved",
    players: [],
    evidence: [photo],
    assertions: [assertion],
    preservations: [],
    snapshots: [],
    notes: {},
    activity: [],
    example: false,
    saveIntents: [intent],
  };
  session.snapshots.push({
    id: "completed",
    createdAt: "now",
    captureEpoch: session.captureEpoch,
    turnInstanceId: session.turnInstanceId,
    gamePackVersion: f.pack.version,
    saveIntentId: "save",
    analysisJobId: "final-job",
    savedScope: { scope: "public" },
    assertions: structuredClone(session.assertions),
    evidence: [photo],
    preservations: [],
    notes: {},
  });
  return { ...f, session, receipt, b, area, raw, assertion, declaration };
}

test("A only downcasts an otherwise valid null-direction board; same photo family yields one question across board refs", () => {
  const f = fixture(),
    before = JSON.stringify(f.receipt),
    q = questionsForReceipt(f.receipt);
  assert.equal(q.length, 1);
  assert.equal(q[0].reason, "missing-direction");
  assert.equal(q[0].objects.length, 3);
  assert.equal(JSON.stringify(f.receipt), before);
  const raw = f.receipt.hostedWire!.spatial as any;
  raw.boardInstances.push({
    ...structuredClone(f.b),
    ref: "board-2",
    sourceRegion: { x: 0.7, y: 0.1, width: 0.2, height: 0.2 },
  });
  raw.placements[2].boardInstanceRef = "board-2";
  assert.equal(questionsForReceipt(f.receipt).length, 1);
  assert.equal(questionsForReceipt(f.receipt)[0].objects.length, 3);
  for (const change of [
    (b: any) => (b.orientationDegrees = 0),
    (b: any) => (b.orientationDegrees = "null"),
    (b: any) => (b.templateFrameId = "foreign"),
    (b: any) => (b.imageIndex = 1),
    (b: any) => (b.sourceRegion = { x: -1, y: 0, width: 1, height: 1 }),
  ]) {
    const g = fixture();
    change((g.receipt.hostedWire!.spatial as any).boardInstances[0]);
    assert.equal(questionsForReceipt(g.receipt).length, 0);
  }
});

test("A also asks when a declared-frame board lacks only landmark identity; four taps supply identity and direction", () => {
  const f = fixture(),
    raw = f.receipt.hostedWire!.spatial as any;
  raw.boardInstances[0].bindingBasis = "unknown";
  const before = JSON.stringify(f.receipt),
    q = questionsForReceipt(f.receipt);
  assert.equal(q.length, 1);
  assert.equal(q[0].reason, "missing-direction");
  assert.equal(q[0].objects.length, 3);
  assert.equal(JSON.stringify(f.receipt), before);
  for (const change of [
    (b: any) => (b.orientationDegrees = 0),
    (b: any) => (b.templateFrameId = "foreign"),
    (b: any) => (b.templateFrameId = null),
    (b: any) => (b.templateAreaIds = []),
    (b: any) => (b.templateAreaIds = ["not-a-declared-area"]),
    (b: any) => (b.bindingBasis = "request-registration"),
    (b: any) => (b.imageIndex = 1),
    (b: any) => (b.sourceRegion = { x: -1, y: 0, width: 1, height: 1 }),
  ]) {
    const g = fixture();
    const board = (g.receipt.hostedWire!.spatial as any).boardInstances[0];
    board.bindingBasis = "unknown";
    change(board);
    assert.equal(questionsForReceipt(g.receipt).length, 0);
  }
});

test("B requires strictly zero native boards, declared template, allowed single objects and valid source geometry", () => {
  const f = fixture("sagrada", false);
  assert.equal(questionsForReceipt(f.receipt)[0].reason, "missing-board");
  const raw = f.receipt.hostedWire!.spatial as any;
  raw.boardInstances = [{ ref: "invalid-but-present" }];
  assert.equal(questionsForReceipt(f.receipt).length, 0);
  raw.boardInstances = [];
  for (const value of ["group", "unknown"]) {
    for (const ref of Object.keys(f.receipt.hostedWire!.physicalUnits!))
      f.receipt.hostedWire!.physicalUnits![ref] = value as any;
    assert.equal(questionsForReceipt(f.receipt).length, 1);
    assert(questionsForReceipt(f.receipt)[0].objects.every((o) => !o.eligible));
  }
  const g = fixture("sagrada", false);
  g.receipt.request.spatial!.frames[0].sourceSHA = "f".repeat(64);
  assert.equal(questionsForReceipt(g.receipt).length, 0);
  const noBox = fixture("sagrada", false);
  for (const o of noBox.receipt.result.observations) {
    o.bbox = null;
    o.quantity = 2;
  }
  assert.equal(questionsForReceipt(noBox.receipt).length, 1);
  assert(
    questionsForReceipt(noBox.receipt)[0].objects.every((o) => !o.eligible),
  );
  const onlyBoard = fixture();
  onlyBoard.receipt.result.observations = [];
  onlyBoard.receipt.componentRefs = {};
  assert.equal(questionsForReceipt(onlyBoard.receipt).length, 1);
  assert.deepEqual(questionsForReceipt(onlyBoard.receipt)[0].objects, []);
  const h = fixture("sagrada", false);
  h.receipt.request.images[0].transformId = "unbound";
  assert.equal(questionsForReceipt(h.receipt).length, 0);
  const j = fixture("sagrada", false);
  (j.receipt.hostedWire!.spatial as any).placements = [
    placement(j.area.id, j.area.addresses[0].address, {
      boardInstanceRef: "other-board",
    }),
  ];
  assert.equal(
    questionsForReceipt(j.receipt)[0].objects.some((o) => o.ref === "item-1"),
    false,
  );
});

test("only a source-pinned completed save and one current actual piece per source qualify; provisional, duplicates and stale inputs do not", () => {
  const f = fixture();
  assert.equal(questionsForSession(f.session, "public").length, 1);
  assert.equal(questionsForSession(f.session, "other").length, 0);
  const intent = f.session.saveIntents![0],
    final = intent.staged!.final;
  delete intent.staged!.final;
  assert.deepEqual(questionsForSession(f.session, "public"), []);
  intent.staged!.final = final;
  const snapshot = f.session.snapshots[0];
  f.session.snapshots = [];
  assert.deepEqual(questionsForSession(f.session, "public"), []);
  f.session.snapshots = [snapshot];
  const record = f.assertion.value as any;
  record.pieces.push(structuredClone(record.pieces[0]));
  const q = questionsForSession(f.session, "public")[0];
  assert.equal(
    q.objects.some((o) => o.ref === "item-1"),
    false,
  );
  record.pieces.pop();
  f.receipt.result.observations[0].bbox!.x = 0.4;
  assert.deepEqual(
    questionsForSession(f.session, "public"),
    [],
    "current body differs from completed source pin",
  );
});

test("manual and source-accepted addresses take precedence and carry board-qualified occupancy without changing raw bytes", () => {
  const f = fixture(),
    record = f.assertion.value as any,
    original = JSON.stringify(f.receipt),
    piece = record.pieces[0];
  piece.spatial.resolved = {
    frameId: f.declaration.frameId,
    frameSHA: f.declaration.frameSHA,
    templateAreaId: f.area.id,
    sourceAreaId: "wall",
    fieldKey: f.area.fieldKey,
    viewBox: f.request.spatial!.frames[0].viewBox,
    requiresOwner: true,
    anchor: f.area.addresses[0],
    covered: [f.area.addresses[0]],
  };
  piece.spatial.board.templateFrameId = f.declaration.frameId;
  piece.spatial.board.ref = f.request.taskId + ":" + f.b.ref;
  piece.spatial.manualAnchor = f.area.addresses[0];
  const q = questionsForSession(f.session, "public")[0];
  assert.equal(q.objects[0].eligible, false);
  assert.deepEqual(q.objects[0].occupiedAddresses, [
    f.area.addresses[0].address,
  ]);
  assert.equal(
    q.cells.some((c) => c.occupiedCount),
    false,
  );
  assert.equal(JSON.stringify(f.receipt), original);
});

test("answer, correction, skip and clear are scene-only; reprojection and source closure keep only valid current identities", () => {
  const f = fixture("sagrada", false),
    before = JSON.stringify(f.session.assertions),
    corners = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
  refreshRestorationState(f.session, f.pack);
  const q = questionsForSession(f.session, "public")[0];
  const command = (id: string, answer: any) => ({
    kind: "answer-photo-board",
    commandId: id,
    scopeKey: "public",
    expectedSceneRevision: (f.session.restoration as any).partitions.public
      .semanticRevision,
    questionKey: q.key,
    answer,
  });
  applySceneCommands(f.session, f.pack, [
    command("register", { action: "register", corners }),
  ]);
  let p = (f.session.restoration as any).partitions.public;
  assert.equal(p.photoBoardDecisions[0].status, "registered");
  assert.equal(p.photoBoardDecisions[0].cells.length, 3);
  assert(validUserBoardDecision(p.photoBoardDecisions[0]));
  assert.equal(questionsForSession(f.session, "public")[0].key, q.key);
  assert.equal(JSON.stringify(f.session.assertions), before);
  refreshRestorationState(f.session, f.pack);
  p = (f.session.restoration as any).partitions.public;
  assert.equal(p.photoBoardDecisions[0].status, "registered");
  applySceneCommands(f.session, f.pack, [command("skip", { action: "skip" })]);
  assert.equal(
    (f.session.restoration as any).partitions.public.photoBoardDecisions[0]
      .status,
    "skipped",
  );
  applySceneCommands(f.session, f.pack, [
    command("clear", { action: "clear" }),
  ]);
  assert.equal(
    (f.session.restoration as any).partitions.public.photoBoardDecisions,
    undefined,
  );
  assert.throws(
    () =>
      applySceneCommands(f.session, f.pack, [
        command("forged", { action: "register", corners, cells: [] }),
      ]),
    /사용자 답/,
  );
  assert.throws(
    () =>
      applySceneCommands(f.session, f.pack, [
        { ...command("foreign", { action: "skip" }), questionKey: "foreign" },
      ]),
    /최종 저장 근거/,
  );
  applySceneCommands(f.session, f.pack, [
    command("again", { action: "register", corners }),
  ]);
  p = (f.session.restoration as any).partitions.public;
  const copy = snapshotRestoration(
    f.session,
    f.session.assertions,
    f.session.evidence,
  ) as any;
  assert.equal(copy.partitions.public.photoBoardDecisions.length, 1);
  assert.deepEqual(snapshotRestoration(f.session, [], []) as any, {
    version: "restoration-state-v1",
    partitions: {},
  });
  f.session.evidence = [];
  assert.deepEqual(
    reprojectPhotoBoardDecisions(f.session, "public", p.photoBoardDecisions),
    [],
  );
});

test("question conditions do not claim inferred cells; missing boxes, groups and board-only sources remain wholly unresolved", () => {
  const corners = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
  const f = fixture("sagrada", false);
  for (const o of f.receipt.result.observations) {
    o.bbox = null;
    o.quantity = 2;
    f.receipt.hostedWire!.physicalUnits![o.ref] = "group";
  }
  const q = questionsForReceipt(f.receipt)[0];
  assert(q);
  const decision = makeBoardDecision(q, { action: "register", corners })!;
  assert.equal(decision.status, "registered");
  if (decision.status === "registered") {
    assert.deepEqual(decision.cells, []);
    assert.deepEqual(
      decision.unresolvedRefs,
      q.objects.map((o) => o.ref),
    );
  }
  const g = fixture();
  g.receipt.result.observations = [];
  g.receipt.componentRefs = {};
  const empty = questionsForReceipt(g.receipt)[0];
  assert(empty);
  const boardOnly = makeBoardDecision(empty, { action: "register", corners })!;
  assert.equal(boardOnly.status, "registered");
  if (boardOnly.status === "registered") assert.deepEqual(boardOnly.cells, []);
  const noAccess = new Proxy({} as Session, {
    get() {
      throw Error("empty prior must not inspect session");
    },
  });
  assert.deepEqual(reprojectPhotoBoardDecisions(noAccess, "public", []), []);
});

test("effective source deletion or scope closure removes only its user board metadata and leaves immutable snapshot bytes intact", () => {
  const f = fixture("sagrada", false),
    corners = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
  refreshRestorationState(f.session, f.pack);
  const q = questionsForSession(f.session, "public")[0],
    p = (f.session.restoration as any).partitions.public;
  applySceneCommands(f.session, f.pack, [
    {
      kind: "answer-photo-board",
      commandId: "scope-register",
      scopeKey: "public",
      expectedSceneRevision: p.semanticRevision,
      questionKey: q.key,
      answer: { action: "register", corners },
    },
  ]);
  const before = JSON.stringify(f.session.snapshots),
    source = (f.session.restoration as any).partitions.public
      .photoBoardDecisions;
  const projected = projectRestorationScene({
    session: f.session,
    pack: f.pack,
  });
  assert.equal(projected.photoBoardDecisions!.length, 1);
  f.assertion.status = "candidate";
  assert.equal(questionsForSession(f.session, "public").length, 0);
  assert.equal(
    projectRestorationScene({ session: f.session, pack: f.pack })
      .photoBoardDecisions,
    undefined,
  );
  assert.equal(JSON.stringify(f.session.snapshots), before);
  f.assertion.status = "accepted";
  (f.assertion.value as any).pieces = [];
  assert.equal(questionsForSession(f.session, "public").length, 0);
  assert.deepEqual(
    reprojectPhotoBoardDecisions(f.session, "public", source),
    [],
  );
});

test("one native source ref cannot choose the first of two conflicting saved identities", () => {
  const f = fixture("sagrada", false),
    duplicate = structuredClone(f.assertion),
    record = duplicate.value as any;
  duplicate.id = "other-assertion";
  duplicate.field = "__other.synthetic";
  record.pieces = record.pieces.slice(0, 1);
  record.pieces[0].id = "other-piece";
  duplicate.observationReceipts![0].componentRefs["item-1"] = "other-piece";
  f.session.gamePack = undefined;
  f.session.assertions.push(duplicate);
  const q = questionsForSession(f.session, "public")[0];
  assert(q);
  assert.equal(
    q.objects.some((o) => o.ref === "item-1"),
    false,
  );
  assert.deepEqual(
    q.objects.map((o) => o.ref),
    ["item-2", "item-3"],
  );
});
