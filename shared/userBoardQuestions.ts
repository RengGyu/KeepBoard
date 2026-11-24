import type { SceneEntity } from "./restorationScene";
import type { Assertion, Session } from "./types";
import type { ObservationReceipt } from "./lightweightRecognition";
import type {
  BoardQuestion,
  RegistrationObject,
  UserBoardDecision,
} from "./userBoardTypes";
import type { GenericPiece } from "./genericRecord";
import type { SpatialPlacement } from "./spatialObservation";
import { validateSpatialResult } from "./spatialObservation";
import { readingInteractionSource } from "./readingInteraction";
import { mapObservationRegion } from "./photoGeometry";
import { sceneCanonical, sceneDigest } from "./restorationIdentity";
import { liveRecordingAssertions } from "./currentRecording";
import { templatesForRequest } from "./userBoardTemplates";
import { registrationModelAddress } from "./userBoardModelAddress";
import {
  registrationGroupsForRequest,
  groupBoardQuestions,
  groupedDecision,
  makePhotoBoardDecision,
  type RegistrationQuestion,
} from "./userBoardGroups";

type RequestTemplate = ReturnType<typeof templatesForRequest>[number];
interface QuestionContext {
  question: BoardQuestion;
  receipt: ObservationReceipt;
  declaration: RequestTemplate;
  boardRefs: string[];
}
const record = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const sourceDigest = (r: ObservationReceipt) =>
  sceneDigest({
    request: {
      taskId: r.request.taskId,
      packId: r.request.packId,
      sourceSHA: r.request.sourceSHA,
      definitionSHA: r.request.definitionSHA,
      scope: r.request.scope,
      images: r.request.images,
      allowedComponents: r.request.allowedComponents,
      frames: r.request.spatial?.frames,
    },
    readerKind: r.reader.kind,
    transforms: r.transforms,
    spatial: r.hostedWire?.spatial,
    physicalUnits: r.hostedWire?.physicalUnits,
    observations: r.result.observations.map((o) => ({
      ref: o.ref,
      imageIndex: o.imageIndex,
      panelRef: o.panelRef,
      componentId: o.componentId,
      bbox: o.bbox,
      quantity: o.quantity,
    })),
    completion: r.result.completion,
  });

function validReceiptSource(r: ObservationReceipt): boolean {
  return (
    !!r?.request?.scope &&
    Array.isArray(r.request.images) &&
    !!r.reader?.kind &&
    Array.isArray(r.result?.observations) &&
    record(r.componentRefs) &&
    Array.isArray(r.transforms)
  );
}

/** Only a null direction may be substituted to test whether the original board otherwise passes. */
function missingDirectionRefs(
  receipt: ObservationReceipt,
  declaration: RequestTemplate,
): string[] {
  const raw = receipt.hostedWire?.spatial as any;
  return raw.boardInstances.flatMap((board: any, index: number) => {
    if (
      !record(board) ||
      raw.boardInstances.filter(
        (candidate: any) => candidate?.ref === board.ref,
      ).length !== 1 ||
      board.orientationDegrees !== null ||
      board.templateFrameId !== declaration.frameId ||
      !Array.isArray(board.templateAreaIds) ||
      !board.templateAreaIds.some((id: string) =>
        declaration.areaIds.includes(id),
      )
    )
      return [];
    const trial = structuredClone(raw);
    trial.boardInstances[index].orientationDegrees = 0;
    const validated = validateSpatialResult(
      trial,
      receipt.request,
      receipt.result,
    );
    const accepted = validated.boardInstances.find(
      (candidate) => candidate.ref === board.ref,
    );
    return accepted?.templateFrameId === declaration.frameId &&
      accepted.bindingBasis === "visible-landmarks" &&
      accepted.orientationDegrees === 0
      ? [board.ref]
      : [];
  });
}
/**
 * A board the model matched to the declared frame and area but could not identify by landmarks.
 * It qualifies only if supplying the two values the user's four taps establish (direction and
 * identity) would make the original board pass validation unchanged otherwise.
 */
