import { normalizeAngleDegrees } from "./angle";
import type {
  LiteralObservation,
  ObservationRequest,
} from "./lightweightRecognition";
import type { SpatialPlacement, SpatialResult } from "./spatialObservation";
import { spatialArea } from "./spatialDefinition";
import { capacityComponentsForArea, countsTowardCapacity } from "./slotCapacityLayers";

export type SpatialSlotReason =
  | "capacity-exceeded"
  | "slot-direction-incompatible"
  | "slot-component-incompatible";
export interface SpatialSlotProvenance {
  assetPath: string;
  assetSHA: string;
  contentSHA: string;
  slotPointer: string;
  capacityPointer: string;
  directionPointers?: string[];
  directionReference?: string;
  directionReferenceForm?: "exact" | "asset-namespace-prefix";
  componentPointers?: string[];
}
export interface SpatialSlotDeclaration {
  frameSHA: string;
  areaId: string;
  fieldKey: string;
  slotId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  capacity: number;
  /** Only these components use up the capacity; others stack on the cell (policy slot-capacity-layers). */
  capacityComponentIds?: string[];
  direction?: number;
  componentIds?: string[];
  provenance: SpatialSlotProvenance;
}
export interface SpatialSlotIssue {
  reason: SpatialSlotReason;
  areaId: string;
  slotId: string;
  address: string;
  capacity: number;
  observedDemand: number;
  observedDemandIsLowerBound?: boolean;
  claimRefs: string[];
  declaration: SpatialSlotProvenance;
}
export interface SpatialSlotValidation {
  version: "spatial-slot-validation-v1";
  observationRef: string;
  originalPlacement: SpatialPlacement;
  issues: SpatialSlotIssue[];
}
export interface SlotClaim {
  key: string;
  physicalKey?: string;
  observationRef: string;
  boardKey: string;
  quantity: number | null;
  componentId: string | null;
  rotation: number | null;
  targets: { declaration: SpatialSlotDeclaration; address: string }[];
}
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const direction = (value: unknown) =>
  value === "upright" ? 0 : value === "upside-down" ? 180 : undefined;

