export const faqs = [
  [
    'How do I place an order?',
    'Choose an exact plan and read its duration, access and warranty terms. Buy Now opens WhatsApp with the selected product, plan, warranty, PKR price and ID. Once your payment is confirmed on WhatsApp, an in-stock plan is delivered instantly in the same conversation.',
  ],
  [
    'How do I pay?',
    'After the seller confirms your exact plan and final PKR price on WhatsApp, you pay via Easypaisa or JazzCash in Pakistan, or Binance if you are outside Pakistan. Share the payment proof in the chat — in-stock plans get Instant Delivery as soon as payment is confirmed. No card details are collected on this website. Never share passwords, OTPs or recovery codes.',
  ],
  [
    'What happens when a plan is unverified or out of stock?',
    'If stock is unconfirmed, we confirm stock on WhatsApp first, then deliver instantly once payment is confirmed. Out-of-stock plans show Restock and cannot be ordered until they return — they carry no instant-delivery claim.',
  ],
  [
    'Are these official vendor subscriptions?',
    'AiToolsPk is an independent catalog and reseller contact, with no vendor partnership claimed. Eligibility and access methods vary by offer. A product logo identifies its brand; it does not imply authorization or endorsement.',
  ],
  [
    'What does the warranty cover?',
    'Each product has its own given warranty period, shown on its listing — “full warranty” covers the purchased duration. Within that period, both warranty support and a refund apply if the agreed access stops working and cannot be restored. Variants marked “no warranty” carry neither. If a listing says warranty is to confirm on WhatsApp, the period is confirmed in writing before you pay.',
  ],
  [
    'Will you ask for my account password?',
    'No. Do not send passwords, recovery keys, browser cookies or two-factor authentication codes. If a plan cannot be delivered through an approved invite, license or other safe method, it must not be fulfilled.',
  ],
  [
    'Can I get a refund?',
    'Yes — refund cover runs for your product’s given warranty period, alongside the warranty: if access stops working within that period and we cannot restore or replace it, you receive a refund. An order we cannot deliver at all is refunded in full. “No warranty” variants carry no refund cover. Read the refund policy for how to claim.',
  ],
];
export function FaqList({
  limit = faqs.length,
  headingLevel = 2,
}: {
  limit?: number;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <div className="faq-list">
      {faqs.slice(0, limit).map(([q, a]) => (
        <details key={q}>
          <summary>
            <Heading className="faq-question">{q}</Heading>
            <span aria-hidden="true">+</span>
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
