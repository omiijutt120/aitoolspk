/**
 * Catalog unit parsing (SEO repair A1/A4, 2026-12-31).
 *
 * Supplier names pack four different facts into one string: a credit
 * allowance ("10M Credit"), an access duration ("1 Day", "1M" = 1 month),
 * a warranty term ("7-day warranty", "(20DW)", "(FW)") and marketing
 * noise. The catalog migration read the allowance token as the duration,
 * so 237 rows carried durations like "10 m" and titles read
 * "PKR 290/10 m" for a 10M-credit, 1-day DeepSeek API offer.
 *
 * This module is the single parser for those facts. Allowance, duration
 * and warranty are stored separately (credits / duration / warranty);
 * a duration is never derived from an allowance token, and an explicit
 * warranty term in the name is never flattened to "warranty included".
 * Anything the name does not state stays unstated ("confirm on
 * WhatsApp") instead of being guessed.
 */

const UNIT_WORD = {
  h: 'hour',
  hour: 'hour',
  hours: 'hour',
  d: 'day',
  day: 'day',
  days: 'day',
  m: 'month',
  month: 'month',
  months: 'month',
  y: 'year',
  year: 'year',
  years: 'year',
};

/**
 * A stated term beyond ten years ("100 years", "100Y") is a supplier
 * marketing label, not a verified access period. It is never presented
 * as fact: surfaces show this honest label instead, and it is excluded
 * from duration filter facets.
 */
export const ABSURD_DURATION_LABEL = 'duration to confirm on WhatsApp';

export function isAbsurdDuration(duration) {
  const text = String(duration ?? '').trim().toLowerCase();
  const years = text.match(/^(\d+(?:\.\d+)?)\s*(?:years?|y)$/);
  if (years) return Number(years[1]) > 10;
  const months = text.match(/^(\d+(?:\.\d+)?)\s*(?:months?|m)$/);
  if (months) return Number(months[1]) > 120;
  return false;
}

export function honestDurationLabel(duration) {
  return isAbsurdDuration(duration) ? ABSURD_DURATION_LABEL : duration;
}

export function durationLabel(value, unit) {
  const word = UNIT_WORD[String(unit).toLowerCase()];
  if (!word || !Number.isFinite(value) || value <= 0) return null;
  return `${value} ${word}${value === 1 ? '' : 's'}`;
}

/** "3 month" / "7 day" / "30 d" / "1 months" -> grammatical label. */
export function normalizeDurationLabel(duration) {
  const text = String(duration ?? '').trim().replace(/\s+/g, ' ');
  const single = text.match(/^(\d+)\s*-?\s*(hours?|days?|months?|years?|h|d|y)$/i);
  if (single) return durationLabel(Number(single[1]), single[2]) ?? text;
  return text;
}

/**
 * Credit/token allowance stated in the name, e.g. "10M credits",
 * "22k credits", "1,200 credits". Null when the name states none.
 * "10M Gemini API Credits" counts: the unit word follows the brand.
 */
export function parseAllowance(name) {
  const text = String(name ?? '');
  const direct = text.match(
    /\b(\d[\d,.]*)\s*([kKmMbB])?\s*(credits?|tokens?)\b/i
  );
  if (direct) {
    const amount = direct[1].replace(/,/g, '');
    const suffix = direct[2] ? direct[2].toUpperCase() : '';
    return `${amount}${suffix} ${direct[3].toLowerCase().replace(/s$/, '')}s`;
  }
  const separated = text.match(
    /\b(\d[\d,.]*)\s*([kKmMbB])\b[^()]{0,24}?\b(credits?|tokens?)\b/i
  );
  if (separated) {
    return `${separated[1].replace(/,/g, '')}${separated[2].toUpperCase()} ${separated[3]
      .toLowerCase()
      .replace(/s$/, '')}s`;
  }
  return null;
}

/** Remove warranty phrases so their numbers cannot pose as duration. */
function stripWarrantyPhrases(name) {
  return String(name ?? '')
    .replace(/\(\s*\d+\s*(?:dw|hw)\s*\)/gi, ' ')
    .replace(/\b\d+\s*(?:dw|hw)\b/gi, ' ')
    .replace(
      /\bwarranty\s*[:\-]?\s*\d+\s*-?\s*(?:hours?|days?|months?|years?|h|d)\b/gi,
      ' '
    )
    .replace(
      /\b\d+\s*-?\s*(?:hours?|days?|months?|years?|h|d)\s+warranty\b/gi,
      ' '
    )
    .replace(/\b(?:full(?:[-\s]duration)?|no|without|non)\s+warranty\b/gi, ' ')
    .replace(/\(\s*(?:fw|nw)\s*\)/gi, ' ');
}

/**
 * Access duration stated in the name, or null. Allowance tokens
 * ("10M Credit", "45K CREDITS") are never a duration; a bare "1M"/"12M"
 * with no credit unit is the sellers' month shorthand. Mixed case is
 * deliberate: "10m" beside "Credit" is still an allowance, while "12m"
 * alone is 12 months.
 */
