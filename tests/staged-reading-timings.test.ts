import test from "node:test";
import assert from "node:assert/strict";
const url = new URL("../tools/staged-reading-timings.mjs", import.meta.url);
const {
  clockOffsetInterval,
  qualifiedMembers,
  summarizePaint,
  normalizedRecords,
  projectionFacts,
  installTimingObserver,
} = await import(url.href);
const receipt = {
  reader: { reasoningEffort: "high" },
  request: {
    taskId: "task",
    images: [{ evidenceId: "photo", sha256: "pixels", inputId: "input" }],
    scope: { captureEpoch: "old-epoch" },
  },
  result: {
    observations: [
      {
        ref: "item-1",
        componentId: "tile",
        properties: { number: { state: "observed", value: 7 } },
      },
    ],
    spatial: { boardInstances: [{ ref: "board-1" }] },
  },
  componentRefs: { "item-1": "piece" },
};
const fixture = () => ({
  session: {
    id: "session",
    captureEpoch: "epoch",
    turnInstanceId: "turn",
    evidence: [{ id: "photo" }],
    assertions: [
      {
        id: "assertion",
        analysisJobId: "job",
        status: "accepted",
        field: "board",
        ownerId: null,
        value: {
          pieces: [
            {
              id: "piece",
              quantity: 1,
              spatial: { board: { ref: "task:board-1" } },
              readout: { values: { number: 7 } },
            },
          ],
        },
        observationReceipts: [structuredClone(receipt)],
      },
    ],
  },
});
test("qualification requires the job, uploaded pixels and exact original component ref", () => {
  const v = fixture(),
    job = {
      id: "job",
      sessionId: "session",
      evidenceIds: ["photo"],
      saveIntentId: "intent",
    };
  const members = qualifiedMembers(v, job, "pixels");
  assert.equal(members.length, 1);
  assert.equal(members[0].pieceId, "piece");
  assert.equal(
    qualifiedMembers(v, { ...job, id: "different" }, "pixels").length,
    0,
  );
  assert.equal(qualifiedMembers(v, job, "foreign-pixels").length, 0);
  v.session.assertions[0].observationReceipts[0].componentRefs["item-1"] =
    "other";
  assert.equal(qualifiedMembers(v, job, "pixels").length, 0);
});
test("equal text or hidden/unpainted/unqualified objects cannot receive first/final timing credit", () => {
  const member = {
      assertionId: "a",
      pieceId: "p",
      lane: "high",
      hasObservedLiteral: true,
    },
    piece = {
      assertionId: "a",
      pieceId: "p",
      text: "7",
      fullyVisible: true,
      occluded: false,
    };
  const events = [
    { type: "dom-observed", phase: "final", perf: 1, pieces: [piece] },
    {
      type: "paint-opportunity",
      phase: "final",
      perf: 2,
      pieces: [{ ...piece, pieceId: "unrelated" }],
    },
    {
      type: "paint-opportunity",
      phase: "final",
      perf: 3,
      pieces: [{ ...piece, fullyVisible: false }],
    },
    {
      type: "paint-opportunity",
      phase: "final",
      perf: 4,
      pieces: [{ ...piece, occluded: true }],
    },
    { type: "paint-opportunity", phase: "final", perf: 5, pieces: [piece] },
  ];
  const result = summarizePaint(events, [member], {
    highDeliveredBeforeLow: true,
  });
  assert.equal(result.first.perf, 5);
  assert.equal(result.final.perf, 5);
  assert.equal(result.provisional, null);
  assert.equal(
    result.provisionalMissingReason,
    "high-first-no-server-provisional",
  );
});
test("server preview without a visible qualified paint stays explicitly missing", () => {
  assert.equal(
    summarizePaint(
      [{ type: "dom-observed", phase: "provisional", pieces: [] }],
      [],
      { provisionalAt: 2 },
    ).provisionalMissingReason,
    "provisional-dom-without-qualified-visible-paint",
  );
  assert.equal(
    summarizePaint([], [], { provisionalAt: 2 }).provisionalMissingReason,
    "server-provisional-not-rendered-before-final",
  );
});
test("network clock uncertainty yields an interval instead of assuming equal clocks", () => {
  const offset = clockOffsetInterval({
    clientSendEpoch: 1000,
    clientReceiveEpoch: 1020,
    serverReceivedAt: 1110,
    serverSentAt: 1112,
  });
  assert.deepEqual(
    [offset.lower, offset.upper, offset.roundTripMs, offset.valid],
    [92, 110, 20, true],
  );
});
test("same-high normalization aliases proven generated refs and still catches every physical value/geometry change", () => {
  const a = fixture(),
    b = fixture();
  b.session.assertions[0].value.pieces[0].quantity = 2;
  assert.notDeepEqual(
    normalizedRecords(a).records,
    normalizedRecords(b).records,
  );
  b.session.assertions[0].value.pieces[0].quantity = 1;
  b.session.assertions[0].value.pieces[0].spatial.board.ref = "task:board-2";
  assert.notDeepEqual(
    normalizedRecords(a).records,
    normalizedRecords(b).records,
  );
  const source = new Function(
    "return (" + installTimingObserver.toString() + ")",
  )();
  assert.equal(source.name, "installTimingObserver");
  assert.match(source.toString(), /requestAnimationFrame/);
  assert.match(source.toString(), /save-click/);
});