function unconfirmedBoardRefs(
  receipt: ObservationReceipt,
  declaration: RequestTemplate,
): string[] {
  const raw = receipt.hostedWire?.spatial as any;
  return raw.boardInstances.flatMap((board: any, index: number) => {
    if (
      !record(board) ||
      raw.boardInstances.filter(
        (candidate: any) => candidate?.ref === board.ref,
      ).length !== 1 ||
      board.orientationDegrees !== null ||
      board.bindingBasis !== "unknown" ||
      board.templateFrameId !== declaration.frameId ||
      !Array.isArray(board.templateAreaIds) ||
      !board.templateAreaIds.some((id: string) =>
        declaration.areaIds.includes(id),
      )
    )
      return [];
    const trial = structuredClone(raw);
    trial.boardInstances[index].orientationDegrees = 0;
    trial.boardInstances[index].bindingBasis = "visible-landmarks";
    const accepted = validateSpatialResult(
      trial,
      receipt.request,
      receipt.result,
    ).boardInstances.find((candidate) => candidate.ref === board.ref);
    return accepted?.templateFrameId === declaration.frameId &&
      accepted.orientationDegrees === 0
      ? [board.ref]
      : [];
  });
}
const registrableBoardRefs = (
  receipt: ObservationReceipt,
  declaration: RequestTemplate,
) => [
  ...new Set([
    ...missingDirectionRefs(receipt, declaration),
    ...unconfirmedBoardRefs(receipt, declaration),
  ]),
];
function rawPlacements(receipt: ObservationReceipt, ref: string): any[] {
  const raw = receipt.hostedWire?.spatial as any;
  return Array.isArray(raw?.placements)
    ? raw.placements.filter((p: any) => p?.observationRef === ref)
    : [];
}
function hasAddress(placement: SpatialPlacement | undefined) {
  return (
    !!placement &&
    (placement.anchorAddress !== null || !!placement.coveredAddresses?.length)
  );
}
function receiptContexts(receipt: ObservationReceipt, includeGroupRegions = false): QuestionContext[] {
  if (
    receipt?.result?.completion !== "complete" ||
    !receipt.request?.spatial ||
    !Array.isArray(receipt.result.observations) ||
    !record(receipt.componentRefs) ||
    !Array.isArray(receipt.transforms)
  )
    return [];
  const raw = receipt.hostedWire?.spatial as any;
  if (
    !record(raw) ||
    !Array.isArray(raw.boardInstances) ||
    !Array.isArray(raw.placements)
  )
    return [];
  const output: QuestionContext[] = [];
  const groups = includeGroupRegions ? registrationGroupsForRequest(receipt.request) : [];
  for (const declaration of templatesForRequest(receipt.request)) {
    const ownRefs = registrableBoardRefs(receipt, declaration);
    const boardRefs = ownRefs.length ? ownRefs : [...new Set(
      groups
        .filter(group => group.regions.some(region => region.templateId === declaration.template.id))
        .flatMap(group => registrableBoardRefs(receipt, group.anchor)),
    )];
    const reason = boardRefs.length
      ? "missing-direction"
      : raw.boardInstances.length === 0
        ? "missing-board"
        : undefined;
    if (!reason) continue;
    for (const [imageIndex] of receipt.request.images.entries()) {
      const source = readingInteractionSource(receipt, imageIndex);
      if (
        !source ||
        (receipt.sourceImageSHA && receipt.sourceImageSHA !== source.sourceSHA)
      )
        continue;
      const refs = boardRefs.filter((ref) =>
        raw.boardInstances.some(
          (b: any) => b.ref === ref && b.imageIndex === imageIndex,
        ),
      );
      if (reason === "missing-direction" && !refs.length) continue;
      const objects: RegistrationObject[] = [];
      for (const o of receipt.result.observations) {
        const pieceId = receipt.componentRefs[o.ref];
        if (
          o.imageIndex !== imageIndex ||
          !o.componentId ||
          !declaration.componentIds.includes(o.componentId) ||
          typeof pieceId !== "string" ||
          !pieceId ||
          Object.values(receipt.componentRefs).filter((id) => id === pieceId)
            .length !== 1
        )
          continue;
        const placements = rawPlacements(receipt, o.ref);
        // Never borrow an object explicitly assigned to another physical board or another area family.
        if (
          placements.length > 1 ||
          placements.some(
            (p) =>
              (p.boardInstanceRef !== null &&
                !refs.includes(p.boardInstanceRef)) ||
              (p.areaId !== null && !declaration.areaIds.includes(p.areaId)),
          )
        )
          continue;
        let center: RegistrationObject["center"] = null;
        try {
          const box = mapObservationRegion(
            o,
            receipt.request,
            receipt.transforms,
          );
          if (box)
            center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        } catch {
          /* An unproven crop mapping remains unlocated. */
        }
        const unit = receipt.hostedWire?.physicalUnits?.[o.ref];
        const single =
          (unit === "single" || (unit === undefined && o.quantity === 1)) &&
          (o.quantity === null || o.quantity === 1);
        const accepted = receipt.result.spatial?.placements.find(
          (p) => p.observationRef === o.ref,
        );
        const modelAddress = registrationModelAddress(receipt, o.ref, declaration.areaIds, refs);
        objects.push({
          ref: o.ref,
          pieceId,
          label: o.ref,
          componentId: o.componentId,
          quantity: o.quantity,
          center,
          ...(modelAddress ? {modelAddress} : {}),
          eligible: single && center !== null && !hasAddress(accepted),
        });
      }
      if (
        reason === "missing-board" &&
        !receipt.result.observations.some(
          (o) =>
            o.imageIndex === imageIndex &&
            o.componentId !== null &&
            declaration.componentIds.includes(o.componentId),
        )
      )
        continue;
      const question: RegistrationQuestion = {
        key:
          "photo-board:" +
          sceneDigest([
            receipt.request.taskId,
            source.evidenceId,
            source.sourceSHA,
            declaration.frameSHA,
            declaration.template.id,
          ]),
        reason,
        ...(includeGroupRegions ? {
          registrationBoardRefs: [...refs],
          registrationBoards: refs.map(ref => {
            const board = raw.boardInstances.find((candidate: any) => candidate.ref === ref);
            let sourceRegion = null;
            try {
              sourceRegion = mapObservationRegion(
                {imageIndex: board.imageIndex, panelRef: board.panelRef, bbox: board.sourceRegion} as ObservationReceipt['result']['observations'][number],
                receipt.request,
                receipt.transforms,
              );
            } catch {
              // An unproven board mapping cannot select a physical plane.
            }
            return {ref, sourceRegion};
          }),
          registrationObjectBoards: Object.fromEntries(objects.map(object => [
            object.ref,
            [...new Set(rawPlacements(receipt, object.ref).flatMap(placement =>
              typeof placement.boardInstanceRef === 'string' ? [placement.boardInstanceRef] : [],
            ))],
          ])),
        } : {}),
        evidenceId: source.evidenceId,
        photoSHA: source.sourceSHA,
        taskId: receipt.request.taskId,
        frameSHA: declaration.frameSHA,
        template: structuredClone(declaration.template),
        objects,
        cells: structuredClone(declaration.cells),
      };
      output.push({ question, receipt, declaration, boardRefs: refs });
    }
  }
  // An overlapping declaration family is ambiguous; do not choose its first template.
  return output.filter(
    (context) =>
      !output.some(
        (other) =>
          other !== context &&
          other.question.evidenceId === context.question.evidenceId &&
          other.question.photoSHA === context.question.photoSHA &&
          other.question.template.id !== context.question.template.id &&
          other.declaration.areaIds.some((id) =>
            context.declaration.areaIds.includes(id),
          ),
      ),
  );
}
/** Source-only trigger. Session qualification must still bind every ref to a live saved object. */
export function individualQuestionsForReceipt(
  receipt: ObservationReceipt,
): BoardQuestion[] {
  try {
    return receiptContexts(receipt).map((context) => context.question);
  } catch {
    return [];
  }
}
/** Grouped source-only replay path uses the same declared regions as the live UI. */
export function questionsForReceipt(receipt:ObservationReceipt):BoardQuestion[] {
  try {
    return groupBoardQuestions(receiptContexts(receipt, true).map(context => context.question), receipt.request);
  } catch {
    return [];
  }
}
function currentAssertions(session: Session, scopeKey: string): Assertion[] {
  const effective = session.gamePack
    ? liveRecordingAssertions(session, session.gamePack)
    : [
        ...new Map(
          session.assertions
            .filter((a) => a.status === "accepted" && a.basis !== "rule")
            .map((a) => [sceneCanonical([a.ownerId ?? null, a.field]), a]),
        ).values(),
      ];
  return effective.filter((a) => (a.ownerId ?? "public") === scopeKey);
}
function pieces(assertion: Assertion): GenericPiece[] {
  const value = assertion.value as any;
  return value?.version === "game-component-record-v1" &&
    Array.isArray(value.pieces)
    ? value.pieces
    : [];
}
/** A pending low result is never a final save. The completion snapshot pins the actual source body. */
function finalSourcePins(
  session: Session,
  scopeKey: string,
  digest = sourceDigest,
): Set<string> {
  const pins = new Set<string>();
  for (const intent of session.saveIntents ?? []) {
    if (
      intent.scopeKey !== scopeKey ||
      (intent.staged && !intent.staged.final) ||
      !intent.completionSnapshotId ||
      (session.stage !== "restore" &&
        intent.captureEpoch !== session.captureEpoch)
    )
      continue;
    const jobId = intent.staged?.final?.jobId ?? intent.jobId;
    const snapshot = session.snapshots.find(
      (s) =>
        s.id === intent.completionSnapshotId &&
        s.saveIntentId === intent.id &&
        s.analysisJobId === jobId,
    );
    if (!snapshot || !jobId) continue;
    const rows = snapshot.assertions
      .filter((a) => a.status === "accepted" && a.analysisJobId === jobId)
      .flatMap((a) => a.observationReceipts ?? [])
      .filter(validReceiptSource);
    for (const r of rows) {
      if (session.stage !== "restore") {
        const latest = [...(session.saveIntents ?? [])]
          .reverse()
          .find(
            (candidate) =>
              candidate.scopeKey === scopeKey &&
              candidate.evidenceIds.some((id) =>
                r.request.images.some(
                  (image) =>
                    image.evidenceId === id ||
                    session.evidence.some(
                      (photo) =>
                        photo.id === id &&
                        photo.sourceEvidenceId === image.evidenceId,
                    ),
                ),
              ),
          );
        if (latest?.id !== intent.id) continue;
      }
      if (
        r.request.scope.captureEpoch !== intent.captureEpoch ||
        (r.request.scope.ownerId ?? "public") !== scopeKey ||
        r.request.definitionSHA !== intent.definitionSHA ||
        r.request.sourceSHA !== intent.sourceSHA ||
        !r.request.images.every(
          (image) =>
            intent.evidenceIds.includes(image.evidenceId) ||
            intent.evidenceIds.some((id) =>
              session.evidence.some(
                (e) => e.id === id && e.sourceEvidenceId === image.evidenceId,
              ),
            ),
        )
      )
        continue;
      // When high exists for this source, a retained low receipt is not the effective final input.
      const high = rows.some(
        (candidate) =>
          candidate.result.completion === "complete" &&
          candidate.reader.kind === intent.reader.kind &&
          candidate.request.images.some((image) =>
            r.request.images.some(
              (other) => other.evidenceId === image.evidenceId,
            ),
          ),
      );
      if (
        (high && r.reader.kind !== intent.reader.kind) ||
        (!high &&
          intent.staged?.final?.sources.every((source) => source !== "low") &&
          r.reader.kind !== intent.reader.kind)
      )
        continue;
      pins.add(digest(r));
    }
  }
  return pins;
}
function manuallyLocated(piece: GenericPiece): boolean {
  return (
    !!piece.placement ||
    !!piece.stateTemplatePlacement ||
    !!piece.structureOverride ||
    [piece.spatial, ...(piece.spatialAlternatives ?? [])].some(
      (s) =>
        !!s &&
        (s.manualOverride === true ||
          ["manualAnchor", "manualCovered"].some((key) =>
            Object.hasOwn(s, key),
          )),
    )
  );
}
function sourceMatches(
  piece: GenericPiece,
  context: QuestionContext,
  scopeKey: string,
): boolean {
  const s = piece.spatial;
  if (!s) return piece.evidenceId === context.question.evidenceId;
  return (
    s.source.taskId === context.question.taskId &&
    s.source.evidenceId === context.question.evidenceId &&
    s.source.imageSHA === context.question.photoSHA &&
    (s.source.ownerId ?? "public") === scopeKey
  );
}
function occupiedAddresses(
  piece: GenericPiece,
  context: QuestionContext,
): string[] {
  const s = piece.spatial,
    q = s?.resolved;
  // A board-family question can cover several player boards. Only explicitly matching
  // board refs and frame/area provide existing canonical occupancy; photo centers let
  // the projection count only the physical board selected by the user's corners.
  if (
    !s ||
    !q ||
    q.frameSHA !== context.question.frameSHA ||
    !context.declaration.areaIds.includes(q.templateAreaId) ||
    !context.boardRefs.some(
      (ref) =>
        s.board?.ref === ref ||
        s.board?.ref === context.question.taskId + ":" + ref,
    )
  )
    return [];
  const anchor = Object.hasOwn(s, "manualAnchor") ? s.manualAnchor : q.anchor;
  const covered = Object.hasOwn(s, "manualCovered")
    ? s.manualCovered
    : q.covered;
  return [
    ...new Set(
      [anchor, ...(covered ?? [])].flatMap((address) =>
        address &&
        context.question.cells.some((cell) => cell.address === address.address)
          ? [address.address]
          : [],
      ),
    ),
  ];
}
/** The same key remains available after answer/skip so the user can correct or clear it. */
export function individualQuestionsForSession(
  session: Session,
  scopeKey: string,
  grouped = false,
): BoardQuestion[] {
  const digests = new Map<ObservationReceipt, string>(),
    digest = (r: ObservationReceipt) => {
      let value = digests.get(r);
      if (value === undefined) {
        value = sourceDigest(r);
        digests.set(r, value);
      }
      return value;
    };
  const assertions = currentAssertions(session, scopeKey),
    pins = finalSourcePins(session, scopeKey, digest),
    receipts = new Map<string, ObservationReceipt[]>();
  if (!pins.size) return [];
  for (const a of assertions)
    for (const r of a.observationReceipts ?? []) {
      if (
        !validReceiptSource(r) ||
        (r.request?.scope?.ownerId ?? "public") !== scopeKey ||
        !pins.has(digest(r))
      )
        continue;
      const key = sceneCanonical([
        r.request.taskId,
        r.request.scope,
        r.request.images,
      ]);
      receipts.set(key, [...(receipts.get(key) ?? []), r]);
    }
  const output: BoardQuestion[] = [];
  for (const rows of receipts.values()) {
    const receiptOutput:BoardQuestion[]=[];
    if (new Set(rows.map(digest)).size !== 1) continue;
    const receipt = rows[0];
    let contexts: QuestionContext[];
    try {
      contexts = receiptContexts(receipt,grouped);
    } catch {
      continue;
    }
    for (const context of contexts) {
      const q = context.question,
        photo = session.evidence.find((e) => e.id === q.evidenceId);
      if (
        !photo ||
        photo.captureEpoch !== receipt.request.scope.captureEpoch ||
        (photo.ownerId ?? "public") !== scopeKey
      )
        continue;
      const objects = q.objects.flatMap((object) => {
        const sourceIds = new Set(
          rows
            .map((row) => row.componentRefs[object.ref])
            .filter((id): id is string => typeof id === "string"),
        );
        if (sourceIds.size !== 1 || !sourceIds.has(object.pieceId)) return [];
        const bindings = assertions.flatMap((a) =>
          pieces(a)
            .filter(
              (piece) =>
                piece.id === object.pieceId &&
                sourceMatches(piece, context, scopeKey),
            )
            .map((piece) => ({ a, piece })),
        );
        if (bindings.length !== 1) return [];
        const { piece } = bindings[0],
          addresses = occupiedAddresses(piece, context);
        const conflicting = [
          piece.spatial,
          ...(piece.spatialAlternatives ?? []),
        ].some(
          (s) =>
            s?.board &&
            s.board.templateFrameId &&
            (s.source.taskId !== q.taskId ||
              s.resolved?.frameSHA !== q.frameSHA ||
              !context.boardRefs.some(
                (ref) =>
                  s.board?.ref === ref || s.board?.ref === q.taskId + ":" + ref,
              )),
        );
        const acceptedAddress =
          !!piece.spatial?.resolved?.anchor ||
          !!piece.spatial?.resolved?.covered?.length;
        return [
          {
            ...object,
            label: piece.label || object.label,
            quantity: piece.quantity,
            eligible:
              object.eligible &&
              !manuallyLocated(piece) &&
              !acceptedAddress &&
              !conflicting &&
              piece.quantity === 1 &&
              piece.componentId === object.componentId,
            ...(addresses.length && object.center
              ? { occupiedAddresses: addresses }
              : {}),
          },
        ];
      });
      const liveSource = assertions.some(
        (a) =>
          (a.observationReceipts ?? []).some(
            (r) => validReceiptSource(r) && digest(r) === digest(receipt),
          ) &&
          (pieces(a).some(
            (piece) =>
              Object.values(receipt.componentRefs).includes(piece.id) &&
              sourceMatches(piece, context, scopeKey),
          ) ||
            (receipt.result.observations.length === 0 &&
              (a.value as any)?.version === "game-component-record-v1" &&
              pieces(a).length === 0)),
      );
      if (liveSource) receiptOutput.push({ ...q, objects });
    }
    const prior: UserBoardDecision[] = session.restoration && record(session.restoration)
      ? (session.restoration as any).partitions?.[scopeKey]?.photoBoardDecisions ?? [] : [];
    const independent = prior.filter(decision => !groupedDecision(decision)).map(decision => decision.questionKey);
    output.push(...(grouped ? groupBoardQuestions(receiptOutput, receipt.request, independent) : receiptOutput));
  }
  return [...new Map(output.map((q) => [q.key, q])).values()];
}
export function questionsForSession(session:Session,scopeKey:string):BoardQuestion[] {
  return individualQuestionsForSession(session,scopeKey,true);
}
/** Recompute derived cells from verified current questions; never hydrate caller-supplied cells. */
export function reprojectPhotoBoardDecisions(
  session: Session,
  scopeKey: string,
  previous: readonly UserBoardDecision[],
): UserBoardDecision[] {
  if (!previous.length) return [];
  const questions = [...questionsForSession(session, scopeKey),...individualQuestionsForSession(session,scopeKey)],
    output: UserBoardDecision[] = [];
  for (const decision of previous) {
    const q = questions.find((q) => q.key === decision.questionKey);
    if (
      !q ||
      decision.source !== "user-registration" ||
      decision.evidenceId !== q.evidenceId ||
      decision.photoSHA !== q.photoSHA ||
      decision.taskId !== q.taskId ||
      decision.frameSHA !== q.frameSHA ||
      decision.templateId !== q.template.id
    )
      continue;
    try {
      const next = makePhotoBoardDecision(
        q,
        decision.status === "skipped"
          ? { action: "skip" }
          : { action: "register", corners: decision.corners },
        previous.filter(d=>!groupedDecision(d)),
      );
      if (next) output.push(next);
    } catch {
      /* Invalid prior user geometry never becomes an observed address. */
    }
  }
  return output;
}

