import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAngleDegrees, validAngleDegrees } from "../shared/angle";
import {
  validateSpatialResult,
  normalizeStoredSpatialAngles,
} from "../shared/spatialObservation";
import { validateGenericRecord } from "../shared/genericRecord";
import { spatialRotation } from "../shared/spatialPlacement";
import {
  validateRelativePlacements,
  validRelativePosition,
} from "../shared/observableAddress";
import {
  spatialFixture,
  board,
  placement,
  spatial,
  item,
  assemble,
} from "./fixtures/spatial/builders";

const valid = [
  [-0, 0],
  [-6, 354],
  [-5.5, 354.5],
  [-359, 1],
  [360, 0],
  [420, 60],
  [450, 90],
  [719, 359],
];
const invalid = [
  -360,
  720,
  -360.001,
  720.001,
  NaN,
  Infinity,
  -Infinity,
  undefined,
  null,
  "90",
  true,
  {},
];

test("one bounded finite rule preserves canonical floating values exactly and removes negative zero", () => {
  for (const [input, output] of valid) {
    assert.equal(validAngleDegrees(input), true);
    assert.equal(normalizeAngleDegrees(input), output);
  }
  for (const input of invalid) {
    assert.equal(validAngleDegrees(input), false);
    assert.equal(normalizeAngleDegrees(input), undefined);
  }
  for (const input of [
    0,
    Number.MIN_VALUE,
    0.1,
    3.3,
    60,
    359.999,
    359.99999999999994,
  ])
    assert(Object.is(normalizeAngleDegrees(input), input), String(input));
  assert(Object.is(normalizeAngleDegrees(-0), 0));
  assert(!Object.is(normalizeAngleDegrees(-0), -0));
  assert.equal(
    normalizeAngleDegrees(-Number.MIN_VALUE),
    0,
    "floating-point wrap cannot return360",
  );
});

test("board instances and piece angles normalize independently without changing source payloads or other guards", () => {
  const f = spatialFixture(),
    area = f.request.spatial!.frames[0].areas[0],
    address = area.addresses[0].address;
  for (const [input, expected] of valid) {
    const payload = spatial(
      [{ ...board(f.request), orientationDegrees: input }],
      [placement(area.id, address, { boardRotationDegrees: input })],
    );
    const before = structuredClone(payload),
      result = validateSpatialResult(payload, f.request, {
        observations: [{ ref: "item-1", componentId: "pieces" }],
      } as any);
    assert.equal(result.boardInstances[0].orientationDegrees, expected);
    assert.equal(result.placements[0].boardRotationDegrees, expected);
    assert.deepEqual(payload, before);
    assert.equal(result.deferred.length, 0);
  }
  for (const input of [-360, 720, NaN, Infinity, -Infinity]) {
    const result = validateSpatialResult(
      spatial(
        [{ ...board(f.request), orientationDegrees: input }],
        [placement(area.id, address)],
      ),
      f.request,
      { observations: [{ ref: "item-1", componentId: "pieces" }] } as any,
    );
    assert.equal(result.boardInstances.length, 0);
    assert(
      result.deferred.some((row) => row.reason === "invalid-board-instance"),
    );
    const piece = validateSpatialResult(
      spatial(
        [board(f.request)],
        [placement(area.id, address, { boardRotationDegrees: input })],
      ),
      f.request,
      { observations: [{ ref: "item-1", componentId: "pieces" }] } as any,
    );
    assert.equal(piece.placements.length, 0);
    assert(piece.deferred.some((row) => row.reason === "invalid-placement"));
  }
  const wrong = validateSpatialResult(
    spatial(
      [
        {
          ...board(f.request),
          orientationDegrees: -6,
          templateFrameId: "foreign",
        },
      ],
      [placement(area.id, address)],
    ),
    f.request,
    { observations: [{ ref: "item-1", componentId: "pieces" }] } as any,
  );
  assert.equal(wrong.boardInstances[0].bindingBasis, "unknown");
  assert.equal(wrong.placements[0].namespace, "photo-local");
  assert.equal(wrong.placements[0].anchorAddress, null);
});

