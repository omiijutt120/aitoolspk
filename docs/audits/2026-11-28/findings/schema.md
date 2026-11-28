# Schema & Structured Data

**Score: 85 / 100** — Valid and broad, with zero parse errors across 188 pages; deductions are 13 missing breadcrumbs, a deprecated HowTo, thin `sameAs`, and prices that are visible but not machine-readable.

**Evidence base:** JSON-LD extracted from every page in the crawl (`data/crawl.json`, `ldtypes`), plus full block inspection on `/plans/chatgpt/`.

---

## What works

Coverage across 188 URLs:

| Type | Pages |
|---|---|
| Organization | 188 |
| WebSite | 188 |
| BreadcrumbList | 175 |
| CollectionPage | 145 |
| SoftwareApplication | 119 |
| BlogPosting | 22 |
| Article | 10 |
| HowTo | 1 |
| Blog | 1 |
| AboutPage | 1 |
| ProfilePage | 1 |
| WebPage | 1 |

- **Zero `INVALID_JSON`** blocks in the entire crawl.
- `WebSite` includes a `SearchAction`.
- `CollectionPage` includes `@id`, `url`, `name`, `description`, `dateModified`, `inLanguage`, `author` (Person with `@id`), `isPartOf` (WebSite), and `mainEntity` as an `ItemList` with `numberOfItems` and per-item `ListItem` names and URLs — i.e. the variant pages are described even though they are `noindex`.
- `SpeakableSpecification` targets `h1` and `.collection-price-context` on collection pages.

Sample (`/plans/chatgpt/`, block 2, trimmed):

```json
{"@type":"CollectionPage","@id":"https://aitoolspk.tech/plans/chatgpt/#collection",
 "url":"https://aitoolspk.tech/plans/chatgpt/","name":"ChatGPT plans",
 "author":{"@type":"Person","@id":"https://aitoolspk.tech/#author-muhammad-umar",
           "name":"Muhammad Umar","url":"https://aitoolspk.tech/author/muhammad-umar/"},
 "speakable":{"@type":"SpeakableSpecification","cssSelector":["h1",".collection-price-context"]},
 "isPartOf":{"@id":"https://aitoolspk.tech/#website"},
 "mainEntity":{"@type":"ItemList","numberOfItems":24, ...}}
```

That is better structured data than most sites twice this size ship.

---

## Findings

### [Medium] `Organization.sameAs` is two GitHub URLs

Evidence:

```json
"sameAs": [
  "https://github.com/omiijutt120/aitoolspk",
  "https://github.com/omiijutt120"
]
```

For a brand whose entire value proposition is "trusted local seller", two code repositories are the weakest possible entity anchor. No Facebook, Instagram, TikTok, YouTube, LinkedIn, Google Business Profile or WhatsApp business link.

Recommendation: add every real, active owned profile. Only profiles that exist and are posted to — a dead link is worse than no link. This is the single highest-leverage schema change available.

### [Medium] `SoftwareApplication` carries no `offers` / `price`

Evidence: 119 plan pages emit `SoftwareApplication`, but the PKR price appears only as visible text and inside the `ItemList` names. There is no `Offer` with `price`, `priceCurrency`, `availability` or `priceValidUntil`.

On a catalog where price *is* the product, this is the most valuable gap in the schema layer. It is also the field AI shopping surfaces and price-comparison crawlers actually read.

Recommendation: add `offers` to `SoftwareApplication` (or to the `ItemList` entries) with `price`, `priceCurrency: "PKR"`, `availability` and `priceValidUntil` matching the dated quote.

### [Medium] 13 pages missing `BreadcrumbList`

Evidence: `/`, `/categories/`, `/tools/`, `/tools/page/2..5/`, `/blog/`, `/blog/page/2..5/`, `/guides/` — all emit `Organization, WebSite` (+ `CollectionPage` where applicable) and nothing else. The other 175 pages emit a correct three-level breadcrumb.

Example of the pattern the site already gets right (`/plans/chatgpt/`):

```json
{"@type":"BreadcrumbList","itemListElement":[
  {"@type":"ListItem","position":1,"name":"Home","item":"https://aitoolspk.tech/"},
  {"@type":"ListItem","position":2,"name":"Tools","item":"https://aitoolspk.tech/tools/"},
  {"@type":"ListItem","position":3,"name":"ChatGPT plans","item":"https://aitoolspk.tech/plans/chatgpt/"}]}
```

Recommendation: call the same builder from the 13 templates.

### [Low] Deprecated `HowTo`

Evidence: `HowTo` on `/how-to-order/` (8 occurrences of the string in source).

Google retired HowTo rich results in September 2023. The markup is inert, not harmful.

Recommendation: remove it. Keep the visible steps; use `ItemList` if the ordered structure matters.

### [Low] No `FAQPage` — and that is correct

Evidence: `/faq/` has 6 visible `<summary>` accordions and 0 `FAQPage` blocks.

This is the right call. Google retired FAQ rich results on 7 May 2026, so adding `FAQPage` for SERP benefit would be wasted effort. Noted explicitly so it is not "fixed" by mistake later.

---

## Not measured

- Rich-result eligibility was not tested in Google's Rich Results Test (no live API call made). Judgements above are based on markup inspection and known deprecation dates.
- `SoftwareApplication` aggregate rating was not assessed — the site publishes no reviews, so there is nothing to mark up.
