# Performance (Core Web Vitals)

**Score: 85 / 100 (lab)** — Perfect CLS and fast warm responses; the one real problem is a 3.1 s cold-cache TTFB. All numbers are lab, not field.

**Evidence base:** `data/cwv.json` (Playwright, mobile 390x844, deviceScaleFactor 2, 4x CPU throttle, 1.6 Mbps down / 750 kbps up, 150 ms RTT, `Network.emulateNetworkConditions` + `Emulation.setCPUThrottlingRate`). Page weight from the crawl (`data/crawl.json`).

---

## Measurements

| Page | TTFB | FCP | LCP | CLS | Load | Requests | Transfer | Doc (on wire) |
|---|---|---|---|---|---|---|---|---|
| Home (cold) | 3,120 ms | 5,120 ms | 5,120 ms | 0.00 | 5,646 ms | 23 | 232 KB | 26 KB |
| Home (warm #1) | 243 ms | 2,624 ms | 2,624 ms | 0.00 | 1,812 ms | — | — | — |
| Home (warm #2) | 383 ms | 1,548 ms | 1,548 ms | 0.00 | 2,141 ms | — | — | — |
| `/plans/chatgpt/` | 325 ms | 1,616 ms | 1,616 ms | 0.00 | 2,083 ms | 18 | 241 KB | 32 KB |
| Blog post | 404 ms | 1,352 ms | 1,352 ms | 0.00 | 1,817 ms | 22 | 225 KB | 13 KB |

Uncompressed HTML: 253-292 KB. Heaviest pages in the crawl: `/price-index/` 292 KB, `/plans/chatgpt/` 268 KB, `/plans/gemini/` 265 KB, `/plans/microsoft/` 263 KB, `/plans/api/` 260 KB.

DOM nodes: home 1,361 · `/plans/chatgpt/` 1,907 · blog post 345.

---

## What works

- **CLS 0.00 on every page measured.** Images carry explicit dimensions and fonts do not shift layout. This is genuinely rare and it is the hardest CWV to retrofit.
- **LCP equals FCP on every page** — the largest paint is text, not an image. That means the first image's lazy-loading (see On-page) is not currently costing LCP.
- **Page weight is modest** — 225-241 KB and 18-23 requests on mobile.
- **Warm TTFB is 243-404 ms**, which is fine for a static host.
- HTML compresses 10-20x (253-292 KB → 13-32 KB).

---

## Findings

### [Medium] Cold-cache TTFB of 3,120 ms

Evidence: the first uncached homepage request measured 3,120 ms to first byte, with FCP and LCP both at 5,120 ms. Two immediate warm repeats measured 243 ms / 383 ms TTFB and 1,548-2,624 ms LCP. Response headers show `Cache-Control: max-age=600` and `Server: GitHub.com` / `Via: 1.1 varnish`.

Diagnosis: this is a Fastly/GitHub Pages cache miss, not an application or build problem. The static file itself is 26 KB on the wire.

Recommendation: raise the HTML edge TTL, or pre-warm the homepage and top collection URLs immediately after each deploy. Do **not** restructure the build on the strength of one cold number — confirm with CrUX first.

### [Medium] No field data

Evidence: `pagespeed_check.py` returned `PSI rate limit exceeded. No API key was used, so this request shared Google's public keyless quota` for both mobile and desktop. CrUX requires a key. The GSC MCP is not authenticated.

Consequence: this entire section is lab. Lab is a proxy for a fast laptop on a throttled link; it is not your users.

Recommendation: add a Google API key for PSI/CrUX, authenticate GSC, re-run. Then judge p75 LCP and INP for real.

### [Low] `/price-index/` table size

Evidence: 108 rows emitted as direct `<tbody>` children; 292 KB HTML, the heaviest page in the crawl. No measurement showed it failing, but the DOM is the largest table on the site.

Recommendation: virtualise or split by category if the catalog grows. Not urgent today.

### [Info] INP was not measured

The lab script measured TTFB, FCP, LCP, CLS and load. INP requires real interaction traces. No third-party scripts, no chat widget and 8-9 script tags per page suggest INP is unlikely to be a problem — but that is an inference, not a measurement.

---

## Not measured

| Item | Reason |
|---|---|
| CrUX p75 LCP / INP / CLS | No API key; keyless PSI quota exhausted |
| INP | Requires interaction traces; not captured |
| Lighthouse performance score | PSI unavailable |
| Long tasks / TBT | Not captured in this pass |
| Field TTFB by geography | No RUM |

---

## Recommendation order

1. Get a PSI/CrUX key and re-measure. Everything above is lab.
2. If p75 LCP is above 2.5 s in the field, attack TTFB (edge TTL, pre-warm) before touching images or JS.
3. Eager-load the first in-content image anyway — one hour, prevents a future regression when an image does become the LCP element.
4. Leave the build alone otherwise. CLS 0.00 and LCP = FCP mean the fundamentals are already right.
