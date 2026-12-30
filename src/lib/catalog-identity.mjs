/** Shared by the storefront and offline SEO analysis; no catalog is bundled here. */
import { CANONICAL_PARENTS, canonicalParentSlug } from './catalog-parents.mjs';

export { canonicalParentSlug } from './catalog-parents.mjs';

/*
 * Hand-curated hero rows that must live in their brand collection even though
 * their supplier name contains "API" (SEO reset hero, 2026-12-22; row
 * re-selected in the catalog migration 2026-12-29). The Cursor Pro hero is
 * API-credit access, but it is the collection's most buyable plan and its
 * title/intro/homepage price all lead with it; routing it to the API
 * collection would leave the Cursor page advertising a redeem row instead.
 * Only this row is
 * exempt — every other API row still belongs to the API collection.
 * tests/hero-skus.test.mjs asserts every hand hero routes to its collection.
 */
export const HAND_HERO_PRODUCT_IDS = new Set(['PK-62623C2DDFD1']);

export function isApiProduct(product) {
  if (HAND_HERO_PRODUCT_IDS.has(product.id)) return false;
  return (
    product.brandSlug === 'apigpt' ||
    /\b(?:z?api)(?:\b|(?=key|token|credit))/i.test(
      `${product.name} ${product.access}`
    )
  );
}

export const collectionSlug = (product) =>
  isApiProduct(product) ? 'api' : canonicalParentSlug(product);

/*
 * Display names come from the canonical parent registry (one clean,
 * emoji-free name per tool); legacy fragment slugs resolve through it, so
 * a card can never lead with a raw supplier label again.
 */
export const BRAND_DISPLAY_NAMES = {
  ...Object.fromEntries(
    Object.entries(CANONICAL_PARENTS).map(([slug, parent]) => [
      slug,
      parent.name,
    ])
  ),
  /* Brands with assets but no current catalog rows. */
  apigpt: 'ApiGPT',
  seedance: 'Seedance',
  davinci: 'DaVinci',
  tradingview: 'TradingView',
  x: 'X',
  beautycam: 'BeautyCam',
  roblox: 'Roblox',
  artlist: 'Artlist',
  xbox: 'Xbox',
  elser: 'Elser',
  quillbot: 'QuillBot',
  'helium-10': 'Helium 10',
};

export function brandDisplayName(product) {
  return (
    BRAND_DISPLAY_NAMES[canonicalParentSlug(product)] ??
    BRAND_DISPLAY_NAMES[product.brandSlug] ??
    product.brand
  );
}
