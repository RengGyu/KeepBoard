import type { Session } from "../shared/types";
import type { GenericRecord } from "../shared/genericRecord";
import { normalizeSpatialSlotRecord } from "../shared/spatialSlotRecord";
import { spatialSlotDeclarationsForFrames } from "./spatialSlotDeclarations";

export function projectSpatialSlotRecord(record: GenericRecord): GenericRecord {
  const frames = record.pieces.flatMap((piece) =>
    [piece.spatial, ...(piece.spatialAlternatives ?? [])].flatMap((spatial) =>
      spatial?.resolved ? [spatial.resolved.frameSHA] : [],
    ),
  );
  return frames.length
    ? normalizeSpatialSlotRecord(
        record,
        spatialSlotDeclarationsForFrames(frames),
      )
    : record;
}
/** Current assertions only. Historical snapshot objects and raw receipts stay intact. */
export function normalizeCurrentSpatialSlotRecords(session: Session) {
  session.assertions = session.assertions.map((assertion) => {
    const record = assertion.value as unknown as GenericRecord;
    if (
      record?.version !== "game-component-record-v1" ||
      !Array.isArray(record.pieces) ||
      !record.pieces.some(
        (piece) => piece.spatial || piece.spatialAlternatives?.length,
      )
    )
      return assertion;
    const value = projectSpatialSlotRecord(record);
    return value === record ? assertion : { ...assertion, value: value as any };
  });
}
