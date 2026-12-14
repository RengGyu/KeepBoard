/** Fixed pre-P7 cohort boundary, not selected from today's declarations. */
export const PRE_P7_DECLARED = [
 'a-feast-for-odin:boards','aeons-end:mages','aeons-end:nemesis','arkham-lcg:investigators','arkham-lcg:locations',
 'cockroach-poker:cards','codenames:words','descent-legends-dark:figures','eldritch-horror:pieces','frosthaven:figures',
 'gloomhaven:figures','gloomhaven-jaws:figures','imperial-assault:figures','journeys-middle-earth:figures',
 'kingdomino:dominoes','kingdomino:markers','machi-koro:cards','mansions-madness-2:figures','nemesis:figures',
 'ticket-to-ride:cards','ticket-to-ride:map','ticket-to-ride:score','ticket-to-ride:tickets','ticket-to-ride:trains',
 'wingspan:actions','wingspan:birds','wingspan:eggs','wingspan:food','wingspan:goals',
] as const;
/** Exact approved P7 delta: sources.md (7), p7-release-sources.md (10), p7-fixed-priority-sources.md (10). */
export const P7_APPROVED = [
 {key:'jaipur:cards',identity:['goodsType'],increment:'first'},
 {key:'jaipur:tokens',identity:[],increment:'first'},
 {key:'concordia:cards',identity:['printedName'],increment:'first'},
 {key:'concordia:colonists',identity:[],increment:'first'},
 {key:'concordia:goods',identity:[],increment:'first'},
 {key:'concordia:houses',identity:[],increment:'first'},
 {key:'hansa-teutonica:tradesmen',identity:[],increment:'first'},
 {key:'coup:coins',identity:[],increment:'release'},
 {key:'coup:roles',identity:['visibleRole'],increment:'release'},
 {key:'love-letter:cards',identity:['character'],increment:'release'},
 {key:'love-letter:tokens',identity:[],increment:'release'},
 {key:'seven-wonders:age-cards',identity:['printedName'],increment:'release'},
 {key:'seven-wonders:coins',identity:[],increment:'release'},
 {key:'seven-wonders:military',identity:[],increment:'release'},
 {key:'seven-wonders:wonder',identity:['printedName'],increment:'release'},
 {key:'skull:discs',identity:['discType'],increment:'release'},
 {key:'skull:mats',identity:[],increment:'release'},
 {key:'azul:score',identity:[],increment:'fixed'},
 {key:'azul:tiles',identity:[],increment:'fixed'},
 {key:'codenames:covers',identity:['coverType'],increment:'fixed'},
 {key:'hanabi:tokens',identity:[],increment:'fixed'},
 {key:'machi-koro:coins',identity:[],increment:'fixed'},
 {key:'machi-koro:dice',identity:[],increment:'fixed'},
 {key:'sagrada:cards',identity:['printedName'],increment:'fixed'},
 {key:'sagrada:dice',identity:[],increment:'fixed'},
 {key:'sagrada:tokens',identity:[],increment:'fixed'},
 {key:'six-nimmt:cards',identity:['number'],increment:'fixed'},
] as const;
/** Official P5 trial declarations, added after the original 27 P7 approvals. */
export const P5_TRIAL_APPROVED = [
 {key:'patchwork:buttons',identity:[],increment:'p5'},
 {key:'patchwork:markers',identity:[],increment:'p5'},
 {key:'small-world:map',identity:['mapLabel'],increment:'p5'},
 {key:'small-world:races',identity:['raceType'],increment:'p5'},
 {key:'small-world:coins',identity:[],increment:'p5'},
 {key:'stone-age:workers',identity:[],increment:'p5'},
 {key:'stone-age:goods',identity:[],increment:'p5'},
 {key:'stone-age:dice',identity:[],increment:'p5'},
] as const;
/** Pins extracted from the immutable original P0 plan, never refreshed from current output. */
export const UNDECLARED_BASELINE_PINS = {
 originalPlanSHA:'f370f6e0848495f54d0f7ab9bfd237339c50e2dcfe56be4fa5eceba936e75a91',
 originalPlanCaseSHA:'c0a2180740e144947083ef7a6ef14966ca66881b9911b29d2cb668f03edc8411',
 // Photo index after the 2026-12-11 pack revision (docs/release-step1/cloud/packs-major.md). The frozen cohort index was d6a33f97e62dfb7ffd905cfe4a78f8831d93d7abd6882f70fb43e094758a3eb5.
 indexSHA:'11651b15895e07d33c07765fe768a8cfdd3039d2ae5f70d6644320c83986c310',
 historical392x5SHA:'43cb5b7a59438380d8ce5cd11f93de47d3aeb16bdb90cbcf13f9a667b577f94e',
 remaining357x5SHA:'dd17b19f540f4c54e4bd4c1b9b81183064a0bf0de8489ac51c751aeeab1067dd',
 remaining365x5SHA:'f977b16cde28e4a71a61af8719a935a733b7372c7508d8166f0a5fb8003676b6',
} as const;

/** Components the approved revision ledger added after the cohorts were frozen. They are outside every frozen cohort and hash. */
export const ADDED_AFTER_FREEZE = [
 'twilight-imperium-4:score','twilight-imperium-4:speaker','twilight-imperium-4:custodians',
 'gaia-project:markers','gaia-project:scoring','gaia-project:actions',
 'terra-mystica:markers','terra-mystica:bonus','terra-mystica:scoring','terra-mystica:actions',
 'stone-age:markers','stone-age:tools','stone-age:buildings',
] as const;
