# P7 release priority identity declarations — second increment

2026-11-18. **VERIFIED:** current contracts contain 12 component kinds across the six P1 release games. This increment adds 10 rows: 5 identities and 5 explicit none. Cockroach Poker's existing creature identity remains unchanged. Da Vinci Code tiles remain unresolved. The prior seven-kind patch is an immutable prerequisite.

| Game / current kind | Identity declaration | Existing category | Official basis |
|---|---|---|---|
| Cockroach Poker / cards | existing `creature`, unchanged | unchanged | Schmidt base multilingual rules, printed p9: eight creature names and 64 critter cards |
| Coup / roles | `visibleRole` | none | Publisher-verified Dized base character action index; current property means actually visible role, never a claim or hidden role |
| Coup / coins | explicit none | none | Dized Regular setup uses coins as money; current contract has color/denomination/manual zone, no name or serial |
| Love Letter / cards | `character` | none | Z-Man current base rules p2, pp8–13: named character cards; rank remains separate |
| Love Letter / tokens | explicit none | `tokenType` | p2 Contents: repeatable favor tokens without individual names |
| 7 Wonders / age-cards | `printedName` | none | Repos second-edition base p2 labels Building name |
| 7 Wonders / wonder | `printedName` | none | p2 labels Wonder Name independently of Day/Night side |
| 7 Wonders / coins | explicit none | none | p2 Coins: denominations 1/3, no individual name/serial |
| 7 Wonders / military | explicit none | `resultType` | p2 Military Conflict tokens: victory/defeat and numeric values |
| Skull / discs | `discType` | none | Space Cowboys current base p2: Flower/Skull faces, identical backs; same sole field moves from draft category to identity |
| Skull / mats | explicit none | none | p2 diagrams show unnamed blank/flower sides; generic `printedName` is insufficient evidence of an intrinsic title |
| Da Vinci Code / tiles | **UNCLEAR**, unchanged undeclared | unchanged | KBG official product page establishes title only, not a complete tile identifier. Numeric/color composition and joker/edition exceptions are not resolved by the available material. |

**Scope:** all mappings use official publisher or publisher-verified material and the actual current contract. No play photographs, model results or saved values informed declarations. No domains, contracts, field visibility masks, requests, gameplay rules, counts, owners, IDs, state or source pins change. A declared identity selects a property for display; it does not infer a missing value. Supplied raw/manual values remain unchanged. The numeric rank/denomination and manual zone/owner are not promoted into identity. The source editions below establish component meaning only; they add no edition-specific literal roster.

## Pinned sources

Original bytes are private under `/Users/jeonggyuju/KeepBoard-private/goal-mode-20261118/photos/sources/`.

| File / SHA-256 | Official source and location |
|---|---|
| `cockroach-base-multi.pdf` / `310b23aae40dc86a52879d645556ec0729f91b8166806c9be7345bb36f18db62` | [Schmidt base rules](https://www.schmidtspiele.de/files/Onlinespiele/Produkte/40829%20-%20Kakerlakenpoker/40829_Kakerlakenpoker_DE_GB_FR_IT.pdf), printed p9; linked by [publisher](https://www.schmidtspiele.de/detail/product/cockroach-poker.html) |
| `coup-dized-intro.html` / `7a02daf130dc05b876031642cc01ba1a15a2f7137df496a8d0388b68e6591500` | [Dized official Coup introduction/index](https://rules.dized.com/game/xzsTtI3VTV-2wvos3otxIg/coup): identifies Indie Game Studios and states rules are maintained/verified by publisher; base five-character actions |
| `coup-dized-setup.html` / `c4de0e9ab2c1908ab96b1d404541beda6464a06c73af77e41c0e7a72bb53dd91` | [Regular setup](https://rules.dized.com/game/xzsTtI3VTV-2wvos3otxIg/AM39r8IyTcmrHEMIQLGypQ/regular-setup): coins/character cards; publisher verification is on introduction |
| `love-letter-current-en.pdf` / `c04dc5e6a060e9a625939cd634d438fac2cee4f59a0373ebf17d41cdb96731fa` | [Z-Man current base rulebook](https://cdn.svc.asmodee.net/production-zman/uploads/2026/04/LL_Rulebook_with_Bag.pdf), p2 and pp8–13; [publisher link](https://www.zmangames.com/game/love-letter/). 21-character-card, 2–6-player base, excluding Premium/themed editions |
| `seven-wonders-base-en.pdf` / `b65a797b0bf8ef586d0d6a7b2f74fbc04ad310cbd28a102ed90ba539f4ba6779` | [Repos official second-edition base rules](https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders/en/sev-en02-rules-1716388903zBEZx.pdf), p2 Elements of the Game; diagram directly inspected |
| `skull-base-en.pdf` / `1e72b6040a1bd0f0fa62de96765b9f88ce922069cc8d393f0a881ef8a44d0d90` | [Space Cowboys current base rules](https://cdn.svc.asmodee.net/production-spacecowboys/uploads/2025/11/SKULL_RULES_EN.pdf), p2 Contents/p3 Setup; [publisher link](https://www.spacecowboys-games.com/game/skull/). Last Chance appears in this edition; no new literal/mechanic is introduced |
| `davinci-product.html` / `40f2fb517aaf9077866ec3ce20f57679b39b616873e4c92262b65349e47a8fe1` | [Korea Boardgames product page](https://www.koreaboardgames.com/product/detail?prdCd=PD2024002346M4NG): product metadata only; insufficient complete tile-identity evidence |

The exact source URL/SHA/page/section/edition pointers for all ten additions are also embedded in `tools/readouts/component-presentation.source.json` provenance. No external result is used as authoring evidence.

**Focused validation:** presentation generation and the generic/first-priority/release identity tests only; supervisor owns full gates. Global identity counts after this increment are 27 with properties, 19 explicit none, 375 undeclared; category declarations are 258. These counts describe declarations, not accuracy or release readiness.
