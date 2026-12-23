# Weekly price & stock freshness workflow

Prices are never date-bumped without owner confirmation. Product/Offer
schema is emitted only while a quote is at most 7 days old, so this runs
weekly.

1. Export the sheet: `npm run catalog:quote-request`
   (writes `reports/quotes/quote-request.csv` + summary; `-- --collection netflix`
   for one collection).
2. Owner confirms/edits price, stock, duration, access and warranty in the
   blank columns and returns the CSV.
3. Apply in one command: `npm run catalog:quote-apply -- <returned.csv>`
   (check its `--help`/header for exact flags before first use).
4. Re-run `npm test && npm run build`, compare the indexable count and
   Offer-schema count before/after, then ship via PR. Content edits change
   `contentFingerprint`; review affected editorial entries so pages do not
   silently turn noindex.
