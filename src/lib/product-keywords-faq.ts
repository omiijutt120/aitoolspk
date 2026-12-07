import keywordsData from '../../data/seo/product-keywords.json';
import faqsData from '../../data/seo/product-faqs.json';

export type KeywordEntry = {
  keyword: string;
  source: 'GSC' | 'RESEARCH' | 'PATTERN' | 'DERIVED';
  position: number | null;
  /** Search volume is never measured — always UNKNOWN. No volumes invented. */
  volume: 'UNKNOWN';
};

export type FaqEntry = { topic: string; q: string; a: string };

type KeywordsFile = {
  products: Record<
    string,
    { primary: string; keywords: [string, KeywordEntry['source'], number | null][] }
  >;
};

type FaqsFile = {
  products: Record<string, { faqs: [string, string, string][] }>;
};

const keywords = (keywordsData as unknown as KeywordsFile).products;
const faqs = (faqsData as unknown as FaqsFile).products;

/** Primary ranking target for a product, e.g. "netflix premium price in pakistan". */
export function productPrimaryKeyword(productId: string): string | null {
  return keywords[productId]?.primary ?? null;
}

export function productKeywordsFor(productId: string): KeywordEntry[] {
  const entry = keywords[productId];
  if (!entry) return [];
  return entry.keywords.map(([keyword, source, position]) => ({
    keyword,
    source,
    position,
    volume: 'UNKNOWN' as const,
  }));
}

/** All 70 template FAQs for a product. Data exists for every product, but the
 *  page only renders them when the product is indexable (see page.tsx). */
export function productFaqsFor(productId: string): FaqEntry[] {
  const entry = faqs[productId];
  if (!entry) return [];
  return entry.faqs.map(([topic, q, a]) => ({ topic, q, a }));
}

/** The FAQs shown in FAQPage JSON-LD: only the first 10, which are the ones
 *  open by default on the page. Never more than what is visible. */
export function productFaqsVisible(productId: string): FaqEntry[] {
  return productFaqsFor(productId).slice(0, 10);
}
