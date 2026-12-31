export const PHONE = '923714549245';
/** Generic sitewide enquiry link: brand attribution, no product implied. */
export const GENERIC_WHATSAPP_URL = `https://wa.me/${PHONE}?text=${encodeURIComponent(
  'Hi Ai Tools PK (aitoolspk.tech), I want to ask about a plan.'
)}`;
export const STALE_DAYS = 7;
const pkrFormatter = new Intl.NumberFormat('en-PK');
export function isStale(product, now = new Date()) {
  const date = Date.parse(`${product.date}T00:00:00+05:00`);
  return (
    !Number.isFinite(date) ||
    date > now.getTime() ||
    now.getTime() - date > STALE_DAYS * 86400000
  );
}
export function canBuy(product, now = new Date()) {
  return (
    product.approval === 'approved' &&
    product.stock === 'in-stock' &&
    product.purchasable &&
    !isStale(product, now)
  );
}
// The CTA always starts a conversation; readiness controls the message intent.
export function whatsappIntent(product, now = new Date()) {
  if (product.stock === 'out-of-stock') return 'restock';
  return canBuy(product, now) ? 'order' : 'confirm';
}
export function whatsappUrl(product, intent = 'order') {
  // X1 attribution: every prefill names the store brand plus the exact
  // product, duration, warranty and price, so an enquiry can never be
  // mistaken for another storefront or a related-card offer.
  const opener =
    intent === 'order'
      ? 'Hi Ai Tools PK, I want to order:'
      : intent === 'restock'
        ? 'Hi Ai Tools PK, please let me know about restock:'
        : 'Hi Ai Tools PK, please confirm availability and eligibility:';
  const message = `${opener}\nBrand: Ai Tools PK (aitoolspk.tech)\nProduct: ${product.name}\nDuration: ${product.duration}\nWarranty: ${product.warranty}\nAccess: ${product.access}${product.credits ? `\nCredits: ${product.credits}` : ''}\nPrice: PKR ${pkrFormatter.format(product.price)}\nProduct ID: ${product.id}${product.sellerWarranty ? '\nWarranty provider: Ai Tools PK (seller warranty)\nPlease share setup, availability and warranty details.' : ''}\nPage: https://aitoolspk.tech/tool/${product.slug}/\nPlease confirm availability and payment details. Please do not request passwords or security codes.`;
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(message)}`;
}
export function money(price) {
  return `PKR ${pkrFormatter.format(price)}`;
}
