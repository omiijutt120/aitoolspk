# AI Search Readiness (GEO)

**Score: 80 / 100** — Access and machine-readable navigation are solved; citability is decent; entity strength is the weak link, and no actual citation rate was measured.

This is a **readiness** score, not an observed visibility score. No AI answer engine was queried in this pass, so no citation rate is claimed anywhere in this document.

**Evidence base:** `robots.txt`, `llms.txt` (11,270 bytes), `llms-full.txt`, `.well-known` probes, `Accept: text/markdown` negotiation test, JSON-LD extraction, 6 page renders, shingle analysis.

---

## What works

### Crawler access is deliberate, not accidental

`robots.txt` (406 bytes) explicitly names each major AI crawler with `Allow: /`:

```
User-Agent: *
Allow: /

User-Agent: GPTBot        Allow: /
User-Agent: OAI-SearchBot Allow: /
User-Agent: ChatGPT-User  Allow: /
User-Agent: PerplexityBot Allow: /
User-Agent: ClaudeBot     Allow: /
User-Agent: Claude-User   Allow: /
User-Agent: Google-Extended Allow: /
User-Agent: Applebot-Extended Allow: /
User-Agent: CCBot         Allow: /
User-Agent: Bingbot       Allow: /

Sitemap: https://aitoolspk.tech/sitemap.xml
```

Most sites either blanket-block or blanket-allow. This one names the agents and keeps the sitemap declared.

### `llms.txt` is real work

11,270 bytes of structured navigation, not five lines of marketing:

```
# AiToolsPk

> Independent catalogue of AI tools and digital subscriptions for Pakistan,
> with listed PKR prices and WhatsApp enquiries.

Prices are dated seller quotes, not vendor list prices. Confirm the exact package,
legitimate access, current price, usage limits and seller warranty before payment.
A listed brand does not establish vendor affiliation. There is no on-site checkout
or customer login.

This optional discovery file is a navigation aid, not an indexing directive or
guarantee of AI citations. Public page content and robots.txt remain authoritative.

## Store and policies
- [About](...)  - [All tools](...)  - [Price index: every listed PKR starting price](...)
- [Categories](...) - [How to order](...) - [Contact: WhatsApp +923714549245](...)
- [Editorial policy](...) - [Terms](...) - [Refund policy](...) - [Privacy policy](...)
```

Three things make this better than the usual llms.txt:

1. **It describes itself honestly** — "a navigation aid, not an indexing directive or guarantee of AI citations". That is exactly the correct framing, and it is rare.
2. **The caveats are in the file**, so an AI model that reads only llms.txt still learns that prices are dated quotes and that a listed brand is not an affiliation.
3. **`llms-full.txt` adds 23 KB** of expanded content.

### Content is server-rendered

The static Next.js export ships full HTML. The homepage is 259 KB of markup with the catalog visible without JavaScript. AI crawlers that do not execute JS still get the content — which is more than most React sites can say.

### Passage-level citability

- Price tables with explicit PKR figures (the `/price-index/` page is 108 rows of tool → price).
- FAQ with 6 visible `<summary>` accordions — the answers are in the DOM, not only in schema.
- Answer-first headings on collection pages.
- `SpeakableSpecification` targeting `h1` and `.collection-price-context`.
- `CollectionPage` + `ItemList` gives an AI model a clean machine-readable list of offers per tool.

---

## Findings

### [Medium] Entity graph is too thin for brand recognition

Evidence: `Organization.sameAs` contains only `https://github.com/omiijutt120/aitoolspk` and `https://github.com/omiijutt120`.

AI models decide whether a brand is real by corroboration: profiles, mentions, listings, consistent naming. Two code repositories is close to zero corroboration for a commercial seller. There is no Google Business Profile, no social profile in the markup, no Wikidata, no Crunchbase, no directory listings observed.

Recommendation: add every real, active owned profile to `sameAs` (Facebook, Instagram, TikTok, YouTube, LinkedIn, Google Business Profile, WhatsApp business). Then earn a handful of third-party mentions — Pakistani tech directories, AI-tool comparison sites, local press. Entity work compounds slowly; start now.

### [Medium] No measurement of whether AI surfaces actually cite the site

Evidence: no query engine connected in this pass. The 80 is derived from access + structure + citability, not from observed citations.

Recommendation: run a monthly manual log — brand name plus three money queries ("ChatGPT price Pakistan", "Canva Pro price Pakistan", "buy ChatGPT Pakistan") across Google (with AI Overviews), ChatGPT and Perplexity. Record whether `aitoolspk.tech` is cited, and whether `aitoolspk.com` appears instead. One answer is an anecdote; the trend over months is the signal.

### [Low] No machine-readable catalog index

Evidence: `/.well-known/ai-catalog.json` 404, `/.well-known/mcp.json` 404, `/ai-catalog.json` 404.

For a catalog site this is a natural artifact: tool name, plan, price, currency, duration, URL. It is generated from data the repo already has (`data/catalog.json`).

Recommendation: publish it at build. Optional, cheap, and directly useful to shopping/agent surfaces.

### [Low] No Markdown content negotiation

Evidence: `curl -H "Accept: text/markdown" https://aitoolspk.tech/` → `Content-Type: text/html; charset=utf-8`, `Vary: Accept-Encoding` only.

Recommendation: skip. GitHub Pages cannot do this without a Worker, and the payoff for a price-catalog site is small compared with the entity work above.

### [Low] Comparison content is template-heavy

Evidence: 40-49% 5-word shingle overlap between the ChatGPT, Gemini, Microsoft and Canva collection pages (see `content.md`).

Why it matters for GEO: AI models synthesise across sources and prefer passages that say something only that page can say. If four pages share four sentences in ten, the model has four sources saying the same thing — which is one source.

Recommendation: per-tool price commentary and "who this is for" sections. The unique data (this tool's actual tiers and PKR prices) is the citable part; the shared boilerplate is not.

---

## Not measured

| Item | Reason |
|---|---|
| Actual citation rate in ChatGPT / Perplexity / Gemini / AI Overviews | No query engine connected; no fabricated score given |
| AI referral traffic (chatgpt.com, perplexity.ai referrers) | No analytics access |
| Brand mention volume off-site | No listening tool connected |
| Passage-level citability score from a commercial tool | Not available; assessment above is manual and structural |
| Whether `llms.txt` is actually read by any crawler | Not observable from outside |
