# On-Page SEO

**Score: 90 / 100** — Near-complete on-page hygiene; the only deductions are 7 over-length titles and a lazy-loaded first image.

**Evidence base:** all 188 URLs from `data/crawl.json` plus 6 `page_checks.py` runs (`data/pc-*.json`).

---

## What works

| Check | Result |
|---|---|
| Title present | 188/188 |
| Title length | 44-61 chars; only 7 over 60; 0 under 30 |
| Meta description present | 188/188 |
| Meta description length | 108-142 chars; 0 over 160 |
| Duplicate titles | 0 |
| Duplicate descriptions | 0 |
| Exactly one H1 | 188/188 |
| Heading level skips | 0 |
| Self-canonical | 188/188 |
| Missing alt attributes | 0 across the entire crawl |
| Missing image dimensions | 0 |
| Meta robots `noindex` on indexable URLs | 0 |
| `lang` declared | yes (`en-PK`) |
| Viewport | yes |
| Doctype + charset | yes |
| OG / Twitter cards | complete, 1200x630 |
| Mixed content | none observed |

Sample page checks:

| Page | Title | Desc | H1 | Words | Images | No alt |
|---|---|---|---|---|---|---|
| `/` | 49 | 122 | 1 | 1,682 | 44 | 0 |
| `/plans/chatgpt/` | 52 | 128 | 1 | 3,234 | 28 | 0 |
| `/category/design/` | 52 | 108 | 1 | 802 | 11 | 0 |
| `/price-index/` | 61 | 142 | 1 | 5,484 | 2 | 0 |
| `/guides/` | 54 | 133 | 1 | 333 | 2 | 0 |
| Blog post | 44 | 138 | 1 | 867 | 6 | 0 |

---

## Findings

### [Medium] 7 titles exceed 60 characters

Evidence (61 chars each):

- `/tools/page/2/` … `/tools/page/5/` — `AI Tools &amp; Subscriptions in Pakistan — Page N | AiToolsPk`
- `/faq/`
- `/price-index/` — `AI tool prices in Pakistan 2026: 108 tools in PKR | AiToolsPk`
- `/guides/canva-pro-pakistan-buying-checklist/`

Impact: display truncation in SERPs only. No ranking penalty. Note the `&amp;` in the paginated titles — the entity is rendered as `&` so it counts as 1 character, but it is worth checking the rendered title.

Recommendation: trim 2-3 characters. On paginated titles drop `& Subscriptions` or the em dash: `AI Tools in Pakistan — Page 2 | AiToolsPk` is 41 chars.

### [Medium] First in-content image is lazy-loaded on all four templates

Evidence from `page_checks.py`:

| Page | First content image | Attribute |
|---|---|---|
| `/` | `/logos/chatgpt.small.webp` | `loading="lazy"` |
| `/plans/chatgpt/` | `/logos/chatgpt.small.webp` | `loading="lazy"` |
| `/category/design/` | `/logos/canva.small.webp` | `loading="lazy"` |
| Blog post | `/logos/cursor.small.webp` | `loading="lazy"` |

Homepage: 33 of 44 images are `loading="lazy"`.

Impact: currently zero, because LCP is text on every page measured. But if a hero image ever becomes the LCP element, lazy-loading delays it by a full round trip.

Recommendation: `loading="eager"` + `fetchpriority="high"` on the first in-content image; leave the rest lazy.

### [Low] Empty alt on 2 of 6 images in the sampled blog post

Evidence: `images.missing_alt: 0`, `images.empty_alt: 2` on `/blog/freelancer-monthly-ai-kharcha-pakistan/`.

Empty alt is correct for decorative images. Confirm these two are genuinely decorative; otherwise describe them.

---

## Internal linking

Observed on the homepage: 110 internal `href="/` links, 0 direct `/tool/` links, 44 images. The `/plans/` pages carry the variant links (76 on `/plans/chatgpt/`).

The structure is hub-and-spoke: home → categories/tools → `/plans/<tool>/` → `/tool/<variant>/` (noindex). That is coherent. The weakness is depth for the 815 variants — they are reachable only from their collection page.

Not measured: full link graph, per-URL click depth, orphan detection. The crawl stored page facts, not edges.

---

## Not measured

- Anchor-text distribution across the whole site (sampled only).
- Orphan pages (requires a full link graph).
- SERP title/description rendering across devices (no live SERP capture).
- Keyword targeting per page — no keyword-to-URL map was supplied, so relevance was not scored.