/** Product-only declarations. Neither this metadata nor its provenance enters a model request. */
export function compileSpatialSlotDeclarations(
  asset: any,
  source: { assetPath: string; assetSHA: string; contentSHA: string },
): SpatialSlotDeclaration[] {
  const result: SpatialSlotDeclaration[] = [];
  for (const [areaIndex, area] of (asset.areas ?? []).entries())
    for (const [slotIndex, slot] of (area.slots ?? []).entries()) {
      if (
        !Number.isSafeInteger(slot.capacity) ||
        slot.capacity < 0 ||
        typeof slot.id !== "string" ||
        area.slots.filter((candidate: any) => candidate.id === slot.id)
          .length !== 1 ||
        ![slot.x, slot.y, slot.w, slot.h].every(finite)
      )
        continue;
      const base = `/areas/${areaIndex}/slots/${slotIndex}`,
        zoneMatches = Object.entries(area.zones ?? {}).filter(([, raw]) => {
          const zone = raw as any;
          return (
            typeof zone?.slotId === "string" &&
            (zone.slotId === slot.id ||
              (typeof asset.gameId === "string" &&
                asset.gameId + "-" + zone.slotId === slot.id))
          );
        });
      const directions = [
        ...(direction(slot.orientation) !== undefined
          ? [
              {
                value: direction(slot.orientation)!,
                pointer: base + "/orientation",
                reference: slot.id,
                form: "exact" as const,
              },
            ]
          : []),
        ...zoneMatches.flatMap(([id, raw]) => {
          const zone = raw as any,
            value = direction(zone.orientation);
          return value === undefined
            ? []
            : [
                {
                  value,
                  pointer: `/areas/${areaIndex}/zones/${id}/orientation`,
                  reference: zone.slotId,
                  form:
                    zone.slotId === slot.id
                      ? ("exact" as const)
                      : ("asset-namespace-prefix" as const),
                },
              ];
        }),
      ];
      const distinctDirections = new Set(directions.map((row) => row.value));
      const componentRows = [
        {
          value: slot.allowedComponentIds ?? slot.accepts,
          pointer:
            base +
            (slot.allowedComponentIds !== undefined
              ? "/allowedComponentIds"
              : "/accepts"),
        },
        ...zoneMatches.map(([id, raw]) => ({
          value: (raw as any).allowedComponentIds ?? (raw as any).accepts,
          pointer: `/areas/${areaIndex}/zones/${id}/${(raw as any).allowedComponentIds !== undefined ? "allowedComponentIds" : "accepts"}`,
        })),
      ].filter(
        (row) =>
          Array.isArray(row.value) &&
          row.value.length &&
          row.value.every((id: unknown) => typeof id === "string"),
      );
      const components =
        componentRows.length &&
        componentRows.every(
          (row) =>
            JSON.stringify(row.value) ===
            JSON.stringify(componentRows[0].value),
        )
          ? componentRows[0].value
          : undefined;
      result.push({
        frameSHA: source.assetSHA,
        areaId: area.id,
        fieldKey: area.field,
        slotId: slot.id,
        x: slot.x,
        y: slot.y,
        w: slot.w,
        h: slot.h,
        capacity: slot.capacity,
        ...(capacityComponentsForArea(asset.gameId, area.id)
          ? { capacityComponentIds: capacityComponentsForArea(asset.gameId, area.id)! }
          : {}),
        ...(distinctDirections.size === 1
          ? { direction: directions[0].value }
          : {}),
        ...(components ? { componentIds: [...components] } : {}),
        provenance: {
          assetPath: source.assetPath,
          assetSHA: source.assetSHA,
          contentSHA: source.contentSHA,
          slotPointer: base,
          capacityPointer: base + "/capacity",
          ...(distinctDirections.size === 1
            ? {
                directionPointers: directions.map((row) => row.pointer),
                directionReference: directions[0].reference,
                directionReferenceForm: directions[0].form,
              }
            : {}),
          ...(components
            ? { componentPointers: componentRows.map((row) => row.pointer) }
            : {}),
        },
      });
    }
  return result;
}

export function spatialSlotDemand(members: readonly Pick<SlotClaim, "quantity" | "physicalKey" | "key">[]) {
    const physical = new Map<string, bigint>();
    for (const claim of members) {
      const demand =
        typeof claim.quantity === "number" &&
        Number.isInteger(claim.quantity) &&
        claim.quantity > 0
          ? BigInt(claim.quantity)
          : 1n;
      const key = claim.physicalKey ?? claim.key,
        prior = physical.get(key);
      physical.set(key, prior === undefined || demand < prior ? demand : prior);
    }
    return [...physical.values()].reduce((sum, value) => sum + value, 0n);
}

/** Only originally overflowing cells can exclude explicitly ineligible claims. Overflow never elects a winner,
 * including chains of overlapping multicell footprints and input permutations. */
