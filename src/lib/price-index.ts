import type { Product } from './types';
import { isStale } from './commerce.mjs';
import { products } from './catalog';
import {
  collectionProducts,
  groupCollections,
  type PlanCollection,
} from './collections';
import { isNonAiProduct } from './claims-registry.mjs';
import { honestDurationLabel } from './catalog-units.mjs';

export type PriceIndexEntry = PlanCollection & {
  /** Cheapest listed seller quote for this tool. */
  from: number;
  /** Highest listed seller quote for this tool. */
  to: number;
  /** Distinct duration labels, shortest-sounding first is not guaranteed. */
  durations: string[];
  /** Distinct warranty labels exactly as the seller listed them. */
  warranties: string[];
  /** Capture date of the cheapest quote behind `from`. */
  fromDate: string;
  /** Most recent quote date in the collection. */
  newestQuote: string;
  /** Offers whose seller approval is still pending. */
  pendingOffers: number;
  /** Offers with seller approval recorded. */
  approvedOffers: number;
  /** Offers whose quote date is outside the seven-day refresh window. */
  staleOffers: number;
};

const IGNORED = new Set(['', 'not specified']);

/** Owner-listed warranty text without the review disclaimer suffix. */
export function warrantyText(value: string) {
  return value
    .replace(/\s*\(listed;\s*unverified\)/i, '')
    .trim()
    .toLowerCase();
}

/**
 * AI price index rows. Non-AI parents (Highlands Coffee discount code)
 * stay listed on the site but never enter AI summaries or this index's
 * tables/lead; they are returned separately by nonAiPriceIndex().
 */
export function priceIndex(
  input: Product[] = products,
  now = new Date()
): PriceIndexEntry[] {
  return buildPriceIndex(
    input.filter((p) => p.approval !== 'excluded' && !isNonAiProduct(p)),
    now
  );
}

export function nonAiPriceIndex(
  input: Product[] = products,
  now = new Date()
): PriceIndexEntry[] {
  return buildPriceIndex(
    input.filter((p) => p.approval !== 'excluded' && isNonAiProduct(p)),
    now
  );
}

function buildPriceIndex(
  eligible: Product[],
  now: Date
): PriceIndexEntry[] {
  return groupCollections(eligible).map((group) => {
    const plans = collectionProducts(eligible, group.slug);
    const durations = [
      ...new Set(
        plans
          .map((p) => honestDurationLabel(p.duration.trim()))
          .filter((d) => !IGNORED.has(d.toLowerCase()))
      ),
    ];
    const warranties = [
      ...new Set(
        plans
          .map((p) => p.warranty.trim())
          .filter((w) => !IGNORED.has(w.toLowerCase()))
      ),
    ];
    return {
      ...group,
      from: group.minPrice,
      to: group.maxPrice,
      durations,
      warranties,
      /* The cheapest row, so the index can show the date that figure was
         captured. Ties resolve to the most recent quote, because a newer
         capture is the one a reader can still ask the seller about. */
      /* Same basis as group.minPrice: approved rows when any exist, so the
       * date belongs to the row behind the advertised floor. */
      fromDate: [
        ...(plans.some((p) => p.approval === 'approved')
          ? plans.filter((p) => p.approval === 'approved')
          : plans),
      ].sort((a, b) => a.price - b.price || b.date.localeCompare(a.date))[0]
        .date,
      newestQuote: plans
        .map((p) => p.date)
        .sort()
        .at(-1) as string,
      pendingOffers: plans.filter((p) => p.approval !== 'approved').length,
      approvedOffers: plans.filter((p) => p.approval === 'approved').length,
      staleOffers: plans.filter((p) => isStale(p, now)).length,
    };
  });
}

export type PriceIndexStats = {
  /** AI collections (rows of the index; DeepSeek/Qwen sit inside API). */
  tools: number;
  /** Deduped AI tool parents behind those collections, by brand slug. */
  parentTools: number;
  /** Deduped AI offers, by unique product ID. */
  offers: number;
  /** Non-AI offers listed separately (never in AI summaries). */
  nonAiOffers: number;
  /** Every listed offer: offers + nonAiOffers, deduped by ID. */
  totalOffers: number;
  cheapest: number;
  mostExpensive: number;
  oldestQuote: string;
  newestQuote: string;
  pendingOffers: number;
  approvedOffers: number;
  staleOffers: number;
  asOf: string;
};

export function priceIndexStats(
  input: Product[] = products,
  now = new Date()
): PriceIndexStats {
  const listed = input.filter((p) => p.approval !== 'excluded');
  const eligible = listed.filter((p) => !isNonAiProduct(p));
  const nonAi = listed.filter((p) => isNonAiProduct(p));
  // A5 reconcile: totals are deduped by offer ID and the collection
  // rows must sum back to the same offers — no double-counted API
  // overlap, no parent silently missing from the arithmetic.
  const uniqueIds = new Set(listed.map((p) => p.id));
  const collections = groupCollections(eligible);
  const rowOffers = collections.reduce((sum, row) => sum + row.count, 0);
  if (uniqueIds.size !== listed.length)
    throw new Error(
      `Price index reconcile failed: ${listed.length} rows, ${uniqueIds.size} unique offer IDs`
    );
  if (rowOffers !== eligible.length)
    throw new Error(
      `Price index reconcile failed: collections sum to ${rowOffers}, AI offers ${eligible.length}`
    );
  const prices = eligible.map((p) => p.price);
  const dates = eligible.map((p) => p.date).sort();
  return {
    tools: collections.length,
    parentTools: new Set(eligible.map((p) => p.brandSlug)).size,
    offers: eligible.length,
    nonAiOffers: nonAi.length,
    totalOffers: listed.length,
    cheapest: Math.min(...prices),
    mostExpensive: Math.max(...prices),
    oldestQuote: dates[0],
    newestQuote: dates.at(-1) as string,
    pendingOffers: eligible.filter((p) => p.approval !== 'approved').length,
    approvedOffers: eligible.filter((p) => p.approval === 'approved').length,
    staleOffers: eligible.filter((p) => isStale(p, now)).length,
    asOf: now.toISOString().slice(0, 10),
  };
}

/** `1 month, 7 days +3 more` — bounded so a table cell stays readable. */
export function summarise(values: string[], limit = 2) {
  if (!values.length) return 'Confirm with seller';
  const shown = values.slice(0, limit).join(', ');
  const rest = values.length - limit;
  return rest > 0 ? `${shown} +${rest} more` : shown;
}

export function displayedWarranty(entry: PriceIndexEntry) {
  return summarise(entry.warranties.map(warrantyText), 2);
}
