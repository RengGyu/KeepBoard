import type { GenericRecord } from "./genericRecord";
import type { StoredSpatialPiece } from "./spatialObservation";
import type { SpatialAddress } from "./spatialDefinition";
import {
  spatialSlotIssues,
  type SlotClaim,
  type SpatialSlotDeclaration,
} from "./spatialSlotPolicy";

/** Current-record projection only; raw receipts/snapshots are never rewritten.
 * Unchanged records and pieces are reused. Manual fields retain precedence. */
export function normalizeSpatialSlotRecord(
  record: GenericRecord,
  declarations: readonly SpatialSlotDeclaration[],
): GenericRecord {
  if (
    !declarations.length ||
    !record.pieces.some(
      (piece) => piece.spatial || piece.spatialAlternatives?.length,
    )
  )
    return record;
  const claims: SlotClaim[] = [],
    states = new Map<
      string,
      {
        original: StoredSpatialPiece;
        spatial: StoredSpatialPiece;
        anchor: SpatialAddress | null;
        covered: SpatialAddress[] | null;
      }
    >();
  for (const piece of record.pieces)
    for (const [index, original] of [
      piece.spatial,
      ...(piece.spatialAlternatives ?? []),
    ].entries()) {
      if (!original?.resolved || !original.board || !original.placement)
        continue;
      const q = original.resolved;
      if (
        !declarations.some(
          (d) =>
            d.frameSHA === q.frameSHA &&
            d.areaId === q.templateAreaId &&
            d.fieldKey === q.fieldKey,
        )
      )
        continue;
      const key = piece.id + ":" + index;
      if (original.manualOverride) {
        if (original.slotValidation) {
          const spatial = { ...original };
          delete spatial.slotValidation;
          states.set(key, {
            original,
            spatial,
            anchor: q.anchor,
            covered: q.covered,
          });
        }
        continue;
      }
      const previous = original.slotValidation;
      const s = previous
        ? {
            ...original,
            placement: structuredClone(previous.originalPlacement),
            resolved: {
              ...q,
              anchor: structuredClone(previous.originalAnchor),
              covered: structuredClone(previous.originalCovered),
            },
          }
        : original;
      if (previous) delete s.slotValidation;
      const effective = s.resolved!,
        anchor = Object.hasOwn(s, "manualAnchor")
          ? (s.manualAnchor ?? null)
          : effective.anchor,
        covered = Object.hasOwn(s, "manualCovered")
          ? (s.manualCovered ?? null)
          : effective.covered;
      const slots = [
        ...new Map(
          [anchor, ...(covered ?? [])]
            .filter((slot): slot is SpatialAddress => !!slot)
            .map((slot) => [slot.slotId, slot]),
        ).values(),
      ];
      const targets = slots.flatMap((slot) => {
        const policy = declarations.find(
          (d) =>
            d.frameSHA === effective.frameSHA &&
            d.areaId === effective.templateAreaId &&
            d.fieldKey === effective.fieldKey &&
            d.slotId === slot.slotId &&
            d.x === slot.x &&
            d.y === slot.y &&
            d.w === slot.w &&
            d.h === slot.h,
        );
        return policy ? [{ declaration: policy, address: slot.address }] : [];
      });
      states.set(key, {
        original,
        spatial: s,
        anchor: effective.anchor,
        covered: effective.covered,
      });
      if (targets.length)
        claims.push({
          key,
          physicalKey: piece.id,
          observationRef: s.observationRef,
          boardKey: JSON.stringify([
            s.source.taskId,
            s.source.evidenceId,
            s.source.imageSHA,
            s.board!.ref,
            s.source.partition,
            s.source.ownerId,
          ]),
          quantity: piece.quantity,
          componentId: piece.componentId,
          rotation: Object.hasOwn(s, "manualRotationDegrees")
            ? (s.manualRotationDegrees ?? null)
            : s.placement!.boardRotationDegrees,
          targets,
        });
    }
  const issues = spatialSlotIssues(claims);
  for (const [key, reasons] of issues) {
    const state = states.get(key)!,
      s =
        state.spatial === state.original
          ? structuredClone(state.spatial)
          : state.spatial;
    state.spatial = s;
    s.slotValidation = {
      version: "spatial-slot-validation-v1",
      observationRef: s.observationRef,
      originalPlacement: structuredClone(s.placement!),
      originalAnchor: structuredClone(state.anchor),
      originalCovered: structuredClone(state.covered),
      issues: reasons,
    };
    s.placement!.anchorAddress = null;
    s.placement!.coveredAddresses = null;
    s.placement!.coverageComplete = null;
    for (const reason of new Set(reasons.map((issue) => issue.reason)))
      for (const field of [
        "anchorAddress",
        "coveredAddresses",
        "coverageComplete",
      ])
        if (
          !s.placement!.unknowns.some(
            (value) => value.field === field && value.reason === reason,
          )
        )
          s.placement!.unknowns.push({ field, reason });
    s.resolved!.anchor = null;
    s.resolved!.covered = null;
  }
  const changes = new Map(
    [...states]
      .filter(
        ([, state]) =>
          state.spatial !== state.original &&
          JSON.stringify(state.spatial) !== JSON.stringify(state.original),
      )
      .map(([key, state]) => [key, state.spatial]),
  );
  if (!changes.size) return record;
  return {
    ...record,
    pieces: record.pieces.map((piece) => {
      const primary = changes.get(piece.id + ":0"),
        alternatives = piece.spatialAlternatives?.map(
          (spatial, index) =>
            changes.get(piece.id + ":" + (index + 1)) ?? spatial,
        );
      if (
        !primary &&
        (!alternatives ||
          alternatives.every(
            (spatial, index) => spatial === piece.spatialAlternatives![index],
          ))
      )
        return piece;
      return {
        ...piece,
        ...(primary ? { spatial: primary } : {}),
        ...(alternatives ? { spatialAlternatives: alternatives } : {}),
      };
    }),
  };
}