test("hydrated spatial primary/alternatives/manual angles canonicalize on returned copies and keep manual null precedence", () => {
  const f = spatialFixture(),
    area = f.request.spatial!.frames[0].areas[0];
  const assembled = assemble(f, {
    items: [item()],
    spatial: spatial(
      [board(f.request)],
      [
        placement(area.id, area.addresses[0].address, {
          boardRotationDegrees: 60,
        }),
      ],
    ),
  });
  const source = assembled.assembled.assertions[0],
    record = structuredClone(source.value) as any,
    piece = record.pieces[0];
  piece.spatial.board.orientationDegrees = -6;
  piece.spatial.placement.boardRotationDegrees = 420;
  piece.spatial.manualRotationDegrees = -90;
  piece.spatialAlternatives = [structuredClone(piece.spatial)];
  piece.spatialAlternatives[0].manualRotationDegrees = -0;
  const before = structuredClone(record),
    normalized = validateGenericRecord(
      record,
      f.pack,
      source.field,
      source.evidenceIds,
    );
  assert.deepEqual(record, before);
  assert.equal(normalized.pieces[0].spatial!.board!.orientationDegrees, 354);
  assert.equal(
    normalized.pieces[0].spatial!.placement!.boardRotationDegrees,
    60,
  );
  assert.equal(normalized.pieces[0].spatial!.manualRotationDegrees, 270);
  assert(
    Object.is(
      normalized.pieces[0].spatialAlternatives![0].manualRotationDegrees,
      0,
    ),
  );
  assert.equal(
    spatialRotation(piece),
    270,
    "direct hydrated projection also wraps without rewriting source",
  );
  piece.spatial.manualRotationDegrees = null;
  assert.equal(spatialRotation(piece), null);
  assert.equal(
    normalizeStoredSpatialAngles(piece.spatial).manualRotationDegrees,
    null,
  );
  for (const input of [-360, 720, Infinity, NaN]) {
    const bad = structuredClone(record);
    bad.pieces[0].spatial.manualRotationDegrees = input;
    assert.throws(() =>
      validateGenericRecord(bad, f.pack, source.field, source.evidenceIds),
    );
  }
});

test("relative footprint rotation is compared after normalization; exact geometry and allowed-turn checks remain strict", () => {
  const make = (
    rotationDegrees: number,
    dx: number,
    dy: number,
    observed = false,
  ) => {
    const addressing: any = {
      kind: "relative-map",
      unit: "square-cell",
      ...(observed
        ? {
            observedFootprints: {
              dominoes: {
                connectivity: "orthogonal",
                maxCells: 2,
                rotations: [0, 90, 180, 270],
              },
            },
          }
        : {
            objectFootprints: {
              dominoes: {
                parts: [{ propertyIds: [] }, { propertyIds: [] }],
                orthogonal: true,
                rotationFromFirstToSecond: true,
              },
            },
          }),
    };
    const request: any = {
      stateTemplate: {
        template: {
          boardTypes: [
            {
              id: "map",
              addressing,
              slots: [{ allowedComponentIds: ["dominoes"] }],
            },
          ],
        },
      },
    };
    const result: any = {
        observations: [
          { ref: "item-1", componentId: "dominoes", imageIndex: 0 },
        ],
      },
      instances: any = [
        {
          instanceId: "A",
          typeId: "map",
          imageIndex: 0,
          sourceRegion: { x: 0, y: 0, width: 1, height: 1 },
        },
      ];
    const wire = [
        {
          instanceId: "A",
          observationRef: "item-1",
          anchorObservationRef: null,
          x: 0,
          y: 0,
          occupiedCells: [
            { x: 0, y: 0 },
            { x: dx, y: dy },
          ],
          rotationDegrees,
        },
      ],
      deferred: string[] = [];
    const before = structuredClone(wire),
      checked = validateRelativePlacements(
        wire,
        request,
        result,
        instances,
        (_id, reason) => deferred.push(reason),
      );
    assert.deepEqual(wire, before);
    return { checked, deferred };
  };
  for (const [rotation, dx, dy, expected] of [
    [360, 1, 0, 0],
    [450, 0, 1, 90],
    [-90, 0, -1, 270],
  ]) {
    const result = make(rotation, dx, dy);
    assert.equal(result.checked[0].rotationDegrees, expected);
    assert.deepEqual(result.deferred, []);
  }
  assert.equal(
    make(-90, 1, 0).checked.length,
    0,
    "different orientation still contradicts its ordered halves",
  );
  assert.equal(
    make(360, 1, 1).checked.length,
    0,
    "diagonal footprint remains invalid",
  );
  assert.equal(make(450, 0, 1, true).checked[0].rotationDegrees, 90);
  assert.equal(
    make(359.999, 1, 0, true).checked.length,
    0,
    "continuous angle does not become a declared quarter turn",
  );
  for (const rotationDegrees of [-360, 720, Infinity, NaN])
    assert.equal(
      validRelativePosition(
        {
          anchorObservationRef: null,
          x: 0,
          y: 0,
          occupiedCells: null,
          rotationDegrees,
        },
        "square-cell",
      ),
      false,
    );
});

