import Link from 'next/link';
import { Document } from '@/components/document';
import { Steps } from '@/components/steps';
import { JsonLd, metadata as makeMetadata, origin } from '@/lib/seo';
export const metadata = makeMetadata(
  'How to order digital tools',
  'Order AI subscriptions in Pakistan on WhatsApp: Instant Delivery on in-stock plans after payment confirmation, warranty and refund within each product warranty period.',
  '/how-to-order/'
);
export default function HowToOrder() {
  return (
    <>
    <Document
      path="/how-to-order/"
      eyebrow="A SIMPLE WAY TO ORDER"
      title="Clarity before commitment."
      lead="Pick an exact plan, pay on WhatsApp, and get Instant Delivery on in-stock plans."
    >
      <h2>How do you order an AI subscription in Pakistan?</h2>
      <p>
        Pick one exact listing, check its product ID, duration, access method and
        warranty, then tap Buy Now. WhatsApp opens with those details already
        written out. The seller confirms the exact plan and current PKR amount,
        you pay via Easypaisa or JazzCash (Binance internationally), and an
        in-stock plan is delivered instantly once payment is confirmed. This
        site itself takes no payment.
      </p>
      <h2>How ordering works</h2>
      <Steps />
      <h2 id="before-you-order">Your before-you-order checklist</h2>
      <ul>
        <li>
          Check the product ID, exact edition, duration and any credits or usage
          limits.
        </li>
        <li>
          Confirm whether access is private, shared, a workspace invitation or a
          license. Confirm eligibility in your country.
        </li>
        <li>
          Check the product&apos;s given warranty period — warranty and refund
          both apply within it. “No warranty” variants carry neither.
        </li>
        <li>
          Confirm the final PKR price and current stock. In-stock plans get
          Instant Delivery after payment confirmation; unconfirmed stock is
          confirmed first, then delivered instantly.
        </li>
        <li>
          Read the refund policy so you know how a claim works before paying.
        </li>
      </ul>
      <h2 id="step-1">1. Find the right plan</h2>
      <p>
        Use search and filters to compare duration, access type and warranty.
        Different plans have separate product IDs. A low price does not mean the
        access method or resale eligibility has been approved.
      </p>
      <h2 id="step-2">2. Open WhatsApp</h2>
      <p>
        Buy Now opens +92 371 4549245 in a new tab with the selected product,
        plan, warranty, price and public ID. Review the message before sending
        it. WhatsApp may ask you to open its app or sign in to WhatsApp Web.
        Unverified or stale offers ask for availability and eligibility
        confirmation first. Out-of-stock offers show Restock and open a restock
        enquiry.
      </p>
      <h2 id="step-3">3. Confirm, then decide</h2>
      <p>
        Confirm the exact plan and final price with the seller, pay via
        Easypaisa or JazzCash (Binance for international clients) and share the
        transaction proof. As soon as payment is confirmed, an in-stock plan
        is delivered instantly in the same WhatsApp conversation. This website
        does not take payments itself.
      </p>
      <h2>When an offer is unavailable</h2>
      <p>
        Out-of-stock offers cannot be purchased and carry no instant-delivery
        claim — use the Restock enquiry and we will tell you when the plan is
        back. If stock is unconfirmed, we confirm it first and then deliver
        instantly after payment confirmation.
      </p>
      <h2>Keep your account safe</h2>
      <p>
        Never share passwords, recovery keys, browser cookies, security codes or
        two-factor authentication secrets. Use a verified invitation, authorized
        license or another safe delivery method. If an offer requires
        credentials or unapproved access, do not proceed.
      </p>
      <h2>Need a hand?</h2>
      <p>
        <Link href="/contact/">Contact AiToolsPk</Link> with the product ID. You
        can also read the{' '}
        <Link href="/guides/buy-ai-subscription-pakistan-payment-checklist/">
          payment checklist
        </Link>
        , the <Link href="/faq/">FAQs</Link> and{' '}
        <Link href="/refund-policy/">refund policy</Link>.
      </p>
    </Document>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          '@id': `${origin}/how-to-order/#howto`,
          name: 'How to order an AI subscription in Pakistan',
          description:
            'Choose one exact listing, open the prefilled WhatsApp enquiry, pay via Easypaisa or JazzCash, and get Instant Delivery on in-stock plans after payment confirmation.',
          inLanguage: 'en-PK',
          mainEntityOfPage: `${origin}/how-to-order/`,
          step: [
            {
              '@type': 'HowToStep',
              position: 1,
              name: 'Find the right plan',
              text: 'Compare duration, access type and warranty on one exact listing and note its product ID. A low price does not mean the access method has been approved.',
              url: `${origin}/how-to-order/#step-1`,
            },
            {
              '@type': 'HowToStep',
              position: 2,
              name: 'Open WhatsApp',
              text: 'Tap Buy Now to open WhatsApp with the selected product, plan, warranty, price and public ID already written into the message. Review it before sending.',
              url: `${origin}/how-to-order/#step-2`,
            },
            {
              '@type': 'HowToStep',
              position: 3,
              name: 'Confirm, then decide',
              text: 'Confirm the exact plan and PKR amount on WhatsApp, pay via Easypaisa or JazzCash (Binance internationally), and share the proof — in-stock plans are delivered instantly once payment is confirmed.',
              url: `${origin}/how-to-order/#step-3`,
            },
          ],
        }}
      />
    </>
  );
}
