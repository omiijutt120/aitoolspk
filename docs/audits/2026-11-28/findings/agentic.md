# Agent Readiness

**Score: 78 / 100** — Server-rendered content, an honest `llms.txt` and a permissive agent policy put this well ahead of average; the gaps are discovery files and the absence of a machine-readable catalog.

**Evidence base:** `robots.txt`, `llms.txt`, `llms-full.txt`, `.well-known` probes, Markdown negotiation test, static HTML inspection (259 KB homepage with full catalog in markup), Lighthouse Agentic tooling unavailable (see "Not measured").

---

## What works

### 1. Content is readable without JavaScript

The Next.js static export ships complete HTML. Verified: the homepage returns 259,500 bytes containing the full catalog, 110 internal links and 44 images. An agent that fetches HTML and never runs JS still sees the whole store.

This is the single most important agent-readiness property and most React sites fail it.

### 2. Agent access policy is explicit

`robots.txt` names each agent class with `Allow: /` — GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Claude-User, Google-Extended, Applebot-Extended, CCBot, Bingbot — and declares the sitemap. There is no accidental blocking of an agent user-agent.

### 3. `llms.txt` behaves like a real index

- 11,270 bytes, grouped by intent (`Store and policies`, then per-tool sections).
- Descriptions are short and factual, not marketing.
- It declares its own limits: "This optional discovery file is a navigation aid, not an indexing directive or guarantee of AI citations. Public page content and robots.txt remain authoritative."
- `llms-full.txt` adds 23 KB.

An agent can read `llms.txt`, pick the price index, and answer a price question without parsing 259 KB of HTML. That is the point of the file, and it works here.

### 4. Prices are stated as numbers in text

`/price-index/` is 108 rows of tool → PKR starting price in plain HTML. An agent extracting a price does not have to infer it from prose.

### 5. Navigation is shallow and predictable

Home → `/tools/` → `/plans/<tool>/` → `/tool/<variant>/`. Slugs are stable and human-readable. Pagination follows `/tools/page/N/`.

---

## Findings

### [Medium] No `.well-known` agent discovery files

Evidence: `/.well-known/ai-catalog.json` → 404, `/.well-known/security.txt` → 404, `/.well-known/mcp.json` → 404, `/ai-catalog.json` → 404.

`security.txt` is a baseline expectation for any site that accepts money. `ai-catalog.json` is the one that matters for agents: a machine-readable index of tool, plan, price, currency, duration and URL, generated from `data/catalog.json` at build.

Recommendation: add `security.txt` now (5 min). Generate `ai-catalog.json` at build (a day at most) — it is the most agent-useful artifact this site could ship.

### [Medium] No structured offer data for agents to transact against

Evidence: `SoftwareApplication` on 119 pages with no `offers` / `price` / `priceCurrency`. The price exists only as text and inside `ItemList` item names.

Consequence: an agent can read the price from HTML but cannot reliably bind it to the product as structured data. For any future commerce or booking flow — and for current shopping surfaces — that is the blocking gap.

Recommendation: `Offer` with `price`, `priceCurrency: "PKR"`, `availability`, `priceValidUntil`, `url`.

### [Low] No WebMCP / agent action surface

Evidence: no WebMCP declarations, no `/.well-known/mcp.json`, no form or endpoint an agent can drive. Ordering happens over WhatsApp with a human on the other end.

That is a legitimate business model, not a defect. But it means the site is **read-only for agents** — good for discovery and citation, closed for automated purchase.

Recommendation: nothing to fix today. If agent-driven ordering ever matters, the natural path is a documented order endpoint plus `ai-catalog.json`, not WebMCP bolted onto a static export.

### [Low] No Markdown negotiation

Evidence: `Accept: text/markdown` returns `text/html` with `Vary: Accept-Encoding` only.

Recommendation: skip on GitHub Pages. `llms.txt` already covers the "give the agent a clean summary" use case.

### [Low] Accessibility tree not audited

The site renders a clean semantic structure (one H1 per page, 188/188, no heading skips, 0 missing alt), which suggests the accessibility tree is usable for agents that read it. But this was inferred from markup, not measured.

Recommendation: run `agent_ux_check.py` when the tooling is available; it will surface interactive elements that lack accessible names.

---

## Agent readiness checklist

| Capability | State |
|---|---|
| Content readable without JS | Yes |
| Explicit AI agent allow policy | Yes |
| `llms.txt` present and substantive | Yes (11 KB) |
| `llms-full.txt` present | Yes (23 KB) |
| Sitemap declared in robots.txt | Yes |
| `security.txt` | No (404) |
| `ai-catalog.json` | No (404) |
| Machine-readable prices (`Offer`) | No |
| Markdown negotiation | No |
| WebMCP / agent actions | No (WhatsApp, human-mediated) |
| Semantic HTML / heading structure | Yes (188/188 one H1) |

---

## Not measured

| Item | Reason |
|---|---|
| Lighthouse Agentic Browsing fraction (X/N) | `lighthouse_agentic.py` requires a Lighthouse run; PSI was rate-limited and no local Chrome Lighthouse pass was completed |
| Accessibility tree exposure | `agent_ux_check.py` not run in this pass |
| `ucp_check.py` / `portability_check.py` results | Not run; no UCP or portability target configured |
| Whether any agent actually consumed `llms.txt` | Not observable from outside |
