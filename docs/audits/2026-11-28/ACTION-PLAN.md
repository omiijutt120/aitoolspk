# AiToolsPk — SEO Action Plan

**Site:** https://aitoolspk.tech
**Baseline:** 85 / 100 (audited 28 November 2026)
**Companion:** `FULL-AUDIT-REPORT.md` (evidence), `findings/` (per-category detail)

Effort estimates assume one developer who already knows this codebase. They are working estimates, not commitments.

> **Decision taken (28 Nov 2026):** `.tech` stays canonical. `aitoolspk.com` gets a permanent 301 to `https://aitoolspk.tech/`. Task 1.1 below is confirmed, not optional. The codebase contains **zero** `aitoolspk.com` references, so this is a hosting-level change only — no rebuild needed.

---

## Phase 1 — Critical / this week

| # | Task | Finding | Effort | Owner | Done when |
|---|---|---|---|---|---|
| 1.1 | **301 every `aitoolspk.com` URL to `https://aitoolspk.tech/`.** Confirmed decision. Exact steps in "Executing 1.1" below. | H1 | 30 min | Owner | `curl -I https://aitoolspk.com/` returns `301` with `Location: https://aitoolspk.tech/` |
| 1.2 | ~~Fallback: canonical + noindex on `.com`~~ — not needed now that 1.1 is chosen. Keep only if Hostinger redirect cannot be applied. | H1 | — | — | — |
| 1.3 | Verify both properties in Search Console (DNS TXT for `.tech`, URL-prefix for `.com`) and run **Settings → Change of address** on the `.com` property pointing at `.tech`. | H1, M9 | 30 min | Owner | Both properties "Ownership verified"; change-of-address request shows "Pending" |
| 1.4 | **Put Cloudflare (free plan) in front of GitHub Pages** and add `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` — copy the values already sitting unused in `vercel.json`. | H3 | 45 min + DNS propagation | Dev | `curl -I https://aitoolspk.tech/` shows all six headers |
| 1.5 | Submit `https://aitoolspk.tech/sitemap.xml` in GSC and request indexing of the homepage and the 5 top collection pages. | M9 | 15 min | Owner | Sitemap status "Success", 188 discovered |

**Why first:** 1.1 is a strategic brand decision that costs half an hour and removes the biggest single risk in this report. 1.4 is free and the config is already written. 1.3 and 1.5 are the only way to get real data for everything after this.

### Executing 1.1 — current state of `.com`

Measured on 28 Nov 2026:

| Check | Result |
|---|---|
| DNS A records | `145.79.29.109`, `145.79.24.165` (Hostinger) |
| Nameservers | `ns1.dns-parking.com`, `ns2.dns-parking.com` (Hostinger parking) |
| TCP 80 / 443 on both IPs | **closed** |
| `www.aitoolspk.com` | CNAME → `www.aitoolspk.com.cdn.hstgr.net`, no response |
| HTTPS request | no HTTP response at all |

The domain resolves but nothing is serving it. It returned 200 with an 18 KB page at the start of this audit and went down during it. So the old content is gone from the live web — but it may still sit in Google's index under the title `AI TOOLS PK - Popular Cheapest Realistic Text To Speech`, and the brand is still split.

Two ways to land the 301. **Path A is recommended** because it also delivers task 1.4 (security headers) in the same move.

#### Path A — Cloudflare for both domains (recommended, ~1 hour, free)

This merges 1.1 and 1.4 into one change and does not depend on Hostinger hosting being restored.

1. Add **both** `aitoolspk.tech` and `aitoolspk.com` as zones in one free Cloudflare account.
2. At the registrar (hPanel → Domains → Nameservers), replace the Hostinger parking nameservers with the Cloudflare pair for **each** domain.
3. In the `.tech` zone: point the apex and `www` at GitHub Pages (`185.199.108.153`, `.109.153`, `.110.153`, `.111.153`), proxy **on** (orange cloud), and add the six response headers via **Rules → Transform Rules → Modify Response Header**, copying the values already written in `vercel.json`.
4. In the `.com` zone: create a proxied placeholder record (e.g. `AAAA @ 100::`), then add **one** dynamic redirect rule:

   - **Rules → Redirect Rules → Create rule**
   - When: `http.host eq "aitoolspk.com" or http.host eq "www.aitoolspk.com"`
   - Then: **Dynamic** → expression `concat("https://aitoolspk.tech", http.request.uri.path)` → status **301**, preserve query string **on**

5. Verify:

