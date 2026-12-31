import type { Product } from './types';
import { orderCatalog } from './catalog-order';
import { brandDisplayName, collectionSlug } from './catalog-identity.mjs';
import { durationBand } from './duration-band';
import { heroSkus, type HeroSku } from './hero-skus';
import {
  PRIORITY_COLLECTIONS,
  isIndexableCollection,
} from './indexable-allowlist.mjs';
import { CANONICAL_PARENTS } from './catalog-parents.mjs';
import { isFreeOrTrial } from './claims-registry.mjs';
export { collectionSlug } from './catalog-identity.mjs';

/** Cheapest and middle listed quote inside one normalized duration band. */
export type BandSummary = {
  count: number;
  minPrice: number;
  medianPrice: number;
  /**
   * The listing behind minPrice. When the monthly and yearly floors come
   * from unlike products (or the yearly floor is cheaper than the monthly
   * one), the duration table names this product per row so the pair does
   * not read as one plan whose year costs less than its month.
   */
  floor: { name: string; slug: string; approval: string; id: string } | null;
};

export type PlanCollection = {
  slug: string;
  title: string;
  brand: string;
  logo: string | null;
  count: number;
  /** Listed rows with seller approval recorded; the rest are pending. */
  approvedCount: number;
  minPrice: number;
  maxPrice: number;
  /**
   * Middle listed quote. Cards lead with this rather than the minimum, because
   * the cheapest row in a collection is often a one-day trial that would make
   * a whole collection look like it starts at that price.
   */
  medianPrice: number;
  /**
   * Cheapest quote per month and per year, which is what a buyer asking
   * "kitne ka hai" actually wants. Empty when the collection has no listing
   * stating that duration - it is never inferred from a different band.
   */
  bands: { month: BandSummary | null; year: BandSummary | null };
  /**
   * True only when the cheapest monthly and cheapest yearly listings are the
   * same product family, so the pair can be shown side by side. When the
   * floors come from unlike products (ElevenLabs Creator monthly vs
   * ElevenReader yearly, Adobe Full App vs Express, Cursor Ultra vs Pro)
   * the pair reads as one plan whose year costs less than its month, so
   * cards and snippets fall back to typical + range instead.
   */
  bandsComparable: boolean;
  categories: string[];
  isApi: boolean;
  /**
   * Link override for parents whose rows all route to the API collection
   * (DeepSeek, Qwen): the card links to the API collection filtered to
   * that brand instead of a /plans/<slug>/ page that does not exist.
   */
  href?: string;
  /** Most buyable standard plan; titles/cards lead with its price. */
  hero: HeroSku | null;
};

export function collectionProducts(input: Product[], slug: string): Product[] {
  return orderCatalog(
    input.filter((p) => p.approval !== 'excluded' && collectionSlug(p) === slug)
  );
}

function summarizeBand(prices?: number[], floor?: Product): BandSummary | null {
  if (!prices?.length) return null;
  const sorted = [...prices].sort((a, b) => a - b);
  const middle = Math.floor((sorted.length - 1) / 2);
  return {
    count: sorted.length,
    minPrice: sorted[0],
    medianPrice:
      sorted.length % 2 === 0
        ? Math.round((sorted[middle] + sorted[middle + 1]) / 2)
        : sorted[middle],
    floor: floor
      ? {
          name: floor.name,
          slug: floor.slug,
          approval: floor.approval,
          id: floor.id,
        }
      : null,
  };
}

