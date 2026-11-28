# AiToolsPk — Full SEO Audit

**Site:** https://aitoolspk.tech
**Audited:** 28 November 2026
**Method:** 188-URL crawl of the live XML sitemap + 6 deep page checks + rendered mobile lab run + schema/robots/llms inspection. Google Search Console and PageSpeed Insights field data were **not** available (see "Not measured").
**Health score: 85 / 100**

---

## 0. Read this first: two domains, one brand

| | `aitoolspk.tech` (audited) | `aitoolspk.com` |
|---|---|---|
| Role | Current production build from your repo | Legacy site, different codebase |
| Homepage | 259 KB, "AI tools and subscriptions in Pakistan \| AiToolsPk" | 18 KB, "AI TOOLS PK - Popular Cheapest Realistic Text To Speech" |
| robots.txt / sitemap.xml / llms.txt | 200 / 200 / 200 | **404 / 404 / 404** |
| Host | GitHub Pages (Fastly) | Hostinger (hcdn) |
| Links to the other domain | no | no |
| Canonical | self, correct on 188/188 URLs | none found |
| Reachability | stable | **offline at audit close** — DNS resolves to `145.79.29.109` / `145.79.24.165` but ports 80 and 443 are closed; `www` CNAMEs to `cdn.hstgr.net` and does not respond |

`aitoolspk.com` is a separate, stale property carrying the same brand name with no canonical, no robots file and no sitemap. Nothing on either site tells Google or an AI model which one is the real business. That is the single most valuable thing to fix, and it costs one DNS/301 change.

**Decision needed from the owner:** keep `.tech` as the canonical brand (recommended, it is the built site) and 301 the `.com` to it — or park `.com` with a single link to `.tech`. Do not run both.

> **Decided 28 Nov 2026:** `.tech` stays canonical. `aitoolspk.com` will 301 to `https://aitoolspk.tech/`. The repo contains no `aitoolspk.com` references, so this is a hosting-only change. Implementation steps are in `ACTION-PLAN.md` § "Executing 1.1".

---

## 1. Scorecard

| Category | Weight | Score | Weighted |
|---|---|---|---|
| Technical SEO | 22% | 88 | 19.4 |
| Content quality | 23% | 80 | 18.4 |
| On-page SEO | 20% | 90 | 18.0 |
| Schema / structured data | 10% | 85 | 8.5 |
| Performance (CWV) | 10% | 85 | 8.5 |
| AI search readiness | 10% | 80 | 8.0 |
| Images | 5% | 92 | 4.6 |
| **Total** | 100% | | **85.4** |

Business type detected: **e-commerce-adjacent catalog / lead-gen storefront** (Pakistan, PKR prices, WhatsApp enquiry, no checkout, no accounts).

This is a technically disciplined build. The gaps are mostly at the edges — a legacy domain, a few missing breadcrumbs, thin entity signals — not in the foundation.

---

## 2. What is genuinely working

These are not consolation prizes; they are above the median for a site this age.

1. **Crawl hygiene is clean.** 188/188 sitemap URLs return 200. Every page has exactly one H1, a self-referencing canonical, and a unique title and meta description. Zero missing alt attributes across the whole crawl. Zero duplicate titles, zero duplicate descriptions.
2. **No thin pages.** Word counts run 493 (10th percentile) → 1,383 (median) → 2,288 (90th percentile). Nothing under 200 words.
3. **Redirect discipline.** `http→https` 301, `www→apex` 301, no-slash→slash 301, real 404 for unknown paths. No redirect chains observed.
4. **Structured data is valid and broad.** 188/188 pages carry Organization + WebSite; 175 carry BreadcrumbList; 145 CollectionPage; 119 SoftwareApplication; 32 article-type objects. No invalid JSON-LD blocks.
5. **AI crawler access is deliberate.** robots.txt explicitly allows GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Claude-User, Google-Extended, Applebot-Extended, CCBot and Bingbot, and declares the sitemap.
6. **`llms.txt` is real work, not a stub.** 11 KB of structured navigation with honest caveats ("Prices are dated seller quotes, not vendor list prices… This optional discovery file is a navigation aid, not an indexing directive"). `llms-full.txt` adds 23 KB. Most sites that ship llms.txt ship five lines of marketing.
7. **Trust surface exists.** Author page (399 words), editorial policy, about, contact, refund policy, terms, privacy, FAQ with 6 visible accordions. That is the E-E-A-T scaffolding most Pakistani catalog sites skip.
8. **Layout stability is perfect.** CLS 0.00 on all three pages measured.
9. **Architecture is intentional.** 815 product-variant pages at `/tool/…` are `noindex, follow`; the 119 collection pages at `/plans/…` are the indexable units and carry the ItemList of variants. That is a coherent, defensible pattern — not an accident.

