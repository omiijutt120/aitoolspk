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
 * Owner-confirmed store terms: Easypaisa/JazzCash in Pakistan, Binance for
 * international clients (2026-12-13); Instant Delivery on in-stock plans
 * after payment confirmation, and warranty AND refund within each
 * product's given warranty period (2026-12-30). Account title and fees
 * were not provided and are not invented.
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
 * facts are identical. Delivery copy is stock-aware (owner terms
 * 2026-12-30); no review claims are invented.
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
  stock?: 'in-stock' | 'out-of-stock' | 'unconfirmed';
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
      q: `What warranty and refund cover does this ${p.brand} listing carry?`,
      a: /no warranty/i.test(p.warranty)
        ? `This variant is marked: ${p.warranty}. It carries neither warranty nor refund cover, which is why it is priced as it is.`
        : /confirm/i.test(p.warranty)
          ? `This listing states: ${p.warranty} — the exact period is confirmed in writing on WhatsApp before you pay; warranty and refund then both apply within that confirmed period.`
          : `This listing carries: ${p.warranty}. Within that given warranty period, both warranty support and a refund apply if the agreed access stops working and cannot be restored.`,
    },
    {
      topic: 'delivery',
      q: `How fast is delivery for this ${p.brand} plan?`,
      a:
        p.stock === 'out-of-stock'
          ? `This plan is currently out of stock, so it cannot be ordered right now. Message us on WhatsApp to ask about restock.`
          : p.stock === 'unconfirmed'
            ? `Stock is confirmed on WhatsApp first; once confirmed and your payment is confirmed, delivery is instant in the same conversation.`
            : `Instant Delivery: this plan is in stock, so once your payment is confirmed on WhatsApp, access is delivered right away in the same conversation.`,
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
    a: `Message Ai Tools PK on WhatsApp at +92 371 4549245 with this plan name, confirm the final ${price} price, access and warranty, then pay via Easypaisa or JazzCash (Binance for international clients) and share the proof for Instant Delivery on in-stock plans.`,
  });
  return faqs;
}
