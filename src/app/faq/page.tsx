import Link from 'next/link';
import { Document } from '@/components/document';
import { FaqList, faqs } from '@/components/faq';
import { JsonLd, metadata as makeMetadata } from '@/lib/seo';
export const metadata = makeMetadata(
  'AI subscription FAQ: PKR prices, access, warranty',
  'Answers about PKR pricing, WhatsApp orders, product approval, warranty terms, account safety and refunds at AiToolsPk.',
  '/faq/'
);
export default function Faq() {
  return (
    <Document
      path="/faq/"
      eyebrow="GOOD QUESTIONS. CLEAR ANSWERS."
      title="The details, explained."
      lead="Read these answers before placing an order. Exact product terms always matter."
    >
      <FaqList />
      <p>
        Before paying, work through the{' '}
        <Link href="/guides/buy-ai-subscription-pakistan-payment-checklist/">
          AI subscription payment checklist for Pakistan
        </Link>{' '}
        — what to confirm about the PKR quote, Easypaisa/JazzCash payment,
        order record and delivery.
      </p>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map(([q, a]) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a },
          })),
        }}
      />
    </Document>
  );
}
