import { Document } from '@/components/document';
import { metadata as makeMetadata } from '@/lib/seo';
export const metadata = makeMetadata(
  'Refund & resolution policy',
  'Ai Tools PK refund policy: warranty and refund within each product given warranty period, undelivered-order refunds and how to claim on WhatsApp.',
  '/refund-policy/'
);
export default function Refund() {
  return (
    <Document
      path="/refund-policy/"
      policy
      eyebrow="CLEAR TERMS BEFORE PAYMENT"
      title="Refund & resolution policy"
      lead="Warranty and refund both apply within each product’s given warranty period. Here is exactly how claims work."
    >
      <h2>Orders that cannot be delivered</h2>
      <p>
        If the seller accepts an order but cannot deliver the agreed product,
        you may cancel that undelivered order and receive a full refund of the
        amount paid for it. You do not have to accept a substitute. If part of
        an order was separately priced and delivered, the refund applies to the
        undelivered part.
      </p>
      <h2>Before activation or delivery</h2>
      <p>
        Ask to cancel in the original WhatsApp conversation as soon as possible.
        If fulfilment has not started and no non-reversible digital entitlement
        has been issued, the seller will cancel and refund the order. The seller
        must explain before payment if a particular delivery step makes a
        cancellation non-reversible.
      </p>
      <h2>Activated subscriptions, invitations and license keys</h2>
      <p>
        Within your product&apos;s given warranty period, both warranty and
        refund cover you: if the delivered access stops working or was not as
        agreed, we restore or replace it, and if we cannot, you receive a
        refund. A change-of-mind refund after a correct license has been
        issued, an invitation redeemed or a subscription activated is not
        part of that cover, so confirm compatibility, regional requirements,
        plan duration and access type before payment. Variants marked “no
        warranty” carry neither warranty nor refund cover.
      </p>
      <h2>Incorrect or non-working delivery</h2>
      <p>
        Contact us in the original conversation with the product ID, the agreed
        terms, when the issue started and a screenshot with sensitive
        information removed. Do not send passwords, recovery information or
        security codes. We will compare the issue with the accepted order and
        attempt a safe correction. If the agreed product cannot be supplied
        within its warranty period, you receive a refund for the undelivered
        or defective portion.
      </p>
      <h2>Warranty claims</h2>
      <p>
        Warranty and refund both apply within the given warranty period of
        your exact product — that period is shown on the listing, so there is
        no single universal period across the catalogue. “Full warranty”
        means cover for the purchased duration. If your listing says warranty
        is to confirm on WhatsApp, we confirm the period in writing before
        you pay and cover then runs for that period. “No warranty” variants
        carry neither warranty nor refund. Keep your product ID and order
        record until the period ends.
      </p>
      <h2>Requesting a refund</h2>
      <p>
        Message +92 371 4549245 in the original WhatsApp thread. Include the
        public product ID, order reference, payment date, amount and the reason
        for your request. Redact account numbers and other sensitive details
        from payment evidence. We do not ask for passwords, full card numbers or
        security codes.
      </p>
      <h2>Refund method and timing</h2>
      <p>
        Approved refunds use the original payment route where possible, or
        another method you agree to. The seller will confirm the amount and
        expected processing time in writing. Banking or payment-provider
        processing can vary; this website does not promise an unverified
        turnaround time. Do not make another payment to “unlock” a refund.
      </p>
      <h2>Disagreements and statutory rights</h2>
      <p>
        Contact AiToolsPk first so the agreed order terms can be reviewed. This
        policy does not limit rights or remedies that cannot legally be
        excluded.
      </p>
    </Document>
  );
}