/** Every eligible offer belongs to exactly one parent, including all API offers. */
export function groupCollections(
  input: Product[],
  options: { preserveOrder?: boolean } = {}
): PlanCollection[] {
  const groups = new Map<string, PlanCollection>();
  const prices = new Map<string, number[]>();
  const bandTotals = new Map<string, { month?: number[]; year?: number[] }>();
  const bandFloors = new Map<string, { month?: Product; year?: Product }>();
  const basisProducts = new Map<string, Product[]>();
  // Search results arrive in relevance order; reordering them by the
  // storefront selection would put an unrelated featured collection
  // first (searching "claude" led with ChatGPT in the migrated catalog).
  const listed = options.preserveOrder
    ? input.filter((p) => p.approval !== 'excluded')
    : orderCatalog(input.filter((p) => p.approval !== 'excluded'));
  /* Advertised figures (typical, range, term bands) come from approved rows
   * when the collection has any. A pending row is an unverified offer whose
   * detail page is deliberately noindex; letting it set the collection's
   * floor advertised a bait price the seller has not confirmed (Microsoft's
   * range started at a PKR 7 pending Hotmail account). Pending rows stay
   * listed and counted; they just do not set the headline figures. A
   * collection with no approved row falls back to its listed rows. */
  const slugsWithApproved = new Set(
    listed.filter((p) => p.approval === 'approved').map(collectionSlug)
  );
  const inBasis = (p: Product) =>
    p.approval === 'approved' || !slugsWithApproved.has(collectionSlug(p));
  for (const p of listed) {
    const slug = collectionSlug(p);
    const existing = groups.get(slug);
    if (inBasis(p)) {
      const bp = basisProducts.get(slug);
      if (bp) bp.push(p);
      else basisProducts.set(slug, [p]);
      const bucket = prices.get(slug);
      if (bucket) bucket.push(p.price);
      else prices.set(slug, [p.price]);
      // A4: a PKR 99 "Free"-labelled row is a different access type
      // from the paid plan a duration band quotes; it stays listed but
      // never sets the band floor/median (ChatGPT month band led with
      // the Free row instead of a Plus quote).
      const band = isFreeOrTrial(p) ? null : durationBand(p.duration);
      if (band) {
        const totals = bandTotals.get(slug) ?? {};
        (totals[band] ??= []).push(p.price);
        bandTotals.set(slug, totals);
        const floors = bandFloors.get(slug) ?? {};
        if (!floors[band] || p.price < floors[band].price) floors[band] = p;
        bandFloors.set(slug, floors);
      }
    }
    if (existing) {
      existing.count++;
      if (p.approval === 'approved') existing.approvedCount++;
      if (inBasis(p)) {
        existing.minPrice = Math.min(existing.minPrice, p.price);
        existing.maxPrice = Math.max(existing.maxPrice, p.price);
      }
      if (!existing.categories.includes(p.category))
        existing.categories.push(p.category);
      if (!existing.logo && p.logo) existing.logo = p.logo;
    } else {
      groups.set(slug, {
        slug,
        title: slug === 'api' ? 'API plans' : `${brandDisplayName(p)} plans`,
        brand: slug === 'api' ? 'APIs & developer tools' : brandDisplayName(p),
        logo: slug === 'api' ? null : p.logo,
        count: 1,
        approvedCount: p.approval === 'approved' ? 1 : 0,
        minPrice: inBasis(p) ? p.price : Number.POSITIVE_INFINITY,
        maxPrice: inBasis(p) ? p.price : Number.NEGATIVE_INFINITY,
        medianPrice: p.price,
        bands: { month: null, year: null },
        bandsComparable: false,
        categories: [p.category],
        isApi: slug === 'api',
        hero: null,
      });
    }
  }
  for (const group of groups.values()) {
    const sorted = [...(prices.get(group.slug) ?? [])].sort((a, b) => a - b);
    const middle = Math.floor((sorted.length - 1) / 2);
    group.medianPrice =
      sorted.length % 2 === 0
        ? Math.round((sorted[middle] + sorted[middle + 1]) / 2)
        : sorted[middle];
    const totals = bandTotals.get(group.slug);
    const floors = bandFloors.get(group.slug);
    group.bands = {
      month: summarizeBand(totals?.month, floors?.month),
      year: summarizeBand(totals?.year, floors?.year),
    };
    group.bandsComparable = Boolean(
      floors?.month && floors?.year && sameFamily(floors.month, floors.year)
    );
    group.hero = pickHero(group.slug, basisProducts.get(group.slug) ?? []);
  }
  const collections = [...groups.values()];
  if (options.preserveOrder) return collections;
  return [
    ...collections.filter((g) => !g.isApi),
    ...collections.filter((g) => g.isApi),
  ];
}

/**
 * Hero plan for a collection: the most buyable standard offer, so titles,
 * snippets and cards lead with one real price instead of an outlier range
 * (SEO reset 2026-12-22). Hand-curated brands use hero-skus.ts; every other
 * brand is scored from catalog facts only — approved, standard monthly (or
 * yearly where that is the norm) term, full warranty, and penalties for
 * API/shared/slot/edu/trial rows that describe a different purchase.
 */
