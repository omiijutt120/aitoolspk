import { ArrowUpRight, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { Document } from '@/components/document';
import { ContactForm } from '@/components/contact-form';
import { metadata as makeMetadata } from '@/lib/seo';
export const metadata = makeMetadata(
  'Contact and order support',
  'Contact AiToolsPk on WhatsApp at +92 371 4549245 for plan questions, availability, order support or refunds. Replies come from the same number as your order.',
  '/contact/'
);
export default function Contact() {
  return (
    <Document
      path="/contact/"
      eyebrow="A PERSON ON THE OTHER SIDE"
      title="Let’s find your fit."
      lead="Ask about a plan, check availability or get help with an existing order."
    >
      <div className="contact-card">
        <MessageCircle size={28} />
        <h2 className="!m-0">AiToolsPk · Pakistan</h2>
        <p>
          WhatsApp: +92 371 4549245
          <br />
          Website: AiToolsPk.tech
        </p>
        <a
          className="button"
          href="https://wa.me/923714549245?text=Hi%20AiToolsPk%2C%20I%20have%20a%20question%20about%20a%20digital%20tool."
          target="_blank"
          rel="noopener noreferrer"
        >
          Message us on WhatsApp <ArrowUpRight size={16} />
        </a>
        <p>
          Include the product ID and your question. For order support, include
          the order reference from your conversation. Do not send passwords,
          payment card details, recovery keys or security codes.
        </p>
      </div>
      <h2>Send us a message</h2>
      <p>
        Fill this in and it opens WhatsApp with your message ready to send to
        the same number. Prefer to write it yourself? Use the WhatsApp button
        above instead.
      </p>
      <ContactForm />
      <h2>How payment works</h2>
      <p>
        Orders are confirmed on WhatsApp first — exact plan, duration and
        final PKR price. In Pakistan you then pay via Easypaisa or JazzCash;
        no international card is needed. International clients can pay via
        Binance. Once payment is confirmed, in-stock plans get Instant
        Delivery in the same WhatsApp conversation. Never share passwords,
        OTPs or recovery codes.
      </p>
      <h2>Before you send a message</h2>
      <p>
        AiToolsPk is an independent catalog and seller contact. We do not claim
        official vendor partnerships. Availability, licensing and plan terms
        must be confirmed before an order is accepted. We do not publish
        guaranteed support hours or response times.
      </p>
      <h2>Support & refunds</h2>
      <p>
        Warranty and refund both apply within your product&apos;s given
        warranty period. For a delivery or access issue, reply in your
        original WhatsApp order conversation so the agreed terms can be
        checked. Read the{' '}
        <Link href="/refund-policy/">refund policy</Link> for what to include in
        a request. For privacy requests, use the same WhatsApp number with the
        subject “Privacy request”.
      </p>
    </Document>
  );
}
