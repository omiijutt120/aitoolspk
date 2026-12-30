import { createHash } from 'node:crypto';
import { canBuy, money } from './commerce.mjs';
import { brandDisplayName } from './catalog-identity.mjs';
import { isHeroProduct } from './indexable-allowlist.mjs';

export const PUBLICATION_STATES = Object.freeze([
  'APPROVED_INDEXABLE',
  'INFORMATIONAL_NOINDEX',
  'NEEDS_REVIEW',
  'EXCLUDED',
]);

export const unspecified = (value) =>
  typeof value !== 'string' ||
  !value.trim() ||
  /not specified|unverified|confirm delivery|not confirmed|requires? (?:seller )?verification/i.test(
    value
  );

/** Public customer-facing facts only. Approval evidence never enters this hash. */
export function contentFingerprint(product) {
  const fields = [
    'id',
    'slug',
    'name',
    'brand',
    'brandSlug',
    'category',
    'price',
    'duration',
    'warranty',
    'access',
    'credits',
    'description',
    'renewal',
    'summary',
    'features',
    'exclusions',
    'fairUsage',
    'sellerWarranty',
  ];
  return createHash('sha256')
    .update(JSON.stringify(fields.map((key) => [key, product[key] ?? null])))
    .digest('hex');
}

/** Commercial approval cannot be earned by an editorial score or SEO override. */
export function publicationDecision(product, review = {}, now = new Date(), options = {}) {
  // Indexable-set shrink (user decision 2026-12-27): only hero variants
  // stay indexable; other approved variants become INFORMATIONAL_NOINDEX
  // (live, purchasable, out of sitemap). options.heroAllowlist overrides
  // the allowlist for tests; null disables the gate (pre-shrink
  // eligibility, used by the hero selector itself).
  const heroAllowlist =
    options.heroAllowlist === undefined
      ? isHeroProduct
      : options.heroAllowlist;
  const fingerprint = contentFingerprint(product);
  const reasons = [];
  let state;
  if (product.approval === 'excluded') {
    state = 'EXCLUDED';
    reasons.push('commercial-exclusion');
  } else if (product.approval !== 'approved') {
    state = 'NEEDS_REVIEW';
    reasons.push('commercial-authorization-and-delivery-review-required');
  } else {
    for (const key of [
      'description',
      'duration',
      'warranty',
      'access',
      'renewal',
    ])
      if (unspecified(product[key])) reasons.push(`verified-${key}-required`);
    if (product.risk) reasons.push('flagged-public-claim-needs-resolution');
    const reviewedDate = Date.parse(`${review.reviewedAt}T00:00:00+05:00`);
    const exactReviewDate =
      /^\d{4}-\d{2}-\d{2}$/.test(review.reviewedAt || '') &&
      Number.isFinite(reviewedDate) &&
      new Date(`${review.reviewedAt}T00:00:00Z`).toISOString().slice(0, 10) ===
        review.reviewedAt;
    if (!exactReviewDate || reviewedDate > now.getTime())
      reasons.push('valid-editorial-review-date-required');
    if (!['ready', 'hold'].includes(review.publication))
      reasons.push('explicit-editorial-publication-decision-required');
    if (review.contentFingerprint !== fingerprint)
      reasons.push('current-content-review-required');
    if (review.distinctIntent !== true || review.usefulContent !== true)
      reasons.push('distinct-intent-and-useful-content-review-required');
    state = reasons.length
      ? 'NEEDS_REVIEW'
      : review.publication === 'hold'
        ? 'INFORMATIONAL_NOINDEX'
        : 'APPROVED_INDEXABLE';
    if (state === 'INFORMATIONAL_NOINDEX') reasons.push('editorial-hold');
    if (
      state === 'APPROVED_INDEXABLE' &&
      heroAllowlist &&
      !heroAllowlist(product)
    ) {
      state = 'INFORMATIONAL_NOINDEX';
      reasons.push('indexable-set-shrink-non-hero-variant');
    }
  }
  const indexable = state === 'APPROVED_INDEXABLE';
  return {
    state,
    indexable,
    robots: indexable ? 'index, follow' : 'noindex, follow',
    sitemapEligible: indexable,
    // Phase B: a Product block without a valid Offer is invalid for Google
    // rich results; emit Product only with a fresh, buyable Offer.
    productSchemaEligible: indexable && canBuy(product, now),
    offerSchemaEligible: indexable && canBuy(product, now),
    contentFingerprint: fingerprint,
    reasons,
  };
}