test("physical strings equal to generated IDs remain literal in every supported record context", () => {
  const cases: ((piece: any, value: string) => void)[] = [
    (piece, value) => {
      piece.readout.values.printedName = value;
    },
    (piece, value) => {
      piece.readout.values.taskId = value;
    },
    (piece, value) => {
      piece.label = value;
    },
    (piece, value) => {
      piece.anchor = value;
    },
    (piece, value) => {
      piece.variant = value;
    },
    (piece, value) => {
      piece.readout.unknownReasons = { printedName: value };
    },
    (piece, value) => {
      piece.spatial.board.visibleIdentifier = value;
    },
    (piece, value) => {
      piece.spatial.board.unknownReasons = [value];
    },
    (piece, value) => {
      piece.spatial.placement = {
        boardInstanceRef: "task:board-1",
        unknowns: [{ field: "anchorAddress", reason: value }],
      };
    },
  ];
  for (const setLiteral of cases) {
    const a = fixture(),
      b = fixture();
    const beforeA = JSON.stringify(a),
      beforeB = JSON.stringify(b);
    a.session.assertions[0].value.pieces[0].id = "generated-A";
    b.session.assertions[0].value.pieces[0].id = "generated-B";
    a.session.assertions[0].observationReceipts[0].componentRefs["item-1"] =
      "generated-A";
    b.session.assertions[0].observationReceipts[0].componentRefs["item-1"] =
      "generated-B";
    setLiteral(a.session.assertions[0].value.pieces[0], "generated-A");
    setLiteral(b.session.assertions[0].value.pieces[0], "generated-B");
    const bytesA = JSON.stringify(a),
      bytesB = JSON.stringify(b);
    assert.notDeepEqual(
      normalizedRecords(a).records,
      normalizedRecords(b).records,
    );
    assert.equal(JSON.stringify(a), bytesA);
    assert.equal(JSON.stringify(b), bytesB);
    assert.notEqual(bytesA, beforeA);
    assert.notEqual(bytesB, beforeB);
  }
});

test("projection aliases only effective-value source.slotId, never value, rawValue or reason", () => {
  const make = (id: string, literal: string) => ({
    slots: [
      {
        slot: { id },
        instance: { instanceId: "board", typeId: "type" },
        localSlotId: "local",
        state: "occupied",
        basis: "observation",
        reason: literal,
        members: [
          {
            observationRef: "item-1",
            componentId: "tile",
            effectiveValues: {
              printedName: {
                value: literal,
                rawValue: literal,
                status: "known",
                basis: "observation",
                reason: literal,
                source: { slotId: id, propertyId: "printedName" },
              },
            },
          },
        ],
      },
    ],
  });
  const a = make("generated-A", "same physical string"),
    b = make("generated-B", "same physical string");
  assert.deepEqual(projectionFacts(a), projectionFacts(b));
  for (const field of ["value", "rawValue", "reason"] as const) {
    const x = make("generated-A", "same physical string"),
      y = make("generated-B", "same physical string");
    x.slots[0].members[0].effectiveValues.printedName[field] = "generated-A";
    y.slots[0].members[0].effectiveValues.printedName[field] = "generated-B";
    const rawX = JSON.stringify(x),
      rawY = JSON.stringify(y);
    assert.notDeepEqual(projectionFacts(x), projectionFacts(y));
    assert.equal(JSON.stringify(x), rawX);
    assert.equal(JSON.stringify(y), rawY);
  }
  const x = make("generated-A", "same"),
    y = make("generated-B", "same");
  x.slots[0].reason = "generated-A";
  y.slots[0].reason = "generated-B";
  assert.notDeepEqual(projectionFacts(x), projectionFacts(y));
});

test("source-qualified objects with only unknown properties cannot earn first/final paint timing", () => {
  const view = fixture();
  view.session.assertions[0].observationReceipts[0].result.observations[0].properties.number =
    { state: "unknown", value: null, reason: "unreadable" } as any;
  const job = {
    id: "job",
    sessionId: "session",
    evidenceIds: ["photo"],
    saveIntentId: "intent",
  };
  const members = qualifiedMembers(view, job, "pixels");
  assert.equal(members.length, 1);
  assert.equal(members[0].hasObservedLiteral, false);
  const events = [
    {
      type: "paint-opportunity",
      phase: "final",
      perf: 2,
      pieces: [
        {
          assertionId: "assertion",
          pieceId: "piece",
          text: "7",
          fullyVisible: true,
          occluded: false,
        },
      ],
    },
  ];
  assert.equal(summarizePaint(events, members, {}).first, null);
  assert.equal(summarizePaint(events, members, {}).final, null);
  assert.equal(
    summarizePaint(
      events,
      [{ ...members[0], hasObservedLiteral: undefined }],
      {},
    ).first,
    null,
  );
  const known = fixture();
  const knownMembers = qualifiedMembers(known, job, "pixels");
  assert.equal(knownMembers[0].hasObservedLiteral, true);
  assert.equal(summarizePaint(events, knownMembers, {}).final.perf, 2);
});
