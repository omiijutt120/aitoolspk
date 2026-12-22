import type { Product } from './types';
import { homeSelection, orderCatalog } from './catalog-order';
import { collectionSlug } from './catalog-identity.mjs';
import { durationBand } from './duration-band';
export { collectionSlug } from './catalog-identity.mjs';

/** Cheapest and middle listed quote inside one normalized duration band. */
export type BandSummary = {
  count: number;
  minPrice: number;
  medianPrice: number;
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
};

export function collectionProducts(input: Product[], slug: string): Product[] {
  return orderCatalog(
    input.filter((p) => p.approval !== 'excluded' && collectionSlug(p) === slug)
  );
}

function summarizeBand(prices?: number[]): BandSummary | null {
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
  };
}

/** Every eligible offer belongs to exactly one parent, including all API offers. */
export function groupCollections(input: Product[]): PlanCollection[] {
  const groups = new Map<string, PlanCollection>();
  const prices = new Map<string, number[]>();
  const bandTotals = new Map<string, { month?: number[]; year?: number[] }>();
  const bandFloors = new Map<string, { month?: Product; year?: Product }>();
  const listed = orderCatalog(input.filter((p) => p.approval !== 'excluded'));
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
      const bucket = prices.get(slug);
      if (bucket) bucket.push(p.price);
      else prices.set(slug, [p.price]);
      const band = durationBand(p.duration);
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
        title: slug === 'api' ? 'API plans' : `${p.brand} plans`,
        brand: slug === 'api' ? 'APIs & developer tools' : p.brand,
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
    group.bands = {
      month: summarizeBand(totals?.month),
      year: summarizeBand(totals?.year),
    };
    const floors = bandFloors.get(group.slug);
    group.bandsComparable = Boolean(
      floors?.month &&
        floors?.year &&
        sameFamily(floors.month, floors.year)
    );
  }
  const collections = [...groups.values()];
  return [
    ...collections.filter((g) => !g.isApi),
    ...collections.filter((g) => g.isApi),
  ];
}

/**
 * The figure a collection card leads with, and therefore the figure price
 * sorting must order by: the monthly floor when both monthly and yearly
 * terms are listed (a median across unlike terms describes no purchase),
 * otherwise the typical (median) approved quote.
 */
export function cardPrice(c: PlanCollection): number {
  return c.bands.month && c.bands.year && c.bandsComparable
    ? c.bands.month.minPrice
    : c.medianPrice;
}

const FAMILY_STOPWORDS = new Set([
  'official','package','full','warranty','month','months','year','years',
  'day','days','plan','plans','premium','version','access','account',
  'subscription','the','and','for','with','without','no','slot','code',
  'credit','credits','redeem','link','gift','one','time','per','in','on',
]);

/** Distinguishing product tokens: name minus brand, terms and seller noise. */
function familyStem(p: Product): Set<string> {
  const brandTokens = new Set(
    p.brand.toLowerCase().split(/[^a-z]+/).filter(Boolean)
  );
  return new Set(
    p.name
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter(
        (t) =>
          t.length > 2 && !brandTokens.has(t) && !FAMILY_STOPWORDS.has(t)
      )
  );
}

function sameFamily(a: Product, b: Product): boolean {
  const stemA = familyStem(a);
  const stemB = familyStem(b);
  if (stemA.size === 0 || stemB.size === 0) return stemA.size === stemB.size;
  return [...stemA].some((t) => stemB.has(t));
}

export function homeCollections(input: Product[]): PlanCollection[] {
  const featured = new Set(homeSelection(input).map(collectionSlug));
  return groupCollections(input).filter((g) => featured.has(g.slug) || g.isApi);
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
  const others = all.filter((c) => c.slug !== slug);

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
