import assert from 'node:assert/strict';
import { spatialFixture, board, placement, spatial, item, assemble } from './spatial/builders';
import { compileObservationTask, type ObservationReceipt } from '../../shared/lightweightRecognition';
import { templatesForRequest } from '../../shared/userBoardTemplates';
import { attachSpatialReading } from '../../server/spatialReading';
import { publicSceneTarget } from '../../shared/restoration';
import { TERRA_HIGH_IDENTITY } from '../../server/ai/terraGameReader';
import type { Session } from '../../shared/types';
export function groupedFixture(game = "azul", withBoard = true) {
    const f = spatialFixture(game, game === "azul" ? "wall" : "window"), target = publicSceneTarget(f.pack)!;
    assert.equal(target.mode, "public-scene");
    if (target.mode !== "public-scene")
        throw Error("public scene required");
    f.request = attachSpatialReading(compileObservationTask({
        pack: f.pack,
        definition: f.definition,
        areaId: target.areaIds[0],
        readingTarget: target,
        taskId: f.request.taskId,
        scope: { ...f.request.scope, partition: "common_public" },
        images: f.request.images,
    }), f.pack, f.definition);
    const declaration = templatesForRequest(f.request)[0];
    assert(declaration);
    const area = f.request.spatial!.frames[0].areas.find((a) => a.id === declaration.areaIds[0])!, component = declaration.componentIds[0];
    const b = { ...board(f.request, area.id), orientationDegrees: null };
    const rows = [0, 1, 2].map((index) => ({
        ...item(component),
        quantity: 1,
        box_1000: [355, 80 + index * 200, 395, 120 + index * 200],
    }));
    const raw = spatial(withBoard ? [b] : [], withBoard
        ? rows.map((_, index) => placement(area.id, area.addresses[index].address, {
            observationRef: "item-" + (index + 1),
        }))
        : []);
    const decoded = assemble(f, { items: rows, spatial: raw }), assertion = decoded.assembled.assertions[0];
    const receipt: ObservationReceipt = {
        ...decoded.assembled.observationReceipts![0],
        reader: TERRA_HIGH_IDENTITY,
        hostedWire: {
            id: "terra-game-wire-v3",
            items: rows,
            physicalUnits: Object.fromEntries(rows.map((_, i) => ["item-" + (i + 1), "single"])),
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