```powershell
curl.exe -s -o NUL -D - --max-redirs 0 https://aitoolspk.com/ | Select-String "^HTTP/|^location:"
curl.exe -s -o NUL -D - --max-redirs 0 https://www.aitoolspk.com/plans/chatgpt/ | Select-String "^HTTP/|^location:"
curl.exe -s -o NUL -D - --max-redirs 0 "https://aitoolspk.com/x?y=1" | Select-String "^HTTP/|^location:"
```

Expect `301` and `Location: https://aitoolspk.tech/...` with the path and query preserved.

6. Then in Search Console: verify the `.com` property, confirm the 301 under **URL Inspection**, and submit **Settings → Change of address** → `aitoolspk.tech`.

#### Path B — restore Hostinger hosting and use `.htaccess`

Use only if you want to keep using the Hostinger plan. Requires the site to be serving again first (renew/settle the plan, reissue SSL), otherwise nothing can return a 301.

```apache
RewriteEngine On

# Force HTTPS on the .com host first (avoids a 301 chain)
RewriteCond %{HTTPS} !=on
RewriteCond %{HTTP_HOST} ^(www\.)?aitoolspk\.com$ [NC]
RewriteRule ^(.*)$ https://aitoolspk.com/$1 [R=301,L]

# Send every .com URL to the matching .tech path
RewriteCond %{HTTP_HOST} ^(www\.)?aitoolspk\.com$ [NC]
RewriteRule ^(.*)$ https://aitoolspk.tech/$1 [R=301,L]
```

Leave a `public_html/robots.txt` returning 200 so crawlers can observe the redirects:

```
User-Agent: *
Allow: /
Sitemap: https://aitoolspk.tech/sitemap.xml
```

#### Either path — do not skip these

- **Keep the domain registered.** Do not let `aitoolspk.com` expire; a lapsed domain that once carried the brand is a hijack target.
- **Do not delete the `.com` site files** on Path B — the host must answer to return a 301.
- **Watch for 4 weeks:** the brand SERP should stop showing the old `.com` title. If it persists past 6 weeks, check that the rule is firing (`curl` again) and re-request indexing.
- **If `.com` had backlinks** (not measurable in this audit — see `findings/backlinks.md`), the 301 is what recovers them. Without it, those links point at a dead host.

---

## Phase 2 — High impact / weeks 2–3

| # | Task | Finding | Effort | Notes |
|---|---|---|---|---|
| 2.1 | **Set the variant-page policy.** Pull search-demand data for the 815 `/tool/…` variants (GSC queries once 1.5 is live, or keyword tool). Pick the top ~20 by demand + margin, give each a unique title/description, a unique 150-word "what this package is / who it suits / what you get" block, `SoftwareApplication` + `Offer` with `price` and `priceCurrency: PKR`, and flip to indexable. Keep the rest `noindex, follow`. | H2 | 2–3 days | Do not bulk-flip. That trades 815 noindex pages for 815 near-duplicates. |
| 2.2 | **Differentiate the collection templates.** Current 5-word shingle overlap: ChatGPT↔Canva 48%, Microsoft↔Canva 49%, Gemini↔Canva 47%, ChatGPT↔Gemini 43%, Gemini↔Microsoft 41%, ChatGPT↔Microsoft 40%. Rewrite the three biggest shared blocks (ordering steps, warranty explainer, "why prices differ") as one linked component, then write per-tool: intro, "who this is for", price commentary. | M1 | 3–4 days | Target < 25% overlap. Re-measure with the same shingle script in `data/`. |
| 2.3 | **Add BreadcrumbList to the 13 pages missing it:** `/`, `/categories/`, `/tools/` + `page/2..5/`, `/blog/` + `page/2..5/`, `/guides/`. | M3 | 3 h | Reuse the existing breadcrumb builder; these templates just never called it. |
| 2.4 | **Trim 7 titles** to ≤60 chars: `/tools/page/2..5/` (61), `/faq/` (61), `/price-index/` (61), `/guides/canva-pro-pakistan-buying-checklist/` (61). On paginated titles drop "& Subscriptions" or the em dash. | M4 | 30 min | Display-only issue, but free to fix. |
| 2.5 | **Expand `Organization.sameAs`** with every real, active owned profile: Facebook page, Instagram, TikTok, YouTube, LinkedIn, Google Business Profile, WhatsApp business link. Only add profiles that exist and are posted to. | M6 | 1 h (data) + 1 h (code) | Biggest single lever on the AI-readiness score. Dead links are worse than none. |
| 2.6 | **Eager-load the first in-content image** on all four templates (`fetchpriority="high"`, no `loading="lazy"`), keep lazy for the rest. | M7 | 1 h | Cheap insurance. LCP is currently text, so this is not urgent — but it stops a future regression. |

