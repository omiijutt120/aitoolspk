# Content & E-E-A-T

**Score: 80 / 100** — No thin pages and a real trust surface, but collection templates are 40-49% interchangeable and there is no first-hand proof of delivery.

**Evidence base:** full crawl word counts (`data/crawl.json`), 6 deep page checks, shingle-overlap measurement on four collection pages, manual read of the author/editorial/policy pages.

---

## What works

- **No thin content.** Words per page: 493 (p10), 1,383 (median), 2,288 (p90). Zero pages under 200 words.
- **Trust scaffolding exists** — the thing most Pakistani catalog sites skip:
  - `/author/muhammad-umar/` — 399 words, `ProfilePage` schema, 4 `sameAs` references
  - `/editorial-policy/`, `/about/`, `/contact/`, `/refund-policy/`, `/terms/`, `/privacy-policy/`
  - `/faq/` — 6 visible `<summary>` accordions, answers in the HTML not just in schema
- **Honest framing.** Prices are described as "dated seller quotes, not vendor list prices", with an explicit instruction to confirm package, access, price and warranty before payment, and "A listed brand does not establish vendor affiliation."
- **Locale fit.** Roman Urdu posts (`Freelancer ka monthly AI kharcha`) speak the audience's language rather than translating a US template.

---

## Findings

### [Medium] Collection pages share 40-49% of their 5-word shingles

Evidence (Jaccard on 5-word shingles, nav/footer stripped):

| Pair | Overlap |
|---|---|
| Microsoft vs Canva | 49% |
| ChatGPT vs Canva | 48% |
| Gemini vs Canva | 47% |
| ChatGPT vs Gemini | 43% |
| Gemini vs Microsoft | 41% |
| ChatGPT vs Microsoft | 40% |

Word counts: ChatGPT 3,254 · Gemini 3,022 · Microsoft 2,974 · Canva 2,226. Unique "sentences" per page: 91-108.

Interpretation: this is template reuse, not duplication — the pages are long and each has tool-specific price data. But roughly four sentences in ten are interchangeable, which weakens the case for indexing all of them as distinct answers.

Recommendation: extract the three biggest shared blocks (ordering steps, warranty explainer, "why prices differ") into one linked component. Then write per-tool: the intro, a "who this is for" section, and price commentary tied to that tool's actual tiers. Target under 25% overlap and re-measure with `data/` scripts.

### [Medium] No first-hand proof of delivery

Evidence: no dated delivery screenshots, no named customer outcomes, no testimonials, no verification-methodology page. Product pages repeat `Pending verification; confirm availability on WhatsApp.` verbatim at scale.

This is honest — better than fake reviews — but at 815 pages it reads as low confidence, and it is exactly the signal Google's quality raters and AI models look for when deciding whether a seller page is trustworthy.

Recommendation: redacted dated delivery screenshots, 3-5 named outcomes with permission, a "how we verify a seller" page. Replace the repeated line with a per-product status field that genuinely varies (`verified`, `pending`, `out of stock`).

### [Medium] Blog depth is thin against commercial queries

Evidence: 23 blog posts, ~870 words average (sample post: 867 words). Competitive queries in this niche are served by 1,500-2,500 word comparison pages.

Recommendation: five target queries, five 1,500-2,000 word answer-first pages with comparison tables, each linked from the matching collection page. One page per query.

### [Low] `lang="en-PK"` on Roman Urdu content

Evidence: `/blog/freelancer-monthly-ai-kharcha-pakistan/` declares `lang="en-PK"` while the body is Roman Urdu.

Recommendation: acceptable for a bilingual audience. If you publish dedicated Urdu posts, tag those `ur`; add hreflang only if you run parallel language variants.

### [Low] Zero hreflang

Correct today — the site is single-language. Revisit only if you add Urdu or English-for-global versions. Noted so it does not get flagged as an omission later.

---

## E-E-A-T read

| Dimension | State |
|---|---|
| **Experience** | Weak — no first-hand delivery evidence, no photos of the actual service |
| **Expertise** | Adequate — price data is specific and dated; author page exists but is thin |
| **Authoritativeness** | Weak — no external mentions measured, `sameAs` limited to GitHub |
| **Trust** | Strong for the category — refund policy, editorial policy, honest caveats, visible WhatsApp contact |

Trust is the strongest dimension and it is doing most of the work. Experience is the cheapest to improve and would move the score fastest.

---

## Not measured

- Actual customer sentiment / reviews off-site — no review platform connected.
- Readability scores — not computed in this pass (Roman Urdu would skew any English readability formula anyway).
- Content decay / traffic performance per post — no GSC or analytics access.