function validDecisionGroup(value: unknown, parent: Record<string, any>): boolean {
  if (!record(value) ||
      Object.keys(value).filter(key => key !== 'selectedBoardRef').sort().join(',') !== 'declarationSHA,regions' ||
      !/^[a-f0-9]{64}$/.test(value.declarationSHA) ||
      !Array.isArray(value.regions) || value.regions.length > 32) return false;
  if (Object.hasOwn(value, 'selectedBoardRef') && value.selectedBoardRef !== null &&
      (typeof value.selectedBoardRef !== 'string' || !value.selectedBoardRef || value.selectedBoardRef.length > 300)) return false;
  return value.regions.every((decision: unknown) => validUserBoardDecision(decision, true)) &&
    new Set(value.regions.map((decision: UserBoardDecision) => decision.questionKey)).size === value.regions.length &&
    value.regions.every((decision: UserBoardDecision) =>
      ['evidenceId', 'photoSHA', 'taskId', 'frameSHA'].every(key => (decision as any)[key] === parent[key]),
    );
}

export function validUserBoardDecision(
  value: unknown,
  derivedRegion = false,
): value is UserBoardDecision {
  if (!record(value)) return false;
  const base = [
    "source",
    "questionKey",
    "evidenceId",
    "photoSHA",
    "taskId",
    "templateId",
    "frameSHA",
    "status",
  ];
  if (Object.hasOwn(value,"group")) {
    if (derivedRegion || !validDecisionGroup(value.group, value)) return false;
    base.push("group");
  }
  const keys =
    value.status === "registered"
      ? [...base, "corners", "cells", "unresolvedRefs"]
      : base;
  const text = (v: unknown): v is string =>
    typeof v === "string" && v.length > 0 && v.length <= 300;
  if (
    Object.keys(value).length !== keys.length ||
    !keys.every((key) => Object.hasOwn(value, key)) ||
    value.source !== "user-registration" ||
    !["registered", "skipped"].includes(value.status) ||
    !["questionKey", "evidenceId", "taskId", "templateId"].every((key) =>
      text(value[key]),
    ) ||
    !["photoSHA", "frameSHA"].every(
      (key) =>
        typeof value[key] === "string" && /^[a-f0-9]{64}$/.test(value[key]),
    )
  )
    return false;
  if (value.status === "skipped") return true;
  return (
    Array.isArray(value.corners) &&
    value.corners.length === 4 &&
    value.corners.every(
      (p: any) =>
        record(p) &&
        Object.keys(p).sort().join(",") === "x,y" &&
        [p.x, p.y].every(
          (n) =>
            typeof n === "number" && Number.isFinite(n) && (derivedRegion || (n >= 0 && n <= 1)),
        ),
    ) &&
    Array.isArray(value.cells) &&
    value.cells.length <= 512 &&
    value.cells.every(
      (c: any) =>
        record(c) &&
        Object.keys(c).filter((key) => key !== "reason").sort().join(",") ===
          "address,column,pieceId,ref,row,slotId" &&
        (!Object.hasOwn(c, "reason") || ["model-and-user-agree", "user-geometry-inset"].includes(c.reason)) &&
        ["ref", "pieceId", "address"].every((key) => text(c[key])) &&
        (c.slotId === null || text(c.slotId)) &&
        Number.isSafeInteger(c.row) &&
        c.row > 0 &&
        Number.isSafeInteger(c.column) &&
        c.column > 0,
    ) &&
    new Set(value.cells.map((c: any) => c.ref)).size === value.cells.length &&
    new Set(value.cells.map((c: any) => c.pieceId)).size ===
      value.cells.length &&
    Array.isArray(value.unresolvedRefs) &&
    value.unresolvedRefs.every(text) &&
    new Set(value.unresolvedRefs).size === value.unresolvedRefs.length &&
    !value.unresolvedRefs.some((ref: string) =>
      value.cells.some((c: any) => c.ref === ref),
    )
  );
}

