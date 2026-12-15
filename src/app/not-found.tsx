import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found',
  description:
    'This AiToolsPk page does not exist or the offer has moved. Browse the current catalog, check the PKR price index, or ask on WhatsApp.',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="not-found container">
      <p className="eyebrow justify-center">404 · A DIFFERENT DIRECTION</p>
      <h1>This page isn’t here.</h1>
      <p>
        The offer may have moved or been withdrawn. Explore the current
        catalog, compare PKR prices, or ask us directly.
      </p>
      <div className="not-found-links">
        <Link href="/tools/" className="button">
          Explore tools →
        </Link>
        <Link href="/price-index/" className="button outline">
          PKR price index
        </Link>
        <Link href="/categories/" className="button outline">
          Browse categories
        </Link>
        <a
          className="button outline"
          href="https://wa.me/923714549245?text=Hi%20AiToolsPk%2C%20I%20followed%20a%20link%20that%20did%20not%20work.%20Can%20you%20help%3F"
          target="_blank"
          rel="noopener noreferrer"
        >
          Ask on WhatsApp
        </a>
      </div>
    </div>
  );
}
