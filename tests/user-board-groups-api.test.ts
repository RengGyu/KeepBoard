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
import { TERRA_HIGH_IDENTITY, TERRA_QUICK_IDENTITY, decodeTerraGameObservation, } from "../server/ai/terraGameReader";
import { compactTerraKinds, LEAN_TERRA_PROFILE, } from "../server/ai/terraCompact";
import { questionsForSession } from "../shared/userBoardQuestions";
import { sceneDigest } from "../shared/restorationIdentity";
const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9H8AAAAASUVORK5CYII=";
class Reader {
    calls = 0;
    constructor(readonly identity = TERRA_HIGH_IDENTITY) { }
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
    async read(request: any, definition: any, _bytes: any, _mime: any, transforms: any[] = []) {
        this.calls++;
        const kind = compactTerraKinds(request, definition, LEAN_TERRA_PROFILE).find((k) => k.id === "tiles")!;
        const items = [[140, 540], [458, 261], [573, 635]].map(([y, x]) => ({
            k: kind.k,
            b: [y - 8, x - 8, y + 8, x + 8],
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
            ...decodeTerraGameObservation(native, request, definition, transforms, LEAN_TERRA_PROFILE),
            timings: { readerMs: 1 },
        };
    }
}
import { groupedQuestion, groupedDecision } from '../shared/userBoardGroups';
test('normal staged HTTP save answers one printed-board question, persists seven source-qualified region drawings and keeps edit/skip/clear/reopen', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'kb-group-board-')), store = new Store(root), high = new Reader(), low = new Reader(TERRA_QUICK_IDENTITY);
    const server = (await createApp({ store, terraHighReader: high, terraQuickReader: low })).listen(0, '127.0.0.1');
    await new Promise<void>(r => server.once('listening', r));
    const base = 'http://127.0.0.1:' + (server.address() as any).port + '/api';
    const call = async (route: string, body?: any, method = body ? 'POST' : 'GET') => { const r = await fetch(base + route, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { status: r.status, ...await r.json() }; };
    try {
        const pack = catalogPacks.find(p => p.id === 'azul')!, definition = photoDefinition(pack), target = publicSceneTarget(pack)!;
        if (target.mode !== 'public-scene')
            throw Error();
        const created = await call('/sessions', { gamePackId: pack.id, recordingMode: 'simple' }), route = '/sessions/' + created.session.id;
        const photo = await call(route + '/evidence', { scope: 'public', dataUrl: image });
        assert.equal(photo.status, 200);
        const selection = { kind: high.identity.kind, definitionSHA: definition.definitionSHA, areaId: target.areaIds[0], readingTarget: target };
        const save = await call(route + '/commit', { allowIncomplete: true, reading: { reader: selection, evidenceIds: [photo.createdEvidenceId], stages: 'terra-low-high-v1' } });
        assert.equal(save.status, 200);
        const job = await call(route + '/analysis-jobs', { requestId: 'group-source', saveIntentId: save.saveIntentId, evidenceIds: [photo.createdEvidenceId], scope: 'public', expectedCaptureEpoch: photo.session.captureEpoch, reader: selection });
        assert.equal(job.status, 202);
        let state: any;
        for (let i = 0; i < 500; i++) {
            state = (await call(route + '/analysis-jobs')).jobs.find((j: any) => j.id === job.job.id);
            if (!['queued', 'running'].includes(state.state))
                break;
            await new Promise(r => setTimeout(r, 5));
        }
        assert.equal(state.state, 'completed');
        let view = await call(route);
        let q = groupedQuestion(questionsForSession(view.session, 'public')[0]);
        assert(q);
        assert.equal(questionsForSession(view.session, 'public').length, 1);
        const originals = sceneDigest(view.session.assertions), snapshots = sceneDigest(view.session.snapshots);
        const corners = [{ x: .5, y: .1 }, { x: .9, y: .1 }, { x: .9, y: .5 }, { x: .5, y: .5 }];
        let n = 0;
        const answer = async (action: 'register' | 'skip' | 'clear') => { q = groupedQuestion(questionsForSession(view.session, 'public').find(q => groupedQuestion(q))!); assert(q); view = await call(route, { sceneCommands: [{ kind: 'answer-photo-board', commandId: 'group-' + (++n), scopeKey: 'public', expectedSceneRevision: view.session.restoration.partitions.public.semanticRevision, questionKey: q.key, answer: action === 'register' ? { action, corners } : { action } }] }, 'PATCH'); assert.equal(view.status, 200, JSON.stringify(view)); };
        await answer('register');
        const decision = () => groupedDecision(view.session.restoration.partitions.public.photoBoardDecisions[0])!;
        assert.equal(decision().group.regions.length, 7);
        const cells = decision().group.regions.flatMap(r => r.status === 'registered' ? r.cells : []);
        assert.equal(cells.length, 3);
        assert.deepEqual(new Set(cells.map(c => c.pieceId)), new Set(q!.objects.map(o => o.pieceId)));
        // This receipt has no model board or placements. Each cell must use the
        // preserved fallback and must not claim corroboration by the model.
        assert(cells.every(c => !Object.hasOwn(c, 'reason')));
        const addresses = decision().group.regions.flatMap(region =>
            region.status === 'registered'
                ? region.cells.map(cell => [region.templateId, cell.address])
                : []
        );
        assert.deepEqual(addresses, [
            ['player-wall', 'r1c1'],
            ['pattern-row-5', 'r1c3'],
            ['player-floor', 'r1c7'],
        ]);
        assert.equal(sceneDigest(view.session.assertions), originals);
        assert.equal(sceneDigest(view.session.snapshots), snapshots);
        await call(route + '/commit', { allowIncomplete: true });
        const disk = await new Store(root).getSession(created.session.id);
        assert.equal((disk!.restoration as any).partitions.public.photoBoardDecisions[0].group.regions.length, 7);
        view = await call(route + '/resume', { scope: 'public' });
        assert.equal(view.status, 200);
        assert.equal(decision().group.regions.flatMap(r => r.status === 'registered' ? r.cells : []).length, 3);
        await answer('register');
        await answer('skip');
        assert.equal(decision().status, 'skipped');
        await answer('clear');
        assert.equal(view.session.restoration.partitions.public.photoBoardDecisions, undefined);
        assert.equal(sceneDigest(view.session.assertions), originals);
        assert.equal(high.calls, 1);
        assert.equal(low.calls, 1);
    }
    finally {
        server.closeAllConnections();
        await new Promise<void>(r => server.close(() => r()));
        await rm(root, { recursive: true, force: true });
    }
});
