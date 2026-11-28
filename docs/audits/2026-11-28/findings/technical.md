# Technical SEO

**Score: 88 / 100** — Crawl, canonicals and redirects are clean; deductions are a legacy competing domain, missing security headers, a cold CDN miss and 13 missing breadcrumbs.

**Evidence base:** full crawl of all 188 sitemap URLs (`data/crawl.json`), 6 deep page checks (`data/pc-*.json`), header and redirect probes with `curl`.

---

## What works

- **188/188** sitemap URLs return HTTP 200.
- **188/188** have exactly one H1 and a self-referencing canonical.
- **0** duplicate titles, **0** duplicate descriptions.
- Redirects: `http://` → `301` https, `https://www.` → `301` apex, `/plans/chatgpt` → `301` `/plans/chatgpt/`, unknown path → real `404`. No chains observed.
- `robots.txt` allows GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Claude-User, Google-Extended, Applebot-Extended, CCBot, Bingbot and declares `Sitemap: https://aitoolspk.tech/sitemap.xml`.
- `llms.txt` (11 KB) and `llms-full.txt` (23 KB) return 200 and are real navigation indexes.
- Sitemap carries `lastmod` derived from file edit history rather than hand-written dates.

---

## Findings

### [High] `aitoolspk.com` is a competing legacy property

Evidence: 18 KB Hostinger page, `<title>AI TOOLS PK - Popular Cheapest Realistic Text To Speech</title>`. `robots.txt` 404, `sitemap.xml` 404, `llms.txt` 404, `sitemap-index.xml` 404, no `<link rel="canonical">`, zero references to `aitoolspk.tech`. Headers show `Server: hcdn`, `platform: hostinger`.

Current state at audit close: DNS resolves to `145.79.29.109` and `145.79.24.165` on Hostinger parking nameservers (`ns1/ns2.dns-parking.com`), but TCP 80 and 443 are closed on both IPs and `www.aitoolspk.com` (CNAME → `www.aitoolspk.com.cdn.hstgr.net`) does not respond. The site is offline. It answered 200 at the start of the audit, so it went down during it.

Recommendation: 301 all `.com` URLs to `https://aitoolspk.tech/`. Decided — see `ACTION-PLAN.md` § "Executing 1.1" for both routes (Cloudflare redirect rule, or restore Hostinger hosting and use `.htaccess`). Keep the domain registered either way. Then verify both properties in Search Console and run Change of address from `.com` to `.tech`.

### [High] 815 `noindex, follow` variant pages

Evidence: `/plans/chatgpt/` contains 76 `href="/tool/` links. A sample variant (`/tool/chatgpt-plus-30d-warranty-24h-pk-048eced3cefb/`) returns 200 with `<meta name="robots" content="noindex, follow">`, 641 words, 6 JSON-LD blocks, and is absent from the sitemap (`sitemap /tool/ urls: 0`).

This is a coherent, intentional pattern — the collection page carries the `ItemList` — but it means no variant can ever rank for an exact-offer query, and every variant consumes crawl budget and internal link equity.

Recommendation: promote the ~20 variants with real demand to indexable with unique copy and `Offer` schema; keep the rest `noindex`. Do not bulk-flip.

### [High] No security headers reach the browser

Evidence: `curl -I https://aitoolspk.tech/` returns `Server: GitHub.com`, `Via: 1.1 varnish`, `X-Fastly-Request-ID`, and none of `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. `vercel.json` in the repo defines all six. GitHub Pages cannot send custom response headers, so the config is inert.

Recommendation: Cloudflare free plan in front of GitHub Pages with the same header values. HSTS first.

### [Medium] Cold-cache TTFB 3,120 ms

Evidence: `data/cwv.json` — cold homepage TTFB 3,120 ms; warm repeats 243 ms and 383 ms. `Cache-Control: max-age=600` on HTML.

Recommendation: raise the edge TTL or pre-warm after deploy. Confirm with CrUX before changing the build.

### [Medium] 13 pages missing BreadcrumbList

Evidence: `/`, `/categories/`, `/tools/`, `/tools/page/2..5/`, `/blog/`, `/blog/page/2..5/`, `/guides/` emit only `CollectionPage, Organization, WebSite` (or `Organization, WebSite`). The other 175 pages emit `BreadcrumbList`.

Recommendation: call the existing breadcrumb builder from those templates.

### [Medium] Deprecated `HowTo` on `/how-to-order/`

Evidence: 8 occurrences of `HowTo` in the page source. Google retired HowTo rich results in September 2023.

Recommendation: remove the block, keep the visible steps as HTML or `ItemList`.

### [Medium] Missing `.well-known` discovery files

Evidence: `/.well-known/ai-catalog.json` → 404, `/.well-known/security.txt` → 404, `/.well-known/mcp.json` → 404, `/ai-catalog.json` → 404.

Recommendation: `security.txt` is a five-minute win. `ai-catalog.json` is optional but cheap for a catalog.

### [Medium] No Markdown content negotiation

Evidence: `curl -H "Accept: text/markdown" https://aitoolspk.tech/` returns `Content-Type: text/html; charset=utf-8` with only `Vary: Accept-Encoding`.

Recommendation: skip. Not worth engineering on a static GitHub Pages export.

---

## Not measured

- CrUX field data — keyless PSI quota exhausted, no API key.
- Search Console indexation — MCP not authenticated.
- Full internal link graph / per-URL depth — crawl stored page facts, not the graph.
- JavaScript-disabled rendering — static export, not verified in this pass.
