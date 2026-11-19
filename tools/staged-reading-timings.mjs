#!/usr/bin/env node
/** Provider-disabled archive timing. Run with node --import tsx; never reads AI settings. */
import assert from "node:assert/strict";
import {
  readFile,
  writeFile,
  mkdir,
  readdir,
  realpath,
} from "node:fs/promises";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
const canonical = (value) =>
  value && typeof value === "object"
    ? Array.isArray(value)
      ? value.map(canonical)
      : Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((k) => [k, canonical(value[k])]),
        )
    : value;
export const stable = (value) => JSON.stringify(canonical(value));
export const sha = (value) =>
  createHash("sha256")
    .update(
      Buffer.isBuffer(value) || typeof value === "string"
        ? value
        : stable(value),
    )
    .digest("hex");
const loadedToolSHA = sha(await readFile(fileURLToPath(import.meta.url)));
const json = async (file) => JSON.parse(await readFile(file, "utf8"));
const save = async (file, value) =>
  writeFile(file, JSON.stringify(value, null, 2) + "\n");
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const option = (name, fallback) => {
  const i = process.argv.indexOf("--" + name);
  return i < 0 ? fallback : process.argv[i + 1];
};
const liveAssertions = (view) => {
  const latest = new Map();
  for (const a of view.session.assertions)
    if (a.status === "accepted")
      latest.set(stable([a.field, a.ownerId ?? null]), a);
  return [...latest.values()];
};

