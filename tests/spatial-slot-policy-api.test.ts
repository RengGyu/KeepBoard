import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createApp } from "../server/index";
import { Store } from "../server/store";
import { catalogPacks } from "../gamepacks/catalog";
import { photoDefinition } from "../server/photoDefinitions";
import { publicSceneTarget } from "../shared/restoration";
import {
  TERRA_HIGH_IDENTITY,
  TERRA_QUICK_IDENTITY,
  decodeTerraGameObservation,
} from "../server/ai/terraGameReader";
import {
  compactTerraKinds,
  LEAN_TERRA_PROFILE,
} from "../server/ai/terraCompact";
import { board, placement, spatial } from "./fixtures/spatial/builders";

const image =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=";
class Reader {
  calls = 0;
  native: any;
  constructor(readonly identity = TERRA_HIGH_IDENTITY) {}
  async status() {
    return {
      available: true,
      kind: this.identity.kind,
      cloudSupported: true as const,
      identity: this.identity,
    };
  }
  async readCatanScene(): Promise<any> {
    throw Error("Not a scene fixture");
  }
  async read(request: any, definition: any) {
    this.calls++;
    const frame = request.spatial.frames[0],
      areas = frame.areas
        .filter((area: any) => area.id.startsWith("sector-"))
        .slice(0, 5),
      credit = frame.areas.find((area: any) => area.id === "track-credits"),
      kinds = compactTerraKinds(request, definition, LEAN_TERRA_PROFILE);
    const literal = (id: string, area: string) => {
      const kind = kinds.find((kind) => kind.id === id)!;
      return {
        k: kind.k,
        b: [100, 100, 200, 200],
        f: "f",
        q: 1,
        u: "s",
        a: [],
        x: kind.properties.map((property) => property.p),
        ar: area,
      };
    };
    const items = areas.map(() => literal("ships", "sectors")),
      placements = areas.map((area: any, index: number) =>
        placement(area.id, area.addresses[0].address, {
          observationRef: "item-" + (index + 1),
          boardRotationDegrees: 0,
        }),
      );
    items.push(literal("markers", "tracks"));
    placements.push(
      placement(credit.id, credit.addresses[4].address, {
        observationRef: "item-6",
        coverageComplete: false,
      }),
    );
    for (const index of [0, 2, 3]) {
      items.push(literal("ships", "sectors"));
      placements.push(
        placement(areas[index].id, areas[index].addresses[0].address, {
          observationRef: "item-" + items.length,
          boardRotationDegrees: 180,
          coverageComplete: false,
        }),
      );
    }
    const b = {
      ...board(request),
      templateAreaIds: [...areas.map((area: any) => area.id), credit.id],
      orientationDegrees: 5,
    };
    this.native = {
      model: this.identity.model,
      status: "completed",
      output: [
        {
          type: "message",
          status: "completed",
          content: [
            {
              type: "output_text",
              text: JSON.stringify({
                v: 3,
                items,
                spatial: spatial([b], placements),
              }),
            },
          ],
        },
      ],
    };
    return {
      ...decodeTerraGameObservation(
        this.native,
        request,
        definition,
        [],
        LEAN_TERRA_PROFILE,
      ),
      timings: { readerMs: 1 },
    };
  }
}