test("registered relative decode, stored filling and manual-token projection share normalization without rewriting raw receipts", async () => {
  const { prepared, item, instance, decode } = await import(
    "./fixtures/registered-ui"
  );
  const { validateStoredStateTemplateFilling } = await import(
    "../shared/stateTemplate"
  );
  const { manualStateTemplateRelative, projectStateTemplate } = await import(
    "../shared/stateTemplateProjection"
  );
  const f = await prepared("kingdomino");
  const type = f.plan.request.stateTemplate!.template.boardTypes!.find(
    (type) => type.addressing?.kind === "relative-map",
  )!;
  const position = {
    anchorObservationRef: null,
    x: 0,
    y: 0,
    occupiedCells: [
      { x: 0, y: 0 },
      { x: 0, y: -1 },
    ],
    rotationDegrees: -90,
  };
  const result = decode(
    f,
    [item(f, "dominoes", {}, "kingdom")],
    [instance(type.id, "A")],
    [],
    [{ instanceId: "A", observationRef: "item-1", ...position }],
  );
  assert.equal(
    result.decoded.raw.stateTemplate!.relativePlacements![0].rotationDegrees,
    270,
  );
  const rawBefore = JSON.stringify(
    result.assertions.map((assertion) => assertion.observationReceipts),
  );
  const historical = structuredClone(result.decoded.raw.stateTemplate!);
  historical.relativePlacements![0].rotationDegrees = -90;
  const historicalBefore = structuredClone(historical);
  const checked = validateStoredStateTemplateFilling(
    historical,
    f.plan.request,
    result.decoded.raw,
  );
  assert.equal(checked.relativePlacements![0].rotationDegrees, 270);
  assert.deepEqual(historical, historicalBefore);
  const projection = result.projection(),
    relative = projection.relativePlacements![0];
  assert(relative);
  const token = manualStateTemplateRelative(
    projection.template!,
    type.slots[0].id,
    relative.instance.ref,
    position,
  );
  assert.equal(token.version, "state-template-manual-v3");
  assert.equal((token as any).position.rotationDegrees, 270);
  assert.equal(position.rotationDegrees, -90);
  const assertion = result.assertions.find(
      (assertion) => assertion.id === relative.member.assertionId,
    )!,
    record = assertion.value as any;
  record.pieces[0].stateTemplatePlacement = {
    ...token,
    position: { ...position },
  };
  const normalized = validateGenericRecord(
    record,
    f.pack,
    assertion.field,
    assertion.evidenceIds,
  );
  assert.equal(
    (normalized.pieces[0].stateTemplatePlacement as any).position
      .rotationDegrees,
    270,
  );
  assert.equal(
    record.pieces[0].stateTemplatePlacement.position.rotationDegrees,
    -90,
  );
  const shown = projectStateTemplate({
    pack: f.pack,
    assertions: result.assertions,
    evidence: [f.evidence],
  });
  assert.equal(shown.relativePlacements![0].rotationDegrees, 270);
  assert.equal(shown.relativePlacements![0].basis, "manual");
  assert.equal(
    JSON.stringify(
      result.assertions.map((assertion) => assertion.observationReceipts),
    ),
    rawBefore,
  );
});