export function parseAccessDuration(name) {
  const raw = String(name ?? '');
  if (/\bpermanent\b/i.test(raw)) return 'Permanent';
  let text = stripWarrantyPhrases(raw);
  // Blank allowance tokens before looking for a term.
  text = text.replace(
    /\b\d[\d,.]*\s*[kKmMbB]?\s*(?:credits?|tokens?)\b/gi,
    ' '
  );
  text = text.replace(
    /\b\d[\d,.]*\s*[kKmMbB]\b(?=[^()]{0,24}?\b(?:credits?|tokens?)\b)/gi,
    ' '
  );
  const range = text.match(
    /\b(\d+)\s*(?:m|months?)\s*[-–—]\s*(\d+)\s*(?:m|months?)\b/i
  );
  if (range && Number(range[1]) <= Number(range[2]))
    return `${range[1]}–${range[2]} months`;
  const explicit = text.match(
    /\b(\d+)\s*-?\s*(hours?|days?|months?|years?)\b/i
  );
  if (explicit) {
    const label = durationLabel(Number(explicit[1]), explicit[2]);
    // "100 years" in a supplier name is not a verified term.
    return label && isAbsurdDuration(label) ? null : label;
  }
  const shorthand = text.match(/\b(\d+)\s*([mdy])\b/i);
  if (shorthand) {
    const value = Number(shorthand[1]);
    const unit = shorthand[2].toLowerCase();
    // A bare "100M" with no credit word and no plausible month count is
    // an allowance the name forgot to label, not 100 months.
    if (unit === 'm' && value > 36) return null;
    const label = durationLabel(value, unit);
    // "100Y" is a supplier label, not a verified 100-year term.
    return label && isAbsurdDuration(label) ? null : label;
  }
  // A lifetime claim is not a verified term; leave it unstated.
  return null;
}

/**
 * Exact warranty label stated in the name, or null when the name is
 * silent. "7-day warranty" -> "7-day warranty"; "(20DW)" -> "20-day
 * warranty"; "(FW)"/"full warranty" -> "full warranty"; "(NW)"/"no
 * warranty" -> "no warranty". A stated term beats the full/no flags.
 */
export function parseWarrantyLabel(name) {
  const text = String(name ?? '');
  // "1 month warranty 15 days": the term after "warranty" is the
  // warranty; the one before it is the access duration.
  const term =
    text.match(
      /\bwarranty\s*[:\-]?\s*(\d+)\s*-?\s*(hours?|days?|months?|years?|h|d)\b/i
    ) ||
    text.match(
      /\b(\d+)\s*-?\s*(hours?|days?|months?|years?|h|d)\s+warranty\b/i
    ) ||
    text.match(/\(?\b(\d+)\s*(dw|hw)\b\)?/i);
  if (term) {
    const unit =
      term[2].toLowerCase() === 'dw'
        ? 'day'
        : term[2].toLowerCase() === 'hw'
          ? 'hour'
          : UNIT_WORD[term[2].toLowerCase()];
    if (unit) return `${term[1]}-${unit} warranty`;
  }
  if (/\b(?:no|without|non)[-\s]?warranty\b|\(\s*nw\s*\)/i.test(text))
    return 'no warranty';
  if (/\bfull(?:[-\s]duration)?\s+warranty\b|\(\s*fw\s*\)/i.test(text))
    return 'full warranty';
  return null;
}

const BROKEN_DURATION = /^\d+\s*m$/i;
const GENERIC_WARRANTY = /^(warranty included|confirm on whatsapp)$/i;

/**
 * Repair one catalog row's parsed facts from its own name. Only broken
 * or generic fields are replaced; a sane stored duration/warranty is
 * never overwritten by a re-parse. Returns the corrected fields plus
 * which ones changed, so importers and the canonicalizer can log the
 * class scan instead of silently rewriting history.
 */
export function repairCatalogRow(product) {
  const changed = [];
  let { duration, warranty, credits } = product;

  const allowance = parseAllowance(product.name);
  if (allowance && credits !== allowance) {
    credits = allowance;
    changed.push('credits');
  }

  const normalized = normalizeDurationLabel(duration);
  if (normalized !== duration) {
    duration = normalized;
    changed.push('duration-grammar');
  }
  if (isAbsurdDuration(duration)) {
    duration = ABSURD_DURATION_LABEL;
    changed.push('duration-absurd');
  } else if (BROKEN_DURATION.test(String(duration).trim())) {
    // "10 m" is either an allowance misread as a term or month
    // shorthand; the name itself decides which.
    duration = parseAccessDuration(product.name) ?? 'confirm on WhatsApp';
    changed.push('duration');
  } else if (/^confirm on whatsapp$/i.test(String(duration ?? '').trim())) {
    // Only the catalog's enquiry placeholder is filled from the name;
    // a deliberate "Not specified" from the legacy importer (ambiguous
    // warranty/duration strings) is never second-guessed.
    const parsed = parseAccessDuration(product.name);
    if (parsed && parsed !== duration) {
      duration = parsed;
      changed.push('duration');
    }
  }

  if (GENERIC_WARRANTY.test(String(warranty ?? '').trim())) {
    const parsed = parseWarrantyLabel(product.name);
    if (parsed && parsed !== warranty) {
      warranty = parsed;
      changed.push('warranty');
    }
  }

  return { duration, warranty, credits: credits ?? '', changed };
}
