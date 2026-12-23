import raw from '../../data/catalog.json';
import type { Product } from './types';
import { isApiProduct } from './catalog-identity.mjs';
import { heroSkus } from './hero-skus';
export const products = (raw as Product[]).filter(
  (p) => p.approval !== 'excluded'
);
export const productBySlug = (slug: string) =>
  products.find((p) => p.slug === slug);
/*
 * Homepage trending cards must quote the same most-buyable plan as the hero
 * price table directly below them (master mission 2026-12-23). Selecting the
 * shortest-name row per brand put Claude Pro X5 PKR 27,488 on the card while
 * the table said Pro PKR 5,268. Brands with a hand-curated hero therefore
 * feature that exact catalog row; other brands keep the previous selection.
 */
export const featured = [
  'chatgpt',
  'claude',
  'canva',
  'capcut',
  'perplexity',
  'notion',
  'elevenlabs',
  'cursor',
].flatMap((brand) => {
  const hero = heroSkus[brand];
  if (hero) {
    const row = products.find((p) => p.id === hero.productId);
    if (row) return [row];
  }
  const group = products.filter(
    (p) =>
      p.brandSlug === brand &&
      p.stock === 'in-stock' &&
      !p.risk &&
      /* API rows live in the API collection; featuring one on a brand card
       * would advertise its price under a collection that does not list it.
       * The hand-hero exemption in catalog-identity is the one exception. */
      !isApiProduct(p)
  );
  return group
    .sort(
      (a, b) =>
        Number(b.approval === 'approved') - Number(a.approval === 'approved') ||
        a.name.length - b.name.length
    )
    .slice(0, 1);
});
