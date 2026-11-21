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
import { questionsForSession } from "../shared/userBoardQuestions";
import {
  sceneScopeKeys,
  restorationScenesForView,
} from "../shared/sceneProjection";
import { snapshotRestoration } from "../shared/restorationSnapshot";
import {
  TERRA_HIGH_IDENTITY,
  TERRA_QUICK_IDENTITY,
  decodeTerraGameObservation,
} from "../server/ai/terraGameReader";
import { LEAN_TERRA_PROFILE } from "../server/ai/terraCompact";
const image =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=";
class BoardOnlyReader {
  calls = 0;
  release: Promise<void> = Promise.resolve();
  started: () => void = () => {};
  native: any;
  constructor(
    readonly identity = TERRA_HIGH_IDENTITY,
    readonly validBoard = true,
  ) {}
  async status() {
    return {
      available: true,
      kind: this.identity.kind,
      cloudSupported: true as const,
      identity: this.identity,
    };
  }
  async readCatanScene(): Promise<any> {
    throw Error("No Catan/provider path");
  }
  async read(
    request: any,
    definition: any,
    _bytes: any,
    _mime: any,
    transforms: any[] = [],
  ) {
    this.calls++;
    this.started();
    await this.release;
    const frame = request.spatial.frames[0],
      area = frame.areas.find((a: any) => a.id.startsWith("window"));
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
                items: [],
                spatial: {
                  version: "spatial-observation-v1",
                  boardInstances: this.validBoard
                    ? [
                        {
                          ref: "empty-window",
                          imageIndex: 0,
                          panelRef: null,
                          sourceRegion: {
                            x: 0.1,
                            y: 0.1,
                            width: 0.8,
                            height: 0.8,
                          },
                          templateFrameId: frame.id,
                          templateAreaIds: [area.id],
                          registrationRef: null,
                          bindingBasis: "visible-landmarks",
                          orientationDegrees: null,
                          visibleIdentifier: "synthetic visible empty window",
                          unknownReasons: [],
                        },
                      ]
                    : [],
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
        this.native,
        request,
        definition,
        transforms,
        LEAN_TERRA_PROFILE,
      ),
      timings: { readerMs: 1 },
    };
  }
}
async function fixture(validBoard = true) {
  const root = await mkdtemp(path.join(os.tmpdir(), "kb-board-only-")),
    store = new Store(root),
    high = new BoardOnlyReader(TERRA_HIGH_IDENTITY, validBoard),
    low = new BoardOnlyReader(TERRA_QUICK_IDENTITY, validBoard),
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
  const pack = catalogPacks.find((p) => p.id === "sagrada")!,
    definition = photoDefinition(pack),
    target = publicSceneTarget(pack)!;
  assert.equal(target.mode, "public-scene");
  if (target.mode !== "public-scene") throw Error("public scene required");
  const created = await call("/sessions", {
      gamePackId: pack.id,
      recordingMode: "simple",
    }),
    route = "/sessions/" + created.session.id,
    photo = await call(route + "/evidence", {
      scope: "public",
      dataUrl: image,
    });
  const selection = {
    kind: high.identity.kind,
    definitionSHA: definition.definitionSHA,
    areaId: target.areaIds[0],
    readingTarget: target,
  };
  const start = async () => {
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
      requestId: "board-only",
      saveIntentId: saved.saveIntentId,
      evidenceIds: [photo.createdEvidenceId],
      scope: "public",
      expectedCaptureEpoch: photo.session.captureEpoch,
      reader: selection,
    });
    assert.equal(started.status, 202);
    return started.job;
  };
  const wait = async (id: string, phase?: string) => {
    for (let i = 0; i < 600; i++) {
      const job = (await call(route + "/analysis-jobs")).jobs.find(
        (j: any) => j.id === id,
      );
      if (
        phase
          ? job.photoStage === phase
          : !["queued", "running"].includes(job.state)
      )
        return job;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw Error("mock stage timeout");
  };
  return {
    root,
    store,
    high,
    low,
    route,
    call,
    pack,
    start,
    wait,
    close: async () => {
      for (let i = 0; i < 400; i++) {
        const jobs = (await call(route + "/analysis-jobs")).jobs;
        if (jobs.every((j: any) => !["queued", "running"].includes(j.state)))
          break;
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(root, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 50,
      });
    },
  };
}

