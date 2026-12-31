import Link from 'next/link';
import { notFound } from 'next/navigation';
import { guides } from '@/lib/guides';
import { metadata, JsonLd, origin } from '@/lib/seo';
import { authorSchema } from '@/lib/author';
import { published, latest, modified } from '@/lib/content-freshness';
import { isIndexableCollection } from '@/lib/indexable-allowlist.mjs';
const SOURCE_PATHS = ['data/seo/additional-guides.json', 'src/lib/guides.ts'];

/*
 * Guide -> money-page internal links (2026-12-30 audit): every guide links
 * to at least three indexable plan collections it actually discusses, so
 * informational pages pass readers (and crawl paths) to the transactional
 * pages instead of dead-ending at Sources. Only curated indexable
 * collections are listed here.
 */
const GUIDE_PLAN_LINKS: Record<string, { label: string; href: string }[]> = {
  'choosing-ai-subscriptions-pakistan': [
    { label: 'ChatGPT plans and PKR prices', href: '/plans/chatgpt/' },
    { label: 'Canva plans and PKR prices', href: '/plans/canva/' },
    { label: 'CapCut plans and PKR prices', href: '/plans/capcut/' },
    { label: 'Cursor plans and PKR prices', href: '/plans/cursor/' },
  ],
  'understanding-credits-and-plan-duration': [
    { label: 'API credit plans', href: '/plans/api/' },
    { label: 'ElevenLabs plans and credits', href: '/plans/elevenlabs/' },
    { label: 'Kling credit plans', href: '/plans/kling/' },
    { label: 'Higgsfield plans and credits', href: '/plans/higgsfield/' },
  ],
  'buy-ai-subscription-pakistan-payment-checklist': [
    { label: 'ChatGPT plans and PKR prices', href: '/plans/chatgpt/' },
    { label: 'Netflix plans in Pakistan', href: '/plans/netflix/' },
    { label: 'Spotify plans in Pakistan', href: '/plans/spotify/' },
    { label: 'YouTube Premium plans', href: '/plans/youtube/' },
  ],
  'chatgpt-claude-gemini-plan-comparison-pakistan': [
    { label: 'ChatGPT plans and PKR prices', href: '/plans/chatgpt/' },
    { label: 'Claude plans and PKR prices', href: '/plans/claude/' },
    { label: 'Gemini plans and PKR prices', href: '/plans/gemini/' },
  ],
  'canva-pro-pakistan-buying-checklist': [
    { label: 'Canva plans and PKR prices', href: '/plans/canva/' },
    { label: 'Adobe plans and PKR prices', href: '/plans/adobe/' },
    { label: 'Figma plans and PKR prices', href: '/plans/figma/' },
  ],
  'seller-warranty-vs-vendor-warranty': [
    { label: 'ChatGPT plans and warranty labels', href: '/plans/chatgpt/' },
    { label: 'Netflix plans and warranty labels', href: '/plans/netflix/' },
    { label: 'NordVPN plans and warranty labels', href: '/plans/nordvpn/' },
  ],
  'private-shared-workspace-access': [
    { label: 'Notion plans and workspace access', href: '/plans/notion/' },
    { label: 'Canva plans and team access', href: '/plans/canva/' },
    { label: 'Grammarly plans and PKR prices', href: '/plans/grammarly/' },
  ],
  'subscriptions-vs-api-credits': [
    { label: 'API credit plans', href: '/plans/api/' },
    { label: 'ChatGPT subscription plans', href: '/plans/chatgpt/' },
    { label: 'Cursor plans and API credits', href: '/plans/cursor/' },
  ],
  'creative-tool-licenses-client-work': [
    { label: 'Adobe plans and PKR prices', href: '/plans/adobe/' },
    { label: 'Canva plans and PKR prices', href: '/plans/canva/' },
    { label: 'Freepik plans and PKR prices', href: '/plans/freepik/' },
    { label: 'Figma plans and PKR prices', href: '/plans/figma/' },
  ],
  'compare-video-audio-ai-credits': [
    { label: 'Kling credit plans', href: '/plans/kling/' },
    { label: 'Higgsfield plans and credits', href: '/plans/higgsfield/' },
    { label: 'Runway plans and credits', href: '/plans/runway/' },
    { label: 'ElevenLabs plans and credits', href: '/plans/elevenlabs/' },
  ],
};

