import declarationFile from '../gamepacks/policies/photo-board-groups.json';
import cornerDeclarations from '../gamepacks/policies/photo-board-corners.json';
import { photoFrameTransform, projectPhotoPoint, type GeometryPoint } from './photoGeometry';
import { sceneDigest } from './restorationIdentity';
import { templatesForRequest } from './userBoardTemplates';
import { makeBoardDecision } from './userBoardProjection';
import type { ObservationRequest } from './lightweightRecognition';
import type { BoardQuestion, BoardAnswerInput, UserBoardDecision } from './userBoardTypes';
export interface RegistrationGroupDeclaration {
    id: string;
    gameId: string;
    anchorTemplateId: string;
    regions: {
        templateId: string;
        corners: GeometryPoint[];
    }[];
    provenance: {
        frameSHA?: string;
        frameId?: string;
        [key: string]: unknown;
    };
}
export interface RegistrationPlane {
    ref: string;
    sourceRegion: {
        x: number;
        y: number;
        width: number;
        height: number;
    } | null;
}
export type RegistrationQuestion = BoardQuestion & {
    registrationBoardRefs?: string[];
    registrationBoards?: RegistrationPlane[];
    registrationObjectBoards?: Record<string, string[]>;
};
export type GroupedBoardQuestion = BoardQuestion & {
    group: {
        id: string;
        declarationSHA: string;
        boards?: RegistrationPlane[];
        regions: {
            question: BoardQuestion;
            corners: GeometryPoint[];
        }[];
    };
};
export type GroupedBoardDecision = UserBoardDecision & {
    group: {
        declarationSHA: string;
        selectedBoardRef?: string | null;
        regions: UserBoardDecision[];
    };
};
const square: GeometryPoint[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
const convex = (p: GeometryPoint[]) => p.length === 4 && p.every(q => Number.isFinite(q.x) && Number.isFinite(q.y)) && p.every((a, i) => { const b = p[(i + 1) % 4], c = p[(i + 2) % 4]; return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 1e-10; });
export function groupedQuestion(q: BoardQuestion): GroupedBoardQuestion | null {
    return 'group' in q ? q as GroupedBoardQuestion : null;
}
export function groupedDecision(d: UserBoardDecision | undefined): GroupedBoardDecision | null {
    return d && 'group' in d ? d as GroupedBoardDecision : null;
}
/** Declaration geometry is pinned to existing request frames/templates, never fitted to observations. */
export function registrationGroupsForRequest(request: ObservationRequest) {
    const templates = templatesForRequest(request), file = declarationFile as {
        version: number;
        groups: RegistrationGroupDeclaration[];
    };
    if (file.version !== 1 || !Array.isArray(file.groups))
        return [];
    return file.groups.flatMap(declaration => {
        if (declaration.gameId !== request.gameId || !declaration.id || !declaration.provenance || declaration.regions.length < 2 || new Set(declaration.regions.map(r => r.templateId)).size !== declaration.regions.length || declaration.regions.some(r => !convex(r.corners)))
            return [];
        const anchors = cornerDeclarations.filter(d => d.id === declaration.anchorTemplateId && request.spatial?.frames.some(f => f.id === d.frameId && f.sourceSHA === d.frameSHA));
        if (anchors.length !== 1)
            return [];
        const a = anchors[0], anchorGeometry = declaration.regions.find(r => r.templateId === a.id);
        if (!anchorGeometry || anchorGeometry.corners.some((p, i) => p.x !== square[i].x || p.y !== square[i].y) || declaration.provenance.frameSHA !== a.frameSHA || declaration.provenance.frameId !== a.frameId)
            return [];
        const regions = declaration.regions.flatMap(r => {
            const matches = templates.filter(t => t.template.id === r.templateId && t.frameSHA === a.frameSHA && t.frameId === a.frameId);
            return matches.length === 1 ? [{ ...r, template: matches[0] }] : [];
        });
        if (regions.length < 2)
            return [];
        const anchor = templates.find(t => t.template.id === a.id && t.frameSHA === a.frameSHA) ?? { template: { id: a.id, label: a.label, reference: a.reference, rows: a.rows, columns: a.columns }, frameId: a.frameId, frameSHA: a.frameSHA, areaIds: a.areaIds, componentIds: a.componentIds, cells: [] };
        const areas = regions.flatMap(r => r.template.areaIds);
        if (new Set(areas).size !== areas.length)
            return [];
        return [{ declaration, declarationSHA: sceneDigest(declaration), regions, anchor }];
    }).filter((g, _, all) => !all.some(other => other !== g && other.regions.some(r => g.regions.some(s => r.templateId === s.templateId))));
}
export function groupBoardQuestions(questions: BoardQuestion[], request: ObservationRequest, independentKeys: readonly string[] = []): BoardQuestion[] {
    const output = [...questions];
    for (const plan of registrationGroupsForRequest(request)) {
        const candidates = questions.filter(q => q.frameSHA === plan.anchor.frameSHA && plan.regions.some(r => r.templateId === q.template.id));
        const families = new Map<string, RegistrationQuestion[]>();
        for (const q of candidates as RegistrationQuestion[]) {
            const refs = [...new Set(q.registrationBoardRefs ?? [])].sort();
            // Only identical physical-board families may share a four-tap selection.
            const family = sceneDigest([q.taskId, q.evidenceId, q.photoSHA, q.frameSHA, refs]);
            families.set(family, [...(families.get(family) ?? []), q]);
        }
        for (const family of families.values()) {
            const regions = plan.regions.flatMap(region => {
                const matches = family.filter(q => q.template.id === region.templateId);
                return matches.length === 1 ? [{ question: matches[0], corners: structuredClone(region.corners) }] : [];
            });
            if (regions.length < 2)
                continue;
            const actualAnchor = family.find(q => q.template.id === plan.anchor.template.id), source = actualAnchor ?? family[0];
            const anchor: BoardQuestion = actualAnchor ?? { ...source, key: 'photo-board:' + sceneDigest([source.taskId, source.evidenceId, source.photoSHA, plan.anchor.frameSHA, plan.anchor.template.id]), template: structuredClone(plan.anchor.template), cells: structuredClone(plan.anchor.cells), objects: [] };
            const counts = new Map<string, Set<string>>();
            for (const { question } of regions)
                for (const o of question.objects) {
                    const ids = counts.get(o.ref) ?? new Set<string>();
                    ids.add(o.pieceId);
                    counts.set(o.ref, ids);
                }
            const objects = [...new Map(regions.flatMap(r => r.question.objects).filter(o => counts.get(o.ref)?.size === 1).map(o => [o.ref, o])).values()];
            const key = 'photo-board-group:' + sceneDigest([anchor.key, plan.declarationSHA, (source as RegistrationQuestion).registrationBoardRefs ?? []]);
            const refs = [...new Set((source as RegistrationQuestion).registrationBoardRefs ?? [])];
            const boards = refs.map(ref => { const candidates = family.map(q => q.registrationBoards?.find(b => b.ref === ref)?.sourceRegion); const region = candidates[0]; return { ref, sourceRegion: region && candidates.every(r => JSON.stringify(r) === JSON.stringify(region)) ? region : null }; });
            const q: GroupedBoardQuestion = { ...anchor, key, template: { ...anchor.template, id: 'group:' + plan.declaration.id, label: anchor.template.label + ' · 같은 판의 영역' }, objects, cells: [], group: { id: plan.declaration.id, declarationSHA: plan.declarationSHA, boards, regions } };
            const members = new Set(regions.map(r => r.question.key));
            for (let i = output.length - 1; i >= 0; i--)
                if (members.has(output[i].key) && !independentKeys.includes(output[i].key))
                    output.splice(i, 1);
            output.push(q);
        }
    }
    return output;
}
/** Project declared anchor-local regions, including off-image regions, without clamping. */
export function projectedRegionCorners(anchorCorners: GeometryPoint[], regionCorners: GeometryPoint[]): GeometryPoint[] {
    if (!convex(anchorCorners) || anchorCorners.some(p => p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) || !convex(regionCorners))
        throw Error('판 기준 네 모서리를 확인하세요.');
    const matrix = photoFrameTransform({ correspondences: square.map((photoPointNormalized, i) => ({ photoPointNormalized, canonicalPoint: anchorCorners[i] })) }).forwardMatrix;
    // A projective horizon through a declared region cannot be represented by one visible quad.
    const ds = regionCorners.map(p => matrix[6] * p.x + matrix[7] * p.y + matrix[8]);
    if (ds.some(d => !Number.isFinite(d) || Math.abs(d) < 1e-8) || !ds.every(d => d * ds[0] > 0))
        throw Error('사진에서 이 판 영역의 위치를 확정할 수 없어요.');
    const result = regionCorners.map(p => projectPhotoPoint(matrix, p));
    if (!convex(result))
        throw Error('사진에서 이 판 영역의 위치를 확정할 수 없어요.');
    return result;
}
/** An affine change of coordinates preserves the homography; it never crops/clamps source geometry. */
function regionDecision(q: BoardQuestion, corners: GeometryPoint[]): UserBoardDecision {
    const xs = [0, 1, ...corners.map(p => p.x)], ys = [0, 1, ...corners.map(p => p.y)];
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    const local = (p: GeometryPoint) => ({ x: (p.x - x) / w, y: (p.y - y) / h });
    const answer = makeBoardDecision({ ...q, objects: q.objects.map(o => ({ ...o, center: o.center ? local(o.center) : null })) }, { action: 'register', corners: corners.map(local) });
    if (!answer || answer.status !== 'registered')
        throw Error('판 영역을 계산하지 못했어요.');
    return { ...answer, corners: structuredClone(corners) };
}
/** Existing independent answers win. Duplicate cross-region physical claims remain unresolved. */
export function makeGroupedBoardDecision(question: GroupedBoardQuestion, input: BoardAnswerInput, independent: readonly UserBoardDecision[] = []): GroupedBoardDecision | null {
    if (input.action === 'clear')
        return null;
    const base = { source: 'user-registration' as const, questionKey: question.key, evidenceId: question.evidenceId, photoSHA: question.photoSHA, taskId: question.taskId, frameSHA: question.frameSHA, templateId: question.template.id };
    if (input.action === 'skip')
        return { ...base, status: 'skipped', group: { declarationSHA: question.group.declarationSHA, selectedBoardRef: null, regions: [] } };
    if (input.action !== 'register')
        throw Error('판 확인 동작을 선택하세요.');
    // Validate the actual four taps even when all regions are already answered independently.
    projectedRegionCorners(input.corners, square);
    const protectedKeys = new Set(independent.map(d => d.questionKey)), protectedPieces = new Set(independent.flatMap(d => d.status === 'registered' ? d.cells.map(c => c.pieceId) : []));
    const boards = question.group.boards ?? [];
    const inside = (p: GeometryPoint, b: NonNullable<RegistrationPlane['sourceRegion']>) => p.x >= b.x - 1e-9 && p.x <= b.x + b.width + 1e-9 && p.y >= b.y - 1e-9 && p.y <= b.y + b.height + 1e-9;
    const matching = boards.filter(b => b.sourceRegion && input.corners.every(p => inside(p, b.sourceRegion!)));
    const selected = boards.length && boards.every(b => b.sourceRegion) && matching.length === 1 ? matching[0] : null;
    const ambiguousPlane = boards.length > 0 && !selected;
    const regions = question.group.regions.filter(r => !protectedKeys.has(r.question.key)).map(region => {
        const identities = (region.question as RegistrationQuestion).registrationObjectBoards ?? {};
        const objects = region.question.objects.flatMap(o => {
            const explicit = identities[o.ref] ?? [];
            if (selected && (explicit.length > 0 && (explicit.length !== 1 || explicit[0] !== selected.ref) || o.center && !inside(o.center, selected.sourceRegion!)))
                return [];
            if (ambiguousPlane) {
                const { occupiedAddresses, ...rest } = o;
                return [{ ...rest, eligible: false }];
            }
            return [{ ...o, eligible: o.eligible && !protectedPieces.has(o.pieceId) }];
        });
        const q = { ...region.question, objects };
        try {
            return regionDecision(q, projectedRegionCorners(input.corners, region.corners));
        }
        catch {
            return { ...base, questionKey: q.key, templateId: q.template.id, status: 'skipped' as const };
        }
    });
    const claims = new Map<string, number>();
    for (const d of regions)
        if (d.status === 'registered')
            for (const c of d.cells)
                for (const key of ['ref:' + c.ref, 'piece:' + c.pieceId])
                    claims.set(key, (claims.get(key) ?? 0) + 1);
    for (const d of regions)
        if (d.status === 'registered') {
            const ambiguous = d.cells.filter(c => (claims.get('ref:' + c.ref) ?? 0) > 1 || (claims.get('piece:' + c.pieceId) ?? 0) > 1);
            d.cells = d.cells.filter(c => !ambiguous.includes(c));
            d.unresolvedRefs = [...new Set([...d.unresolvedRefs, ...ambiguous.map(c => c.ref)])];
        }
    return { ...base, status: 'registered', corners: structuredClone(input.corners), cells: [], unresolvedRefs: [], group: { declarationSHA: question.group.declarationSHA, selectedBoardRef: selected?.ref ?? null, regions } };
}
export function makePhotoBoardDecision(question: BoardQuestion, input: BoardAnswerInput, independent: readonly UserBoardDecision[] = []): UserBoardDecision | null {
    const group = groupedQuestion(question);
    return group ? makeGroupedBoardDecision(group, input, independent) : makeBoardDecision(question, input);
}
/** Uniform replay/readout iterator; the marker itself has no canonical region cells. */
export function photoBoardRegionDecisions(decision: UserBoardDecision): readonly UserBoardDecision[] {
    return groupedDecision(decision)?.group.regions ?? [decision];
}