export function spatialSlotIssues(
  claims: readonly SlotClaim[],
): Map<string, SpatialSlotIssue[]> {
  const issues = new Map<string, SpatialSlotIssue[]>(),
    groups = new Map<
      string,
      {
        declaration: SpatialSlotDeclaration;
        address: string;
        claims: SlotClaim[];
      }
    >();
  const add = (claim: SlotClaim, issue: SpatialSlotIssue) => {
    const old = issues.get(claim.key) ?? [];
    if (
      !old.some(
        (row) =>
          row.reason === issue.reason &&
          row.slotId === issue.slotId &&
          row.areaId === issue.areaId,
      )
    )
      issues.set(claim.key, [...old, issue]);
  };
  const demandFields = (total: bigint) => {
    const maximum = BigInt(Number.MAX_SAFE_INTEGER);
    return {
      observedDemand: Number(total > maximum ? maximum : total),
      ...(total > maximum ? { observedDemandIsLowerBound: true } : {}),
    };
  };
  for (const claim of claims)
    for (const target of claim.targets) {
      if (!countsTowardCapacity(target.declaration.capacityComponentIds, claim.componentId)) continue;
      const p = target.declaration,
        key = JSON.stringify([claim.boardKey, p.frameSHA, p.areaId, p.slotId]),
        group = groups.get(key) ?? {
          declaration: p,
          address: target.address,
          claims: [],
        };
      if (!group.claims.some((old) => old.key === claim.key))
        group.claims.push(claim);
      groups.set(key, group);
    }
  const overflow = [...groups.values()].filter(
    (group) => spatialSlotDemand(group.claims) > BigInt(group.declaration.capacity),
  );
  // P1 never changes a claim in a cell that was not originally over capacity.
  for (const { declaration: p, address, claims: members } of overflow)
    for (const claim of members) {
      const reason =
        p.componentIds &&
        claim.componentId !== null &&
        !p.componentIds.includes(claim.componentId)
          ? "slot-component-incompatible"
          : p.direction !== undefined &&
              claim.rotation !== null &&
              normalizeAngleDegrees(claim.rotation - p.direction) === 180
            ? "slot-direction-incompatible"
            : undefined;
      if (reason)
        add(claim, {
          reason,
          areaId: p.areaId,
          slotId: p.slotId,
          address,
          capacity: p.capacity,
          ...demandFields(spatialSlotDemand(members)),
          claimRefs: [claim.observationRef],
          declaration: p.provenance,
        });
    }
  const ineligible = new Set(issues.keys());
  for (const { declaration: p, address, claims: members } of overflow) {
    const eligible = members.filter((claim) => !ineligible.has(claim.key)),
      total = spatialSlotDemand(eligible);
    if (total <= BigInt(p.capacity)) continue;
    const refs = [
      ...new Set(eligible.map((claim) => claim.observationRef)),
    ].sort();
    for (const claim of eligible)
      add(claim, {
        reason: "capacity-exceeded",
        areaId: p.areaId,
        slotId: p.slotId,
        address,
        capacity: p.capacity,
        ...demandFields(total),
        claimRefs: refs,
        declaration: p.provenance,
      });
  }
  return issues;
}

