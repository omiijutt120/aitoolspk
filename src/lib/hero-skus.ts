/**
 * Hero SKU per priority collection (SEO reset P0, 2026-12-22).
 *
 * Deep research finding: competitors win the click with ONE hero price,
 * access type and warranty; our pages led with outlier ranges
 * (ChatGPT "PKR 112–96,936") that answer nothing. Each entry below is the
 * most buyable standard plan for the brand, copied from data/catalog.json
 * (seller quotes, mostly dated 2026-12-04). Prices are NOT changed here —
 * this is presentation/curation only, and tests/hero-skus.test.mjs fails
 * if any figure drifts from the catalog row named by productId.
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
    productId: 'PK-92704077EBC6',
    label: 'Lovable Pro 100 credits',
    price: 1444,
    period: 'month',
    duration: '1 month',
    warranty: '7 days warranty',
    access: 'Pro plan with 100 credits',
    quoteDate: '2026-12-04',
  },
  adobe: {
    productId: 'PK-7AF662A95EA8',
    label: 'Adobe All Apps slot',
    price: 3369,
    period: 'month',
    duration: '1 month',
    warranty: 'full warranty',
    access: 'shared slot on an All Apps plan',
    quoteDate: '2026-12-04',
  },
  cursor: {
    productId: 'PK-731C38972576',
    label: 'Cursor Pro API 400 credits/day',
    price: 4250,
    period: 'month',
    duration: '1 month',
    warranty: 'full warranty',
    access: 'API access with 400 credits per day; Ultra tiers are listed separately below',
    quoteDate: '2026-12-04',
  },
  elevenlabs: {
    productId: 'PK-82DA716505A2',
    label: 'ElevenLabs Creator 131K credits',
    price: 3192,
    period: 'month',
    duration: '30 days',
    warranty: 'full warranty',
    access: 'official Creator package with 131K credits',
    quoteDate: '2026-12-04',
  },
  chatgpt: {
    productId: 'PK-048ECED3CEFB',
    label: 'ChatGPT Plus',
    price: 2917,
    period: 'month',
    duration: '30 days',
    warranty: '24H warranty',
    access: 'Plus plan; shared and budget Go options are listed below',
    quoteDate: '2026-12-04',
  },
  canva: {
    productId: 'PK-65B9D4D71838',
    label: 'Canva Pro slot',
    price: 1224,
    period: 'year',
    duration: '1 year',
    warranty: 'full warranty',
    access: 'slot on a Canva Pro team; 1-month invite-link options are listed below',
    quoteDate: '2026-12-04',
  },
  claude: {
    productId: 'PK-3A0929C1A780',
    label: 'Claude Pro upgrade',
    price: 5268,
    period: 'month',
    duration: '1 month',
    warranty: '20 days warranty',
    access: 'Pro upgrade; API credit rows are labelled separately below',
    quoteDate: '2026-12-04',
  },
  gemini: {
    productId: 'PK-1C4151BB27E1',
    label: 'Gemini Pro',
    price: 1200,
    period: '18 months',
    duration: '18 months',
    warranty: 'full seller warranty (18 months)',
    access: 'Gemini Pro plan; API and Veo/Ultra bundles are listed separately below',
    quoteDate: '2026-10-24',
  },
  capcut: {
    productId: 'PK-2CE488E41B15',
    label: 'CapCut Pro Personal',
    price: 776,
    period: 'month',
    duration: '30 days',
    warranty: 'full warranty',
    access: 'personal Pro plan',
    quoteDate: '2026-12-04',
  },
  netflix: {
    productId: 'PK-7DC1DE731A50',
    label: 'Netflix Premium 4K slot',
    price: 758,
    period: 'month',
    duration: '1 month',
    warranty: 'full warranty',
    access: '4K Premium slot, not your own Netflix membership',
    quoteDate: '2026-12-04',
  },
  tradingview: {
    productId: 'PK-78E71486CF56',
    label: 'TradingView Premium',
    price: 827,
    period: 'month',
    duration: '30 days',
    warranty: '24h warranty',
    access: 'Premium plan; a 14-day Ultimate listing is also below',
    quoteDate: '2026-12-04',
  },
  perplexity: {
    productId: 'PK-F7C42D9D57F8',
    label: 'Perplexity Pro (officially owned)',
    price: 4127,
    period: 'month',
    duration: '30 days',
    warranty: 'full warranty',
    access: 'officially owned Pro account; shared budget options are listed below',
    quoteDate: '2026-12-04',
  },
  figma: {
    productId: 'PK-80ADEDEFBC52',
    label: 'Figma Pro Edu account',
    price: 1513,
    period: 'year',
    duration: '1 year',
    warranty: 'full warranty',
    access: 'official Edu account — education eligibility applies',
    quoteDate: '2026-12-04',
  },
};

export const heroFor = (slug: string): HeroSku | undefined => heroSkus[slug];

/** "PKR 2,917/month" — the figure titles, cards and tables lead with. */
export const heroPrice = (hero: HeroSku): string =>
  `PKR ${hero.price.toLocaleString('en-PK')}/${hero.period}`;
