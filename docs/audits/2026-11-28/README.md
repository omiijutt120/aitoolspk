# Full SEO Audit — 28 November 2026

Site: **https://aitoolspk.tech** · Health score **85 / 100**

Run with the `claude-seo` skill (OpenCode port). 188-URL crawl of the live XML sitemap, 6 deep page checks, a rendered mobile lab run, and schema/robots/llms/header inspection.

## Read in this order

| File | What it is |
|---|---|
| [`FULL-AUDIT-REPORT.md`](FULL-AUDIT-REPORT.md) | The report — scorecard, findings H1–H3 / M1–M9 / L1–L3, "not measured" table |
| [`ACTION-PLAN.md`](ACTION-PLAN.md) | 4 phases with effort estimates, plus exact steps for the `.com` → `.tech` 301 |
| [`SEO-Audit-Report-aitoolspk.tech.pdf`](SEO-Audit-Report-aitoolspk.tech.pdf) | Client-ready A4 PDF of the same data |
| [`audit-data.json`](audit-data.json) | Structured envelope — regenerate the PDF from this |
| [`findings/`](findings/) | Per-category evidence: technical, content, on-page, schema, performance, images, geo, agentic, backlinks |
| [`data/`](data/) | Raw measurements — `crawl.json` (all 188 URLs), `cwv.json` (lab CWV), `crawl.mjs` (re-run the crawl) |
| [`screenshots/`](screenshots/) | Desktop / laptop / tablet / mobile captures |

## Headline findings

1. **`aitoolspk.com` is a stale legacy site** and was fully offline at audit close — DNS resolves to two Hostinger IPs with ports 80/443 closed. **Decision taken: 301 `.com` → `.tech`.**
2. **815 `/tool/` variant pages are `noindex, follow`** — they absorb internal links but cannot rank for exact-offer queries. Needs a deliberate policy, not a bulk flip.
3. **No security headers reach the browser** — `vercel.json` defines HSTS/CSP/X-Frame-Options but the site is served by GitHub Pages, which cannot send custom headers.
4. **Collection pages share 40–49% of their 5-word shingles** (ChatGPT↔Canva 48%, Microsoft↔Canva 49%).
5. **13 indexable pages have no `BreadcrumbList`** while 175 others do.

## What was not measured

CrUX field data (PSI keyless quota exhausted), Search Console clicks/impressions/indexation (MCP not authenticated), actual AI citation rate (no query engine connected), referring domains / DA / DR (Common Crawl timed out, no provider key), and the full internal link graph. Nothing in this audit is estimated to fill those gaps.

## Re-running

```bash
# Full crawl of the live sitemap (needs Node 20+)
node docs/audits/2026-11-28/data/crawl.mjs /tmp/crawl.json

# Regenerate the PDF from the structured envelope
python ~/.config/opencode/skills/claude-seo/scripts/runtime.py run google_report.py \
  --type full --data docs/audits/2026-11-28/audit-data.json \
  --domain aitoolspk.tech --output-dir docs/audits/2026-11-28 --format html
```

`reports/` is gitignored in this repo, which is why the audit lives under `docs/`.
