import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import declarations from "../gamepacks/policies/photo-board-corners.json";
import spatialIndexJson from "../game-photo-definitions/spatial/index.json";
import { templatesForRequest } from "../shared/userBoardTemplates";
import { makeBoardDecision } from "../shared/userBoardProjection";
import { spatialFixture } from "./fixtures/spatial/builders";
import type { BoardQuestion } from "../shared/userBoardTypes";
import type { SpatialDefinition } from "../shared/spatialDefinition";

const spatialIndex = spatialIndexJson as unknown as { definitions: SpatialDefinition[] };

type ExpectedDeclaration = readonly [
  string,
  string,
  number,
  number,
  string[],
  string[],
  number,
];
const expected: ExpectedDeclaration[] = [
  ["king-of-tokyo", "power-card-row", 1, 3, ["power-market"], ["cards"], 1],
  [
    "azul",
    "player-floor",
    1,
    7,
    [1, 2, 3, 4].map((n) => "floor-p" + n),
    ["tiles", "first"],
    1,
  ],
  ...[1, 2, 3, 4, 5].map<ExpectedDeclaration>((n) => [
    "azul",
    "pattern-row-" + n,
    1,
    n,
    [1, 2, 3, 4].map((p) => "pattern-p" + p + "-row" + n),
    ["tiles"],
    1,
  ]),
  ["space-base", "shipyard-offers", 3, 6, ["shipyard"], ["ships"], 1],
  ["istanbul", "city-places", 4, 4, ["city"], ["places"], 1],
  ["codenames", "public-word-grid", 5, 5, ["words"], ["words", "covers"], 2],
];
const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
const newDeclarations = declarations.slice(5);