---

## 3. Findings by severity

### High

**H1 — `aitoolspk.com` competes with the brand and confuses entities.**
Legacy Hostinger page, 18 KB, title "AI TOOLS PK - Popular Cheapest Realistic Text To Speech", no canonical, no robots.txt, no sitemap, no link to `.tech`. Google sees two unrelated sites claiming one brand; AI models have no entity anchor.
*Fix:* 301 all `.com` URLs → `https://aitoolspk.tech/` at the host or registrar level. If `.com` must stay live, put `<link rel="canonical" href="https://aitoolspk.tech/">` plus `noindex` on every `.com` page and add a visible link. Verify in Search Console under both properties afterwards.
*Unblocks:* entity clarity in §6, brand SERP, and any future sameAs work.

**H2 — 815 `noindex` variant pages absorb internal links and crawl budget.**
Every `/plans/<tool>/` page links to its variants (76 `/tool/` links on `/plans/chatgpt/` alone). The variants are `noindex, follow`, so equity passes but no variant can ever rank for an exact offer query ("ChatGPT Plus 30 days warranty price Pakistan").
*Fix (choose one):*
- *Preferred:* promote the ~20 variants with real demand to indexable pages with unique title/description/offer schema, and keep the rest `noindex`.
- *Or:* keep the pattern and add a short, unique "offer terms" block per variant so the collection page answers exact-match intent.
*Do not* simply flip them all to index — that reintroduces 815 near-duplicate pages.

**H3 — No security headers on the live host.**
`vercel.json` defines HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy. The site is served by **GitHub Pages**, which cannot send custom headers, so none of them reach the browser. Verified: no `Strict-Transport-Security`, no `Content-Security-Policy`, no `X-Frame-Options` on `https://aitoolspk.tech/`.
*Fix:* put Cloudflare (free) in front of GitHub Pages and set the same headers there, or move to a host that honours the config. HSTS is the one that matters for a commerce-adjacent brand.

### Medium

**M1 — Collection pages share 40–49% of their 5-word shingles.**
ChatGPT vs Gemini 43%, vs Microsoft 40%, vs Canva 48%; Gemini vs Microsoft 41%, vs Canva 47%; Microsoft vs Canva 49%. With 2.2k–3.2k words per page this is template reuse, not duplication — but roughly four sentences in ten are interchangeable between tools.
*Fix:* rewrite the shared blocks (ordering steps, warranty explainer, "why prices differ") once as a linked component or vary the intro, the "who this is for" section and the price commentary per tool. Target < 25% overlap.

**M2 — Cold-cache TTFB is 3.1 s; warm is 0.25–0.38 s.**
First uncached request to the homepage measured 3,120 ms TTFB under 150 ms latency / 1.6 Mbps / 4× CPU. Two warm repeats measured 243 ms and 383 ms. HTML carries `Cache-Control: max-age=600`.
*Fix:* this is a Fastly/GitHub Pages cold-miss, not a code bug. If organic landing traffic is bursty, raise HTML edge TTL or pre-warm key URLs after deploy. Re-measure with real field data before doing anything structural.

**M3 — 13 indexable pages have no BreadcrumbList.**
`/`, `/categories/`, `/tools/` + `/tools/page/2..5/`, `/blog/` + `/blog/page/2..5/`, `/guides/`. Every other page has it, so this is an inconsistency, not a design choice.
*Fix:* add the breadcrumb builder to those templates. Low effort, restores rich-result eligibility and internal-link clarity.

