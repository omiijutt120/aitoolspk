/*
 * Indexable-set shrink, round 2 (P0, 2026-12-30 audit §12).
 *
 * Round 1 (2026-12-27) gated product variants to 76 heroes; the catalog
 * migration then recreated the bloat one level up: 270 /plans/
 * collections in the sitemap, 160 of them with exactly 1 variant, many
 * clustering fragments (admin-cavan, grammrly-1, hot-loveable, ~20
 * Higgsfield fragments) and risky leftovers (auto-spam, edu-mail,
 * telegram-account). Google was again being asked to index hundreds of
 * near-empty templated pages.
 *
 * Round 2 curates both levels:
 *  - INDEXABLE_COLLECTIONS: 34 money/brand collections stay indexable.
 *    Every other /plans/* page stays live and purchasable for buyers
 *    but is noindex, follow, out of the sitemap and out of llms.txt /
 *    llms-full.txt. Nothing is deleted; widening later is adding a slug
 *    here (daily sync must not re-add fragments — alias-merge in
 *    clustering is the follow-up, not a reason to index fragments now).
 *  - HEROES_BY_COLLECTION: 32 heroes, exactly 1 per money cluster.
 *    Demoted from the 76: duplicate-cluster seconds, typo collections
 *    (telegram-pretium), risky rows (discord token/2FA-not-guaranteed,
 *    tiktok-vn, fpt-play, galaxy-play), no-warranty rows (linkedin,
 *    spotify activation link), absurd warranty claims (gamma 10-year,
 *    windows 100-year), 1-day API tokens and short-warranty rows where
 *    a sane alternative exists (suno/runway swapped to 7-day-warranty
 *    rows; gamma to Gamma Pro full warranty; claude/capcut/netflix/
 *    elevenlabs to the hero-SKU rows the collections already headline;
 *    midjourney added). Demoted heroes stay live/purchasable, noindex.
 *    Swapped-in heroes got editorial reviews in data/seo/editorial.json
 *    dated 2026-12-30; demoted heroes keep their reviews but the
 *    allowlist gate keeps them noindex.
 *
 * Parent fix (2026-12-30) merged the 281 fragment parents into 135
 * canonical parents; the indexable set is NOT widened by that fix. The
 * only substitution is the generic `vpn` bucket -> `nordvpn` (its hero
 * row is a NordVPN plan; the other 11 providers stay live/noindex).
 *
 * scripts/seo/select-indexable-heroes.mjs generated the round-1 list;
 * do NOT rerun it — it would restore 76 heroes and drop the collection
 * allowlist. Edit this file (and the shrink test) instead.
 *
 * publicationDecision, the plans-page robots, the sitemap, llms
 * generation and internal-link rel all read this file.
 */

export const PRIORITY_COLLECTIONS = ["chatgpt","gemini","claude","canva","capcut","cursor","lovable","netflix","elevenlabs","perplexity","figma","adobe"];

/* Kept for the selector script and older imports; the operative gate is
 * INDEXABLE_COLLECTIONS below (anything not listed is noindex). */
export const NOINDEX_COLLECTIONS = ["google","tele","facebook"];

/*
 * Curated indexable collections (35): the >=10-variant brands plus
 * money brands with real Pakistan demand (cursor, perplexity, figma,
 * grammarly, midjourney, youtube, zoom, freepik, seedance-ai,
 * duolingo, replit, autodesk). Fragment/typo/risky collections
 * (admin-cavan, grammrly-1, hot-loveable, chat-gpt, auto-spam,
 * boost-1000, onlyfan-account, edu-mail, telegram-account, genuine,
 * only, hot, new, super, clearance, slot-chat, ...) are deliberately
 * absent: live for buyers, noindex for Google.
 */
export const INDEXABLE_COLLECTIONS = [
  "api",
  "chatgpt",
  "gemini",
  "claude",
  "canva",
  "capcut",
  "cursor",
  "lovable",
  "netflix",
  "elevenlabs",
  "perplexity",
  "figma",
  "adobe",
  "grammarly",
  "midjourney",
  "notion",
  "spotify",
  "grok",
  "kling",
  "youtube",
  "microsoft",
  "nordvpn",
  "suno",
  "runway",
  "manus",
  "muse-ai",
  "gamma",
  "zoom",
  "seedance-ai",
  "duolingo",
  "replit",
  "autodesk",
  "heygen",
  "freepik",
  "higgsfield",
];

const indexableCollectionSet = new Set(INDEXABLE_COLLECTIONS);
export const isIndexableCollection = (slug) =>
  indexableCollectionSet.has(slug);

/*
 * Route patterns that stay indexable by type, so pages added by other
 * branches (restored free tools under /tools/<slug>/, restored blog
 * guides under /blog/<slug>/) are indexable without editing this file.
 * Product pages (/tool/<slug>/) and collections (/plans/<slug>/) are
 * the gated types — see HEROES_BY_COLLECTION / INDEXABLE_COLLECTIONS.
 */
export const INDEXABLE_ROUTE_PATTERNS = [
  '/',
  '/category/<category>/',
  '/blog/<slug>/',
  '/guides/<slug>/',
  '/tools/<slug>/',
  '/price-index/',
];

/* Exactly one hero per money cluster (32). Keys are the collection the
 * hero belongs to; the api hero is the single API-cluster representative
 * (Claude API $100, 7 days, full warranty), not a second Claude hero. */
export const HEROES_BY_COLLECTION = {
  "api": ["PK-2A48E5916DDE"],
  "chatgpt": ["PK-775E589017C9"],
  "gemini": ["PK-8F188B26F1CE"],
  "claude": ["PK-63722A5121C7"],
  "canva": ["PK-16F49CF35F1D"],
  "capcut": ["PK-C78789238733"],
  "cursor": ["PK-62623C2DDFD1"],
  "lovable": ["PK-D26FB1E5E17C"],
  "netflix": ["PK-E3B6709BBA58"],
  "elevenlabs": ["PK-A94CE089AE81"],
  "perplexity": ["PK-E7B9855E122C"],
  "figma": ["PK-28A34418984F"],
  "adobe": ["PK-9A8AD6695D92"],
  "grammarly": ["PK-00E4571A1473"],
  "midjourney": ["PK-1D3F95D0514E"],
  "notion": ["PK-2150EEDBDD0F"],
  "spotify": ["PK-6088452F1D1D"],
  "grok": ["PK-717EBB2A905E"],
  "kling": ["PK-825E63AD2D98"],
  "youtube": ["PK-0DDE67135A33"],
  "microsoft": ["PK-206F182B00BB"],
  "nordvpn": ["PK-91EEFE76403C"],
  "suno": ["PK-AC8B3372CBDF"],
  "runway": ["PK-35B84FC5A6CA"],
  "manus": ["PK-0AD266FFB0DF"],
  "muse-ai": ["PK-B914EA28AFFF"],
  "gamma": ["PK-0773772769AB"],
  "zoom": ["PK-79588862DEFA"],
  "seedance-ai": ["PK-B491223B3F35"],
  "duolingo": ["PK-6AE629B91FDC"],
  "replit": ["PK-AC74FE4C7A06"],
  "autodesk": ["PK-6F3F48759B2B"],
};

export const HERO_PRODUCT_IDS = Object.values(HEROES_BY_COLLECTION).flat();

const heroSet = new Set(HERO_PRODUCT_IDS);
export const isHeroProduct = (product) =>
  Boolean(product) && heroSet.has(product.id);
