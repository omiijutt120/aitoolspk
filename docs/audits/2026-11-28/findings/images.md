# Images

**Score: 92 / 100** — Zero missing alt across 188 pages and explicit dimensions; the only real deduction is the lazy-loaded first image.

**Evidence base:** crawl-level `<img>` counting (`data/crawl.json`), `page_checks.py` image facts (`data/pc-*.json`), homepage markup inspection, and the four viewport screenshots in `screenshots/`.

---

## What works

- **0 missing alt attributes across 188 pages.** Not a sample — the whole crawl.
- **0 missing width/height.** No layout shift from images, which is why CLS measures 0.00.
- **WebP thumbnails at 96/144 px**, generated at build (`scripts/optimize-assets.mjs` in the repo).
- **1200x630 OG images** for social/AI previews.
- Consistent logo naming convention (`/logos/<tool>.small.webp`) so a tool's image is predictable.

Homepage image facts: 44 `<img>`, 33 with `loading="lazy"`, 0 missing alt.

---

## Findings

### [Medium] First in-content image lazy-loaded on every template

Evidence:

| Template | First content image | `loading` |
|---|---|---|
| Home | `/logos/chatgpt.small.webp` | lazy |
| Plan collection | `/logos/chatgpt.small.webp` | lazy |
| Category | `/logos/canva.small.webp` | lazy |
| Blog post | `/logos/cursor.small.webp` | lazy |

Recommendation: `loading="eager"` + `fetchpriority="high"` on the first in-content image only. Keep lazy for everything below the fold. One hour of work, prevents a future LCP regression.

### [Low] Two empty alt attributes on the sampled blog post

Evidence: 6 images, 0 missing alt, 2 empty alt.

Recommendation: verify they are decorative. If they carry meaning (a screenshot of a price table, for example), describe them.

### [Low] Thumbnail size is fixed at 96/144 px

Evidence: build generates `*.small.webp` at 96 and 144 px. Logos render small in cards, so this is proportionate today.

Recommendation: if any logo is ever used as a hero or in an OG card, generate a larger variant rather than upscaling a 144 px asset. Not an issue now.

---

## Not measured

- Actual byte size of individual images and total image payload — not extracted per-URL in this pass.
- `srcset` / responsive image usage — not verified.
- Image CDN / transformation layer — none observed (static files under `/logos/`).
- Visual rendering quality at each breakpoint — screenshots captured (`desktop`, `laptop`, `tablet`, `mobile`) but not pixel-diffed against a baseline.