**M4 — 7 titles exceed 60 characters.**
`/tools/page/2..5/` (61), `/faq/` (61), `/price-index/` (61), `/guides/canva-pro-pakistan-buying-checklist/` (61). Truncation risk only; no ranking penalty.
*Fix:* trim 2–3 characters each. On paginated titles, drop "& Subscriptions" or the em dash.

**M5 — `HowTo` structured data on `/how-to-order/`.**
Google deprecated HowTo rich results in September 2023; the markup now earns nothing. It is not a penalty.
*Fix:* remove the HowTo block, keep the visible steps. If the steps are genuinely instructional, `ItemList` or plain HTML is enough.

**M6 — Organization `sameAs` is only two GitHub URLs.**
`sameAs: ["https://github.com/omiijutt120/aitoolspk", "https://github.com/omiijutt120"]`. For a brand whose entire value is "trusted local seller", the entity graph is thin. This is the main reason the AI-search score sits at 80 rather than 90.
*Fix:* add every real, owned profile — Facebook page, Instagram, TikTok, YouTube, LinkedIn, Google Business Profile, WhatsApp business link. Only add profiles that actually exist and are active; a dead link is worse than none.

**M7 — First content image is lazy-loaded on every template.**
`loading="lazy"` on `/logos/chatgpt.small.webp` (home, plan page), `/logos/canva.small.webp` (category), `/logos/cursor.small.webp` (blog). If that image is ever the LCP element, lazy loading delays it by a full network round trip.
*Fix:* set `loading="eager"` + `fetchpriority="high"` on the first in-content image, keep lazy for the rest. Cheap insurance.

**M8 — No `.well-known` discovery files and no Markdown negotiation.**
`/.well-known/ai-catalog.json` 404, `/.well-known/security.txt` 404, `/ai-catalog.json` 404. `Accept: text/markdown` returns `text/html` with `Vary: Accept-Encoding` only.
*Fix:* `security.txt` is a five-minute win. `ai-catalog.json` is optional but cheap for a catalog site — machine-readable product/price index. Markdown negotiation is not worth engineering on GitHub Pages.

**M9 — No field data connected.**
PSI returned "rate limit exceeded" on the keyless quota; CrUX needs a key; Search Console MCP is not authenticated. Every performance number in this report is **lab**, and no click/impression/indexation data was available.
*Fix:* add a Google API key and authenticate GSC. Without it you cannot tell whether the 188 indexable URLs are actually indexed, or which queries already convert.

### Low

**L1 — `/price-index/` renders a 108-row table as 108 direct `<tbody>` children.** Layout cost only; consider virtualising or splitting by category if it grows.

**L2 — `lang="en-PK"` on Roman-Urdu content.** The blog post "Freelancer ka monthly AI kharcha" is Roman Urdu marked as English (Pakistan). Acceptable for a bilingual audience, but if you publish dedicated Urdu posts, tag those `ur` and consider hreflang between language variants.

**L3 — No hreflang anywhere.** Correct today (single language). Revisit only if you add Urdu or English-for-global versions.

---

## 4. Category detail

### Technical SEO — 88/100
Clean crawl, clean canonicals, clean redirects, valid sitemap, honest robots. Deductions: no security headers (H3), cold TTFB (M2), 13 missing breadcrumbs (M3), deprecated HowTo (M5), and 815 noindex pages consuming link equity that could be concentrated (H2).

### Content & E-E-A-T — 80/100
No thin pages, real trust pages, an author with a ProfilePage and 4 sameAs links, editorial policy, refund policy. Deductions: 40–49% template overlap between collection pages (M1), 23 blog posts at ~870 words against competitive commercial queries, no first-hand proof (no screenshots of delivered accounts, no dated customer outcomes, no named testimonials), and the "Pending verification; confirm availability on WhatsApp" line repeated on product pages — honest, but it reads as low confidence at scale.

