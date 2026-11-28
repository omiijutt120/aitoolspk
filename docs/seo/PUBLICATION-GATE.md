# Why no product page is ranking — and the exact way out

**Checked:** 29 November 2026 · **Scope:** `data/catalog.json`, 817 offers

## The short version

The site is not failing at SEO. It is failing at **data**. Every product page is
`noindex` because the publication gate is doing its job: it refuses to index an
offer whose commercial terms nobody has verified. Nothing has ever been fed
into that gate, so nothing can index.

That is the whole story. Everything below is evidence for it and the exact
sequence to fix it.

## The gate

`src/lib/seo-publication.mjs` → `publicationDecision()` returns
`indexable: false` unless **both** keys turn:

| Key                         | File                                                      | Who can turn it                                   |
| --------------------------- | --------------------------------------------------------- | ------------------------------------------------- |
| `approval: 'approved'`      | `private/approvals.json` (gitignored) or the supplier CSV | The owner, with authorization + delivery evidence |
| A matching editorial review | `data/seo/editorial.json`                                 | An editor, after the content is specific          |

A review alone cannot index anything, and `purchasable: true` cannot substitute
for approval — `tests/publication-transition.test.mjs` asserts both. This is
deliberate: the gate is built so an agent cannot grant commercial approval.

## Current state

| Check                            | Count     |
| -------------------------------- | --------- |
| Offers in catalog                | 817       |
| `approval: 'approved'`           | **0**     |
| Editorial reviews written        | **0**     |
| `access: "Not specified"`        | 689 / 817 |
| Warranty labelled but unverified | 666 / 817 |
| Risk-flagged                     | 74        |
| `private/approvals.json` exists  | **no**    |

## The publishability funnel

Applied in order, each filter stricter than the last:

| Filter                                   | Offers left |
| ---------------------------------------- | ----------- |
| A — all offers                           | 817         |
| B — not risk-flagged                     | 743         |
| C — + explicit duration                  | 657         |
| D — + price ≥ Rs 500                     | 562         |
| E — + explicit seller warranty           | **7**       |
| F — + no free / OTP / rent / CDK listing | **7**       |
| G — + explicit access model              | **6**       |

**Six of 817** survive every filter. The owner-authored premium set is exactly
those six — and even they are blocked, on `access` alone.

## Why a brand-wide price band is misleading

The catalog mixes product families under one brand name. ChatGPT contains:

- `Rs 29` — "ChatGPT Free (GMAIL account)"
- `Rs 141` — "[CDK] RENT OTP NUMBER CODEX 24H"
- `Rs 4,163` — a real 30-day Plus
- `Rs 96,936` — "Chatgpt Pro $500 1 month"

A page that answers "ChatGPT Plus kitne ka hai" with "Rs 29 – 96,936" is not
wrong in the arithmetic, it is useless to the reader and it reads as noise to a
search engine. Segmentation, not a wider range, is the fix:

```bash
npm run catalog:segments            # all brands, top 12 by size
npm run catalog:segments -- chatgpt canva gemini
```

Output per brand, split by product family and duration band, with a
`quotable` count — how many offers in that segment have a real duration, a real
warranty and no free/OTP/rent/CDK wording.

## The six premium offers and what each one needs

All six are owner-authored, warrantied, and have a written description. They
are blocked on one field: `access` says _"Confirm delivery method on WhatsApp"_,
which the gate correctly reads as unspecified.

```bash
npm run seo:scaffold-approvals              # show what is missing
npm run seo:scaffold-approvals -- --write   # create private/approvals.json
```

| ID                | Offer                                     |
| ----------------- | ----------------------------------------- |
| `PK-F627BFA4FCA0` | Helium 10 Platinum — Rs 2,500 / 1 month   |
| `PK-D3836FD260EC` | Helium 10 Diamond — Rs 4,800 / 1 month    |
| `PK-88634BE729D1` | Midjourney Standard — Rs 4,000 / 1 month  |
| `PK-3A544D49E192` | Midjourney Standard — Rs 8,000 / 3 months |
| `PK-9DE44490F3C2` | Envato Elements — Rs 2,000 / 1 month      |
| `PK-F16DC8691525` | vidIQ Max — Rs 3,000 / 1 month            |

For each, fill in `private/approvals.json`:

| Field                                            | What it must contain                                                                         |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `status`                                         | `approved`                                                                                   |
| `authorizationEvidence`                          | Proof you may resell this plan                                                               |
| `deliveryEvidence`                               | How the buyer actually receives it                                                           |
| `reviewedAt`                                     | `YYYY-MM-DD`, not in the future                                                              |
| `stockCheckedAt`                                 | `YYYY-MM-DD`                                                                                 |
| `access`                                         | A real model: `Private plan`, `Workspace slot`, `License key`, `Shared access`, `Invitation` |
| `description`, `warranty`, `duration`, `renewal` | The exact public terms                                                                       |

`authorizationEvidence` and `deliveryEvidence` must never be committed —
`scripts/check-repository.mjs` fails the build if either reaches `data/`.

Then write the editorial half:

```bash
npm run seo:editorial -- --premium            # report only
npm run seo:editorial -- --premium -- --write # write data/seo/editorial.json
```

The script refuses to review a row whose description is boilerplate repeated
across the catalog, that has fewer than three features, or that leaves
duration / warranty / access / renewal unspecified. It cannot be used to
launder a thin listing into a "reviewed" one.

## The other 811

They need seller verification, not code. The worklist already exists:

```bash
npm run seo:verification-queue
# → docs/seo/PRODUCT_VERIFICATION_QUEUE.csv
```

One row per offer with `missing_facts`, whether its description is repeated
elsewhere, and a `next_action`. Rows are ranked so the first batch is the
plans people actually search for. Nothing on that sheet can be filled in
automatically — a price or warranty is only real once a seller states it.

## Rules this repo already enforces

- **One catalog, one set of figures.** `tests/price-consistency.test.mjs`
  requires the price index, the homepage cards and each collection page to
  quote the same minimum, median and maximum. Filtering prices on one surface
  only will fail the suite — correctly.
- **`excluded` is a one-way door.** `scripts/catalog-updates.mjs` documents it
  as permanent: an excluded offer can never regain purchase eligibility. Do not
  use it as a bulk data-quality broom.
- **A quote date cannot be refreshed without a new quote.** See
  `PRODUCT_PRICE_FRESHNESS_REPORT.csv`.

## Order of work

1. Decide the domain. Two live properties compete for the same brand.
2. Fill `access` for the six premium offers, grant approval, run
   `seo:editorial --write`. Six real pages go live with Product and Offer
   schema.
3. Verify the next 30 offers from the queue, worst-blocking-first.
4. Only then consider new page templates. A new template over unverified data
   multiplies the problem instead of fixing it.