/** Draft metadata never changes price, approval, plan terms or canonical identity. */
/** H1 shown on the product page. Twin listings share one supplier name and
 *  differ only by a real catalog fact — duration first, else price — so the
 *  H1 carries that fact and the two pages are distinguishable to buyers and
 *  to Google. No fact is invented: duration/price come from the catalog row
 *  itself. Products without a same-name twin keep the plain name, and the
 *  catalog `name` (hence the editorial content fingerprint) never changes. */
export function cleanDisplayName(name) {
  let out = String(name).replace(/[^\p{L}\p{N}\s\-+&/().,'$—–]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (out.length > 8 && out === out.toUpperCase()) out = out.toLowerCase().replace(/\b\p{L}/gu, c => c.toUpperCase());
  return out;
}
export function productDisplayH1(product, allProducts = []) {
  const twins = allProducts.filter(
    (other) => other.name === product.name && other.id !== product.id
  );
  if (!twins.length) return cleanDisplayName(product.name);
  if (twins.some((other) => other.duration !== product.duration))
    return `${cleanDisplayName(product.name)} — ${product.duration}`;
  return `${cleanDisplayName(product.name)} — ${money(product.price)}`;
}

/*
 * Product titles (master mission 2026-12-23): every indexable title used to
 * run past 65 rendered characters with the price at the very end, exactly
 * where SERP truncation cuts. The title now front-loads brand + plan, then
 * price and duration, and caps the whole base title so base + the layout's
 * " | Ai Tools PK" suffix stays within 65 characters. The full supplier name
 * remains the H1. Warranty phrases are dropped from the title name because
 * duration/price are the differentiating facts and warranty is stated in
 * the meta, intro and spec table. When truncation would make two listings
 * collide, a real distinguishing fact (extra name tokens, else warranty) is
 * appended — uniqueness wins over the length target for those few pages.
 */
const TITLE_BASE_BUDGET = 51; // 65 rendered - " | Ai Tools PK".length

const titleNameCache = new Map();
const baseTitleCache = new Map();

const titleCacheKey = (product) =>
  `${product.id}|${product.name}|${product.price}|${product.duration}`;

function cleanTitleName(product) {
  const cached = titleNameCache.get(titleCacheKey(product));
  if (cached !== undefined) return cached;
  const result = computeCleanTitleName(product);
  titleNameCache.set(titleCacheKey(product), result);
  return result;
}

function computeCleanTitleName(product) {
  let name = product.name
    .replace(/[\u2013\u2014]/gu, '-')
    .replace(/[^\p{L}\p{N}+#&/().,'\u2019 -]/gu, ' ')
    .replace(/\[([^\]]*)\]/g, '$1')
    .replace(/\([^)]*warranty[^)]*\)/gi, ' ')
    .replace(/\bfull warranty\b/gi, ' ')
    .replace(/\bwarranty\s*\d+\s*[hd]\b/gi, ' ')
    .replace(/\b\d+\s*[hd]\s*warranty\b/gi, ' ')
    .replace(/\bno warranty\b/gi, ' ')
    .replace(/\b\d+[- ]days? warranty\b/gi, ' ')
    .replace(/\bwarranty \d+ days?\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[\s-]+$/g, '')
    .trim();
  // The duration is appended to the title, so stating it in the name too
  // wastes the budget that distinguishes siblings.
  const duration = String(product.duration || '').toLowerCase();
  const durationPhrases =
    duration === '1 month' || duration === '30 days'
      ? [/\b1 months?\b/gi, /\b30 days?\b/gi]
      : duration === '1 year' || duration === '12 months'
        ? [/\b1 years?\b/gi, /\b12 months?\b/gi]
        : duration
          ? [new RegExp(`\\b${duration.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi')]
          : [];
  for (const phrase of durationPhrases) name = name.replace(phrase, ' ');
  name = name.replace(/\s+/g, ' ').replace(/[\s,-]+$/g, '').trim();
  // Brand first: supplier names that lead with noise ("Unlimited API ...")
  // must still tell a searcher whose plan this is before truncation.
  const brand = brandDisplayName(product);
  const brandToken = brand.split(' ')[0].toLowerCase();
  if (
    brand.length <= 12 &&
    brandToken &&
    !name.toLowerCase().slice(0, 24).includes(brandToken)
  )
    name = `${brand} ${name}`;
  return name;
}

function capAtWord(text, max) {
  if (text.length <= max) return text;
  let out = '';
  for (const word of text.split(' ')) {
    const next = out ? `${out} ${word}` : word;
    if (next.length > max) break;
    out = next;
  }
  return out || text.slice(0, max).trim();
}

/*
 * Cap a title name keeping both ends: the head carries brand + plan, the
 * tail often carries the distinguishing token (a year range, a credit
 * count) that pure head truncation would cut and collide with a sibling.
 */
function capTitleName(text, max) {
  if (text.length <= max) return text;
  const words = text.split(' ');
  const tailWords = words
    .slice(-2)
    .filter((word) => /[0-9]/.test(word) || word.length > 3);
  const tail = tailWords.join(' ');
  if (!tail || tail.length > max - 8) return capAtWord(text, max);
  const head = capAtWord(text, max - tail.length - 1);
  return head.toLowerCase().includes(tail.toLowerCase())
    ? capAtWord(text, max)
    : `${head} ${tail}`;
}

function baseProductTitle(product) {
  const cached = baseTitleCache.get(titleCacheKey(product));
  if (cached !== undefined) return cached;
  const result = computeBaseProductTitle(product);
  baseTitleCache.set(titleCacheKey(product), result);
  return result;
}

function computeBaseProductTitle(product) {
  const name = cleanTitleName(product);
  const rawDuration = String(product.duration || '').toLowerCase();
  const duration =
    rawDuration === 'permanent license'
      ? 'permanent'
      : /confirm|not specified/.test(rawDuration)
        ? 'plan'
        : rawDuration;
  const withPlace = ` ${money(product.price)}/${duration} in Pakistan`;
  if (TITLE_BASE_BUDGET - withPlace.length >= 16)
    return capTitleName(name, TITLE_BASE_BUDGET - withPlace.length) + withPlace;
  const bare = ` ${money(product.price)}/${duration}`;
  return (
    capTitleName(name, Math.max(14, TITLE_BASE_BUDGET - bare.length)) + bare
  );
}

function titleCandidate(product, title) {
  const extra = cleanTitleName(product)
    .split(' ')
    .map((word) => word.replace(/[()]/g, ''))
    .filter(
      (word) => word && !title.toLowerCase().includes(word.toLowerCase())
    )
    .slice(-2)
    .join(' ');
  const distinguisher =
    extra ||
    String(product.warranty || '').trim() ||
    `listing ${String(product.id).slice(-4)}`;
  // Drop the place suffix before exceeding the length budget.
  return `${title.replace(/ in Pakistan$/, '')} (${distinguisher})`;
}

function productTitle(product, allProducts) {
  const title = baseProductTitle(product);
  if (!allProducts?.length) return title;
  const collisions = allProducts.filter(
    (other) => other.id !== product.id && baseProductTitle(other) === title
  );
  if (!collisions.length) return title;
  const candidate = titleCandidate(product, title);
  // Twins with identical stated facts cannot be separated by name or
  // warranty; the listing ID printed on the page separates them.
  const stillCollides = collisions.some(
    (other) => titleCandidate(other, title) === candidate
  );
  return stillCollides
    ? `${title.replace(/ in Pakistan$/, '')} (listing ${String(product.id).slice(-4)})`
    : candidate;
}

const baseDescriptionCache = new Map();

function baseProductDescription(product) {
  const cached = baseDescriptionCache.get(titleCacheKey(product));
  if (cached !== undefined) return cached;
  const name = cleanTitleName(product);
  const tail =
    product.approval === 'approved'
      ? 'Pay via Easypaisa/JazzCash, no card needed — confirm on WhatsApp.'
      : 'Listed seller quote; confirm price and availability on WhatsApp.';
  // Warranty in the meta separates same-name/same-price twins whose only
  // stated difference is the warranty label; long labels use a short form.
  const warranty =
    String(product.warranty || '').length <= 28
      ? String(product.warranty || '')
      : /no warranty/i.test(product.warranty)
        ? 'no warranty stated'
        : 'warranty as listed';
  const head = (shortName) =>
    `${shortName} price in Pakistan: ${money(product.price)} for ${product.duration} (${warranty}). `;
  const description = (
    head(capAtWord(name, Math.max(12, 160 - tail.length - head('').length))) +
    tail
  ).slice(0, 160);
  baseDescriptionCache.set(titleCacheKey(product), description);
  return description;
}

export function productSearchCopy(product, allProducts = []) {
  const title = productTitle(product, allProducts);
  let description = baseProductDescription(product);
  if (
    allProducts.length &&
    allProducts.some(
      (other) =>
        other.id !== product.id &&
        baseProductDescription(other) === description
    )
  ) {
    // Identical-fact twins: the listing ID printed on the page separates
    // their metas, keeping zero duplicate indexable descriptions.
    const marker = ` Listing ${String(product.id).slice(-4)}.`;
    description = (description.slice(0, 160 - marker.length) + marker).slice(
      0,
      160
    );
  }
  return {
    title,
    description,
    h1: productDisplayH1(product, allProducts),
  };
}
