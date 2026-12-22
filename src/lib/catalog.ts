import raw from '../../data/catalog.json';
import type { Product } from './types';
import { isApiProduct } from './catalog-identity.mjs';
export const products = (raw as Product[]).filter(
  (p) => p.approval !== 'excluded'
);
export const productBySlug = (slug: string) =>
  products.find((p) => p.slug === slug);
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
  const group = products.filter(
    (p) =>
      p.brandSlug === brand &&
      p.stock === 'in-stock' &&
      !p.risk &&
      /* API rows live in the API collection; featuring one on a brand card
       * would advertise its price under a collection that does not list it. */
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
