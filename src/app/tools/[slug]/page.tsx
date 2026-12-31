import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { freeTools, freeToolBySlug } from '@/lib/free-tools';
import { FreeToolWidget } from '@/components/free-tool';
import { JsonLd, metadata as makeMetadata, origin } from '@/lib/seo';

export const dynamicParams = false;
export function generateStaticParams() {
  return freeTools.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const tool = freeToolBySlug((await params).slug);
  if (!tool) return {};
  return makeMetadata(tool.title, tool.description, `/tools/${tool.slug}/`);
}

export default async function FreeToolPage({ params }: Props) {
  const tool = freeToolBySlug((await params).slug);
  if (!tool) notFound();
  const url = `${origin}/tools/${tool.slug}/`;
  // Circular same-category neighbours (2026-12-31): taking the first four
  // of each category left the downloaders and colour palette at one
  // inlink each, because they sit last in their category lists. Rotating
  // from each tool's own position gives every free tool related inlinks.
  const peers = freeTools.filter((item) => item.category === tool.category);
  const at = peers.findIndex((item) => item.slug === tool.slug);
  const related = Array.from(
    { length: Math.min(4, peers.length - 1) },
    (_, i) => peers[(at + i + 1) % peers.length]
  );
  return (
    <div className="container free-tool-page">
      <nav className="blog-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/tools/">Tools</Link>
        <span aria-hidden="true">/</span>
        <span>{tool.name}</span>
      </nav>
      <header className="free-tool-hero">
        <p className="eyebrow">
          <span className="eyebrow-line" /> FREE {tool.category.toUpperCase()}{' '}
          TOOL · NO SIGN-UP
        </p>
        <h1>{tool.name}</h1>
        <p className="free-tool-lead">{tool.intro}</p>
      </header>

      {!tool.explainer && (
        <section className="free-tool-panel" aria-label={`${tool.name} tool`}>
          <FreeToolWidget slug={tool.slug} />
        </section>
      )}

      <section className="free-tool-section">
        <h2>
          {tool.explainer
            ? 'Official ways to do it'
            : `How to use the ${tool.name.toLowerCase()}`}
        </h2>
        <ol>
          {tool.howTo.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {!tool.explainer && (
          <p>
            Private by design: this tool runs entirely in your browser. Files
            and text you use here are never uploaded to Ai Tools PK.
          </p>
        )}
      </section>

      <section className="free-tool-section">
        <h2>Common questions</h2>
        {tool.faqs.map((faq) => (
          <div className="blog-question" key={faq.question}>
            <h3>{faq.question}</h3>
            <p>{faq.answer}</p>
          </div>
        ))}
      </section>

      {tool.collection && (
        <section className="free-tool-section">
          <h2>Need the premium version?</h2>
          <p>
            Compare listed plans, PKR prices and warranty terms before you order
            — pay via Easypaisa or JazzCash, confirm on WhatsApp first.
          </p>
          <Link
            className="button"
            href={`/plans/${tool.collection.slug}/`}
            prefetch={false}
          >
            {tool.collection.label}{' '}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </section>
      )}

      {(tool.slug === 'seo-analyzer' || tool.slug === 'youtube-downloader') && (
        <section className="free-tool-section">
          <h2>Growing a YouTube channel?</h2>
          <p>
            Compare{' '}
            <Link href="/category/youtube-seo/" prefetch={false}>
              YouTube SEO &amp; creator tools in Pakistan
            </Link>{' '}
            and{' '}
            <Link href="/plans/capcut/" prefetch={false}>
              CapCut Pro plans in Pakistan
            </Link>{' '}
            for editing — confirm the exact plan on WhatsApp before paying via
            Easypaisa or JazzCash.
          </p>
        </section>
      )}

      <section className="free-tool-section" style={{ maxWidth: 'none' }}>
        <h2>More free tools</h2>
        <div className="free-tool-grid">
          {related.map((item) => (
            <Link
              key={item.slug}
              className="free-tool-card"
              href={`/tools/${item.slug}/`}
            >
              <small>{item.category}</small>
              <b>{item.name}</b>
              <span>{item.description}</span>
            </Link>
          ))}
        </div>
        <p>
          <Link className="text-link" href="/tools/">
            Browse all tools and subscriptions{' '}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </p>
      </section>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': tool.explainer ? 'WebPage' : 'SoftwareApplication',
          '@id': `${url}#tool`,
          url,
          name: tool.name,
          description: tool.description,
          ...(tool.explainer
            ? { dateModified: tool.restored }
            : {
                applicationCategory: 'UtilitiesApplication',
                operatingSystem: 'Any (web browser)',
              }),
          publisher: {
            '@type': 'Organization',
            '@id': `${origin}/#organization`,
            name: 'Ai Tools PK',
            url: origin,
          },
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
              name: 'Tools',
              item: `${origin}/tools/`,
            },
            { '@type': 'ListItem', position: 3, name: tool.name, item: url },
          ],
        }}
      />
    </div>
  );
}
