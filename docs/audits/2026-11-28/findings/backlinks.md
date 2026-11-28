# Backlinks & Authority

**Score: not scored — insufficient data.** No referring-domain count, DA or DR could be measured. This document says what was attempted, what failed, and what to do instead of guessing.

**Evidence base:** Common Crawl domain-graph query (timed out), domain-history probe, and manual inspection of the site's own outbound/entity signals. No Moz, Ahrefs, Bing Webmaster or DataForSEO key is configured.

---

## What was attempted

| Attempt | Result |
|---|---|
| `commoncrawl_graph.py aitoolspk.tech --json` | Timed out at 240 s — no output returned |
| `domain_history.py` | Not completed |
| `backlinks_auth.py --check` | No provider keys configured |
| `moz_api.py` | Requires `MOZ_API_TOKEN` — not set |
| Manual `sameAs` inspection | Only two GitHub URLs (see below) |

I did **not** invent a DR, DA, referring-domain count or "authority score". Any number in that shape would be fabricated.

---

## Measured

The only authority-adjacent facts available:

1. **`Organization.sameAs` = 2 URLs**, both GitHub: `https://github.com/omiijutt120/aitoolspk` and `https://github.com/omiijutt120`. No social, no directory, no business profile.
2. **Zero links between `aitoolspk.com` and `aitoolspk.tech`** in either direction. The `.com` is a separate legacy property with no canonical and no sitemap.
3. **No external mentions observed** during the audit's page fetches — no press quotes, no "as seen in", no partner logos, no directory badges on the trust pages.
4. **Hosting**: GitHub Pages behind Fastly. `aitoolspk.tech` serves from the same infrastructure as the repo, which is consistent with a self-hosted, self-built project rather than a marketed brand.
5. **Brand name collision**: `aitoolspk.com` carries the same brand on a different host. Any link equity or brand query pointing at `.com` is not reaching `.tech`.

That is the whole measurable picture. It is thin, but it is honest.

---

## Findings

### [High] Brand equity is split across two domains

Evidence: `.com` (Hostinger, 18 KB legacy page) and `.tech` (GitHub Pages, 259 KB current build), no canonical between them, no cross-links, both claiming "AiToolsPk".

Whatever links, mentions and brand searches exist are being divided between two properties. Consolidating is the single highest-value authority action available, and it costs 30 minutes.

Recommendation: 301 `.com` → `.tech`. This is also finding H1 in the main report.

### [Medium] No external corroboration of the business

Evidence: two GitHub `sameAs` links and nothing else observable. For a seller whose pitch is trust, the absence of any third-party mention is the gap.

Recommendation: build the corroboration deliberately — see the priority list below.

### [Info] Domain age and history not established

No reliable creation date was measured. The `.tech` build has a `last-modified` of 18 Nov 2026 and content dated 2026, and the sitemap `lastmod` values cluster in late 2026, which is consistent with a young site. Treated as unverified.

---

## Realistic link-building priority list

For a Pakistani AI-subscription reseller, in order of realistic payoff per hour spent:

### 1. Fix the split first (30 min, highest ROI)

301 `.com` → `.tech`. Nothing else on this list matters while brand equity is divided.

### 2. Local and regional business directories (1-2 days)

Pakistani tech/startup/business directories and Google Business Profile. Low authority individually, but they are the corroboration signal that makes a local seller look real — and they feed the entity graph in `sameAs`.

Constraint: only list where the listing is genuinely accurate. Do not create fake addresses.

### 3. Answer real questions where they are asked (ongoing, highest long-term payoff)

People ask "where to buy ChatGPT Plus in Pakistan" and "is Canva Pro worth it in Pakistan" on Reddit (r/pakistan, r/PakistaniTech), Facebook groups and local forums. Answer the question properly, mention the site only when it is genuinely the answer.

Constraint: this is participation, not link-dropping. One spammy post burns the channel permanently. This is also the channel that produces AI-model-visible mentions, which matter more than the link itself.

### 4. A data-led digital PR angle (1 week of work, months of payoff)

You already own the asset: `/price-index/` — 108 tools with dated PKR prices. That is a citable dataset nobody else in Pakistan publishes in this form.

Pitch it as "what AI tools actually cost in Pakistan in 2026" to Pakistani tech bloggers, YouTube channels and newsletters. The hook is the data, not the shop. Expect a low hit rate; expect the hits to be worth more than 50 directory listings.

### 5. Get listed on AI-tool comparison and directory sites (1 day)

There are many "best AI tools" and "AI tool directory" sites that accept submissions. Most are low value; a few are read by humans and crawlers alike. Submit where the listing is free and accurate.

### 6. Do not do

- **Do not buy links.** Paid placements must carry `rel="sponsored"` or `nofollow` — they pass no ranking credit, and undisclosed paid links are a manual-action risk.
- **Do not use a "DR 50 in 30 days" vendor.** For a new local catalog, that is either a lie or a link farm.
- **Do not do guest-post networks.** The effort is better spent on item 3 and item 4.
- **Do not expect DR 40 in a quarter.** A new local commerce site earning 10-20 genuine referring domains in six months is a good outcome.

---

## What to measure next

| Metric | How | Cadence |
|---|---|---|
| Referring domains | Moz / Ahrefs / Bing Webmaster (free tier) — pick one and connect a key | Monthly |
| Branded search volume | GSC (once authenticated) — filter queries containing "aitoolspk" | Monthly |
| `.com` vs `.tech` brand SERP | Manual search for the brand name | Weekly until `.com` is redirected |
| AI answer mentions | ChatGPT / Perplexity / Google AI Overviews for brand + 3 money queries | Monthly |
| New mentions | Google Alerts for "aitoolspk" and "AI Tools PK" | Passive |

---

## Not measured

| Metric | Reason |
|---|---|
| Referring domains | Common Crawl graph query timed out; no Moz/Ahrefs/Bing key |
| Domain Authority / Domain Rating | Requires a provider API key |
| Anchor-text distribution | Requires a backlink export |
| Toxic-link / disavow candidates | Requires a backlink export |
| Domain age / creation date | Not reliably established |
| Competitor backlink gap | No competitor set supplied and no backlink data source |
