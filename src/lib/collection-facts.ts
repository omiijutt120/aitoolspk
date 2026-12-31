import type { Product } from './types';
import { isFreeOrTrial } from './claims-registry.mjs';

/**
 * Numbers that are true for one collection and false for every other.
 *
 * A buying guide that says "confirm the product ID and warranty before paying"
 * on 108 pages is boilerplate: the sentence is right, but it carries no
 * information about the page it sits on, so it adds nothing a reader or an
 * answer engine can use. These helpers turn the catalogue's own rows into
 * collection-specific statements — the cheapest and dearest listing by name, how
 * many rows state a term, and what a month actually costs at the bottom of the
 * range — so the guide has something to say that only applies here.
 *
 * Nothing is estimated. Every figure is read from the listings being rendered,
 * and a statement is omitted entirely when the data cannot support it.
 */

const UNIT_MONTHS: Record<string, number> = {
  hour: 1 / 720,
  day: 1 / 30,
  week: 7 / 30,
  month: 1,
  year: 12,
};

/** Months implied by a listing's duration label, or null when it states none. */
export function durationMonths(duration: string): number | null {
  const text = (duration ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!text || /not specified|unknown|n\/a|^-$/.test(text)) return null;
  const match = text.match(/(\d+(?:\.\d+)?)\s*(hour|day|week|month|year)s?/);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value * UNIT_MONTHS[match[2]];
}

export type ListingBand = {
  plan: Product;
  months: number | null;
  /** Price normalised to 30 days, rounded. Null when the term is unknown. */
  perMonth: number | null;
};

const band = (plan: Product): ListingBand => {
  const months = durationMonths(plan.duration);
  return {
    plan,
    months,
    perMonth: months ? Math.round(plan.price / months) : null,
  };
};

export type CollectionFacts = {
  count: number;
  /** True when headline figures use approved rows only (pending excluded). */
  approvedBasis: boolean;
  /** Rows behind the headline figures. */
  basisCount: number;
  cheapest: ListingBand;
  /**
   * Cheapest non-Free/trial row. A PKR 99 "Free"-labelled listing is a
   * different access type from the paid plan (A4), so when it is the
   * floor the guide names the paid-plan floor separately.
   */
  cheapestPaid: ListingBand | null;
  dearest: ListingBand;
  /** Cheapest listing whose stated term is roughly one month. */
  monthly: ListingBand | null;
  /** Cheapest listing whose stated term is roughly a year or longer. */
  yearly: ListingBand | null;
  stated: number;
  unstated: number;
  shortest: ListingBand | null;
  longest: ListingBand | null;
  warrantyStated: number;
  warrantyNone: number;
};

const NONE = /^(?:no|without) warranty\b/i;
const UNSPECIFIED = /^(?:not specified|unknown|n\/?a|-|confirm on whatsapp)$/i;
const warrantyLabel = (plan: Product) => (plan.warranty ?? '').trim();

/**
 * Rows allowed to set a collection's headline figures: approved rows when
 * any exist, otherwise every listed row. Pending offers stay listed, but an
 * unverified row must not become the advertised cheapest/typical figure.
 */
export function priceBasis(plans: Product[]): Product[] {
  const approved = plans.filter((p) => p.approval === 'approved');
  return approved.length > 0 ? approved : plans;
}

export function collectionFacts(plans: Product[]): CollectionFacts | null {
  if (plans.length === 0) return null;

  const basis = priceBasis(plans);
  const byPrice = [...basis].sort((a, b) => a.price - b.price);
  const bands = byPrice.map(band);
  const withTerm = bands.filter((b) => b.months !== null);

  const monthly =
    withTerm
      .filter(
        (b) => (b.months as number) >= 0.75 && (b.months as number) <= 1.6
      )
      .sort((a, b) => (a.perMonth as number) - (b.perMonth as number))[0] ??
    null;
  /* Capped at three years: a 20- or 100-year licence key divided by its term
   * renders as ~PKR 1 per 30 days, which describes no purchase anyone makes.
   * Licence-like rows keep their listed price and term; they just do not
   * become the "cheapest twelve-month row" or a per-30-day figure. The same
   * applies inside the cap: a PKR 14 three-year gift slot (Canva, live
   * 2026-12-23) rendered "about PKR 0 per 30 days", so a per-30-day figure
   * under PKR 10 never becomes the longer-term pick either. The listing
   * itself stays listed at its recorded price; only this derived figure
   * moves to the next real row. */
  const yearly =
    withTerm
      .filter(
        (b) =>
          (b.months as number) >= 11.5 &&
          (b.months as number) <= 36 &&
          (b.perMonth as number) >= 10
      )
      .sort((a, b) => (a.perMonth as number) - (b.perMonth as number))[0] ??
    null;

  const allWithTerm = plans
    .map(band)
    .filter((b) => b.months !== null);
  const byTerm = [...allWithTerm].sort(
    (a, b) => (a.months as number) - (b.months as number)
  );

  return {
    count: plans.length,
    approvedBasis: basis.length !== plans.length,
    basisCount: basis.length,
    cheapest: bands[0],
    cheapestPaid:
      bands.find((b) => !isFreeOrTrial(b.plan)) ?? null,
    dearest: bands[bands.length - 1],
    monthly,
    yearly,
    stated: allWithTerm.length,
    unstated: plans.length - allWithTerm.length,
    shortest: byTerm[0] ?? null,
    longest: byTerm[byTerm.length - 1] ?? null,
    warrantyStated: plans.filter((p) => {
      const label = warrantyLabel(p);
      return label && !UNSPECIFIED.test(label) && !NONE.test(label);
    }).length,
    warrantyNone: plans.filter((p) => NONE.test(warrantyLabel(p))).length,
  };
}