---

## Phase 3 — Content, authority, measurement / month 2

| # | Task | Finding | Effort | Notes |
|---|---|---|---|---|
| 3.1 | **Build first-hand proof.** Dated delivery screenshots (redacted), 3–5 named customer outcomes with permission, a "how we verify a seller" page. Replace the repeated "Pending verification; confirm availability on WhatsApp" line with a per-product status field that varies. | Content (80) | 1 week | This is the difference between "another reseller" and a brand an AI model will cite. |
| 3.2 | **Add `Offer`/`price` to `SoftwareApplication`** on collection pages so the PKR price is machine-readable, not just visible text. | Schema (85) | 1 day | Price is the product here. |
| 3.3 | **Remove the `HowTo` block** from `/how-to-order/`. Google retired HowTo rich results in Sept 2023; it earns nothing. Keep the visible steps as HTML or `ItemList`. | M5 | 20 min | No penalty, just dead weight. |
| 3.4 | **Add `/.well-known/security.txt`** (5 min) and consider `/.well-known/ai-catalog.json` — a machine-readable product/price index is genuinely useful for a catalog site. | M8 | 30 min / 1 day | Markdown negotiation is not worth engineering on GitHub Pages. Skip it. |
| 3.5 | **Content depth on money pages.** 23 blog posts at ~870 words against commercial queries ("ChatGPT price Pakistan", "Canva Pro Pakistan"). Pick 5 target queries, write 1,500–2,000 word answer-first pages with a comparison table, and link them from the matching collection page. | Content (80) | 2 weeks | One page per query, not a content farm. |
| 3.6 | **Link building, realistically.** For a Pakistani AI-subscription reseller the honest levers are: local business directories (Pakistani tech/startup lists), Reddit/forum participation where people ask "where to buy ChatGPT in Pakistan" (answer, don't spam), a digital-PR angle ("what AI tools actually cost in Pakistan in 2026" — you already have the price-index data), and getting listed on AI-tool comparison sites. | Backlinks (not measured) | ongoing | Do not buy links. Do not expect DR 40 in a quarter. |
| 3.7 | **Connect a Google API key** (PSI + CrUX) and re-run the performance section with field data. Current numbers are lab-only. | M9 | 20 min | Then re-measure M2 (cold TTFB) against real users before changing anything structural. |

---

## Phase 4 — Monitoring / ongoing

| Cadence | Check | Tool |
|---|---|---|
| Weekly | GSC: impressions, clicks, average position for the 20 promoted variants and the 5 money queries; new "Discovered – currently not indexed" URLs | Search Console |
| Weekly | Indexation count vs the 188 sitemap URLs (should converge to ~188, excluding intentional noindex) | GSC Coverage |
| Monthly | Re-run `data/crawl.mjs` and diff: new 404s, new duplicate titles, new missing canonicals, shingle overlap on collection pages | local script |
| Monthly | CrUX field data on `/`, `/plans/chatgpt/`, `/plans/canva/`, `/price-index/` — watch LCP p75 and INP p75 | PSI API with key |
| Monthly | Brand SERP + AI answers: search the brand and 3 money queries in Google, ChatGPT, Perplexity. Record whether `.com` still appears and whether `.tech` is cited | manual log |
| Quarterly | Re-run this full audit; compare health score and the Phase 2 metrics | this skill |
| Quarterly | Prune `sameAs` — remove any profile that has gone inactive | manual |

---

## Quick wins (under 1 hour each, do them today)

1. `security.txt` — 5 min.
2. Remove `HowTo` from `/how-to-order/` — 20 min.
3. Trim 7 titles — 30 min.
4. Add the 13 missing breadcrumbs — 3 h (the only one over an hour, but mechanical).
5. Eager-load the first image — 1 h.
6. Decide the `.com` redirect — 30 min, and it is the highest-value item on this page.

## What not to do

- **Do not** flip all 815 `/tool/` pages to indexable. That is 815 near-duplicate pages and will hurt more than help.
- **Do not** add FAQPage schema for SERP benefit — Google retired FAQ rich results on 7 May 2026.
- **Do not** add `HowTo` schema anywhere.
- **Do not** buy backlinks or use a "DR 50 in 30 days" vendor.
- **Do not** migrate hosts to get the `vercel.json` headers. Cloudflare in front of GitHub Pages does the same job for free.
- **Do not** optimise performance structurally until you have CrUX field data. The lab cold-TTFB number is a CDN cache miss, not a code problem.
