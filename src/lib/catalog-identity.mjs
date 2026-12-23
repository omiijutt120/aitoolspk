/** Shared by the storefront and offline SEO analysis; no catalog is bundled here. */

/*
 * Hand-curated hero rows that must live in their brand collection even though
 * their supplier name contains "API" (SEO reset hero, 2026-12-22). The Cursor
 * Pro hero is API-credit access, but it is the collection's most buyable plan
 * and its title/intro/homepage price all lead with it; routing it to the API
 * collection left the Cursor page advertising Ultra PKR 35,739 in the
 * most-buyable box while the title said Pro PKR 4,250. Only this row is
 * exempt — every other API row still belongs to the API collection.
 * tests/hero-skus.test.mjs asserts every hand hero routes to its collection.
 */
export const HAND_HERO_PRODUCT_IDS = new Set(['PK-731C38972576']);

export function isApiProduct(product) {
  if (HAND_HERO_PRODUCT_IDS.has(product.id)) return false;
  return (
    product.brandSlug === 'apigpt' ||
    /\b(?:z?api)(?:\b|(?=key|token|credit))/i.test(
      `${product.name} ${product.access}`
    )
  );
}

export const collectionSlug = (product) =>
  isApiProduct(product) ? 'api' : product.brandSlug;

/*
 * Display names for brands whose catalog `brand` string is a raw lowercase
 * supplier label ("amazon prime", "mb", "tradingview"). Collection titles,
 * cards and llms.txt labels read this map so a money page never leads with a
 * lowercase brand. Slugs and catalog data are untouched — presentation only.
 * Brands whose real name is lowercase by design (n8n, iCloud, iLovePDF,
 * vidIQ) keep their correct form.
 */
export const BRAND_DISPLAY_NAMES = {
  apigpt: 'ApiGPT',
  proton: 'Proton',
  'hotspot-shield': 'Hotspot Shield',
  'norton-vpn': 'Norton VPN',
  purevpn: 'PureVPN',
  'hma-vpn': 'HMA VPN',
  seedance: 'Seedance',
  iqiyi: 'iQIYI',
  skillshare: 'Skillshare',
  proxyscrape: 'ProxyScrape',
  express: 'Express VPN',
  lartai: 'LartAI',
  davinci: 'DaVinci',
  tradingview: 'TradingView',
  krea: 'Krea',
  meitu: 'Meitu',
  n8n: 'n8n',
  openart: 'OpenArt',
  scribd: 'Scribd',
  wink: 'Wink',
  x: 'X',
  'wispr-flow': 'Wispr Flow',
  icloud: 'iCloud',
  aws: 'AWS',
  railway: 'Railway',
  beautycam: 'BeautyCam',
  youku: 'Youku',
  locket: 'Locket',
  domoai: 'DomoAI',
  ilovepdf: 'iLovePDF',
  'amazon-prime': 'Amazon Prime',
  'buzzy-ai': 'Buzzy AI',
  tryclico: 'TryClico',
  'brain-fm': 'Brain.fm',
  roblox: 'Roblox',
  artlist: 'Artlist',
  mb: 'MB',
  xbox: 'Xbox',
  elser: 'Elser',
  vidiq: 'vidIQ',
  tele: 'Telegram',
};

export function brandDisplayName(product) {
  return BRAND_DISPLAY_NAMES[product.brandSlug] ?? product.brand;
}
