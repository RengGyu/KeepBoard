import type { ObservationReceipt } from "./lightweightRecognition";
import { mapObservationRegion } from "./photoGeometry";
import { readingInteractionSource } from "./readingInteraction";
import { validateSpatialResult } from "./spatialObservation";

const record = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** An explicit original anchor, qualified without inventing a board or changing its address. */
export function registrationModelAddress(
  receipt: ObservationReceipt,
  ref: string,
  allowedAreaIds: string[],
  allowedBoardRefs: string[],
): string | null {
  try {
    const raw = receipt.hostedWire?.spatial;
    if (
      !receipt.request.spatial ||
      receipt.result.completion !== "complete" ||
      !record(raw) ||
      !Array.isArray(raw.placements) ||
      !Array.isArray(raw.boardInstances)
    )
      return null;
    const observations = receipt.result.observations.filter(
      (o) => o.ref === ref,
    );
    if (observations.length !== 1) return null;
    const observation = observations[0],
      pieceId = receipt.componentRefs[ref];
    if (
      !observation.componentId ||
      !receipt.request.allowedComponents.includes(observation.componentId) ||
      typeof pieceId !== "string" ||
      !pieceId ||
      Object.values(receipt.componentRefs).filter((id) => id === pieceId)
        .length !== 1 ||
      observation.quantity !== 1
    )
      return null;
    const unit = receipt.hostedWire?.physicalUnits?.[ref];
    if (unit !== undefined && unit !== "single") return null;
    const source = readingInteractionSource(receipt, observation.imageIndex);
    if (
      !source ||
      (receipt.sourceImageSHA && receipt.sourceImageSHA !== source.sourceSHA) ||
      !mapObservationRegion(observation, receipt.request, receipt.transforms)
    )
      return null;
    const placements = raw.placements.filter((p) => p?.observationRef === ref);
    if (placements.length !== 1) return null;
    const placement = placements[0];
    if (
      placement.namespace !== "area-slots" ||
      typeof placement.anchorAddress !== "string" ||
      !allowedAreaIds.includes(placement.areaId) ||
      !allowedBoardRefs.includes(placement.boardInstanceRef) ||
      placement.coverageComplete === false ||
      !Array.isArray(placement.unknowns) ||
      placement.unknowns.some((u: any) =>
        ["anchorAddress", "areaId", "boardInstanceRef"].includes(u?.field),
      )
    )
      return null;
    const boards = raw.boardInstances.filter(
      (b) => b?.ref === placement.boardInstanceRef,
    );
    if (boards.length !== 1) return null;
    const board = boards[0];
    if (
      board.imageIndex !== observation.imageIndex ||
      board.bindingBasis !== "visible-landmarks" ||
      !Array.isArray(board.templateAreaIds) ||
      !board.templateAreaIds.includes(placement.areaId)
    )
      return null;
    const frames = receipt.request.spatial.frames.filter(
      (f) => f.id === board.templateFrameId,
    );
    if (frames.length !== 1) return null;
    const areas = frames[0].areas.filter((a) => a.id === placement.areaId);
    if (
      areas.length !== 1 ||
      areas[0].mode !== "slot" ||
      areas[0].addressing.kind !== "row-column" ||
      !areas[0].acceptedComponents.includes(observation.componentId)
    )
      return null;

    // Null is the only missing board fact temporarily substituted for qualification.
    // The receipt and its explicit anchor remain untouched; projection uses the user's corners.
    const trial = structuredClone(raw);
    if (board.orientationDegrees === null) {
      trial.boardInstances.find(
        (b: any) => b.ref === board.ref,
      ).orientationDegrees = 0;
    }
    const checked = validateSpatialResult(
      trial,
      receipt.request,
      receipt.result,
    );
    const acceptedBoard = checked.boardInstances.find(
      (b) => b.ref === board.ref,
    );
    if (
      !acceptedBoard ||
      acceptedBoard.templateFrameId !== board.templateFrameId ||
      acceptedBoard.bindingBasis !== "visible-landmarks" ||
      !acceptedBoard.templateAreaIds.includes(placement.areaId)
    )
      return null;
    const accepted = checked.placements.find((p) => p.observationRef === ref);
    if (
      !accepted ||
      accepted.namespace !== "area-slots" ||
      accepted.boardInstanceRef !== board.ref ||
      accepted.areaId !== placement.areaId ||
      accepted.anchorAddress === null ||
      accepted.coverageComplete === false ||
      (accepted.coveredAddresses !== null &&
        (accepted.coveredAddresses.length !== 1 ||
          accepted.coveredAddresses[0] !== accepted.anchorAddress)) ||
      areas[0].addresses.filter((a) => a.address === accepted.anchorAddress)
        .length !== 1
    )
      return null;
    const index = raw.placements.indexOf(placement);
    if (
      checked.deferred.some(
        (d) =>
          d.section === "placements" &&
          d.index === index &&
          !["normalized-anchor-slot-id", "normalized-covered-slot-id"].includes(
            d.reason,
          ),
      )
    )
      return null;
    return accepted.anchorAddress;
  } catch {
    return null;
  }
}