test("frozen first ten physical regions retain the original five and only group printed player aliases", () => {
  assert.equal(declarations.length, 15);
  assert.equal(newDeclarations.length, 10);
  assert.equal(
    digest(declarations.slice(0, 5)),
    // 17회차: 아그리콜라 board.json 변경으로 farmyard frameSHA만 2a923586… → abc39934…로 갱신(그 외 동일).
    "7737cf10ce41f2353d55ee63fa946ffa7dadc46167478d357804927719e15423",
  );
  assert.deepEqual(
    newDeclarations.map((d) => d.id),
    expected.map((row) => row[1]),
  );
  for (const [
    index,
    [gameId, id, rows, columns, areaIds, componentIds, capacity],
  ] of expected.entries()) {
    const d = newDeclarations[index];
    assert.equal(d.id, id);
    assert.equal(d.rows, rows);
    assert.equal(d.columns, columns);
    assert.deepEqual(d.areaIds, areaIds);
    assert.deepEqual(d.componentIds, componentIds);
    assert.equal(d.capacity, capacity);
    assert.equal(
      d.source.asset,
      "public/game-art/real-boards/" + gameId + "/board.json",
    );
    assert.equal(
      createHash("sha256").update(readFileSync(d.source.asset)).digest("hex"),
      d.frameSHA,
    );
    assert.match(d.source.url, /^https:\/\//);
    assert.match((d.source as any).sha256, /^[a-f0-9]{64}$/);
    assert(d.source.pages.length > 10);
    assert(d.reference.length > 20);
    assert.deepEqual(d.cornerOrder, [
      "top-left",
      "top-right",
      "bottom-right",
      "bottom-left",
    ]);
  }
});

test("every declaration resolves only existing rectangular addresses, components and exact per-cell capacities", () => {
  for (const d of newDeclarations) {
    const definition = spatialIndex.definitions.find((definition) =>
      definition.frames.some((frame) => frame.sourceSHA === d.frameSHA),
    )!;
    assert(definition, d.id);
    const frame = definition.frames.find(
      (frame) => frame.sourceSHA === d.frameSHA && frame.id === d.frameId,
    )!;
    assert(frame, d.id);
    const asset = JSON.parse(readFileSync(d.source.asset, "utf8"));
    for (const id of d.areaIds) {
      const area = frame.areas.find((area) => area.id === id)!;
      assert(area, id);
      assert.equal(area.mode, "slot");
      assert.equal(area.addressing.kind, "row-column");
      assert.equal(area.addresses.length, d.rows * d.columns);
      assert(
        d.componentIds.every((id) => area.acceptedComponents.includes(id)),
      );
      for (let row = 1; row <= d.rows; row++)
        for (let column = 1; column <= d.columns; column++) {
          const address = String(area.addressing.address)
            .replace("{row}", String(row))
            .replace("{column}", String(column));
          const resolved = area.addresses.find(
            (slot) => slot.address === address,
          )!;
          assert(resolved, d.id + ":" + address);
          const sourceArea = asset.areas.find((a: any) => a.id === id);
          const sourceSlot = sourceArea.slots.find(
            (slot: any) => slot.id === resolved.slotId,
          );
          assert.equal(sourceSlot.capacity, d.capacity);
        }
    }
  }
});

test("new physical rectangles reach the existing request-local selector and keep request bytes unchanged", () => {
  for (const [gameId, id] of expected) {
    const d = newDeclarations.find((d) => d.id === id)!;
    const definition = spatialIndex.definitions.find(
      (definition) => definition.gameId === gameId,
    )!;
    const frame = definition.frames.find((frame) =>
      frame.areas.some((area) => area.id === d.areaIds[0]),
    )!;
    assert(frame, id);
    const area = frame.areas.find((area) => area.id === d.areaIds[0])!;
    assert(area, id);
    const fixture = spatialFixture(gameId, area.captureAreaIds[0]),
      before = JSON.stringify(fixture.request);
    const template = templatesForRequest(fixture.request).find(
      (row) => row.template.id === id,
    )!;
    assert(template, id);
    assert.equal(template.cells.length, d.rows * d.columns);
    assert.equal(JSON.stringify(fixture.request), before);
    assert(template.cells.every((cell) => cell.capacity === d.capacity));
    if (d.areaIds.length > 1)
      assert(
        template.cells.every((cell) => cell.slotId === null),
        "unidentified player boards never acquire a guessed player slot",
      );
    const question: BoardQuestion = {
      key: id,
      reason: "missing-board",
      evidenceId: "synthetic",
      photoSHA: "a".repeat(64),
      taskId: "synthetic",
      frameSHA: d.frameSHA,
      template: template.template,
      cells: template.cells,
      objects: template.cells.map((cell) => ({
        ref: "cell-" + cell.address,
        pieceId: "piece-" + cell.address,
        label: cell.address,
        componentId: d.componentIds[0],
        quantity: 1,
        eligible: true,
        center: {
          x: (cell.column - 0.5) / d.columns,
          y: (cell.row - 0.5) / d.rows,
        },
      })),
    };
    const answer = makeBoardDecision(question, {
      action: "register",
      corners: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ],
    })!;
    assert.equal(answer.status, "registered");
    if (answer.status === "registered") {
      // Uncorroborated centers retain the frozen3%/10% stability test.
      // The seven-cell floor therefore still holds its three central cells.
      const heldAddresses = id === "player-floor" ? ["r1c3", "r1c4", "r1c5"] : [];
      const accepted = template.cells.filter(
        (cell) => !heldAddresses.includes(cell.address),
      );
      assert.equal(answer.cells.length, accepted.length, id);
      assert.deepEqual(
        answer.cells.map((cell) => cell.address),
        accepted.map((cell) => cell.address),
        id,
      );
      assert.deepEqual(
        answer.cells.map((cell) => cell.pieceId),
        accepted.map((cell) => "piece-" + cell.address),
        id,
      );
      assert.deepEqual(
        answer.unresolvedRefs,
        heldAddresses.map((address) => "cell-" + address),
        id,
      );
      for (const cell of answer.cells) {
        const original = question.objects.find(
          (object) => object.ref === cell.ref,
        )!;
        assert.equal(
          original.label,
          cell.address,
          "no accepted center acquires a different address",
        );
        assert.equal(
          original.pieceId,
          cell.pieceId,
          "source identity survives projection",
        );
      }
    }
  }
});

test("Codenames preserves the declared word plus cover layers; excess objects do not elect a winner", () => {
  const d = newDeclarations.find((d) => d.id === "public-word-grid")!;
  const fixture = spatialFixture("codenames", "words"),
    template = templatesForRequest(fixture.request).find(
      (row) => row.template.id === d.id,
    )!;
  assert(template);
  const question: BoardQuestion = {
    key: d.id,
    reason: "missing-board",
    evidenceId: "synthetic",
    photoSHA: "a".repeat(64),
    taskId: "synthetic",
    frameSHA: d.frameSHA,
    template: template.template,
    cells: template.cells,
    objects: ["words", "covers"].map((componentId, index) => ({
      ref: "item-" + index,
      pieceId: "piece-" + index,
      label: componentId,
      componentId,
      quantity: 1,
      eligible: true,
      center: { x: 0.1, y: 0.1 },
    })),
  };
  const input = {
    action: "register" as const,
    corners: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ],
  };
  const two = makeBoardDecision(question, input)!;
  assert.equal(two.status, "registered");
  if (two.status === "registered") assert.equal(two.cells.length, 2);
  question.objects.push({
    ...question.objects[1],
    ref: "third",
    pieceId: "third",
  });
  const three = makeBoardDecision(question, input)!;
  assert.equal(three.status, "registered");
  if (three.status === "registered") {
    assert.equal(three.cells.length, 0);
    assert.deepEqual(three.unresolvedRefs, ["item-0", "item-1", "third"]);
  }
});