/** Only explicit structural identity fields are normalized. Physical values stay literal. */
export function normalizedRecords(view) {
  const maps = Object.fromEntries(
    [
      "assertion",
      "piece",
      "evidence",
      "input",
      "transform",
      "task",
      "capture",
      "spatial",
    ].map((name) => [name, new Map()]),
  );
  const witnesses = [];
  maps.capture.set(view.session.captureEpoch, "capture");
  for (const evidence of view.session.evidence)
    maps.evidence.set(evidence.id, "source-photo");
  for (const assertion of liveAssertions(view)) {
    maps.assertion.set(
      assertion.id,
      "assertion:" + stable([assertion.field, assertion.ownerId ?? null]),
    );
    for (const receipt of assertion.observationReceipts ?? []) {
      const lane = receipt.reader?.reasoningEffort === "low" ? "low" : "high";
      maps.task.set(receipt.request.taskId, lane + ":task");
      if (receipt.request.scope?.captureEpoch)
        maps.capture.set(receipt.request.scope.captureEpoch, "source-capture");
      for (const [ref, id] of Object.entries(receipt.componentRefs ?? {}))
        maps.piece.set(id, lane + ":" + ref);
      for (const image of receipt.request.images) {
        maps.evidence.set(image.evidenceId, "source-photo");
        maps.input.set(image.inputId, "source-input");
        if (image.transformId)
          maps.transform.set(image.transformId, "transform");
      }
      const refs = new Set([
        ...(receipt.result?.spatial?.boardInstances ?? []).map(
          (board) => board.ref,
        ),
        ...(receipt.result?.observations ?? []).map(
          (observation) => observation.ref,
        ),
        ...(receipt.result?.spatial?.relations ?? []).flatMap((relation) => [
          relation.fromRef,
          relation.toRef,
        ]),
      ]);
      for (const ref of refs) {
        const raw = receipt.request.taskId + ":" + ref;
        const canonical = lane + ":spatial-ref:" + ref;
        maps.spatial.set(raw, canonical);
        witnesses.push({
          raw,
          canonical,
          taskId: receipt.request.taskId,
          ref,
          inputSHAs: receipt.request.images.map((image) => image.sha256),
        });
      }
    }
  }
  const fields = (object, namespace, keys, location) => {
    if (!object || typeof object !== "object") return;
    for (const key of keys) {
      const raw = object[key];
      if (typeof raw !== "string" || !maps[namespace].has(raw)) continue;
      const canonical = maps[namespace].get(raw);
      object[key] = canonical;
      witnesses.push({
        raw,
        canonical,
        basis: "explicit structural identity field",
        path: location + "." + key,
        namespace,
      });
    }
  };
  const source = (object, location) => {
    fields(object, "task", ["taskId"], location);
    fields(object, "evidence", ["evidenceId"], location);
    fields(object, "input", ["inputId"], location);
    fields(object, "transform", ["transformId"], location);
    fields(object, "capture", ["captureEpoch"], location);
  };
  const pieceRef = (object, location) => {
    fields(object, "assertion", ["assertionId"], location);
    fields(object, "piece", ["pieceId"], location);
    fields(object, "task", ["taskId"], location);
    fields(object, "spatial", ["boardInstanceRef"], location);
  };
  const spatial = (object, location) => {
    if (!object) return;
    source(object.source, location + ".source");
    fields(object, "spatial", ["observationRef"], location);
    fields(object.board, "spatial", ["ref"], location + ".board");
    fields(
      object.placement,
      "spatial",
      ["observationRef", "boardInstanceRef"],
      location + ".placement",
    );
    for (const [index, relation] of (object.relations ?? []).entries()) {
      fields(
        relation,
        "piece",
        ["fromId", "toId"],
        location + ".relations[" + index + "]",
      );
      fields(
        relation,
        "spatial",
        ["fromRef", "toRef"],
        location + ".relations[" + index + "]",
      );
    }
  };
  const piece = (object, location) => {
    fields(object, "piece", ["id"], location);
    fields(object, "evidence", ["evidenceId"], location);
    spatial(object.spatial, location + ".spatial");
    for (const [index, alternative] of (
      object.spatialAlternatives ?? []
    ).entries())
      spatial(alternative, location + ".spatialAlternatives[" + index + "]");
    source(
      object.stateTemplatePlacement?.instance,
      location + ".stateTemplatePlacement.instance",
    );
    pieceRef(object.linkOrigin, location + ".linkOrigin");
    const override = object.structureOverride;
    if (override) {
      fields(
        override,
        "piece",
        ["anchorPieceId", "attachedToPieceId"],
        location + ".structureOverride",
      );
      pieceRef(override.anchorRef, location + ".structureOverride.anchorRef");
      pieceRef(
        override.attachedToRef,
        location + ".structureOverride.attachedToRef",
      );
      for (const [index, ref] of (override.beforeRefs ?? []).entries())
        pieceRef(
          ref,
          location + ".structureOverride.beforeRefs[" + index + "]",
        );
    }
    // Never traverse readout values, labels, anchors, variants, identifiers or reasons.
  };
  const records = liveAssertions(view)
    .map((assertion) => {
      const value = structuredClone(assertion.value);
      for (const key of ["pieces", "components"]) {
        if (Array.isArray(value?.[key]))
          for (const [index, member] of value[key].entries())
            piece(member, "value." + key + "[" + index + "]");
      }
      return {
        field: assertion.field,
        ownerId: assertion.ownerId ?? null,
        value,
      };
    })
    .sort((a, b) =>
      stable([a.field, a.ownerId]).localeCompare(stable([b.field, b.ownerId])),
    );
  return { records, witnesses };
}
export function projectionFacts(projection) {
  const slotAliases = new Map(
    projection.slots.map((slot) => [
      slot.slot.id,
      stable([
        slot.instance?.instanceId ?? null,
        slot.localSlotId ?? slot.slot.id,
      ]),
    ]),
  );
  const member = (source) => {
    if (!source) return null;
    const effectiveValues = structuredClone(source.effectiveValues);
    for (const value of Object.values(effectiveValues ?? {})) {
      const slotId = value?.source?.slotId;
      if (typeof slotId === "string" && slotAliases.has(slotId))
        value.source.slotId = slotAliases.get(slotId);
    }
    return {
      ref: source.observationRef,
      componentId: source.componentId,
      effectiveValues,
    };
  };
  return {
    slots: projection.slots.map((slot) => ({
      instance: slot.instance?.instanceId ?? null,
      type: slot.instance?.typeId ?? null,
      slot: slot.localSlotId ?? slot.slot.id,
      address: slot.slot.registeredAddress,
      state: slot.state,
      basis: slot.basis,
      reason: slot.reason,
      members: slot.members.map(member),
    })),
    relative: (projection.relativePlacements ?? []).map((position) => ({
      instance: position.instance.instanceId,
      type: position.instance.typeId,
      member: member(position.member),
      anchor: member(position.anchor),
      x: position.x,
      y: position.y,
      occupiedCells: position.occupiedCells,
      rotationDegrees: position.rotationDegrees,
      origin: position.origin,
      unit: position.unit,
      basis: position.basis,
    })),
    relations: (projection.pieceRelations ?? []).map((relation) => ({
      instance: relation.instance.instanceId,
      id: relation.relationId,
      kind: relation.kind,
      from: member(relation.from),
      to: member(relation.to),
    })),
    observed: (projection.observedStructures ?? []).map((structure) => ({
      id: structure.structure.id,
      kind: structure.structure.kind,
      memberRefs: structure.structure.memberRefs,
      grid: structure.structure.grid,
      order: structure.structure.order,
      members: structure.members.map(member),
      parent: structure.parentStructureId,
      direction: structure.direction,
      lineDirection: structure.lineDirection,
      displayOrder: structure.displayOrder,
    })),
  };
}
export function clockOffsetInterval({
  clientSendEpoch,
  clientReceiveEpoch,
  serverReceivedAt,
  serverSentAt,
}) {
  const lower = serverSentAt - clientReceiveEpoch,
    upper = serverReceivedAt - clientSendEpoch;
  return {
    lower,
    upper,
    roundTripMs: clientReceiveEpoch - clientSendEpoch,
    valid: lower <= upper,
    clock:
      "server Date.now minus browser performance.timeOrigin+now; network asymmetry bounded, wall-clock drift not assumed absent",
  };
}
/** Join original native refs, not matching text, quantity, colour or array order. */
export function qualifiedMembers(view, job, imageSHA) {
  const members = [];
  for (const a of liveAssertions(view)) {
    if (a.analysisJobId !== job.id) continue;
    const pieces = a.value?.pieces ?? a.value?.components ?? [];
    for (const receipt of a.observationReceipts ?? []) {
      const images = receipt.request.images.filter(
        (i) => job.evidenceIds.includes(i.evidenceId) && i.sha256 === imageSHA,
      );
      if (images.length !== 1) continue;
      for (const observation of receipt.result.observations) {
        const pieceId = receipt.componentRefs?.[observation.ref];
        if (!pieces.some((p) => p.id === pieceId)) continue;
        members.push({
          assertionId: a.id,
          pieceId,
          jobId: job.id,
          sessionId: job.sessionId,
          saveIntentId: job.saveIntentId,
          evidenceId: images[0].evidenceId,
          inputSHA: imageSHA,
          taskId: receipt.request.taskId,
          observationRef: observation.ref,
          componentId: observation.componentId,
          lane: receipt.reader.reasoningEffort,
          hasObservedLiteral: Object.values(observation.properties ?? {}).some(
            (p) =>
              p.state === "observed" &&
              p.value !== null &&
              p.value !== undefined,
          ),
          bbox: observation.bbox,
        });
      }
    }
  }
  return members;
}
export function summarizePaint(events, members, server) {
  const byKey = new Map();
  for (const m of members) {
    const key = stable([m.assertionId, m.pieceId]);
    const prior = byKey.get(key);
    if (prior && stable(prior) !== stable(m)) byKey.set(key, null);
    else if (!byKey.has(key)) byKey.set(key, m);
  }
  const paints = events
    .filter((e) => e.type === "paint-opportunity")
    .map((e) => ({
      ...e,
      qualified: e.pieces
        .filter((p) => p.fullyVisible && !p.occluded)
        .flatMap((p) => {
          const m = byKey.get(stable([p.assertionId, p.pieceId]));
          return m?.hasObservedLiteral === true ? [{ ...m, dom: p }] : [];
        }),
    }));
  const first = paints.find((p) => p.qualified.length),
    provisional = paints.find(
      (p) =>
        p.phase === "provisional" && p.qualified.some((m) => m.lane === "low"),
    ),
    final = paints.find(
      (p) => p.phase === "final" && p.qualified.some((m) => m.lane === "high"),
    );
  let provisionalMissingReason = null;
  if (!provisional)
    provisionalMissingReason = !server.provisionalAt
      ? server.highDeliveredBeforeLow
        ? "high-first-no-server-provisional"
        : "server-did-not-publish-provisional"
      : events.some((e) => e.phase === "provisional")
        ? "provisional-dom-without-qualified-visible-paint"
        : "server-provisional-not-rendered-before-final";
  return {
    first: first ?? null,
    provisional: provisional ?? null,
    final: final ?? null,
    provisionalObserved: !!provisional,
    provisionalMissingReason,
    firstMissingReason: first
      ? null
      : "no-source-qualified-fully-visible-physical-paint",
    finalMissingReason: final
      ? null
      : "no-high-qualified-fully-visible-final-paint",
  };
}

