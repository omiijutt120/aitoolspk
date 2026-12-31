import type { Metadata, Viewport } from 'next';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { JsonLd, origin } from '@/lib/seo';
import './globals.css';
import './storefront.css';
import './blog.css';
import './luxury.css';
import './free-tools.css';
import { EventBridge } from '@/components/event-bridge';
import { CanonicalGuard } from '@/components/canonical-guard';
import { MotionLayer } from '@/components/motion-layer';
import Script from 'next/script';
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: {
    default: 'Ai Tools PK — Digital tools, clearer choices.',
    template: '%s | Ai Tools PK',
  },
  description:
    'Compare AI tools and digital subscriptions in Pakistan. Explore exact plans, PKR prices and warranty details, with Instant Delivery on in-stock plans after payment confirmation on WhatsApp.',
  applicationName: 'Ai Tools PK',
  referrer: 'strict-origin-when-cross-origin',
  icons: {
    icon: [
      { url: '/favicon.ico?v=2' },
      { url: '/brand/favicon-32.png?v=2', sizes: '32x32', type: 'image/png' },
      { url: '/brand/favicon-16.png?v=2', sizes: '16x16', type: 'image/png' },
    ],
    apple: '/brand/apple-touch-icon.png?v=2',
  },
  manifest: '/site.webmanifest',
};
export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
};

/**
 * Profiles that unambiguously identify this business elsewhere on the web.
 *
 * The GitHub repository and its owner account are public and resolve, so they
 * are declared unconditionally. Add real, verified social profiles with
 * NEXT_PUBLIC_SOCIAL_PROFILES as a comma-separated list, e.g.
 * "https://www.facebook.com/x,https://www.instagram.com/x". Nothing else is
 * emitted — a placeholder URL would be a false identity claim.
 */
const sameAs = [
  'https://github.com/omiijutt120/aitoolspk',
  'https://github.com/omiijutt120',
  ...(process.env.NEXT_PUBLIC_SOCIAL_PROFILES || '')
    .split(',')
    .map((url) => url.trim())
    .filter((url) => /^https:\/\//.test(url)),
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-PK" data-scroll-behavior="smooth">
      <head>
        {process.env.NODE_ENV === 'production' && (
          <meta
            httpEquiv="Content-Security-Policy"
            content="default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://www.google-analytics.com; font-src 'self'; connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com; object-src 'none'; base-uri 'self'; form-action 'self'"
          />
        )}
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <MotionLayer />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <EventBridge />
        {/* GA4 (owner property G-48EKXHMTTM, created 2026-12-30). lazyOnload
            keeps it off the critical path so page performance is unaffected. */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-48EKXHMTTM"
          strategy="lazyOnload"
        />
        <Script id="ga4-init" strategy="lazyOnload">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-48EKXHMTTM');`}
        </Script>
        <CanonicalGuard />
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'Organization',
            '@id': `${origin}/#organization`,
            name: 'Ai Tools PK',
            alternateName: 'AiToolsPk',
            url: origin,
            logo: `${origin}/brand/logo.png`,
            description:
              'Independent AI tools and digital subscription catalog for Pakistan, with listed PKR prices and WhatsApp enquiries.',
            areaServed: { '@type': 'Country', name: 'Pakistan' },
            foundingDate: '2026-10-19',
            founder: { '@id': `${origin}/#author-muhammad-umar` },
            knowsAbout: [
              'AI tools',
              'Digital subscription comparisons',
              'PKR plan pricing',
            ],
            ...(sameAs.length > 0 ? { sameAs } : {}),
            contactPoint: {
              '@type': 'ContactPoint',
              telephone: '+923714549245',
              contactType: 'customer support',
              areaServed: 'PK',
            },
          }}
        />
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            '@id': `${origin}/#website`,
            publisher: { '@id': `${origin}/#organization` },
            name: 'Ai Tools PK',
            alternateName: ['AiToolsPk', 'aitoolspk.tech'],
            url: origin,
            potentialAction: {
              '@type': 'SearchAction',
              target: {
                '@type': 'EntryPoint',
                urlTemplate: `${origin}/tools/?q={search_term_string}`,
              },
              'query-input': 'required name=search_term_string',
            },
          }}
        />
      </body>
    </html>
  );
}
