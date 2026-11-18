# P6 registered structure contract

The shared/server contract was frozen in `f7c3d7c` before its consumers. After the four sealed photo comparisons, the capture screen began selecting this contract for matching new whole-public photos (`a2a5285`). The user can change the selection. Stored requests keep their original selection and pins. [Trial and adoption decision](P6-RESULTS.md)

## Optional request

Use the existing hosted selection shape with `stateTemplate: "registered-structures"`, Terra high, and the existing `literal-compact-visible-instance-v7` adapter. `prepareHostedObservation` lazily loads the exact matching declaration, pins it into `request.stateTemplate.template`, and uses the existing **state-template-filling-v2** instance/slot/relative transport. The opt-in does not change model, effort, retry or other reading domains. Requests with no state-template selection, `true`, or `"observation-first"` retain their existing paths.

The compact recipe/pin registry is `gamepacks/structure-registrations/source.json`. Coordinates and slot geometry come only from the existing canonical `board.json` assets; official-source URLs and document hashes are stored beside the recipes. The optional runtime lazily loads supported static JSON imports, verifies the canonical-content hash plus the raw asset/template pins, then builds and caches the request-local template. There is no generated layout payload in source and no private-file runtime dependency. The registry pins pack/version/source/edition, raw asset SHA, canonical-content SHA and original template SHA; historical packs do not acquire current declarations. Runtime code selects by exact tuple and has no game-ID conditional. `npx tsx tools/generate-structure-registrations.mts` checks clean-checkout reproduction and prints hashes/counts only; an optional absolute output path outside the repository retains the large expected output privately.

The request template has `registration: {version: "registered-structures-v1", declarationSHA}`. Each reusable board type has `registration.kind`, its source pointers and optional grid dimensions. Unobserved people, maps, mats and feeder contents create no instances or bindings. Public personal mats remain anonymous; only an existing explicit owner-link operation can associate one with a person.

## Provider response and decoded binding

The existing v2 response contains `version`, `templateSHA`, `instances`, `slots`, and `relativePlacements` only when a relative-map type is requested. There is no new root schema or `structures` field. Each instance uses a task-local ASCII ID, a declared type ID, image index, observed extent and an existing literal reference or null. Every occupancy reference is an existing `item-N`; physical objects appear once in `items`.

| Type ID | Address | Meaning |
|---|---|---|
| `registered-route-map` | `route-78-segment-1` | Exact source route `78`, first segment; the paired parallel edge is `79`. Metadata keeps both city IDs, printed color, route length and parallel IDs. |
| `registered-relative-grid` | `map` plus a relative placement | One kingdom instance, signed square-cell coordinates and one physical domino with ordered two-cell footprint. |
| `registered-habitat-mat` | `forest-1` … `wetland-5` | One anonymous personal mat, with separate forest/grassland/wetland positions. The same local slot on two instances is distinct. |
| `registered-feeder` | `members` | A shared container with its own visible member references, separate from any personal mat. |

For route slots, `slot.registeredAddress` has `kind: "route-segment"`, `routeId`, `segmentIndex`, `fromCityId`, `toCityId`, `printedColor`, `routeLength` and `parallelRouteIds`. These IDs belong to the pinned asset and are not printed route numbers. A red observed train on orange printed track remains a red train: no route color is copied into `trainColor`, `observedColor` or owner fields.

For one domino, `relativePlacements[].occupiedCells[0]` corresponds to `firstTerrain/firstCrowns`; `[1]` corresponds to `secondTerrain/secondCrowns`. Its `x/y` equals cell zero. The cells must be consecutive and orthogonal. Rotation from the first cell to the second is right=0, down=90, left=180, up=270; unknown rotation remains null. The footprint is not two copied piece IDs. A confirmed castle/starting-tile marker may anchor `(0,0)` only with the declaration's exact visible marker type. An unconfirmed marker cannot anchor a claim. The source declares a 5×5 limit and explicitly does not make the castle a fixed center; coordinates such as `(-2,1)` are valid relative addresses. This contract does not correct a photographed illegal kingdom or infer missing cells. Without a confirmed anchor, an explicitly anonymous observed-cluster origin is supported.

Wrong-component, repeated-member, unconfirmed-source and malformed-footprint bindings are deferred while their physical observations and original provider response survive. This is format/source validation, not evidence of model accuracy or live schema acceptance.

## Projection and manual edits

Call `projectStateTemplate({pack, assertions, evidence, scopeKey})` first, then `registeredStructureBindings(projection)`. It returns instance-qualified groups:

```ts
{
  key, // stateTemplateInstanceKey(instance.ref)
  instance, // source-qualified ref, registration, assetBounds, addressing
  slots: [{ slotId, address, state, basis, members }],
  footprints: [{ member, basis, anchor, rotationDegrees,
    parts: [{ index, cell: {x,y}, propertyIds }] }]
}
```

Every `member` retains the existing assertion ID, piece ID, component ID, task ID and observation reference. Keys include template/task/photo/input/epoch/scope/instance/type identity. A display slot ID alone is not a physical identity.

Use the existing `manualStateTemplateSlot(template, localSlotId, instance.ref)` for a route segment or habitat. Use `manualStateTemplateRelative(template, "map", instance.ref, position)` for a domino footprint. Store that token on the existing piece's `stateTemplatePlacement`; the existing user-answer path validates and saves it. Manual tokens take precedence over source placement. Do not rewrite readout literals, IDs, receipt requests, raw response rows or historical snapshots to fit the registration.

The v3 observation-first path deliberately keeps slot associations as labels. This new explicit v2 mode does not weaken that behavior or turn prior labels into registered placements.

## Scope and evidence limits

The registry covers the 2025 USA route asset, standard Kingdomino two-half grid, and base Wingspan habitats/shared feeder. It does not infer people, score routes, reconstruct hidden draw order, manufacture absent contents, or add egg-to-card attachment inference. Wingspan feeder absence in a photo stays absent. No live provider, photo-derived source correction or paid comparison is part of this package. The new choice remains opt-in pending the supervisor's UI integration and separately authorized comparison.
