import type { Product } from './types';
export const PRIORITY_COLLECTIONS: string[];
export const NOINDEX_COLLECTIONS: string[];
export const INDEXABLE_COLLECTIONS: string[];
export function isIndexableCollection(slug: string): boolean;
export const INDEXABLE_ROUTE_PATTERNS: string[];
export const HEROES_BY_COLLECTION: Record<string, string[]>;
export const HERO_PRODUCT_IDS: string[];
export function isHeroProduct(product: Product | null | undefined): boolean;
