'use client';

import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

/**
 * Contact form for a static site with no backend: submitting composes the
 * visitor's details into a prefilled WhatsApp message to the seller number
 * and opens it. Nothing is stored or sent anywhere else, and the form says
 * so — it never pretends a server received the message.
 */
export function ContactForm() {
  const [name, setName] = useState('');
  const [product, setProduct] = useState('');
  const [message, setMessage] = useState('');

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const lines = [
      'Hi AiToolsPk, I have a question.',
      name.trim() ? `Name: ${name.trim()}` : null,
      product.trim() ? `Product of interest: ${product.trim()}` : null,
      message.trim() ? `Message: ${message.trim()}` : null,
    ].filter(Boolean);
    const url = `https://wa.me/923714549245?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <form className="contact-form" onSubmit={submit}>
      <div className="contact-field">
        <label htmlFor="contact-name">Your name</label>
        <input
          id="contact-name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Ahmed"
        />
      </div>
      <div className="contact-field">
        <label htmlFor="contact-product">Product of interest</label>
        <input
          id="contact-product"
          name="product"
          value={product}
          onChange={(event) => setProduct(event.target.value)}
          placeholder="e.g. ChatGPT Plus, 1 month"
        />
      </div>
      <div className="contact-field">
        <label htmlFor="contact-message">Your message</label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask about availability, duration, warranty or payment…"
        />
      </div>
      <button type="submit" className="button">
        Send via WhatsApp <ArrowUpRight size={16} />
      </button>
      <p className="contact-form-note">
        This form opens WhatsApp with your message prefilled to +92 371
        4549245 — you press send there. Nothing is stored on this website. Do
        not include passwords, payment card details or security codes.
      </p>
    </form>
  );
}