/** Runs in the page before navigation/save. No timers, scrolling or app responses are changed. */
export function installTimingObserver() {
  const stamp = () => ({
    perf: performance.now(),
    epoch: performance.timeOrigin + performance.now(),
    wall: Date.now(),
  });
  const log = (window.__stagedTiming = {
    installed: stamp(),
    events: [],
    network: [],
    stopped: false,
  });
  let pending = false,
    last = "";
  const rectangle = (r) => ({
    left: r.left,
    top: r.top,
    right: r.right,
    bottom: r.bottom,
    width: r.width,
    height: r.height,
  });
  const snapshot = () => {
    const status = document.querySelector("[data-photo-stage]"),
      footer = document.querySelector("footer.quick-save"),
      foot = footer?.getBoundingClientRect(),
      phase = status?.getAttribute("data-photo-stage") ?? null;
    const pieces = [
      ...document.querySelectorAll("[data-drawing-piece][data-assertion-id]"),
    ].map((e) => {
      const representation =
        !!e.querySelector(".piece-face-values,svg,img") ||
        e.matches(".piece-face-values") ||
        !!e
          .closest("[data-template-cell]")
          ?.querySelector("[data-observed-mask-contour]");
      const r = e.getBoundingClientRect(),
        clip = {
          left: 0,
          top: 0,
          right: innerWidth,
          bottom:
            foot && foot.top >= 0
              ? Math.min(innerHeight, foot.top)
              : innerHeight,
        };
      let shown = representation && r.width > 0 && r.height > 0;
      for (let a = e; a; a = a.parentElement) {
        const s = getComputedStyle(a),
          b = a.getBoundingClientRect();
        if (
          s.display === "none" ||
          s.visibility !== "visible" ||
          Number(s.opacity) === 0
        )
          shown = false;
        if (["auto", "scroll", "hidden", "clip"].includes(s.overflowX)) {
          clip.left = Math.max(clip.left, b.left + a.clientLeft);
          clip.right = Math.min(clip.right, b.right);
        }
        if (["auto", "scroll", "hidden", "clip"].includes(s.overflowY)) {
          clip.top = Math.max(clip.top, b.top + a.clientTop);
          clip.bottom = Math.min(clip.bottom, b.bottom);
        }
      }
      const x = (r.left + r.right) / 2,
        y = (r.top + r.bottom) / 2,
        hit = document.elementFromPoint(x, y),
        occluded =
          !!hit &&
          hit !== e &&
          !e.contains(hit) &&
          !(
            e.parentElement?.contains(hit) &&
            hit.getAttribute("data-mask-piece") ===
              e.getAttribute("data-drawing-piece")
          );
      return {
        assertionId: e.getAttribute("data-assertion-id"),
        pieceId: e.getAttribute("data-drawing-piece"),
        rect: rectangle(r),
        clip,
        representation,
        pendingImages: [...e.querySelectorAll("img")].filter((i) => !i.complete)
          .length,
        text: e.textContent?.trim(),
        shown,
        fullyVisible:
          shown &&
          r.left >= clip.left - 0.5 &&
          r.right <= clip.right + 0.5 &&
          r.top >= clip.top - 0.5 &&
          r.bottom <= clip.bottom + 0.5,
        occluded,
      };
    });
    let statusPaint = null;
    if (status) {
      const r = status.getBoundingClientRect();
      statusPaint = {
        text: status.textContent,
        rect: rectangle(r),
        fullyVisible:
          r.width > 0 &&
          r.height > 0 &&
          r.left >= 0 &&
          r.right <= innerWidth &&
          r.top >= 0 &&
          r.bottom <= innerHeight,
      };
    }
    return {
      phase,
      status: statusPaint,
      pieces,
      scrollX,
      scrollY,
      viewport: { width: innerWidth, height: innerHeight },
      documentVisibility: document.visibilityState,
    };
  };
  const schedule = () => {
    if (pending || log.stopped) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const value = snapshot(),
        signature = JSON.stringify(value);
      if (signature === last) return;
      last = signature;
      const event = { type: "dom-observed", ...stamp(), ...value };
      log.events.push(event);
      requestAnimationFrame(() => {
        const painted = snapshot();
        log.events.push({
          type: "paint-opportunity",
          ...stamp(),
          ...painted,
          domObservedPerf: event.perf,
        });
      });
    });
  };
  document.addEventListener(
    "click",
    (event) => {
      if (event.target.closest?.(".quick-save-button"))
        log.events.push({
          type: "save-click",
          ...stamp(),
          eventTimeStamp: event.timeStamp,
          trusted: event.isTrusted,
          scrollY,
        });
    },
    true,
  );
  const original = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input.url,
      started = stamp(),
      method = init?.method ?? input?.method ?? "GET";
    return original(input, init).then((response) => {
      if (/\/api\/sessions\//.test(url)) {
        const row = {
          url,
          method,
          ...started,
          headersReceived: stamp(),
          status: response.status,
        };
        log.network.push(row);
        response
          .clone()
          .json()
          .then((body) => {
            row.bodyParsed = stamp();
            if (body.job)
              row.job = {
                id: body.job.id,
                sessionId: body.job.sessionId,
                evidenceIds: body.job.evidenceIds,
                captureEpoch: body.job.captureEpoch,
                photoStage: body.job.photoStage,
                state: body.job.state,
                timings: body.job.timings,
              };
            if (body.saveIntentId) row.saveIntentId = body.saveIntentId;
            if (body.session)
              row.session = {
                id: body.session.id,
                captureEpoch: body.session.captureEpoch,
                saveIntents: body.session.saveIntents?.map((i) => ({
                  id: i.id,
                  jobId: i.jobId,
                  evidenceIds: i.evidenceIds,
                  staged: i.staged
                    ? {
                        provisional: i.staged.provisional
                          ? {
                              jobId: i.staged.provisional.jobId,
                              shownAt: i.staged.provisional.shownAt,
                            }
                          : null,
                        final: i.staged.final,
                      }
                    : null,
                })),
              };
          })
          .catch(() => {});
      }
      return response;
    });
  };
  const start = () => {
    new MutationObserver(schedule).observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
    schedule();
  };
  if (document.documentElement) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
  window.addEventListener("scroll", schedule, true);
  window.addEventListener("resize", schedule);
  const interval = setInterval(() => {
    if (log.stopped) clearInterval(interval);
    else schedule();
  }, 100);
}

