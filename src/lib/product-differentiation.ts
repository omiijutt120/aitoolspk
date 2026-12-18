// Per-group content differentiation overrides (T-03, TITAN thin-content).
//
// Same-name product groups previously rendered the identical 70-question
// template FAQ block (~91% identical answers within a brand). For a group
// listed in data/seo/product-differentiation.json, the product page renders
// a distinct intro, a sibling comparison table, and a pruned FAQ set built
// only from catalog facts (duration, warranty label, price, quote date).
// Removing a product from the JSON restores the template rendering, so the
// batch is fully reversible. Commercial facts are never overridden here.
import differentiation from '../../data/seo/product-differentiation.json';
import type { FaqEntry } from './product-keywords-faq';

export type ProductDifferentiation = {
  intro: string;
  faqs: FaqEntry[];
  /** Product IDs of every listing in the same-name group, for comparison. */
  groupIds: string[];
};

const products = differentiation.products as Record<
  string,
  { intro: string; faqs: FaqEntry[] }
>;
const groupIds = Object.keys(products);

export function differentiationFor(
  productId: string
): ProductDifferentiation | null {
  const entry = products[productId];
  if (!entry) return null;
  return { intro: entry.intro, faqs: entry.faqs, groupIds };
}
