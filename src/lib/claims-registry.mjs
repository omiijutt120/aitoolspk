/**
 * Claims registry (SEO repair A3/X2, 2026-12-31).
 *
 * Two kinds of rows must not silently set AI-store claims:
 *  - Non-AI parents (a coffee discount code is not an AI tool): kept
 *    listed and orderable, but excluded from AI summaries, the price
 *    index lead/tables and llms discovery lists.
 *  - Suspect claim types (shared login, education, lifetime, reseller
 *    or warranty claims): flagged for owner review with the proof each
 *    type needs. Flagging changes no price, plan or copy by itself;
 *    permission/supply proof is an owner decision (see
 *    docs/CLAIMS_REGISTRY.md).
 */

export const NON_AI_PARENT_SLUGS = new Set(['highlands-coffee']);

export function isNonAiProduct(product) {
  return NON_AI_PARENT_SLUGS.has(product.brandSlug);
}

export const CLAIM_TYPES = [
  {
    id: 'shared-access',
    label: 'Shared / slot access',
    pattern: /\b(shared|sharing|slot)\b/i,
    proofNeeded:
      'Authorised access model: who controls the account and whether the vendor permits seat sharing',
  },
  {
    id: 'education',
    label: 'Education / student eligibility',
    pattern: /\b(edu|education|student|school|k12)\b/i,
    proofNeeded:
      'Eligibility route: who qualifies and how enrolment is verified',
  },
  {
    id: 'lifetime',
    label: 'Lifetime / permanent claim',
    pattern: /\b(lifetime|permanent)\b/i,
    proofNeeded:
      'What "lifetime" binds to (account, workspace or seller) and the remedy if access ends',
  },
  {
    id: 'free-trial',
    label: 'Free / trial / gift label',
    pattern: /\b(free|trial|gift)\b|\$0\b/i,
    proofNeeded:
      'What is actually supplied for the listed price and what it converts to',
  },
  {
    id: 'warranty',
    label: 'Warranty claim',
    pattern: /\bwarranty\b|\(\s*(?:fw|nw|\d+\s*(?:dw|hw))\s*\)/i,
    proofNeeded:
      'Warranty period per offer and the remedy (restore, replace or refund) within it',
  },
];

/** Claim types a listing's own name asserts. Name-only, never inferred. */
export function claimFlags(product) {
  const name = String(product?.name ?? '');
  return CLAIM_TYPES.filter((claim) => claim.pattern.test(name)).map(
    (claim) => claim.id
  );
}

/** Free/trial/gift rows are a different access type from a paid plan. */
export function isFreeOrTrial(product) {
  return /\b(free|trial|gift)\b|\$0\b/i.test(String(product?.name ?? ''));
}
