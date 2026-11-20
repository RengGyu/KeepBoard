/** Finite degree readings may span one turn either side of the canonical turn. */
export function validAngleDegrees(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > -360 &&
    value < 720
  );
}

/** Preserve canonical floating-point values exactly; only equivalent turns are reduced. */
export function normalizeAngleDegrees(value: unknown): number | undefined {
  if (!validAngleDegrees(value)) return undefined;
  if (value === 0) return 0; // Deliberately turn -0 into +0.
  if (value > 0 && value < 360) return value;
  const remainder = value % 360;
  if (remainder === 0) return 0;
  const normalized = remainder < 0 ? remainder + 360 : remainder;
  return normalized === 360 ? 0 : normalized; // A negative subnormal can round up to one full turn.
}
