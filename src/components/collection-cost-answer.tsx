import type { BandSummary, PlanCollection } from '@/lib/collections';
import { bandSpread } from '@/lib/duration-band';
import Link from 'next/link';
import { money } from '@/lib/commerce.mjs';

/**
 * The question a searcher arrives with is "how much does it cost in Pakistan?",
 * and the honest per-duration answer is small enough to fit in a table. The
 * single "range" this replaces compared a three-year gift slot with a
 * fifty-seat admin licence, which is not a price anyone is paying for one
 * subscription.
 *
 * Both figures are shown because they answer different questions: the cheapest
 * listing is what the collection starts at, the middle one is what a buyer is
 * most likely to pay, and the gap between them is usually a shared slot.
 */
export function CollectionCostAnswer({
  collection: c,
  latestQuote,
}: {
  collection: PlanCollection;
  latestQuote: string;
}) {
  const rows: { label: string; band: BandSummary }[] = [];
  if (c.bands.month) rows.push({ label: '1 month', band: c.bands.month });
  if (c.bands.year) rows.push({ label: '1 year', band: c.bands.year });
  if (rows.length === 0) return null;
  // The middle figure remains a median even when a band mixes shared slots
  // with credit packs or team seats; explain that spread below the table.
  const mixed = rows.some((row) => bandSpread(row.band) === 'wide');
  /*
   * Name the floor product per row when the two floors are unlike products
   * or the yearly floor undercuts the monthly one (ElevenLabs, Adobe,
   * Google, Gamma, Duolingo): bare figures there read as one plan whose
   * year costs less than its month (master mission 2026-12-23).
   */
  const inverted = Boolean(
    c.bands.month &&
      c.bands.year &&
      c.bands.year.minPrice < c.bands.month.minPrice
  );
  const nameFloors = rows.length > 1 && (!c.bandsComparable || inverted);
  return (
    <div className="collection-cost-answer">
      <h2>Recorded {c.brand} seller quotes in Pakistan</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Listed duration</th>
            <th scope="col">Lowest quote</th>
            {nameFloors && <th scope="col">Cheapest listing</th>}
            <th scope="col">Median quote</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">
                {row.label}
                <span className="collection-cost-count">
                  {row.band.count}{' '}
                  {row.band.count === 1 ? 'listing' : 'listings'}
                </span>
              </th>
              <td>{money(row.band.minPrice)}</td>
              {nameFloors && (
                <td>
                  {row.band.floor ? (
                    <Link
                      href={`/tool/${row.band.floor.slug}/`}
                      prefetch={false}
                      rel={
                        row.band.floor.approval === 'approved'
                          ? undefined
                          : 'nofollow'
                      }
                    >
                      {row.band.floor.name}
                    </Link>
                  ) : (
                    '—'
                  )}
                </td>
              )}
              <td>{money(row.band.medianPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Quotes recorded no later than{' '}
        <time dateTime={latestQuote}>{latestQuote}</time>; these are not current
        stock or the vendor&rsquo;s own price. The cheapest listing in a
        duration is usually a shared slot or an education plan, so compare the
        access and warranty columns on the plans below.
        {mixed
          ? ' Where the middle figure sits far above the cheapest, the listings in that duration are different products (credit packs or team seats) rather than one plan at different prices.'
          : ''}
        {nameFloors
          ? ' The monthly and yearly floors come from different products, so they are not one plan at two terms — each row names its cheapest listing.'
          : ''}
      </p>
    </div>
  );
}