### On-page SEO — 90/100
Titles 44–61 chars, descriptions 108–142 chars, one H1 per page, self-canonical, no missing alt, no generic anchors, no mixed content, OG/Twitter complete with 1200×630 images. Deductions: 7 long titles (M4), first-image lazy (M7).

### Schema — 85/100
Organization, WebSite + SearchAction, BreadcrumbList, CollectionPage + ItemList, SoftwareApplication, BlogPosting/Article, ProfilePage, AboutPage. All valid. Deductions: 13 missing breadcrumbs (M3), HowTo (M5), thin sameAs (M6), and `SoftwareApplication` without `offers`/`price` on collection pages — the price is the product, so it should be machine-readable.

### Performance — 85/100 (lab)
Mobile, 390×844, 4× CPU, 1.6 Mbps / 150 ms:

| Page | TTFB | FCP | LCP | CLS | Transfer | Requests |
|---|---|---|---|---|---|---|
| Home (cold) | 3,120 ms | 5,120 ms | 5,120 ms | 0.00 | 232 KB | 23 |
| Home (warm) | 243 ms | 2,624 ms | 2,624 ms | 0.00 | — | — |
| Home (warm) | 383 ms | 1,548 ms | 1,548 ms | 0.00 | — | — |
| `/plans/chatgpt/` | 325 ms | 1,616 ms | 1,616 ms | 0.00 | 241 KB | 18 |
| Blog post | 404 ms | 1,352 ms | 1,352 ms | 0.00 | 225 KB | 22 |

LCP equals FCP on every page — the largest paint is text, not an image. That is why removing lazy-loading from the first image is cheap insurance rather than an urgent fix. HTML documents are 253–292 KB uncompressed, 13–32 KB on the wire.

### AI search readiness — 80/100
Access is solved (all major AI crawlers allowed, llms.txt + llms-full.txt shipped). Citability is decent: price tables, FAQ accordions, answer-first headings, speakable spec on collection pages. Deductions: thin entity graph (M6), no `.well-known` machine index (M8), and no measurement of whether any AI surface actually cites the site — so the 80 is a readiness score, not an observed citation rate.

### Images — 92/100
Zero missing alt across 188 pages. Explicit dimensions present (no CLS contribution). 96/144 px WebP thumbnails generated at build. Deduction: 33 of 44 homepage images lazy-loaded including the first one (M7).

---

## 5. Not measured (and why)

| Item | Status | Why |
|---|---|---|
| Core Web Vitals field data (CrUX) | Not measured | PSI keyless quota exhausted; CrUX needs an API key |
| Search Console clicks/impressions/indexation | Not measured | GSC MCP not authenticated |
| Actual AI citation rate (ChatGPT/Perplexity/AI Overviews) | Not measured | No query engine connected; no fabricated score given |
| Referring domains / DA / DR | Not measured | Common Crawl graph query timed out; no Moz/Bing/DataForSEO key |
| JavaScript-disabled rendering | Not measured | Static export, but not verified in this pass |
| Internal link depth for all 188 URLs | Not measured | Crawl stored page facts, not the full link graph |

Everything else in this report is measured on the live site.

---

## 6. Priority order

1. **Consolidate the brand on `.tech`** (H1) — 301 the `.com`. Decided; steps written out in `ACTION-PLAN.md`. One change, removes the biggest strategic risk.
2. **Put Cloudflare in front of GitHub Pages** and add HSTS + CSP (H3) — free, 20 minutes.
3. **Decide the variant-page policy** (H2): promote ~20 high-demand `/tool/` pages to indexable, keep the rest noindex.
4. **Differentiate collection pages** (M1) — target < 25% shingle overlap.
5. **Add breadcrumbs to 13 templates** (M3) and **trim 7 titles** (M4) — a single afternoon.
6. **Expand `sameAs`** (M6) with real owned profiles.
7. **Remove HowTo** (M5), **eager-load the first image** (M7), **add `security.txt`** (M8).
8. **Connect GSC + a Google API key** (M9) and re-run this audit with field data.

Full task list with effort estimates: `ACTION-PLAN.md`.
Per-category evidence: `findings/`.