test("normal staged save→manual edit→disk refresh→resume preserves six accepted cells and three source-qualified pending pieces", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "kb-slot-policy-")),
    store = new Store(directory),
    high = new Reader(),
    low = new Reader(TERRA_QUICK_IDENTITY),
    app = await createApp({
      store,
      terraHighReader: high,
      terraQuickReader: low,
    }),
    server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const base = "http://127.0.0.1:" + (server.address() as any).port + "/api";
  const call = async (
    route: string,
    body?: any,
    method = body ? "POST" : "GET",
  ) => {
    const response = await fetch(base + route, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, ...(await response.json()) };
  };
  try {
    const pack = catalogPacks.find((pack) => pack.id === "space-base")!,
      definition = photoDefinition(pack),
      target = publicSceneTarget(pack)!;
    assert.equal(target.mode, "public-scene");
    if (target.mode !== "public-scene")
      throw Error("public-scene target required");
    const created = await call("/sessions", {
        gamePackId: pack.id,
        recordingMode: "simple",
      }),
      route = "/sessions/" + created.session.id,
      photo = await call(route + "/evidence", {
        scope: "public",
        dataUrl: image,
      });
    assert.equal(photo.status, 200);
    const selection = {
      kind: high.identity.kind,
      definitionSHA: definition.definitionSHA,
      areaId: target.areaIds[0],
      readingTarget: target,
    };
    const saved = await call(route + "/commit", {
      allowIncomplete: true,
      reading: {
        reader: selection,
        evidenceIds: [photo.createdEvidenceId],
        stages: "terra-low-high-v1",
      },
    });
    assert.equal(saved.status, 200);
    const started = await call(route + "/analysis-jobs", {
      requestId: "slot-policy",
      saveIntentId: saved.saveIntentId,
      evidenceIds: [photo.createdEvidenceId],
      scope: "public",
      expectedCaptureEpoch: photo.session.captureEpoch,
      reader: selection,
    });
    assert.equal(started.status, 202);
    let job: any;
    for (let i = 0; i < 500; i++) {
      job = (await call(route + "/analysis-jobs")).jobs.find(
        (job: any) => job.id === started.job.id,
      );
      if (!["queued", "running"].includes(job.state)) break;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    assert.equal(job.state, "completed", JSON.stringify(job));
    assert.equal(high.calls, 1);
    assert.equal(low.calls, 1);
    let view = await call(route);
    const current = () =>
      view.session.assertions.find(
        (a: any) => a.status === "accepted" && a.value?.pieces?.length === 9,
      );
    let assertion = current();
    assert(assertion);
    const check = (record: any) => {
      assert.equal(record.pieces.length, 9);
      assert.equal(
        record.pieces.filter((p: any) => p.spatial?.resolved?.anchor).length,
        6,
      );
      assert.deepEqual(
        record.pieces
          .filter((p: any) => p.spatial?.slotValidation)
          .map((p: any) => p.spatial.observationRef),
        ["item-7", "item-8", "item-9"],
      );
    };
    check(assertion.value);
    const ids = assertion.value.pieces.map((p: any) => p.id),
      nativeJSON = JSON.stringify(high.native),
      receiptJSON = JSON.stringify(assertion.observationReceipts);
    assert.equal(
      JSON.stringify(
        assertion.observationReceipts[0].hostedWire.providerResponse,
      ),
      nativeJSON,
    );
    const edited = structuredClone(assertion.value);
    edited.pieces[0].label = "manual label";
    assert.equal(
      (
        await call(
          route,
          { answers: [{ field: assertion.field, value: edited }] },
          "PATCH",
        )
      ).status,
      200,
    );
    assert.equal(
      (await call(route + "/commit", { allowIncomplete: true })).status,
      200,
    );
    const disk = await new Store(directory).getSession(created.session.id),
      diskAssertion = disk!.assertions.find(
        (a: any) =>
          a.status === "accepted" &&
          (a.value as any)?.pieces?.some((p: any) => p.id === ids[0]),
      )!;
    check(diskAssertion.value);
    assert.equal((diskAssertion.value as any).pieces[0].label, "manual label");
    assert.equal(
      JSON.stringify(diskAssertion.observationReceipts),
      receiptJSON,
    );
    const snapshots = JSON.stringify(disk!.snapshots);
    assert.equal(
      (await call(route + "/resume", { scope: "public" })).status,
      200,
    );
    view = await call(route);
    assertion = current();
    check(assertion.value);
    assert.deepEqual(
      assertion.value.pieces.map((p: any) => p.id),
      ids,
    );
    assert.equal(assertion.value.pieces[0].label, "manual label");
    assert.equal(JSON.stringify(assertion.observationReceipts), receiptJSON);
    assert.equal(
      JSON.stringify(
        (await new Store(directory).getSession(created.session.id))!.snapshots,
      ),
      snapshots,
      "historic snapshot bytes are not rewritten by resume/projection",
    );
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await rm(directory, { recursive: true, force: true });
  }
});