export function enforceSpatialSlotDeclarations(
  spatial: SpatialResult,
  request: ObservationRequest,
  observations: readonly LiteralObservation[],
  declarations: readonly SpatialSlotDeclaration[],
  indices?: ReadonlyMap<string, number>,
): SpatialResult {
  if (!request.spatial || !declarations.length) return spatial;
  const claims: SlotClaim[] = [];
  for (const p of spatial.placements) {
    const b = spatial.boardInstances.find(
        (board) => board.ref === p.boardInstanceRef,
      ),
      known =
        b?.templateFrameId && p.areaId
          ? spatialArea(request.spatial, b.templateFrameId, p.areaId)
          : undefined,
      o = observations.find((o) => o.ref === p.observationRef);
    if (p.namespace !== "area-slots" || !known || !o || !b) continue;
    const addresses = [
      ...new Set(
        [p.anchorAddress, ...(p.coveredAddresses ?? [])].filter(
          (address): address is string => address !== null,
        ),
      ),
    ];
    const targets = addresses.flatMap((address) => {
      const slot = known.area.addresses.find(
          (slot) => slot.address === address,
        ),
        policy =
          slot &&
          declarations.find(
            (d) =>
              d.frameSHA === known.frame.sourceSHA &&
              d.areaId === known.area.id &&
              d.fieldKey === known.area.fieldKey &&
              d.slotId === slot.slotId &&
              d.x === slot.x &&
              d.y === slot.y &&
              d.w === slot.w &&
              d.h === slot.h,
          );
      return policy ? [{ declaration: policy, address }] : [];
    });
    if (targets.length)
      claims.push({
        key: p.observationRef,
        observationRef: p.observationRef,
        boardKey: JSON.stringify([
          request.taskId,
          request.images[b.imageIndex]?.sha256,
          b.ref,
        ]),
        quantity: o.quantity,
        componentId: o.componentId,
        rotation: p.boardRotationDegrees,
        targets,
      });
  }
  const rejected = spatialSlotIssues(claims);
  if (!rejected.size) return spatial;
  const copy = structuredClone(spatial);
  copy.slotValidation = [];
  for (const [index, p] of copy.placements.entries()) {
    const issues = rejected.get(p.observationRef);
    if (!issues) continue;
    copy.slotValidation.push({
      version: "spatial-slot-validation-v1",
      observationRef: p.observationRef,
      originalPlacement: structuredClone(p),
      issues,
    });
    p.anchorAddress = null;
    p.coveredAddresses = null;
    p.coverageComplete = null;
    for (const reason of new Set(issues.map((issue) => issue.reason))) {
      for (const field of [
        "anchorAddress",
        "coveredAddresses",
        "coverageComplete",
      ])
        if (
          !p.unknowns.some(
            (value) => value.field === field && value.reason === reason,
          )
        )
          p.unknowns.push({ field, reason });
      copy.deferred.push({
        section: "placements",
        index: indices?.get(p.observationRef) ?? index,
        reason,
      });
    }
  }
  for (const [index, cell] of copy.cellStates.entries())
    if (
      cell.state === "occupied" &&
      cell.observedObjectRefs.some((ref) => rejected.has(ref))
    ) {
      const surviving = cell.observedObjectRefs.filter(
          (ref) => !rejected.has(ref),
        ),
        confirmed = surviving.filter((ref) =>
          copy.placements.some(
            (p) =>
              p.observationRef === ref &&
              p.boardInstanceRef === cell.boardInstanceRef &&
              p.areaId === cell.areaId &&
              (p.anchorAddress === cell.address ||
                p.coveredAddresses?.includes(cell.address)),
          ),
        );
      if (confirmed.length && confirmed.length === surviving.length) {
        cell.observedObjectRefs = confirmed;
        copy.deferred.push({
          section: "cellStates",
          index,
          reason: "filtered-rejected-slot-occupants",
        });
      } else {
        cell.state = "unknown";
        cell.reason = "rejected-slot-occupancy";
        copy.deferred.push({
          section: "cellStates",
          index,
          reason: cell.reason,
        });
      }
    }
  return copy;
}

export function validSpatialSlotValidation(
  value: any,
): value is SpatialSlotValidation {
  return (
    !!value &&
    value.version === "spatial-slot-validation-v1" &&
    typeof value.observationRef === "string" &&
    value.originalPlacement?.observationRef === value.observationRef &&
    Array.isArray(value.issues) &&
    value.issues.length > 0 &&
    value.issues.length <= 512 &&
    value.issues.every(
      (issue: any) =>
        [
          "capacity-exceeded",
          "slot-direction-incompatible",
          "slot-component-incompatible",
        ].includes(issue?.reason) &&
        ["areaId", "slotId", "address"].every(
          (key) => typeof issue[key] === "string",
        ) &&
        Number.isSafeInteger(issue.capacity) &&
        issue.capacity >= 0 &&
        Number.isSafeInteger(issue.observedDemand) &&
        issue.observedDemand >= 1 &&
        Array.isArray(issue.claimRefs) &&
        issue.claimRefs.every((ref: unknown) => typeof ref === "string") &&
        issue.declaration &&
        ["assetSHA", "contentSHA"].every(
          (key) =>
            typeof issue.declaration[key] === "string" &&
            /^[a-f0-9]{64}$/.test(issue.declaration[key]),
        ) &&
        ["assetPath", "slotPointer", "capacityPointer"].every(
          (key) => typeof issue.declaration[key] === "string",
        ),
    )
  );
}
