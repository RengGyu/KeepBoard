# Opt-in observation request enums

2026-11-18 · request implementation, no provider execution.

`ComponentPresentation.allowedValues[propertyId]` is an opt-in list of exact strings. Compilation reads the existing exact-pack presentation accessor and copies only selected visible text/enum category properties into `ObservationRequest.propertyValueEnums[componentId][propertyId]`. The field is omitted when no selected property opts in. Current opt-ins are Kingdomino `dominoes.firstTerrain` and `dominoes.secondTerrain`: `wheat field`, `forest`, `lake`, `grasslands`, `swamp`, `mine`. Display aliases never enter this map.

The pinned request map is the sole domain source during request construction and decoding. Historical requests without the field retain free-text behavior, including original spellings; stored receipts and values are not migrated or canonicalized.

## Wire contract

Every Terra named/compact profile keeps its existing root object. Requests with enums use nested `anyOf` item alternatives keyed to a single kind, then attribute alternatives keyed to that kind's own property ID/code. Equal local property codes across different kinds cannot borrow each other's domain.

For each opted-in property, the schema permits either the exact JSON-encoded string with a null reason, or actual null with a non-null unknown reason. Thus a `forest` value is transmitted as the string `"forest"` (the quote characters are part of `v`/`valueJson`); a bare `forest`, a differently cased string, a display alias, or encoded `null` is not permitted. Unknown reasons use the existing named strings/compact reason codes.

Lean v7 uses `p,v,r` rows for opted-in properties, including unknowns; their codes cannot enter reasonless `x`. All other v7 properties retain the original `p,v`/`x` representation. Only opted requests receive one additional instruction line forbidding out-of-list values. Model, effort, tier, timeout, retry, scopes, front/back applicability and other domains are unchanged.

Malformed/out-of-list enum values from a response become `format-invalid` for that property while other values and the physical observation remain. Invalid compact row shapes/codes still follow existing row rejection. The original provider response is retained; values are never rewritten into canonical observations.

## Supported schema evidence

Verified against the official [OpenAI Structured Outputs supported schema documentation](https://developers.openai.com/api/docs/guides/structured-outputs#supported-schemas), read 2026-11-18: enums and nested `anyOf` are supported; the root must be an object; each object requires all its properties and `additionalProperties:false`. This change uses those supported constructs and no `if`/`then`/`else`, `oneOf`, or `allOf`.

Local schema examples and mocked decoder tests do not establish live endpoint acceptance. No paid/provider call was made for this implementation. The supervisor owns the trial; the first actual schema refusal must stop the whole round rather than fall back or retry.

## Validation

- Final focused Terra/request/decoder run: **89/89 PASS**, including six Terra profiles, kind/property code collisions, null/reason pairs, malformed and out-of-list values, unknown/free-text fallback, strict required/no-extra-properties invariants, catalog request construction and historical replay.
- Existing **113 historical request/Gemini/Terra SHA expectations are unchanged and pass**. The historical reconstruction explicitly omits later enum metadata in the two current Kingdomino rows (`kingdom`, `draft`); their fresh opted-in requests intentionally differ and are covered separately. The other 111 requests have no enum metadata and follow the unchanged body path. No golden values were regenerated.
- Existing seven immutable saved-response cases retain their full decoded raw, hosted wire and request-body SHA values. Existing saved 42-object malformed-format replay/correction/save/reopen/resume test also passes.
- `npx tsc --noEmit`: **PASS**. Full suite/build remain the supervisor's final gate.
