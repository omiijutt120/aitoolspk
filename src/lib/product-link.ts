import type { Product } from './types';
import {
  isHeroProduct,
  isIndexableCollection,
} from './indexable-allowlist.mjs';
import { collectionSlug } from './catalog-identity.mjs';
import { PHONE } from './commerce.mjs';

/**
 * Internal-link target rules (internal-linking repair, 2026-12-31).
 *
 * Before this repair, sitemap pages linked to 593 unique noindex URLs
 * (474 /tool/ variants, 109 /plans/ variants, pagination and library
 * fragments): most of the site's internal link equity was spent on pages
 * Google is explicitly asked not to index, and 579 anchors were generic
 * ("View Details" and friends).
 *
 * The rule now, applied at template level everywhere a link is minted:
 *
 *  - A hero variant (the one indexable /tool/ page per money collection)
 *    links to its own detail page.
 *  - Any other variant links to its canonical /plans/<family>/ hero page,
 *    deep-linked to the variant's own card (`#variant-<product-id>`), where
 *    its price, duration, warranty and WhatsApp CTA already live. The
 *    variant detail is not deleted — it is the card + comparison-table row
 *    on the hero page — only the link target changes.
 *  - A curated indexable collection links to /plans/<slug>/; a
 *    non-indexable parent renders unlinked with a WhatsApp enquiry CTA, so
 *    buyers can still ask for it without an internal link to a noindex URL.
 *
 * Deliberately dependency-light: this runs inside client components, and
 * seo-publication.mjs pulls in node:crypto. The allowlist + identity
 * modules are plain data/functions, safe on both sides.
 */
export const productLinkRel = (product: Product) =>
  isHeroProduct(product) ? undefined : 'nofollow';

/** In-page anchor id for a variant card on its collection hero page. */
export const variantAnchorId = (product: Pick<Product, 'id'>) =>
  `variant-${product.id.toLowerCase()}`;

/**
 * The one internal href a variant may be linked with from an indexable
 * page: its own /tool/ page when it is the indexable hero, otherwise the
 * canonical collection page anchored at its card.
 */
export function productHref(product: Product): string {
  if (isHeroProduct(product)) return `/tool/${product.slug}/`;
  return `/plans/${collectionSlug(product)}/#${variantAnchorId(product)}`;
}

/**
 * Internal href for a collection card/row, or null when the collection is
 * not in the curated indexable set (render unlinked + WhatsApp instead).
 * `href` is the precomputed override for parents whose rows live inside
 * the API collection (DeepSeek, Qwen) — already an indexable target.
 */
export function collectionHref(collection: {
  slug: string;
  href?: string;
}): string | null {
  if (collection.href) return collection.href;
  return isIndexableCollection(collection.slug)
    ? `/plans/${collection.slug}/`
    : null;
}

/**
 * WhatsApp enquiry for a parent with no indexable collection page. Carries
 * the brand, plan count and typical quote so the enquiry is specific, the
 * same facts its card/row already shows.
 */
export function collectionWhatsAppUrl(collection: {
  brand: string;
  count: number;
  medianPrice: number;
}): string {
  const message =
    `Hi Ai Tools PK, I want to confirm a ${collection.brand} plan.\n` +
    `Brand: Ai Tools PK (aitoolspk.tech)\n` +
    `${collection.count} ${collection.brand} ${collection.count === 1 ? 'plan is' : 'plans are'} listed; typical quote PKR ${collection.medianPrice.toLocaleString('en-PK')}.\n` +
    'Please share the available durations, access types, warranty and final PKR price. Please do not request passwords or security codes.';
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(message)}`;
}
