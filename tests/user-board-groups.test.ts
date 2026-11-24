import test from 'node:test';
import assert from 'node:assert/strict';
import { groupedFixture } from './fixtures/groupedBoard';
import { registrationGroupsForRequest, groupBoardQuestions, groupedQuestion, groupedDecision, makeGroupedBoardDecision, projectedRegionCorners } from '../shared/userBoardGroups';
import { questionsForReceipt, questionsForSession, individualQuestionsForReceipt, reprojectPhotoBoardDecisions, validUserBoardDecision, photoBoardDecisionsClosed } from '../shared/userBoardQuestions';
import { makeBoardDecision } from '../shared/userBoardProjection';
import { refreshRestorationState, applySceneCommands } from '../server/restorationState';
import { snapshotRestoration } from '../shared/restorationSnapshot';
import type { BoardQuestion, UserBoardDecision } from '../shared/userBoardTypes';
const points = [{ x: .5, y: .2 }, { x: .8, y: .2 }, { x: .8, y: .5 }, { x: .5, y: .5 }];
function grouped() { const f = groupedFixture(); const plans = registrationGroupsForRequest(f.receipt.request); assert.equal(plans.length, 1); const qs = questionsForReceipt(f.receipt); assert.equal(qs.length, 1); const q = groupedQuestion(qs[0]); assert(q); assert.equal(q.group.regions.length, 7); return { ...f, q }; }
test('declared printed-board regions become one anchor question with the existing wall reference and distinct original child keys', () => {
    const f = grouped(), before = JSON.stringify(f.receipt);
    assert.equal(f.q.template.reference, f.declaration.template.reference);
    assert.equal(new Set(f.q.group.regions.map(r => r.question.key)).size, 7);
    assert.equal(individualQuestionsForReceipt(f.receipt).length, 1);
    assert.equal(questionsForSession(f.session, 'public').length, 1);
    assert.equal(JSON.stringify(f.receipt), before);
});
test('declared child corners are projective, allow off-image extent, and reject crossed/horizon geometry without clipping', () => {
    const f = grouped();
    const r = f.q.group.regions.find(r => r.question.template.id === 'pattern-row-5')!;
    const c = projectedRegionCorners(points, r.corners);
    assert(c.every(p => p.x < .5));
    assert.throws(() => projectedRegionCorners([points[0], points[3], points[2], points[1]], r.corners));
    const outside = projectedRegionCorners([{ x: .1, y: .1 }, { x: .4, y: .1 }, { x: .4, y: .4 }, { x: .1, y: .4 }], r.corners);
    assert(outside.some(p => p.x < 0));
});
test('each area keeps its own address namespace; same physical ref claimed by overlapping regions is unresolved, never first-win', () => {
    const f = grouped();
    const a = f.q.group.regions[0];
    const cellQ = (key: string, ref: string): BoardQuestion => ({ ...a.question, key, template: { ...a.question.template, id: key, rows: 1, columns: 1 }, cells: [{ row: 1, column: 1, address: 'r1c1', slotId: null, capacity: 1 }], objects: [{ ref, pieceId: ref, label: ref, componentId: 'tiles', quantity: 1, center: { x: .65, y: .35 }, eligible: true }] });
    const q = { ...f.q, group: { ...f.q.group, regions: [{ question: cellQ('area-a', 'a'), corners: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }] }, { question: cellQ('area-b', 'b'), corners: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }] }] } };
    const d = makeGroupedBoardDecision(q, { action: 'register', corners: points })!;
    assert.equal(d.status, 'registered');
    assert.deepEqual(d.group.regions.map(r => r.status === 'registered' ? r.cells.map(c => [c.ref, c.address]) : []), [[['a', 'r1c1']], [['b', 'r1c1']]]);
    q.group.regions[1].question.objects = structuredClone(q.group.regions[0].question.objects);
    const duplicate = makeGroupedBoardDecision(q, { action: 'register', corners: points })!;
    assert(duplicate.group.regions.every(r => r.status === 'registered' && r.cells.length === 0 && r.unresolvedRefs.includes('a')));
});
test('off-image child projection retains original corner coordinates and only actual visible source centers', () => {
    const f = grouped();
    const q = f.q.group.regions.find(r => r.question.template.id === 'pattern-row-5')!;
    f.q.group.boards = [{ ref: 'board-1', sourceRegion: { x: 0, y: 0, width: 1, height: 1 } }];
    q.question.objects = [{ ref: 'visible', pieceId: 'visible', label: 'tile', componentId: 'tiles', quantity: 1, center: { x: .04, y: .368 }, eligible: true }];
    const d = makeGroupedBoardDecision(f.q, { action: 'register', corners: [{ x: .1, y: .1 }, { x: .4, y: .1 }, { x: .4, y: .4 }, { x: .1, y: .4 }] })!;
    const child = d.group.regions.find(r => r.questionKey === q.question.key)!;
    assert.equal(child.status, 'registered');
    if (child.status !== 'registered')
        throw Error();
    assert(child.corners.some(p => p.x < 0));
    assert.equal(child.cells[0]?.ref, 'visible');
    assert(validUserBoardDecision(d));
    assert(!validUserBoardDecision(child));
});
test('normal scene answer, edit, skip, clear, JSON reopen and snapshot preserve independent answers and original source bytes', () => {
    const f = grouped();
    refreshRestorationState(f.session, f.pack);
    const single = individualQuestionsForReceipt(f.receipt)[0];
    const prior = makeBoardDecision(single, { action: 'register', corners: points })!;
    const partition = () => (f.session.restoration as any).partitions.public;
    partition().photoBoardDecisions = [prior];
    const raw = JSON.stringify(f.receipt), snapshot = JSON.stringify(f.session.snapshots[0]);
    let n = 0;
    const answer = (action: 'register' | 'skip' | 'clear') => { const q = questionsForSession(f.session, 'public').find(q => groupedQuestion(q)); assert(q); applySceneCommands(f.session, f.pack, [{ kind: 'answer-photo-board', commandId: 'group-' + (++n), scopeKey: 'public', expectedSceneRevision: partition().semanticRevision, questionKey: q.key, answer: action === 'register' ? { action, corners: points } : { action } }]); };
    answer('register');
    assert.equal(partition().photoBoardDecisions.length, 2);
    assert.deepEqual(partition().photoBoardDecisions.find((d: UserBoardDecision) => d.questionKey === prior.questionKey), prior);
    const gd = groupedDecision(partition().photoBoardDecisions.find((d: UserBoardDecision) => groupedDecision(d)))!;
    assert(!gd.group.regions.some(d => d.questionKey === prior.questionKey));
    assert(validUserBoardDecision(gd));
    assert(photoBoardDecisionsClosed(partition().photoBoardDecisions, partition().entities));
    f.session = JSON.parse(JSON.stringify(f.session));
    refreshRestorationState(f.session, f.pack);
    assert.equal(partition().photoBoardDecisions.length, 2);
    assert(snapshotRestoration(f.session, f.session.assertions, f.session.evidence));
    answer('register');
    answer('skip');
    assert.equal(groupedDecision(partition().photoBoardDecisions.find((d: UserBoardDecision) => groupedDecision(d)))?.status, 'skipped');
    answer('clear');
    assert.deepEqual(partition().photoBoardDecisions, [prior]);
    assert.equal(JSON.stringify(f.receipt), raw);
    assert.equal(JSON.stringify(f.session.snapshots[0]), snapshot);
});
test('group declaration pins and actual current pieces are reverified; foreign refs or altered stored cells cannot survive reprojection', () => {
    const f = grouped();
    const d = makeGroupedBoardDecision(f.q, { action: 'register', corners: points })!;
    assert.equal(reprojectPhotoBoardDecisions(f.session, 'public', [d]).length, 1);
    d.group.declarationSHA = '0'.repeat(64);
    // Group key remains pinned; current declaration is reconstructed, not caller-supplied regions.
    const rebuilt = groupedDecision(reprojectPhotoBoardDecisions(f.session, 'public', [d])[0])!;
    assert.notEqual(rebuilt.group.declarationSHA, d.group.declarationSHA);
    const child = d.group.regions[0];
    if (child.status === 'registered')
        child.cells = [{ ref: 'foreign', pieceId: 'foreign', row: 1, column: 1, address: 'r1c1', slotId: null }];
    assert(!photoBoardDecisionsClosed([d], []));
});
test('a declared anchor remains the four-tap reference when only two child questions need answering; different physical boards/frames are never merged', () => {
    const f = grouped(), plan = registrationGroupsForRequest(f.receipt.request)[0];
    const children = f.q.group.regions.filter(r => r.question.template.id !== 'player-wall').slice(0, 2).map(r => r.question);
    const subset = groupBoardQuestions(children, f.receipt.request);
    assert.equal(subset.length, 1);
    const q = groupedQuestion(subset[0]);
    assert(q);
    assert.equal(q.group.regions.length, 2);
    assert.equal(q.template.reference, plan.anchor.template.reference);
    assert(!q.group.regions.some(r => r.question.template.id === 'player-wall'));
    const prior = makeBoardDecision(f.q.group.regions.find(r => r.question.template.id === 'player-wall')!.question, { action: 'register', corners: points })!;
    const d = makeGroupedBoardDecision(q, { action: 'register', corners: points }, [prior])!;
    assert(!d.group.regions.some(r => r.questionKey === prior.questionKey));
    const distinct = children.map((q, i) => ({ ...q, registrationBoardRefs: ['physical-' + i] }));
    assert.equal(groupBoardQuestions(distinct, f.receipt.request).length, 2);
    const multi = children.map(q => ({ ...q, registrationBoardRefs: ['physical-a', 'physical-b'] }));
    assert.equal(groupBoardQuestions(multi, f.receipt.request).length, 1);
    assert.equal(groupBoardQuestions([children[0], { ...children[1], frameSHA: '0'.repeat(64) }], f.receipt.request).length, 2);
});
test('a partially requested frame still uses its declared anchor reference, never undeclared or foreign-frame geometry', () => {
    const f = grouped();
    const request = structuredClone(f.receipt.request);
    const ids = new Set(['pattern-p1-row1', 'pattern-p2-row1', 'pattern-p3-row1', 'pattern-p4-row1', 'pattern-p1-row2', 'pattern-p2-row2', 'pattern-p3-row2', 'pattern-p4-row2']);
    for (const frame of request.spatial!.frames)
        frame.areas = frame.areas.filter(a => ids.has(a.id));
    const plan = registrationGroupsForRequest(request);
    assert.equal(plan.length, 1);
    assert.equal(plan[0].regions.length, 2);
    assert.equal(plan[0].anchor.template.id, 'player-wall');
    const children = f.q.group.regions.filter(r => ['pattern-row-1', 'pattern-row-2'].includes(r.question.template.id)).map(r => r.question);
    const questions = groupBoardQuestions(children, request);
    assert.equal(questions.length, 1);
    assert.equal(groupedQuestion(questions[0])!.group.regions.length, 2);
    request.spatial!.frames[0].sourceSHA = '0'.repeat(64);
    assert.equal(registrationGroupsForRequest(request).length, 0);
});
test('identical multi-board families bind only through four actual anchor taps in exactly one original source region', () => {
    const f = grouped();
    const regions = f.q.group.regions.slice(0, 2);
    const boards = [{ ref: 'upper', sourceRegion: { x: 0, y: 0, width: 1, height: .49 } }, { ref: 'lower', sourceRegion: { x: 0, y: .51, width: 1, height: .49 } }];
    const questions = regions.map((r, i) => ({ ...r.question, registrationBoardRefs: ['upper', 'lower'], registrationBoards: boards, registrationObjectBoards: { one: ['upper'], two: ['lower'] }, template: { ...r.question.template, rows: 1, columns: 1 }, cells: [{ row: 1, column: 1, address: 'r1c1', slotId: null, capacity: 1 }], objects: [{ ref: i ? 'two' : 'one', pieceId: i ? 'two' : 'one', label: 'tile', componentId: 'tiles', quantity: 1, center: { x: .5, y: .25 }, eligible: true }] }));
    const q = groupedQuestion(groupBoardQuestions(questions, f.receipt.request)[0]);
    assert(q);
    q.group.regions.forEach(r => r.corners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]);
    const d = makeGroupedBoardDecision(q, { action: 'register', corners: [{ x: .2, y: .1 }, { x: .8, y: .1 }, { x: .8, y: .4 }, { x: .2, y: .4 }] })!;
    assert.equal(d.group.selectedBoardRef, 'upper');
    assert.deepEqual(d.group.regions.flatMap(r => r.status === 'registered' ? r.cells.map(c => c.ref) : []), ['one']);
    q.group.boards = [boards[0], { ref: 'lower', sourceRegion: boards[0].sourceRegion }];
    const ambiguous = makeGroupedBoardDecision(q, { action: 'register', corners: [{ x: .2, y: .1 }, { x: .8, y: .1 }, { x: .8, y: .4 }, { x: .2, y: .4 }] })!;
    assert.equal(ambiguous.group.selectedBoardRef, null);
    assert(ambiguous.group.regions.every(r => r.status === 'registered' && r.cells.length === 0));
});
