// Truthful Merchant listing (Product/Offer) helpers.
//
// Owner terms: Instant Delivery after payment confirmation on WhatsApp, and
// warranty + refund inside the warranty period given for the product.
// Variants labelled no warranty carry neither. Where the warranty period is
// only confirmed on WhatsApp, or the duration is permanent/lifetime with no
// finite window, no return window is invented here.
//
// No GTIN/MPN is emitted: these digital subscriptions have no manufacturer
// barcode or part number in our catalogue. The honest identifiers already on
// the Product are brand + our own SKU. No review/rating schema is emitted
// without verified customer reviews.

/** @param {string | undefined} text @returns {number | undefined} */
export function periodDays(text) {
  if (!text) return undefined;
  const match = /(\d+)\s*[- ]?\s*(days?|months?|years?)\b/i.exec(text);
  const compact = match ?? /(\d+)\s*d\b/i.exec(text);
  if (!compact) return undefined;
  const amount = Number(compact[1]);
  if (!Number.isFinite(amount) || amount <= 0) return undefined;
  const unit = (compact[2] ?? 'day').toLowerCase();
  if (unit.startsWith('day')) return amount;
  if (unit.startsWith('month')) return amount * 30;
  return amount * 365;
}

/** @param {number} days @param {string} returnLink */
function finitePolicy(days, returnLink) {
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'PK',
    returnPolicyCategory:
      'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: days,
    // Digital access is claimed over WhatsApp; there is no return shipping
    // fee. No returnMethod is stated because none of Google's
    // mail/store/kiosk values describes a digital refund claim.
    returnFees: 'https://schema.org/FreeReturn',
    merchantReturnLink: returnLink,
  };
}

/**
 * @param {{ warranty?: string, duration?: string, sellerWarranty?: boolean }} product
 * @param {string} returnLink
 */
export function returnPolicyForProduct(product, returnLink) {
  const warranty = product.warranty ?? '';
  if (/no warranty/i.test(warranty)) {
    return {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'PK',
      returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
      merchantReturnLink: returnLink,
    };
  }
  if (/confirm/i.test(warranty)) return undefined;
  // Explicit stated period, e.g. "7-day warranty", "90-day warranty",
  // "1-year warranty".
  const explicit = periodDays(warranty);
  if (explicit) return finitePolicy(explicit, returnLink);
  // "full warranty" / seller warranty covers the purchased duration.
  if (product.sellerWarranty || /full/i.test(warranty)) {
    const days = periodDays(product.duration);
    if (days) return finitePolicy(days, returnLink);
  }
  return undefined;
}

// Instant digital delivery inside Pakistan: no delivery fee, and access is
// delivered in the WhatsApp chat as soon as payment is confirmed, so both
// handling and transit are zero days.
export const instantDigitalShippingDetails = {
  '@type': 'OfferShippingDetails',
  shippingRate: {
    '@type': 'MonetaryAmount',
    value: 0,
    currency: 'PKR',
  },
  shippingDestination: {
    '@type': 'DefinedRegion',
    addressCountry: 'PK',
  },
  deliveryTime: {
    '@type': 'ShippingDeliveryTime',
    handlingTime: {
      '@type': 'QuantitativeValue',
      minValue: 0,
      maxValue: 0,
      unitCode: 'DAY',
    },
    transitTime: {
      '@type': 'QuantitativeValue',
      minValue: 0,
      maxValue: 0,
      unitCode: 'DAY',
    },
  },
};
