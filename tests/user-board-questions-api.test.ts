import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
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
import { questionsForSession } from "../shared/userBoardQuestions";
import { sceneDigest } from "../shared/restorationIdentity";
const image =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=";
class Reader {
  calls = 0;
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
    throw Error("not a Catan fixture");
  }
  async read(
    request: any,
    definition: any,
    _bytes: any,
    _mime: any,
    transforms: any[] = [],
  ) {
    this.calls++;
    const kind = compactTerraKinds(
      request,
      definition,
      LEAN_TERRA_PROFILE,
    ).find((k) => k.id === "dice")!;
    const items = [100, 300, 500].map((x) => ({
      k: kind.k,
      b: [355, x - 20, 395, x + 20],
      f: "f",
      q: 1,
      u: "s",
      a: [],
      x: kind.properties.map((p) => p.p),
    }));
    const native = {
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
                spatial: {
                  version: "spatial-observation-v1",
                  boardInstances: [],
                  placements: [],
                  relations: [],
                  cellStates: [],
                },
              }),
            },
          ],
        },
      ],
    };
    return {
      ...decodeTerraGameObservation(
        native,
        request,
        definition,
        transforms,
        LEAN_TERRA_PROFILE,
      ),
      timings: { readerMs: 1 },
    };
  }
}

test("normal default staged save creates one final board question; scene-only answer survives disk refresh/commit/resume with original refs and native untouched", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "kb-photo-board-command-")),
    store = new Store(root),
    high = new Reader(),
    low = new Reader(TERRA_QUICK_IDENTITY),
    server = (
      await createApp({ store, terraHighReader: high, terraQuickReader: low })
    ).listen(0, "127.0.0.1");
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
    const pack = catalogPacks.find((pack) => pack.id === "sagrada")!,
      definition = photoDefinition(pack),
      target = publicSceneTarget(pack)!;
    assert.equal(target.mode, "public-scene");
    if (target.mode !== "public-scene") throw Error("public scene required");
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
    const selection = {
      kind: high.identity.kind,
      definitionSHA: definition.definitionSHA,
      areaId: target.areaIds[0],
      readingTarget: target,
    };
    const save = await call(route + "/commit", {
      allowIncomplete: true,
      reading: {
        reader: selection,
        evidenceIds: [photo.createdEvidenceId],
        stages: "terra-low-high-v1",
      },
    });
    assert.equal(save.status, 200);
    const job = await call(route + "/analysis-jobs", {
      requestId: "board-question",
      saveIntentId: save.saveIntentId,
      evidenceIds: [photo.createdEvidenceId],
      scope: "public",
      expectedCaptureEpoch: photo.session.captureEpoch,
      reader: selection,
    });
    assert.equal(job.status, 202);
    let state: any;
    for (let i = 0; i < 500; i++) {
      state = (await call(route + "/analysis-jobs")).jobs.find(
        (j: any) => j.id === job.job.id,
      );
      if (!["queued", "running"].includes(state.state)) break;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    assert.equal(state.state, "completed", JSON.stringify(state));
    assert.equal(high.calls, 1);
    assert.equal(low.calls, 1);
    let view = await call(route),
      question = questionsForSession(view.session, "public")[0];
    assert(question, "completed source has one eligible question");
    assert.equal(questionsForSession(view.session, "public").length, 1);
    assert.equal(question.reason, "missing-board");
    const originals = sceneDigest(view.session.assertions),
      originalSnapshot = sceneDigest(view.session.snapshots),
      pieceIds = question.objects.map((o) => o.pieceId),
      corners = [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ];
    const command = (id: string, answer: any) => ({
      kind: "answer-photo-board",
      commandId: id,
      scopeKey: "public",
      expectedSceneRevision:
        view.session.restoration.partitions.public.semanticRevision,
      questionKey: question.key,
      answer,
    });
    const register = {
      sceneCommands: [
        command("register-source-board", { action: "register", corners }),
      ],
    };
    let result = await call(route, register, "PATCH");
    assert.equal(result.status, 200, JSON.stringify(result));
    view = result;
    let decision =
      view.session.restoration.partitions.public.photoBoardDecisions[0];
    assert.equal(decision.cells.length, 3);
    assert.deepEqual(decision.cells.map((cell: any) => cell.reason), Array(3).fill("user-geometry-inset"));
    assert.deepEqual(
      decision.cells.map((c: any) => c.pieceId),
      pieceIds,
    );
    assert.equal(sceneDigest(view.session.assertions), originals);
    assert.equal(sceneDigest(view.session.snapshots), originalSnapshot);
    const retry = await call(route, register, "PATCH");
    assert.equal(retry.status, 200);
    assert.equal(
      retry.session.restoration.partitions.public.semanticRevision,
      view.session.restoration.partitions.public.semanticRevision,
    );
    const bad = await call(
      route,
      {
        sceneCommands: [
          command("forged-cells", {
            action: "register",
            corners,
            cells: decision.cells,
          }),
        ],
      },
      "PATCH",
    );
    assert.equal(bad.status, 409);
    await call(route + "/commit", { allowIncomplete: true });
    const disk = await new Store(root).getSession(created.session.id);
    assert.equal(
      (disk!.restoration as any).partitions.public.photoBoardDecisions[0].cells
        .length,
      3,
    );
    assert.equal(sceneDigest(disk!.assertions), originals);
    assert.deepEqual((disk!.restoration as any).partitions.public.photoBoardDecisions[0].cells.map((cell: any) => cell.reason), Array(3).fill("user-geometry-inset"));
    view = await call(route + "/resume", { scope: "public" });
    assert.equal(view.status, 200, JSON.stringify(view));
    decision =
      view.session.restoration.partitions.public.photoBoardDecisions[0];
    assert.equal(decision.cells.length, 3);
    assert.deepEqual(decision.cells.map((cell: any) => cell.reason), Array(3).fill("user-geometry-inset"));
    assert.deepEqual(
      decision.cells.map((c: any) => c.pieceId),
      pieceIds,
    );
    assert.equal(sceneDigest(view.session.assertions), originals);
    assert.equal(
      questionsForSession(view.session, "public")[0].key,
      question.key,
    );
    const corrected = await call(
      route,
      {
        sceneCommands: [
          command("correct-corners", {
            action: "register",
            corners: [
              { x: 0.01, y: 0.01 },
              { x: 0.99, y: 0.01 },
              { x: 0.99, y: 0.99 },
              { x: 0.01, y: 0.99 },
            ],
          }),
        ],
      },
      "PATCH",
    );
    assert.equal(corrected.status, 200);
    view = corrected;
    assert.equal(
      view.session.restoration.partitions.public.photoBoardDecisions[0].cells
        .length,
      3,
    );
    const skipped = await call(
      route,
      { sceneCommands: [command("skip-board", { action: "skip" })] },
      "PATCH",
    );
    assert.equal(skipped.status, 200);
    view = skipped;
    assert.equal(
      view.session.restoration.partitions.public.photoBoardDecisions[0].status,
      "skipped",
    );
    const cleared = await call(
      route,
      { sceneCommands: [command("clear-board", { action: "clear" })] },
      "PATCH",
    );
    assert.equal(cleared.status, 200);
    view = cleared;
    assert.equal(
      view.session.restoration.partitions.public.photoBoardDecisions,
      undefined,
    );
    assert.equal(
      questionsForSession(view.session, "public")[0].key,
      question.key,
    );
    assert.equal(sceneDigest(view.session.assertions), originals);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await rm(root, { recursive: true, force: true });
  }
});