/** Closed to the current scope graph: a photo/task/ref cannot attach to a foreign piece ID. */
export function photoBoardDecisionsClosed(
  decisions: unknown,
  entities: readonly SceneEntity[],
  derivedRegion = false,
): boolean {
  if (
    !Array.isArray(decisions) ||
    !decisions.every(d=>validUserBoardDecision(d,derivedRegion)) ||
    new Set(decisions.map((d) => d.questionKey)).size !== decisions.length
  )
    return false;
  return decisions.every((decision) => {
    const group=groupedDecision(decision);
    if(group && !photoBoardDecisionsClosed(group.group.regions,entities,true))return false;
    const source = entities.filter((entity) =>
      entity.observations.some(
        (ref) =>
          ref.taskId === decision.taskId &&
          ref.evidenceId === decision.evidenceId &&
          ref.sourceSHA === decision.photoSHA,
      ),
    );
    // An empty decision adds no entity/cell refs. Its actual receipt is verified
    // by questionsForSession before commands and on every scene reprojection.
    if (!source.length)
      return (
        decision.status === "skipped" ||
        (decision.cells.length === 0 && decision.unresolvedRefs.length === 0)
      );
    if (decision.status === "skipped") return true;
    const hasRef = (entity: SceneEntity, ref: string) =>
      entity.observations.some(
        (observation) =>
          observation.taskId === decision.taskId &&
          observation.evidenceId === decision.evidenceId &&
          observation.sourceSHA === decision.photoSHA &&
          observation.observationRef === ref,
      );
    return (
      decision.cells.every((cell) =>
        source.some(
          (entity) =>
            entity.bindings.some(
              (binding) => binding.pieceId === cell.pieceId,
            ) && hasRef(entity, cell.ref),
        ),
      ) &&
      decision.unresolvedRefs.every((ref) =>
        source.some((entity) => hasRef(entity, ref)),
      )
    );
  });
}
