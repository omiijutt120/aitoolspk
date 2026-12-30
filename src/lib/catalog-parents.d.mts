export const CANONICAL_PARENTS: Record<
  string,
  { name: string; category: string }
>;
export const PARENT_ALIASES: Record<string, string>;
export const JUNK_PARENT_WORDS: Set<string>;
export function isCanonicalParent(slug: string): boolean;
export function vpnProviderSlug(name: string): string | null;
export function canonicalParentSlug(product: {
  brandSlug?: string;
  name?: string;
}): string;
export function detectCanonicalParent(name: string): string | null;