export const dynamicParams = false;
export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const g = guides.find((item) => item.slug === slug);
  if (!g) return {};
  const meta = metadata(
    g.seoTitle ?? g.title,
    g.description,
    `/guides/${slug}/`,
    `/og/guides/${slug}.png`
  );
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      type: 'article',
      modifiedTime: latest(g.checked, modified(...SOURCE_PATHS)),
    },
  };
}
export default async function Guide({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const g = guides.find((item) => item.slug === slug);
  if (!g) notFound();
  // The hand-recorded `checked` date says when the sources were last read; the
  // commit history says when the text last changed. `dateModified` is the newer
  // of the two so it cannot understate the edit, and `datePublished` is derived
  // from the first commit rather than invented.
  const lastReviewed = latest(g.checked, modified(...SOURCE_PATHS));
  return (
    <>
      <article className="container document buying-guide">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/guides/">Buying guides</Link>
          <span>/</span>
          <span>{g.title}</span>
        </nav>
        <p className="eyebrow">PRACTICAL BUYING GUIDANCE</p>
        <h1>{g.title}</h1>
        <p className="policy-date">
          Prepared for AiToolsPk · Sources checked{' '}
          <time dateTime={g.checked}>{g.checked}</time>
        </p>
        <p className="lead">{g.description}</p>
        {g.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.paragraphs?.map((text) => (
              <p key={text}>{text}</p>
            ))}
            {section.bullets && (
              <ul>
                {section.bullets.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            )}
            {section.links && (
              <div className="guide-links">
                {section.links
                  .filter((link) => {
                    const match = link.href.match(/^\/plans\/([^/]+)\//);
                    return !match || isIndexableCollection(match[1]);
                  })
                  .map((link) => (
                    <Link key={link.href} href={link.href} prefetch={false}>
                      {link.label} →
                    </Link>
                  ))}
              </div>
            )}
          </section>
        ))}
        {GUIDE_PLAN_LINKS[slug] && (
          <section>
            <h2>Compare the plans this guide discusses</h2>
            <p>
              Dated PKR seller quotes, durations, access types and warranty
              labels for each collection — confirm the exact plan on WhatsApp
              before paying via Easypaisa, JazzCash or Binance.
            </p>
            <div className="guide-links">
              {GUIDE_PLAN_LINKS[slug].map((link) => (
                <Link key={link.href} href={link.href} prefetch={false}>
                  {link.label} →
                </Link>
              ))}
            </div>
          </section>
        )}
        <h2>Sources and editorial scope</h2>
        <p>
          Prepared for AiToolsPk from the linked official documentation and our
          published store terms. This is practical selection guidance, not a
          claim of independent performance testing, vendor affiliation or
          verified entitlement for every catalog offer. Reconfirm current plan
          terms before payment.
        </p>
        <ul>
          {g.sources.map((source) => (
            <li key={source.href}>
              {source.href.startsWith('/') ? (
                <Link href={source.href} prefetch={false}>
                  {source.label}
                </Link>
              ) : (
                <a href={source.href} rel="noopener noreferrer" target="_blank">
                  {source.label}
                </a>
              )}
            </li>
          ))}
        </ul>
        <p>
          <Link href="/guides/">All buying guides</Link> ·{' '}
          <Link href="/tools/">Compare tool collections</Link> ·{' '}
          <Link href="/contact/">Contact AiToolsPk</Link>
        </p>
      </article>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          '@id': `${origin}/guides/${slug}/#article`,
          headline: g.title,
          description: g.description,
          image: [`${origin}/og/guides/${slug}.png`],
          datePublished: published(...SOURCE_PATHS),
          dateModified: lastReviewed,
          inLanguage: 'en-PK',
          mainEntityOfPage: `${origin}/guides/${slug}/`,
          author: authorSchema(origin),
          publisher: { '@id': `${origin}/#organization` },
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${origin}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Buying guides',
              item: `${origin}/guides/`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: g.title,
              item: `${origin}/guides/${slug}/`,
            },
          ],
        }}
      />
    </>
  );
}