function periodLabel(duration: string): string {
  const d = duration.toLowerCase();
  if (/^(30 days|1 month|31 days)$/.test(d)) return 'month';
  if (/^(1 year|12 months|365 days)$/.test(d)) return 'year';
  return duration;
}

function accessNote(p: Product): string {
  const n = p.name.toLowerCase();
  if (n.includes('slot')) return 'shared slot, not your own subscription';
  if (n.includes('shared')) return 'shared access';
  if (n.includes('edu')) return 'education account — eligibility applies';
  if (n.includes('api')) return 'API access, not an app subscription';
  if (n.includes('invite') || n.includes('join link'))
    return 'invite-link access';
  if (n.includes('personal')) return 'personal plan';
  if (n.includes('owned') || n.includes('official account'))
    return 'officially owned account';
  return 'access type confirmed on WhatsApp before payment';
}

function heroScore(p: Product): number {
  const n = p.name.toLowerCase();
  const d = p.duration.toLowerCase();
  let score = 0;
  if (p.approval === 'approved') score += 40;
  if (d === '1 month' || d === '30 days') score += 30;
  else if (d === '1 year' || d === '12 months') score += 18;
  else if (/month/.test(d)) score += 8;
  if (/full warranty/i.test(p.warranty)) score += 15;
  else if (/warranty/i.test(p.warranty) && !/no warranty/i.test(p.warranty))
    score += 6;
  if (p.stock === 'in-stock') score += 5;
  if (/api/.test(n)) score -= 25;
  if (/shared|slot/.test(n)) score -= 12;
  if (/edu|student/.test(n)) score -= 10;
  if (/trial|free|gift|code|redeem/.test(n)) score -= 20;
  if (/credit|token/.test(n)) score -= 6;
  if (/ultra|unlimited/.test(n)) score -= 18;
  if (p.price <= 0) score -= 100;
  // Prefer the middle of the price distribution over extremes.
  score -= Math.min(28, Math.abs(Math.log10(Math.max(p.price, 1)) - 3) * 14);
  score -= Math.min(10, p.name.length / 12);
  return score;
}

/*
 * Longest term a hero price may headline, in months. Beyond two years the
 * figure stops being comparable to the monthly/yearly intent the title
 * targets, and absurd terms ("PKR 827/100 years") are a trust defect.
 * Unspecified, one-time and permanent terms are not headline periods either.
 */
export function heroPeriodMonths(duration: string): number | null {
  const d = duration.toLowerCase();
  if (/not specified|one-time|permanent/.test(d)) return null;
  let months: number | null = null;
  for (const match of d.matchAll(
    /(\d+(?:\.\d+)?)\s*(years?|months?|days?|hours?)/g
  )) {
    const value = Number(match[1]);
    const unit = match[2];
    const asMonths = unit.startsWith('year')
      ? value * 12
      : unit.startsWith('month')
        ? value
        : unit.startsWith('day')
          ? value / 30
          : value / 720;
    months = Math.max(months ?? 0, asMonths);
  }
  return months;
}

function heroEligible(p: Product): boolean {
  const months = heroPeriodMonths(p.duration);
  return (
    p.approval === 'approved' &&
    p.stock === 'in-stock' &&
    p.purchasable &&
    months !== null &&
    months <= 24
  );
}

function pickHero(slug: string, basis: Product[]): HeroSku | null {
  const hand = heroSkus[slug];
  // Hand hero only when that row survives the current filter set;
  // otherwise the card would advertise a price outside the filter.
  if (hand && basis.some((p) => p.id === hand.productId)) return hand;
  if (!basis.length) return null;
  /*
   * Hero guardrails (master mission 2026-12-23): a pending, unconfirmed-stock
   * or odd-period row must not headline a collection when a buyable
   * alternative exists. A collection with no approved row at all (Roblox, MB)
   * gets no hero price — its page is noindex until a product clears review —
   * and a collection whose only rows are ineligible likewise falls back to
   * the count/typical presentation instead of crowning a misleading figure.
   */
  const eligible = basis.filter(heroEligible);
  if (!eligible.length) return null;
  const best = [...eligible].sort(
    (a, b) => heroScore(b) - heroScore(a) || a.price - b.price
  )[0];
  return {
    productId: best.id,
    label: best.name,
    price: best.price,
    period: periodLabel(best.duration),
    duration: best.duration,
    warranty: best.warranty,
    access: accessNote(best),
    quoteDate: best.date,
  };
}

