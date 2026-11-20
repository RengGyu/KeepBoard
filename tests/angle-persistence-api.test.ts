import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createApp } from "../server/index";
import { Store } from "../server/store";
import { catalogPacks } from "../gamepacks/catalog";
import { photoDefinition } from "../server/photoDefinitions";
import {
  TERRA_HIGH_IDENTITY,
  decodeTerraGameObservation,
} from "../server/ai/terraGameReader";
import {
  compactTerraKinds,
  LEAN_TERRA_PROFILE,
} from "../server/ai/terraCompact";
import { board, placement, spatial } from "./fixtures/spatial/builders";
import type { HostedObservationReader } from "../server/ai/hostedReader";
import type {
  ObservationRequest,
  PhotoDefinition,
} from "../shared/lightweightRecognition";

const image =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=";
class Reader implements HostedObservationReader {
  identity = TERRA_HIGH_IDENTITY;
  calls = 0;
  native: any;
  async status() {
    return {
      available: true,
      kind: this.identity.kind,
      cloudSupported: true as const,
      identity: this.identity,
    };
  }
  async readCatanScene(): Promise<any> {
    throw Error("Not a native-scene test");
  }
  async read(request: ObservationRequest, definition: PhotoDefinition) {
    this.calls++;
    const area = request.spatial!.frames[0].areas[0],
      kind = compactTerraKinds(request, definition, LEAN_TERRA_PROFILE).find(
        (kind) => area.acceptedComponents.includes(kind.id),
      )!;
    const payload = {
      v: 3,
      items: [
        {
          k: kind.k,
          b: [100, 100, 300, 300],
          f: "f",
          q: 1,
          u: "s",
          a: [],
          x: kind.properties.map((property) => property.p),
        },
      ],
      spatial: spatial(
        [{ ...board(request), orientationDegrees: -6 }],
        [
          placement(area.id, area.addresses[0].address, {
            boardRotationDegrees: 420,
          }),
        ],
      ),
    };
    this.native = {
      model: this.identity.model,
      status: "completed",
      output: [
        {
          type: "message",
          status: "completed",
          content: [{ type: "output_text", text: JSON.stringify(payload) }],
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

test("actual job→manual save→disk refresh→resume keeps normalized instance/piece angles and immutable negative native response", async () => {
  const previous = process.env.KEEPBOARD_SPATIAL_READING;
  process.env.KEEPBOARD_SPATIAL_READING = "1";
  const directory = await mkdtemp(path.join(os.tmpdir(), "kb-angle-http-")),
    store = new Store(directory),
    reader = new Reader();
  const app = await createApp({ store, terraHighReader: reader }),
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
    const pack = catalogPacks.find((pack) => pack.id === "blokus")!,
      definition = photoDefinition(pack);
    const created = await call("/sessions", {
        gamePackId: pack.id,
        recordingMode: "simple",
      }),
      route = "/sessions/" + created.session.id;
    const photo = await call(route + "/evidence", {
      scope: "public",
      dataUrl: image,
    });
    assert.equal(photo.status, 200);
    const started = await call(route + "/analysis-jobs", {
      requestId: "angles",
      evidenceIds: [photo.createdEvidenceId],
      scope: "public",
      expectedCaptureEpoch: photo.session.captureEpoch,
      reader: {
        kind: reader.identity.kind,
        definitionSHA: definition.definitionSHA,
        areaId: "board",
      },
    });
    assert.equal(started.status, 202);
    let job: any;
    for (let attempt = 0; attempt < 300; attempt++) {
      job = (await call(route + "/analysis-jobs")).jobs.find(
        (job: any) => job.id === started.job.id,
      );
      if (!["queued", "running"].includes(job.state)) break;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    assert.equal(job.state, "completed", JSON.stringify(job));
    let view = await call(route);
    const assertion = view.session.assertions.find(
      (assertion: any) =>
        assertion.status === "accepted" && assertion.analysisJobId === job.id,
    );
    assert(assertion);
    const originalId = assertion.value.pieces[0].id,
      rawBefore = JSON.stringify(assertion.observationReceipts);
    assert.equal(
      assertion.value.pieces[0].spatial.board.orientationDegrees,
      354,
    );
    assert.equal(
      assertion.value.pieces[0].spatial.placement.boardRotationDegrees,
      60,
    );
    assert.deepEqual(
      assertion.observationReceipts[0].hostedWire.providerResponse,
      reader.native,
    );
    const edited = structuredClone(assertion.value);
    edited.pieces[0].spatial.manualRotationDegrees = -90;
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
    for (const rotation of [-360, 720, 721, -361]) {
      const invalid = structuredClone(edited);
      invalid.pieces[0].spatial.manualRotationDegrees = rotation;
      assert.equal(
        (
          await call(
            route,
            { answers: [{ field: assertion.field, value: invalid }] },
            "PATCH",
          )
        ).status,
        400,
      );
    }
    assert.equal(
      (await call(route + "/commit", { allowIncomplete: true })).status,
      200,
    );
    const disk = await new Store(directory).getSession(created.session.id);
    const fromDisk = disk!.assertions.find(
      (assertion) =>
        assertion.status === "accepted" &&
        (assertion.value as any)?.pieces?.some(
          (piece: any) => piece.id === originalId,
        ),
    )!;
    assert.equal(
      (fromDisk.value as any).pieces[0].spatial.manualRotationDegrees,
      270,
    );
    assert.equal(JSON.stringify(fromDisk.observationReceipts), rawBefore);
    assert.equal(
      (await call(route + "/resume", { scope: "public" })).status,
      200,
    );
    view = await call(route);
    const reopened = view.session.assertions.find(
      (assertion: any) =>
        assertion.status === "accepted" &&
        assertion.value?.pieces?.some((piece: any) => piece.id === originalId),
    );
    assert.equal(reopened.value.pieces[0].spatial.manualRotationDegrees, 270);
    assert.equal(
      reopened.value.pieces[0].spatial.board.orientationDegrees,
      354,
    );
    assert.equal(
      reopened.value.pieces[0].spatial.placement.boardRotationDegrees,
      60,
    );
    assert.equal(JSON.stringify(reopened.observationReceipts), rawBefore);
    assert.deepEqual(
      reopened.observationReceipts[0].hostedWire.providerResponse,
      reader.native,
    );
    assert.equal(reader.calls, 1);
  } finally {
    if (previous === undefined) delete process.env.KEEPBOARD_SPATIAL_READING;
    else process.env.KEEPBOARD_SPATIAL_READING = previous;
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await rm(directory, { recursive: true, force: true });
  }
});
