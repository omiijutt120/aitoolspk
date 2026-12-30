// Product FAQs are generated from catalog facts only (SEO reset
// 2026-12-22; quota maps retired in the catalog migration 2026-12-29).
//
// The old per-product quota maps (100+ keywords / 70 template FAQs per
// product, sharded under data/seo/) described the pre-migration catalog
// and must not be regenerated for the new one: templated quota content
// is exactly what the shrink/indexing recovery removed. Product pages
// render productSpecificFaqs below; the keyword/FAQ map accessors remain
// as empty stubs so no page can silently depend on stale quota data.

export type KeywordEntry = {
  keyword: string;
  source: 'GSC' | 'RESEARCH' | 'PATTERN' | 'DERIVED';
  position: number | null;
  /** Search volume is never measured — always UNKNOWN. No volumes invented. */
  volume: 'UNKNOWN';
};

export type FaqEntry = { topic: string; q: string; a: string };

/**
 * Owner-confirmed store payment methods (2026-12-13): Easypaisa/JazzCash in
 * Pakistan, Binance for international clients. Account title, fees,
 * delivery and refund specifics were not provided and are not invented.
 */
export const VERIFIED_PAYMENT_ANSWER =
  'Yes. In Pakistan you can pay via Easypaisa or JazzCash; international clients can pay via Binance. Confirm the exact plan and price on WhatsApp at +92 371 4549245 before paying.';

/** Quota keyword map retired 2026-12-29: no per-product keyword data. */
export function productPrimaryKeyword(_productId: string): string | null {
  return null;
}

/** Quota keyword map retired 2026-12-29: no per-product keyword data. */
export function productKeywordsFor(_productId: string): KeywordEntry[] {
  return [];
}

/** Quota FAQ map retired 2026-12-29; pages use productSpecificFaqs. */
export function productFaqsFor(_productId: string): FaqEntry[] {
  return [];
}

/** Quota FAQ map retired 2026-12-29; pages use productSpecificFaqs. */
export function productFaqsVisible(_productId: string): FaqEntry[] {
  return [];
}

/**
 * Product-specific FAQs generated from catalog facts only (SEO reset
 * 2026-12-22). Replaces the 70-question templated quota block: every
 * answer states this listing's own price, duration, warranty, access and
 * quote date, so no two products share identical FAQ text unless their
 * facts are identical. No delivery/review claims are invented.
 */
export type ProductFacts = {
  name: string;
  brand: string;
  price: number;
  duration: string;
  warranty: string;
  access: string;
  credits?: string;
  date: string;
};

export function productSpecificFaqs(p: ProductFacts): FaqEntry[] {
  const price = `PKR ${p.price.toLocaleString('en-PK')}`;
  const faqs: FaqEntry[] = [
    {
      topic: 'price',
      q: `What is the price of ${p.name} in Pakistan?`,
      a: `${p.name} is listed at ${price} for ${p.duration} (seller quote dated ${p.date}). Confirm the current price on WhatsApp at +92 371 4549245 before paying, as quotes can change.`,
    },
    {
      topic: 'payment',
      q: 'Can I pay with Easypaisa or JazzCash?',
      a: VERIFIED_PAYMENT_ANSWER,
    },
    {
      topic: 'duration',
      q: `How long does this ${p.brand} plan last?`,
      a: `This listing runs for ${p.duration}. Duration is the access period; the warranty below is a separate seller promise.`,
    },
    {
      topic: 'warranty',
      q: `What warranty does this ${p.brand} listing carry?`,
      a: `The seller warranty stated for this listing is: ${p.warranty}. Get the exact coverage in writing on WhatsApp before paying.`,
    },
    {
      topic: 'access',
      q: `How do I get access to this ${p.brand} plan?`,
      a: `${p.access} Never share passwords, cookies or security codes during ordering.`,
    },
  ];
  if (p.credits) {
    faqs.push({
      topic: 'credits',
      q: `How many credits does this ${p.brand} plan include?`,
      a: `This listing states: ${p.credits}. Credit consumption varies by model and feature, so confirm the balance and expiry on WhatsApp before paying.`,
    });
  }
  faqs.push({
    topic: 'order',
    q: `How do I order ${p.name}?`,
    a: `Message Ai Tools PK on WhatsApp at +92 371 4549245 with this plan name, confirm the final ${price} price, access and warranty, then pay via Easypaisa or JazzCash (Binance for international clients).`,
  });
  return faqs;
}