/**
 * The figure a collection card leads with, and therefore the figure price
 * sorting must order by: the monthly floor when both monthly and yearly
 * terms are listed (a median across unlike terms describes no purchase),
 * otherwise the typical (median) approved quote.
 */
export function cardPrice(c: PlanCollection): number {
  if (c.hero) return c.hero.price;
  return c.bands.month && c.bands.year && c.bandsComparable
    ? c.bands.month.minPrice
    : c.medianPrice;
}

const FAMILY_STOPWORDS = new Set([
  'official',
  'package',
  'full',
  'warranty',
  'month',
  'months',
  'year',
  'years',
  'day',
  'days',
  'plan',
  'plans',
  'premium',
  'version',
  'access',
  'account',
  'subscription',
  'the',
  'and',
  'for',
  'with',
  'without',
  'no',
  'slot',
  'code',
  'credit',
  'credits',
  'redeem',
  'link',
  'gift',
  'one',
  'time',
  'per',
  'in',
  'on',
]);

/** Distinguishing product tokens: name minus brand, terms and seller noise. */
function familyStem(p: Product): Set<string> {
  const brandTokens = new Set(
    p.brand
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter(Boolean)
  );
  return new Set(
    p.name
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter(
        (t) => t.length > 2 && !brandTokens.has(t) && !FAMILY_STOPWORDS.has(t)
      )
  );
}

function sameFamily(a: Product, b: Product): boolean {
  const stemA = familyStem(a);
  const stemB = familyStem(b);
  if (stemA.size === 0 || stemB.size === 0) return stemA.size === stemB.size;
  return [...stemA].some((t) => stemB.has(t));
}

/**
 * Every canonical parent, one card per tool (parent fix, 2026-12-30).
 * Priority/money tools first (PRIORITY_COLLECTIONS order), then the rest
 * by variant count, name as tie-break; the API bucket stays last.
 * Homepage visibility is not indexability: INDEXABLE_COLLECTIONS still
 * gates which /plans/ pages Google is asked to index.
 *
 * Parents whose rows are all API rows (DeepSeek, Qwen) have no collection
 * page of their own; they still get a homepage card, synthesized from
 * their rows and linking into the API collection filtered to the brand,
 * so "all parents" is literally all of them.
 */
export function homeCollections(input: Product[]): PlanCollection[] {
  const collections = groupCollections(input);
  const represented = new Set(collections.map((g) => g.slug));
  const eligible = input.filter((p) => p.approval !== 'excluded');
  for (const slug of Object.keys(CANONICAL_PARENTS)) {
    if (represented.has(slug)) continue;
    const rows = eligible.filter((p) => p.brandSlug === slug);
    if (!rows.length) continue;
    const prices = rows.map((p) => p.price).sort((a, b) => a - b);
    const middle = Math.floor((prices.length - 1) / 2);
    collections.push({
      slug,
      title: `${CANONICAL_PARENTS[slug].name} plans`,
      brand: CANONICAL_PARENTS[slug].name,
      logo: rows.find((p) => p.logo)?.logo ?? null,
      count: rows.length,
      approvedCount: rows.filter((p) => p.approval === 'approved').length,
      minPrice: prices[0],
      maxPrice: prices[prices.length - 1],
      medianPrice:
        prices.length % 2 === 0
          ? Math.round((prices[middle] + prices[middle + 1]) / 2)
          : prices[middle],
      bands: { month: null, year: null },
      bandsComparable: false,
      categories: [CANONICAL_PARENTS[slug].category],
      isApi: false,
      hero: null,
      href: `/plans/api/?brand=${encodeURIComponent(CANONICAL_PARENTS[slug].name)}`,
    });
  }
  const priority = new Map(PRIORITY_COLLECTIONS.map((slug, i) => [slug, i]));
  return collections.sort((a, b) => {
    if (a.isApi !== b.isApi) return a.isApi ? 1 : -1;
    const pa = priority.get(a.slug);
    const pb = priority.get(b.slug);
    if (pa !== undefined || pb !== undefined)
      return (pa ?? Number.MAX_SAFE_INTEGER) - (pb ?? Number.MAX_SAFE_INTEGER);
    return b.count - a.count || a.brand.localeCompare(b.brand);
  });
}

