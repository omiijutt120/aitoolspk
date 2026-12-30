/**
 * Hero SKU per priority collection (SEO reset P0, 2026-12-22; rebuilt for
 * the catalog migration 2026-12-29).
 *
 * Competitors win the click with ONE hero price, access type and warranty;
 * our pages led with outlier ranges that answer nothing. Each entry below
 * is the most buyable standard plan for the brand in the migrated catalog
 * (3-API median pricing, quotes dated 2026-12-29), copied from
 * data/catalog.json. Prices are NOT changed here — this is
 * presentation/curation only, and tests/hero-skus.test.mjs fails if any
 * figure drifts from the catalog row named by productId. TradingView has
 * no rows in the migrated catalog, so it has no hero and no collection.
 */
export type HeroSku = {
  /** Catalog product id the figures are copied from. */
  productId: string;
  /** Short plan label shown beside the price. */
  label: string;
  price: number;
  /** Billing period as a buyer reads it, e.g. "month", "year", "18 months". */
  period: string;
  duration: string;
  warranty: string;
  /** Access type in plain words (slot / personal / owned / edu …). */
  access: string;
  /** Seller quote date from the catalog row. */
  quoteDate: string;
};

export const heroSkus: Record<string, HeroSku> = {
  lovable: {
    productId: 'PK-D26FB1E5E17C',
    label: 'Lovable Pro',
    price: 5490,
    period: 'month',
    duration: '1 month',
    warranty: 'full warranty',
    access: 'Pro plan; credit-package variants are listed separately below',
    quoteDate: '2026-12-29',
  },
  adobe: {
    productId: 'PK-9A8AD6695D92',
    label: 'Adobe All Apps',
    price: 2910,
    period: 'month',
    duration: '1 month',
    warranty: 'warranty included',
    access: 'All Apps access; single-app and longer packages are listed separately below',
    quoteDate: '2026-12-29',
  },
  cursor: {
    productId: 'PK-62623C2DDFD1',
    label: 'Cursor Pro API 400 credits/day',
    price: 5290,
    period: 'month',
    duration: '1 month',
    warranty: 'full warranty',
    access: 'API access with 400 credits per day; redeem and Ultra tiers are listed separately below',
    quoteDate: '2026-12-29',
  },
  elevenlabs: {
    productId: 'PK-A94CE089AE81',
    label: 'ElevenLabs 131K credits',
    price: 3210,
    period: 'month',
    duration: '1 month',
    warranty: 'warranty included',
    access: '131K-credit plan; redeem and Creator variants are listed separately below',
    quoteDate: '2026-12-29',
  },
  chatgpt: {
    productId: 'PK-775E589017C9',
    label: 'ChatGPT Plus',
    price: 3230,
    period: 'month',
    duration: '1 month',
    warranty: 'warranty included',
    access: 'Plus plan; shared, Go and Pro options are listed separately below',
    quoteDate: '2026-12-29',
  },
  canva: {
    productId: 'PK-16F49CF35F1D',
    label: 'Canva Pro slot',
    price: 1310,
    period: 'year',
    duration: '1 year',
    warranty: 'full warranty',
    access: 'shared slot on a Canva Pro team; 1-month options are listed separately below',
    quoteDate: '2026-12-29',
  },
  claude: {
    productId: 'PK-63722A5121C7',
    label: 'Claude X5 officially owned',
    price: 26360,
    period: 'month',
    duration: '1 month',
    warranty: 'warranty included',
    access: 'officially owned X5 account; API credit rows are labelled separately below',
    quoteDate: '2026-12-29',
  },
  gemini: {
    productId: 'PK-8F188B26F1CE',
    label: 'Veo 3.1 AI 4000 credits',
    price: 7370,
    period: 'month',
    duration: '1 month',
    warranty: 'warranty included',
    access: 'Veo 3.1 plan with 4000 credits; Gemini Pro and API bundles are listed separately below',
    quoteDate: '2026-12-29',
  },
  capcut: {
    productId: 'PK-C78789238733',
    label: 'CapCut Pro',
    price: 440,
    period: 'month',
    duration: '30 day',
    warranty: 'full warranty',
    access: 'Pro plan; personal and team variants are listed separately below',
    quoteDate: '2026-12-29',
  },
  netflix: {
    productId: 'PK-E3B6709BBA58',
    label: 'Netflix Premium 4K slot',
    price: 740,
    period: 'month',
    duration: '1 month',
    warranty: 'full warranty',
    access: '4K Premium slot, not your own Netflix membership',
    quoteDate: '2026-12-29',
  },
  perplexity: {
    productId: 'PK-E7B9855E122C',
    label: 'Perplexity Pro',
    price: 5800,
    period: 'month',
    duration: '1 m',
    warranty: 'confirm on WhatsApp',
    access: 'Pro plan; 12-month and redeem options are listed separately below',
    quoteDate: '2026-12-29',
  },
  figma: {
    productId: 'PK-28A34418984F',
    label: 'Figma Pro Edu account',
    price: 3150,
    period: 'year',
    duration: '1 year',
    warranty: 'warranty included',
    access: 'Edu account — education eligibility applies',
    quoteDate: '2026-12-29',
  },
};

export const heroFor = (slug: string): HeroSku | undefined => heroSkus[slug];

/** "PKR 3,230/month" — the figure titles, cards and tables lead with. */
export const heroPrice = (hero: HeroSku): string =>
  `PKR ${hero.price.toLocaleString('en-PK')}/${hero.period}`;