export async function checkSourceProof(repo, dist, sourceRepo, proofFile) {
  const proof = await json(proofFile),
    files = execFileSync(
      "git",
      ["ls-tree", "-r", "--name-only", "HEAD", "src"],
      { cwd: repo, encoding: "utf8" },
    )
      .trim()
      .split("\n"),
    sources = {};
  for (const file of files) {
    const [a, b] = await Promise.all([
      readFile(path.join(repo, file)),
      readFile(path.join(sourceRepo, file)),
    ]);
    assert.equal(sha(a), sha(b), "dist source differs: " + file);
    sources[file] = sha(a);
  }
  const runtime = {};
  for (const file of execFileSync(
    "git",
    ["ls-tree", "-r", "--name-only", "HEAD", "server", "shared"],
    { cwd: repo, encoding: "utf8" },
  )
    .trim()
    .split("\n"))
    runtime[file] = sha(await readFile(path.join(repo, file)));
  const assets = {};
  for (const entry of proof.finalBuiltCSS ?? []) {
    const file = "assets/" + entry.name;
    assets[file] = sha(await readFile(path.join(dist, file)));
    assert.equal(assets[file], entry.sha256, "source-proof compiled CSS pin");
  }
  for (const file of [
    "index.html",
    ...(await readFile(path.join(dist, "index.html"), "utf8")).matchAll(
      /(?:src|href)="(\/assets\/[^"]+)"/g,
    ),
  ].map((x) => (typeof x === "string" ? x : x[1].slice(1))))
    assets[file] = sha(await readFile(path.join(dist, file)));
  return {
    head: execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: repo,
      encoding: "utf8",
    }).trim(),
    proofSHA: sha(await readFile(proofFile)),
    allSrcEqual: true,
    sourceCSSSHA: sources["src/game-board-record.css"],
    sources,
    runtime,
    assets,
  };
}
async function checkSameHighGate(entry, project) {
  const directory = entry.sameHighGate;
  assert(directory, "each source needs an explicit sameHighGate directory");
  const files = ["high-only-view.json", "parallel-control-view.json"];
  if (entry.sameHighGateFiles)
    files.splice(0, files.length, ...entry.sameHighGateFiles);
  const [a, b] = await Promise.all(
    files.map((f) => json(path.join(directory, f))),
  );
  const original = await json(path.join(entry.source, "raw-stages.json")),
    nativeHighSHA = sha(
      original.units[0].high.receipts[0].hostedWire.providerResponse,
    );
  for (const item of [a, b]) {
    const receipts = liveAssertions(item.view)
      .flatMap((a) => a.observationReceipts ?? [])
      .filter((r) => r.reader?.reasoningEffort === "high");
    assert(receipts.length);
    for (const r of receipts)
      assert.equal(
        sha(r.hostedWire.providerResponse),
        nativeHighSHA,
        "same-high gate must reuse original B provider response",
      );
  }
  const na = normalizedRecords(a.view),
    nb = normalizedRecords(b.view),
    pa = project({
      pack: a.view.pack,
      assertions: a.view.session.assertions,
      evidence: a.view.session.evidence,
      scopeKey: "public",
    }),
    pb = project({
      pack: b.view.pack,
      assertions: b.view.session.assertions,
      evidence: b.view.session.evidence,
      scopeKey: "public",
    });
  assert.equal(
    stable(na.records),
    stable(nb.records),
    "same native high record gate",
  );
  assert.equal(
    stable(projectionFacts(pa)),
    stable(projectionFacts(pb)),
    "same native high projection gate",
  );
  return {
    files: await Promise.all(
      files.map(async (file) => ({
        file: path.join(directory, file),
        sha: sha(await readFile(path.join(directory, file))),
      })),
    ),
    recordEqual: true,
    projectionEqual: true,
    nativeHighSHA,
    identityWitnesses: { alone: na.witnesses, parallel: nb.witnesses },
    independentHigh:
      "excluded; these two projections share exactly one original B high response",
  };
}
async function serve() {
  const repo = path.resolve(option("repo")),
    dist = path.resolve(option("dist")),
    source = path.resolve(option("source")),
    out = path.resolve(option("out")),
    port = Number(option("port"));
  await mkdir(out, { recursive: true });
  const get = (file) => import(pathToFileURL(path.join(repo, file)).href);
  const [{ createApp }, { Store }, terra, { default: express }] =
    await Promise.all([
      get("server/index.ts"),
      get("server/store.ts"),
      get("server/ai/terraGameReader.ts"),
      get("node_modules/express/index.js"),
    ]);
  const rawBytes = await readFile(path.join(source, "raw-stages.json")),
    viewBytes = await readFile(path.join(source, "original-view.json")),
    raw = JSON.parse(rawBytes),
    view = JSON.parse(viewBytes);
  assert.equal(raw.units.length, 1);
  const receipts = Object.fromEntries(
    ["low", "high"].map((lane) => {
      assert.equal(raw.units[0][lane].receipts.length, 1);
      return [lane, raw.units[0][lane].receipts[0]];
    }),
  );
  const images = receipts.high.request.images;
  assert.equal(images.length, 1);
  const evidence = view.session.evidence.find(
    (e) => e.id === images[0].evidenceId,
  );
  assert(evidence.url.startsWith("/uploads/"));
  const photoPath = await realpath(
    path.join(source, "app-data", evidence.url.slice(1)),
  );
  assert(
    photoPath.startsWith(
      (await realpath(path.join(source, "app-data", "uploads"))) + path.sep,
    ),
  );
  const photo = await readFile(photoPath),
    mime =
      photo[0] === 137
        ? "image/png"
        : photo[0] === 255
          ? "image/jpeg"
          : "image/webp";
  assert.equal(sha(photo), images[0].sha256);
  const pins = {
    rawStagesSHA: sha(rawBytes),
    originalViewSHA: sha(viewBytes),
    uploadSHA: sha(photo),
    native: Object.fromEntries(
      Object.entries(receipts).map(([lane, r]) => [
        lane,
        sha(r.hostedWire.providerResponse),
      ]),
    ),
  };
  const scenarios = new Map(),
    byEvidence = new Map(),
    events = [];
  let base = "";
  const record = async (event) => {
    events.push({
      ...event,
      serverAt: Date.now(),
      serverPerf: performance.now(),
    });
    await save(path.join(out, "server-events.json"), events);
  };
  const nativeFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    assert(
      base && String(input).startsWith(base + "/"),
      "archive server network limited to its own loopback API",
    );
    return nativeFetch(input, init);
  };
  const reader = (lane) => ({
    identity: receipts[lane].reader,
    status: async () => ({
      kind: receipts[lane].reader.kind,
      available: true,
      cloudSupported: true,
      identity: receipts[lane].reader,
    }),
    readCatanScene: async () => {
      throw Error("outside archive scope");
    },
    read: async (request, definition, _image, _mime, transforms) => {
      const scenario = byEvidence.get(request.images[0].evidenceId),
        r = receipts[lane];
      assert(scenario);
      assert.equal(request.definitionSHA, r.request.definitionSHA);
      assert.equal(request.sourceSHA, r.request.sourceSHA);
      assert.equal(request.readMode, r.request.readMode);
      assert.equal(
        request.stateTemplate?.template.templateSHA,
        r.request.stateTemplate?.template.templateSHA,
      );
      assert.equal(request.images[0].sha256, pins.uploadSHA);
      const started = performance.now();
      await record({
        type: "reader-start",
        scenario: scenario.id,
        lane,
        taskId: request.taskId,
        evidenceId: request.images[0].evidenceId,
        inputSHA: request.images[0].sha256,
      });
      await pause(scenario[lane + "DelayMs"]);
      const native = structuredClone(r.hostedWire.providerResponse),
        decoded = terra.decodeTerraGameObservation(
          native,
          request,
          definition,
          transforms ?? [],
          r.reader.adapterVersion,
        );
      assert.equal(sha(native), pins.native[lane]);
      await record({
        type: "reader-delivery",
        scenario: scenario.id,
        lane,
        nativeSHA: sha(native),
      });
      return { ...decoded, timings: { readerMs: performance.now() - started } };
    },
  });
  const blocked = (kind) => ({
    identity: { kind, model: "disabled" },
    status: async () => ({
      kind,
      available: false,
      cloudSupported: true,
      identity: null,
      reason: "provider-disabled archive",
    }),
    read: async () => {
      throw Error("provider disabled");
    },
    readCatanScene: async () => {
      throw Error("provider disabled");
    },
  });
  const store = new Store(
      path.join(out, "app-data"),
      path.join(repo, "public"),
    ),
    host = express();
  host.use(express.json({ limit: "80mb" }));
  host.all("/api/settings", (req, res) =>
    res.status(req.method === "GET" ? 200 : 403).json({
      configured: false,
      provider: "none",
      model: "offline archive timing",
    }),
  );
  host.use("/api/", (req, res, next) => {
    const received = Date.now();
    res.once("finish", () => {
      events.push({
        type: "api-response",
        observerRequest: req.get("X-Keepboard-Timing-Observer") === "1",
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        serverReceivedAt: received,
        serverSentAt: Date.now(),
      });
    });
    next();
  });
  host.get("/__timing/clock", (_req, res) => {
    const serverReceivedAt = Date.now();
    res.json({
      serverReceivedAt,
      serverSentAt: Date.now(),
      serverPerf: performance.now(),
    });
  });
  host.use(
    await createApp({
      store,
      ui: false,
      geminiReader: blocked("gemini-game-observation-v1"),
      terraReader: blocked("luna-game-observation-v1"),
      terraHighReader: reader("high"),
      terraQuickReader: reader("low"),
      analyzer: async () => {
        throw Error("provider disabled");
      },
    }),
  );
  const api = async (p, body) => {
    const r = await fetch(base + "/api" + p, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const value = await r.json();
    assert(r.ok, JSON.stringify(value));
    return value;
  };
  host.post("/__timing/new", async (req, res) => {
    try {
      const made = await api("/sessions", {
        gamePackId: view.pack.id,
        name: "Offline staged timing",
        recordingMode: "simple",
      });
      assert.equal(made.pack.version, view.pack.version);
      const uploaded = await api("/sessions/" + made.session.id + "/evidence", {
          scope: "public",
          label: "original archived pixels",
          dataUrl: `data:${mime};base64,${photo.toString("base64")}`,
          width: evidence.width,
          height: evidence.height,
        }),
        id = String(scenarios.size + 1),
        scenario = {
          id,
          sessionId: made.session.id,
          evidenceId: uploaded.createdEvidenceId,
          lowDelayMs: req.body.lowDelayMs,
          highDelayMs: req.body.highDelayMs,
        };
      for (const k of ["lowDelayMs", "highDelayMs"])
        assert(Number.isFinite(scenario[k]) && scenario[k] >= 0);
      scenarios.set(id, scenario);
      byEvidence.set(scenario.evidenceId, scenario);
      await record({ type: "scenario-created", ...scenario });
      res.json({ ...scenario, url: base + "/?session=" + scenario.sessionId });
    } catch (e) {
      res.status(400).json({ error: String(e) });
    }
  });
  host.get("/__timing/events", async (_req, res) => {
    await save(path.join(out, "server-events.json"), events);
    res.json(events);
  });
  host.use(express.static(dist));
  host.get("/{*path}", (_req, res) =>
    res.sendFile(path.join(dist, "index.html")),
  );
  const server = host.listen(port, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = "http://127.0.0.1:" + port;
  await save(path.join(out, "server.json"), { base, pins, source, photoPath });
  console.log("ready " + base);
  process.on("SIGTERM", () => {
    server.closeAllConnections();
    server.close(() => process.exit(0));
  });
}

async function run() {
  const repo = path.resolve(option("repo", process.cwd())),
    dist = path.resolve(option("dist")),
    out = path.resolve(option("out")),
    inputsFile = path.resolve(option("inputs")),
    inputs = await json(inputsFile),
    timeout = Number(option("timeout-ms", "90000"));
  assert(
    !out.startsWith(repo + path.sep),
    "outputs must stay outside the source repository",
  );
  await mkdir(out, { recursive: true });
  assert(
    !(await readFile(path.join(out, "results.json")).catch(() => null)),
    "use a fresh --out directory to preserve earlier evidence",
  );
  const sourceProof = await checkSourceProof(
    repo,
    dist,
    path.resolve(option("dist-source")),
    path.resolve(option("source-proof")),
  );
  await save(path.join(out, "source-pins.json"), sourceProof);
  const { projectStateTemplate } = await import(
      pathToFileURL(path.join(repo, "shared/stateTemplateProjection.ts")).href
    ),
    gates = [];
  for (const entry of inputs) {
    gates.push({
      id: entry.id,
      ...(await checkSameHighGate(entry, projectStateTemplate)),
    });
  }
  await save(path.join(out, "same-high-gates.json"), gates);
  const browserModule = await import(
      pathToFileURL(path.resolve(option("playwright-module"))).href
    ),
    rows = [];
  const schedules = [
    { name: "low-first", lowDelayMs: 300, highDelayMs: 5000 },
    { name: "high-first", lowDelayMs: 2500, highDelayMs: 100 },
    {
      name: "late-high",
      lowDelayMs: 300,
      highDelayMs: Number(option("late-high-ms", "16000")),
    },
  ];
  for (let index = 0; index < inputs.length; index++) {
    const entry = inputs[index],
      directory = path.join(out, entry.id);
    await mkdir(directory, { recursive: true });
    const port = Number(option("port", "58820")) + index;
    const env = Object.fromEntries(
      Object.entries(process.env).filter(
        ([k]) =>
          !/API_KEY|KEY_FILE|LOCAL_READER_CONFIG|SUPABASE|BLOB_READ_WRITE_TOKEN/.test(
            k,
          ),
      ),
    );
    const log = await import("node:fs").then((m) =>
      m.openSync(path.join(directory, "server.log"), "w"),
    );
    const child = spawn(
      process.execPath,
      [
        "--import",
        path.join(repo, "node_modules/tsx/dist/loader.mjs"),
        fileURLToPath(import.meta.url),
        "serve",
        "--repo",
        repo,
        "--dist",
        dist,
        "--source",
        path.resolve(entry.source),
        "--out",
        directory,
        "--port",
        String(port),
      ],
      { cwd: directory, env, stdio: ["ignore", log, log] },
    );
    try {
      const end = Date.now() + 90000;
      while (
        !(await readFile(path.join(directory, "server.json")).catch(() => null))
      ) {
        assert(child.exitCode === null, "archive server exited");
        assert(Date.now() < end, "server startup timeout");
        await pause(100);
      }
      const server = await json(path.join(directory, "server.json"));
      for (const engine of option("engines", "Chrome,WebKit").split(",")) {
        const browser = await (engine === "Chrome"
          ? browserModule.chromium.launch({ channel: "chrome", headless: true })
          : browserModule.webkit.launch({ headless: true }));
        try {
          for (const schedule of schedules.filter(
            (s) => s.name === "low-first" || index === 0,
          )) {
            const armOut = path.join(directory, engine + "-" + schedule.name);
            await mkdir(armOut, { recursive: true });
            const context = await browser.newContext({
              viewport: { width: 390, height: 844 },
              isMobile: true,
              hasTouch: true,
              deviceScaleFactor: 2,
            });
            const page = await context.newPage(),
              errors = [],
              apiEvents = [];
            context.route("**/*", (route) => {
              const u = route.request().url();
              return u.startsWith(server.base + "/") ||
                u.startsWith("data:") ||
                u.startsWith("blob:")
                ? route.continue()
                : route.abort("blockedbyclient");
            });
            page.on("pageerror", (e) => errors.push(String(e)));
            page.on("response", (response) => {
              if (response.url().includes("/api/sessions/"))
                apiEvents.push({
                  url: response.url(),
                  status: response.status(),
                  nodeAt: Date.now(),
                });
            });
            let result;
            try {
              await page.addInitScript(installTimingObserver);
              const madeResponse = await context.request.post(
                server.base + "/__timing/new",
                { data: schedule },
              );
              assert(madeResponse.ok());
              const scenario = await madeResponse.json();
              await page.goto(scenario.url);
              await page.locator(".quick-save-button").waitFor();
              await page.evaluate(() => document.fonts.ready);
              const clockSamples = [];
              for (let n = 0; n < 3; n++)
                clockSamples.push(
                  await page.evaluate(async () => {
                    const clientSendEpoch =
                        performance.timeOrigin + performance.now(),
                      r = await fetch("/__timing/clock"),
                      body = await r.json();
                    return {
                      clientSendEpoch,
                      clientReceiveEpoch:
                        performance.timeOrigin + performance.now(),
                      ...body,
                    };
                  }),
                );
              const started = page.waitForResponse(
                (r) =>
                  r.request().method() === "POST" &&
                  new URL(r.url()).pathname ===
                    `/api/sessions/${scenario.sessionId}/analysis-jobs`,
              );
              await page.locator(".quick-save-button").click();
              const response = await started;
              assert(response.ok(), await response.text());
              const { job } = await response.json();
              assert(job.evidenceIds.includes(scenario.evidenceId));
              const snapshots = [],
                members = [],
                seen = new Set();
              let finalRaw = null,
                lastSignature = "",
                finalDetectedAt = null;
              const deadline = Date.now() + timeout;
              while (Date.now() < deadline) {
                const [v, jr] = await Promise.all([
                  context.request.get(
                    server.base + "/api/sessions/" + scenario.sessionId,
                    { headers: { "X-Keepboard-Timing-Observer": "1" } },
                  ),
                  context.request.get(
                    server.base +
                      `/api/sessions/${scenario.sessionId}/analysis-jobs/${job.id}/progress?thin=1`,
                    { headers: { "X-Keepboard-Timing-Observer": "1" } },
                  ),
                ]);
                assert(v.ok() && jr.ok());
                const view = await v.json(),
                  progress = await jr.json(),
                  current = progress.job,
                  signature = stable([
                    current.state,
                    current.photoStage,
                    current.timings,
                    view.session.saveIntents?.at(-1)?.staged?.final,
                  ]);
                for (const member of qualifiedMembers(
                  view,
                  current,
                  server.pins.uploadSHA,
                )) {
                  const key = stable(member);
                  if (!seen.has(key)) {
                    seen.add(key);
                    members.push(member);
                  }
                }
                if (signature !== lastSignature) {
                  snapshots.push({
                    nodeAt: Date.now(),
                    job: current,
                    saveIntent: view.session.saveIntents.find(
                      (i) => i.id === current.saveIntentId,
                    ),
                  });
                  await save(
                    path.join(armOut, "view-" + current.photoStage + ".json"),
                    view,
                  );
                  lastSignature = signature;
                }
                const observed = await page.evaluate(
                    () => window.__stagedTiming,
                  ),
                  serverEvents = await (
                    await context.request.get(server.base + "/__timing/events")
                  ).json(),
                  deliveries = serverEvents.filter(
                    (e) =>
                      e.scenario === scenario.id &&
                      e.type === "reader-delivery",
                  ),
                  low = deliveries.find((e) => e.lane === "low"),
                  high = deliveries.find((e) => e.lane === "high");
                const paint = summarizePaint(observed.events, members, {
                  provisionalAt: current.timings?.provisionalAt,
                  highDeliveredBeforeLow:
                    !!high && (!low || high.serverAt < low.serverAt),
                });
                if (paint.first && !finalDetectedAt) {
                  await page.screenshot({
                    path: path.join(armOut, "first.png"),
                    fullPage: false,
                  });
                  finalDetectedAt = { first: paint.first.perf };
                }
                if (
                  paint.provisional &&
                  finalDetectedAt &&
                  !finalDetectedAt.provisional
                ) {
                  await page.screenshot({
                    path: path.join(armOut, "provisional.png"),
                    fullPage: false,
                  });
                  finalDetectedAt.provisional = paint.provisional.perf;
                }
                if (
                  current.timings?.finalAt &&
                  paint.final &&
                  current.timings?.jobDoneAt
                ) {
                  await page.screenshot({
                    path: path.join(armOut, "final.png"),
                    fullPage: false,
                  });
                  finalRaw = {
                    view,
                    job: current,
                    observed,
                    serverEvents,
                    paint,
                    clockSamples,
                    clockOffsets: clockSamples.map(clockOffsetInterval),
                  };
                  break;
                }
                await pause(Number(option("observer-poll-ms", "500")));
              }
              const observed = await page.evaluate(() => {
                window.__stagedTiming.stopped = true;
                return window.__stagedTiming;
              });
              await save(path.join(armOut, "browser.json"), observed);
              await save(
                path.join(armOut, "server-api-snapshots.json"),
                snapshots,
              );
              await save(path.join(armOut, "qualified-members.json"), members);
              assert(
                finalRaw,
                "final qualified visible paint not observed before timeout",
              );
              const stagesResponse = await context.request.get(
                server.base +
                  `/api/sessions/${scenario.sessionId}/analysis-jobs/${job.id}/stages`,
              );
              assert(stagesResponse.ok());
              const stages = await stagesResponse.json();
              for (const lane of ["low", "high"])
                assert.equal(
                  sha(
                    stages.units[0][lane].receipts[0].hostedWire
                      .providerResponse,
                  ),
                  server.pins.native[lane],
                );
              await save(path.join(armOut, "raw-stages.json"), stages);
              await save(path.join(armOut, "final-view.json"), finalRaw.view);
              for (let n = 0; n < 3; n++)
                clockSamples.push(
                  await page.evaluate(async () => {
                    const clientSendEpoch =
                        performance.timeOrigin + performance.now(),
                      r = await fetch("/__timing/clock"),
                      body = await r.json();
                    return {
                      clientSendEpoch,
                      clientReceiveEpoch:
                        performance.timeOrigin + performance.now(),
                      ...body,
                    };
                  }),
                );
              const click = observed.events.find(
                (e) => e.type === "save-click",
              );
              assert(click && observed.installed.perf < click.perf);
              assert.equal(errors.length, 0);
              const intervals = clockSamples
                  .map(clockOffsetInterval)
                  .filter((x) => x.valid),
                offsetBounds = {
                  lower: Math.min(...intervals.map((x) => x.lower)),
                  upper: Math.max(...intervals.map((x) => x.upper)),
                };
              const times = Object.fromEntries(
                ["first", "provisional", "final"].map((k) => [
                  k,
                  finalRaw.paint[k]
                    ? {
                        browserMsSinceSave: finalRaw.paint[k].perf - click.perf,
                        browserEpoch: finalRaw.paint[k].epoch,
                        sourceRefs: finalRaw.paint[k].qualified,
                        status: finalRaw.paint[k].status,
                        serverStageAt:
                          k === "provisional" ||
                          (k === "first" &&
                            finalRaw.paint[k].phase === "provisional")
                            ? finalRaw.job.timings?.provisionalAt
                            : finalRaw.job.timings?.finalAt,
                      }
                    : null,
                ]),
              );
              for (const value of Object.values(times)) {
                if (value && Number.isFinite(value.serverStageAt))
                  value.serverStageToPaintMs = {
                    lower:
                      value.browserEpoch +
                      offsetBounds.lower -
                      value.serverStageAt,
                    upper:
                      value.browserEpoch +
                      offsetBounds.upper -
                      value.serverStageAt,
                  };
              }
              result = {
                id: entry.id,
                engine,
                schedule,
                pass: true,
                scenario,
                jobId: job.id,
                saveIntentId: job.saveIntentId,
                pins: server.pins,
                listenersInstalledBeforeSave: true,
                clockSamples,
                clockOffsets: clockSamples.map(clockOffsetInterval),
                serverTimings: finalRaw.job.timings,
                saveIntent: finalRaw.view.session.saveIntents.find(
                  (i) => i.id === job.saveIntentId,
                ),
                times,
                provisionalObserved: finalRaw.paint.provisionalObserved,
                provisionalMissingReason:
                  finalRaw.paint.provisionalMissingReason,
                paidCalls: 0,
                actualSettingsReads: 0,
                independentHigh: "not compared; original B high replay only",
                errors,
                limits: [
                  "Two rAF observations establish a paint opportunity, not hardware photon presentation.",
                  "Replay reader delays are controlled fixtures; these seconds are not the original paid latency.",
                  "Browser performance and server wall clocks are separate; six beginning/end offset samples bound network uncertainty, not arbitrary wall-clock drift.",
                  "Observer GET requests are explicitly labelled and retained; their load is part of this replay, not an overhead-free latency claim.",
                ],
              };
              await save(
                path.join(armOut, "server-events.json"),
                finalRaw.serverEvents,
              );
            } catch (e) {
              result = {
                id: entry.id,
                engine,
                schedule,
                pass: false,
                error: String(e),
                stack: e.stack,
                errors,
              };
              await page
                .screenshot({
                  path: path.join(armOut, "error.png"),
                  fullPage: false,
                })
                .catch(() => {});
              await save(
                path.join(armOut, "browser.json"),
                await page
                  .evaluate(() => window.__stagedTiming)
                  .catch(() => null),
              );
            } finally {
              await save(path.join(armOut, "result.json"), result);
              await save(path.join(armOut, "network.json"), apiEvents);
              rows.push({ ...result, directory: armOut });
              await save(path.join(out, "results.json"), rows);
              console.log(
                JSON.stringify({
                  id: entry.id,
                  engine,
                  schedule: schedule.name,
                  pass: result.pass,
                  error: result.error,
                  provisional: result.provisionalObserved,
                }),
              );
              await context.close();
            }
          }
        } finally {
          await browser.close();
        }
      }
      assert.equal(
        sha(await readFile(path.join(entry.source, "raw-stages.json"))),
        server.pins.rawStagesSHA,
      );
      assert.equal(
        sha(await readFile(path.join(entry.source, "original-view.json"))),
        server.pins.originalViewSHA,
      );
    } finally {
      if (child.exitCode === null) {
        const exited = new Promise((resolve) => child.once("exit", resolve));
        child.kill("SIGTERM");
        await exited;
      }
    }
  }
  assert.equal(
    sha(await readFile(fileURLToPath(import.meta.url))),
    loadedToolSHA,
    "tool changed during measurement",
  );
  const after = await checkSourceProof(
    repo,
    dist,
    path.resolve(option("dist-source")),
    path.resolve(option("source-proof")),
  );
  assert.equal(stable(sourceProof.sources), stable(after.sources));
  assert.equal(stable(sourceProof.assets), stable(after.assets));
  assert.equal(
    stable(sourceProof.runtime),
    stable(after.runtime),
    "server/shared changed during timing run",
  );
  await save(path.join(out, "summary.json"), {
    inputs: inputs.length,
    arms: rows.length,
    passed: rows.filter((r) => r.pass).length,
    sameHighGates: gates.length,
    first: rows.filter((r) => r.times?.first).length,
    final: rows.filter((r) => r.times?.final).length,
    provisional: rows.filter((r) => r.provisionalObserved).length,
    sourceAndDistUnchanged: true,
    toolSHA: loadedToolSHA,
    inputManifestSHA: sha(await readFile(inputsFile)),
    paidCalls: 0,
    actualSettingsReads: 0,
  });
  assert(rows.every((r) => r.pass));
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  if (process.argv.includes("--help"))
    console.log(
      "node --import tsx tools/staged-reading-timings.mjs run --repo REPO --dist DIST --dist-source DIST_SOURCE --source-proof PROOF.json --inputs INPUTS.json --out PRIVATE --playwright-module PLAYWRIGHT/index.mjs [--engines Chrome,WebKit] [--port 58820] [--late-high-ms 16000]",
    );
  else if (process.argv[2] === "serve") await serve();
  else if (process.argv[2] === "run") await run();
  else
    throw Error(
      "Use --help; timing run must name explicit local inputs/output",
    );
}
