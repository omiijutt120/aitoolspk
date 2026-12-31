'use client';
import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import type { ApiBrandSummary } from '@/lib/collections';
import { money } from '@/lib/commerce.mjs';
import { variantAnchorId } from '@/lib/product-link';

/**
 * A2: the API collection is one static page, but a ?brand=DeepSeek
 * visit must lead with DeepSeek — its own count, cheapest quote,
 * duration and warranty — not the whole-collection summary. The
 * server renders the neutral per-provider table; this banner binds
 * the lead to the selected provider and follows back/forward/reset
 * through the same catalog-query events the filter uses. An unknown
 * brand gets the neutral comparison, never another provider's price.
 * Canonical stays /plans/api/; no per-parameter index pages.
 */
const subscribe = (cb: () => void) => {
  window.addEventListener('popstate', cb);
  window.addEventListener('catalog-query', cb);
  return () => {
    window.removeEventListener('popstate', cb);
    window.removeEventListener('catalog-query', cb);
  };
};
const getSnapshot = () => window.location.search;
const getServerSnapshot = () => '';

export function ApiBrandSummaryBanner({
  summaries,
}: {
  summaries: ApiBrandSummary[];
}) {
  const search = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const brand = new URLSearchParams(search).get('brand');
  if (!brand) return null;
  const selected = summaries.find(
    (summary) => summary.brand.toLowerCase() === brand.toLowerCase()
  );
  if (!selected)
    return (
      <div className="collection-cost-answer" role="status">
        <h2>No {brand} API plans are listed</h2>
        <p>
          That provider has no API offers in the current catalogue. The neutral
          provider comparison below lists every API provider with its own count
          and cheapest quote; clear the brand filter to see all API plans.
        </p>
      </div>
    );
  return (
    <div className="collection-cost-answer" role="status">
      <h2>
        {selected.brand} API plans in Pakistan: from {money(selected.fromPrice)}
      </h2>
      <p>
        {selected.count} {selected.brand} API{' '}
        {selected.count === 1 ? 'plan' : 'plans'} listed. Cheapest quote:{' '}
        <Link
          href={`/plans/api/#${variantAnchorId({ id: selected.fromId })}`}
          prefetch={false}
        >
          {selected.fromName}
        </Link>{' '}
        at {money(selected.fromPrice)} ({selected.fromDuration},{' '}
        {selected.fromWarranty}). The plans below are filtered to{' '}
        {selected.brand}; confirm the exact credit allowance, duration and
        warranty on WhatsApp before paying.
      </p>
    </div>
  );
}
