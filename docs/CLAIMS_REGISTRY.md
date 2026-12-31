# Claims registry — owner review list (SEO repair X2, 2026-12-31)

Flagging is code/data only (`src/lib/claims-registry.mjs`): no price,
plan, warranty or copy changes from a flag. Each claim type needs the
proof below from the owner/supplier before the claim is treated as
verified; until then the safe state already on the site applies
(confirm on WhatsApp before payment; no InStock/Available unless the
offer is approved, in stock, purchasable and inside the 7-day quote
window).

Counts are name-asserted claims in `data/catalog.json` on 2026-12-31
(1,138 offers, quote date 2026-12-29):

| Claim type | Offers flagged | Proof needed (owner ask) |
| --- | ---: | --- |
| Shared / slot access | 76 | Authorised access model per offer: who controls the account, whether the vendor permits seat sharing |
| Education / student | 26 | Eligibility route: who qualifies, how enrolment is verified |
| Lifetime / permanent | 17 | What "lifetime" binds to and the remedy if access ends |
| Free / trial / gift | 15 | What is actually supplied for the listed price and what it converts to |
| Warranty label | 952 | Warranty period per offer (now stated exactly where the name states it) and remedy within it |
| Non-AI parent | 1 | Highlands Coffee discount code: confirm category; excluded from AI summaries/price index/llms, page kept |

## Blocked owner-proof items (not invented)

- Fresh stock confirmation per offer beyond the 2026-12-29 supplier
  snapshot: offers leave InStock/Available automatically when the
  quote leaves the 7-day window (2027-01-05); a fresh supplier sync or
  owner confirmation is needed to extend them.
- Warranty remedy specifics beyond the owner terms already published
  (warranty and refund within each product's given warranty period).
- Shared-login entitlement and education eligibility proof above.
- Cross-site (aitoolspk.tech vs digitaltoolspak.com) price conflicts:
  no price/terms change without owner confirmation per family.