/**
 * Sibling collections worth comparing against one specific collection.
 *
 * Every collection already sits two clicks from the homepage through
 * /categories/, so this is not about making the pages reachable. It is about
 * the link itself: a reader comparing security subscriptions should be able to
 * move sideways to another security subscription without going back to the hub,
 * and a crawler should see the 108 money pages linking to each other with
 * descriptive anchors instead of only receiving links from a single index page.
 *
 * Relevance is ranked in two passes — shared category first, then a similar
 * typical price — so a niche collection with no category peers still gets
 * genuinely comparable neighbours. Nothing is estimated: both the category and
 * the median price come from the same rows that the page lists.
 */
export type RelatedCollection = PlanCollection & {
  /** Why this collection is shown: it shares a category, or it is priced alike. */
  reason: 'category' | 'price';
};

export function relatedCollections(
  all: PlanCollection[],
  slug: string,
  limit = 6
): RelatedCollection[] {
  const self = all.find((c) => c.slug === slug);
  if (!self) return [];
  // Related rails link only curated indexable collections (shrink
  // round 2): internal links should concentrate on pages we ask
  // Google to index, not dilute into noindex fragments.
  const others = all.filter(
    (c) =>
      c.slug !== slug && c.approvedCount > 0 && isIndexableCollection(c.slug)
  );

  // Log ratio so a PKR 400 collection is not "close" to a PKR 40,000 one.
  const distance = (c: PlanCollection) =>
    Math.abs(
      Math.log(Math.max(c.medianPrice, 1) / Math.max(self.medianPrice, 1))
    );

  const picked: RelatedCollection[] = [];
  const taken = new Set<string>();

  const sameCategory = others
    .filter((c) =>
      c.categories.some((category) => self.categories.includes(category))
    )
    .sort((a, b) => distance(a) - distance(b) || b.count - a.count);
  for (const c of sameCategory) {
    if (picked.length >= limit) break;
    picked.push({ ...c, reason: 'category' });
    taken.add(c.slug);
  }

  if (picked.length < limit) {
    const byPrice = others
      .filter((c) => !taken.has(c.slug))
      .sort((a, b) => distance(a) - distance(b) || b.count - a.count);
    for (const c of byPrice) {
      if (picked.length >= limit) break;
      picked.push({ ...c, reason: 'price' });
      taken.add(c.slug);
    }
  }

  return picked;
}

/**
 * Per-provider summary inside the API collection (A2). The API page is
 * one static collection, but a ?brand=DeepSeek visit must lead with
 * DeepSeek's own count and cheapest quote — not the whole-collection
 * hero (Claude). Summaries are computed from the same rows the filter
 * shows, so summary, count and results cannot disagree.
 */
export type ApiBrandSummary = {
  brand: string;
  count: number;
  fromPrice: number;
  fromDuration: string;
  fromWarranty: string;
  fromName: string;
  fromSlug: string;
  fromId: string;
};

export function apiBrandSummaries(input: Product[]): ApiBrandSummary[] {
  const byBrand = new Map<string, Product[]>();
  for (const p of input) {
    if (p.approval === 'excluded' || collectionSlug(p) !== 'api') continue;
    const rows = byBrand.get(p.brand);
    if (rows) rows.push(p);
    else byBrand.set(p.brand, [p]);
  }
  return [...byBrand.entries()]
    .map(([brand, rows]) => {
      const cheapest = [...rows].sort(
        (a, b) => a.price - b.price || a.name.localeCompare(b.name)
      )[0];
      return {
        brand,
        count: rows.length,
        fromPrice: cheapest.price,
        fromDuration: cheapest.duration,
        fromWarranty: cheapest.warranty,
        fromName: cheapest.name,
        fromSlug: cheapest.slug,
        fromId: cheapest.id,
      };
    })
    .sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand));
}