test("zero-literal board-only final result reuses its existing receipt through actual staged save, answer, disk refresh and resume", async () => {
  const f = await fixture();
  let release = () => {};
  f.high.release = new Promise<void>((resolve) => (release = resolve));
  try {
    const job = await f.start();
    await f.wait(job.id, "provisional");
    let view = await f.call(f.route);
    assert(
      view.session.assertions.every(
        (a: any) => !(a.value as any)?.pieces?.length,
      ),
    );
    assert.equal(questionsForSession(view.session, "public").length, 0);
    assert.equal(
      view.session.restoration?.partitions.public?.photoBoardSources,
      undefined,
    );
    release();
    assert.equal((await f.wait(job.id)).state, "completed");
    view = await f.call(f.route);
    assert(
      view.session.assertions.every(
        (a: any) => !(a.value as any)?.pieces?.length,
      ),
    );
    assert.equal(f.high.calls, 1);
    assert.equal(f.low.calls, 1);
    const question = questionsForSession(view.session, "public")[0];
    assert(question);
    assert.equal(question.reason, "missing-direction");
    assert.deepEqual(question.objects, []);
    const partition = restorationScenesForView(view.session, view.pack).find(
      (p) => p.scopeKey === "public",
    )!;
    assert(partition);
    assert.deepEqual(sceneScopeKeys(view.session, view.pack), ["public"]);
    const originalAssertions = JSON.stringify(view.session.assertions);
    assert(
      view.session.assertions.some((a: any) =>
        a.observationReceipts?.some(
          (r: any) =>
            JSON.stringify(r.hostedWire?.providerResponse) ===
            JSON.stringify(f.high.native),
        ),
      ),
    );
    assert.equal(Object.hasOwn(partition, "photoBoardSources"), false);
    const originalSnapshots = JSON.stringify(view.session.snapshots),
      snapshot = view.session.snapshots.find(
        (s: any) => s.id === view.session.saveIntents[0].completionSnapshotId,
      );
    assert(snapshot.assertions.some((a: any) => a.observationReceipts?.length));
    const registered = await f.call(
      f.route,
      {
        sceneCommands: [
          {
            kind: "answer-photo-board",
            commandId: "empty-board-register",
            scopeKey: "public",
            expectedSceneRevision: partition.semanticRevision,
            questionKey: question.key,
            answer: {
              action: "register",
              corners: [
                { x: 0.1, y: 0.1 },
                { x: 0.9, y: 0.1 },
                { x: 0.9, y: 0.9 },
                { x: 0.1, y: 0.9 },
              ],
            },
          },
        ],
      },
      "PATCH",
    );
    assert.equal(registered.status, 200, JSON.stringify(registered));
    assert.equal(
      registered.session.restoration.partitions.public.photoBoardDecisions[0]
        .cells.length,
      0,
    );
    assert.equal(
      JSON.stringify(registered.session.snapshots),
      originalSnapshots,
    );
    await f.call(f.route + "/commit", { allowIncomplete: true });
    const disk = await new Store(f.root).getSession(view.session.id);
    assert.equal(
      (disk!.restoration as any).partitions.public.photoBoardDecisions[0]
        .status,
      "registered",
    );
    assert.equal(JSON.stringify(disk!.assertions), originalAssertions);
    const resumed = await f.call(f.route + "/resume", { scope: "public" });
    assert.equal(resumed.status, 200, JSON.stringify(resumed));
    assert.equal(
      questionsForSession(resumed.session, "public")[0].key,
      question.key,
    );
    assert.equal(
      resumed.session.restoration.partitions.public.photoBoardDecisions[0]
        .status,
      "registered",
    );
    assert.equal(
      resumed.session.restoration.partitions.public.photoBoardDecisions[0].cells
        .length,
      0,
    );
    assert.equal(
      JSON.stringify(resumed.session.assertions),
      originalAssertions,
    );
    const closed = snapshotRestoration(resumed.session, [], []) as any;
    assert.deepEqual(closed, {
      version: "restoration-state-v1",
      partitions: {},
    });
    const newer = structuredClone(view.session);
    newer.saveIntents.push({
      ...structuredClone(newer.saveIntents[0]),
      id: "new-pending",
      completionSnapshotId: undefined,
      staged: { strategy: "terra-low-high-v1" },
    });
    assert.deepEqual(
      questionsForSession(newer, "public"),
      [],
      "an unfinished newer source cannot reuse the old completed question",
    );
  } finally {
    release();
    await f.close();
  }
});

test("unrelated zero-board zero-literal save creates no question-source field", async () => {
  const f = await fixture(false);
  try {
    const job = await f.start();
    assert.equal((await f.wait(job.id)).state, "completed");
    const view = await f.call(f.route);
    assert.deepEqual(questionsForSession(view.session, "public"), []);
    assert(
      Object.values(view.session.restoration?.partitions ?? {}).every(
        (p: any) => !Object.hasOwn(p, "photoBoardSources"),
      ),
    );
    assert(
      view.session.snapshots.every((s: any) =>
        Object.values(s.restoration?.partitions ?? {}).every(
          (p: any) => !Object.hasOwn(p, "photoBoardSources"),
        ),
      ),
    );
  } finally {
    await f.close();
  }
});
