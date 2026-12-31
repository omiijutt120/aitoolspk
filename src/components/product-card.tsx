import { BuyButton, StockBadge } from './purchase-actions';
export { BuyButton, StockBadge } from './purchase-actions';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Clock3, ShieldCheck, MessageCircle } from 'lucide-react';
import type { Product } from '@/lib/types';
import { money, whatsappUrl } from '@/lib/commerce.mjs';
import { categoryName } from '@/lib/categories';
import { logoThumbnail } from '@/lib/logo-thumbnail';
import { displayName } from '@/lib/product-name';
import { variantAnchorId } from '@/lib/product-link';
import { isHeroProduct } from '@/lib/indexable-allowlist.mjs';
import { collectionSlug } from '@/lib/catalog-identity.mjs';
import { PriceSource } from './price-source';
export function BrandLogo({
  product,
  large = false,
}: {
  product: Product;
  large?: boolean;
}) {
  return (
    <div className={`product-logo ${large ? 'large' : ''}`}>
      {product.logo ? (
        <Image
          src={logoThumbnail(product.logo, large ? 'card' : 'small')}
          alt={`${product.brand} logo`}
          width={large ? 58 : 34}
          height={large ? 58 : 34}
          sizes={large ? '58px' : '34px'}
        />
      ) : (
        <span className="brand-wordmark">{product.brand}</span>
      )}
    </div>
  );
}
export function ProductCard({ product }: { product: Product }) {
  /*
   * Internal-linking repair (2026-12-31): only the indexable hero variant
   * links to its /tool/ detail page. Every other variant's full detail —
   * price, duration, warranty, access, product ID and the WhatsApp CTA —
   * lives on this card on the canonical collection page, anchored as
   * #variant-<id> so blog/guide links land on the exact row instead of a
   * noindex variant URL. The outline button compares prices in the index
   * with a descriptive, brand-specific anchor (no generic "View Details").
   */
  const hero = isHeroProduct(product);
  const collection = collectionSlug(product);
  return (
    <article
      id={variantAnchorId(product)}
      className={`product-card${product.sellerWarranty ? ' premium-product' : ''}`}
    >
      <div className="product-card-top">
        <div className="product-identity">
          <BrandLogo product={product} />
          <span>{product.brand}</span>
        </div>
        <span className="category-mini">{categoryName(product.category)}</span>
      </div>
      <h3>
        {hero ? (
          <Link
            href={`/tool/${product.slug}/`}
            prefetch={false}
            data-catalog-event="product_open"
            data-product-id={product.id}
          >
            {displayName(product.name, product.warranty, product.brand)}
          </Link>
        ) : (
          displayName(product.name, product.warranty, product.brand)
        )}
      </h3>
      {product.summary && <p className="product-summary">{product.summary}</p>}
      <div className="product-terms">
        <span>
          <Clock3 size={13} />
          <span>
            {product.duration === 'Not specified'
              ? 'Confirm duration'
              : product.duration}
          </span>
          {product.access !== 'Not specified' && (
            <>
              <span className="term-divider">·</span>
              <span>{product.access}</span>
            </>
          )}
        </span>
        <span
          className={
            product.sellerWarranty ? 'seller-warranty-badge' : undefined
          }
        >
          <ShieldCheck size={13} />
          {product.warranty === 'Not specified'
            ? 'Confirm warranty terms'
            : product.warranty}
        </span>
      </div>
      <div className="product-card-price">
        <strong>{money(product.price)}</strong>
        <StockBadge product={product} />
        <PriceSource brand={product.brand} brandSlug={product.brandSlug} />
      </div>
      <details className="product-more">
        <summary>
          {product.brand}{' '}
          {product.duration === 'Not specified' ? 'plan' : product.duration}{' '}
          terms &amp; quote date
        </summary>
        <p>{product.description}</p>
        <p>
          Access: {product.access}
          {product.credits ? ` · Credits: ${product.credits}` : ''} · Quote
          dated {product.date}. {product.renewal}
        </p>
      </details>
      <div className="product-buttons">
        {hero ? (
          <Link
            className="button outline"
            href={`/tool/${product.slug}/`}
            prefetch={false}
            data-catalog-event="product_open"
            data-product-id={product.id}
          >
            {product.brand} plan details
          </Link>
        ) : (
          <Link
            className="button outline"
            href={`/price-index/#tool-${collection}`}
            prefetch={false}
          >
            {product.brand} prices
          </Link>
        )}
        <BuyButton product={product} />
      </div>
    </article>
  );
}
export function InquiryLink({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  return (
    <a
      className="text-link"
      data-catalog-event={
        product.stock === 'out-of-stock'
          ? 'out_of_stock_interest'
          : 'whatsapp_click'
      }
      data-product-id={product.id}
      href={whatsappUrl(
        product,
        product.stock === 'out-of-stock' ? 'restock' : 'confirm'
      )}
      target="_blank"
      rel="noopener noreferrer"
    >
      <MessageCircle size={16} />
      <span>
        {product.stock === 'out-of-stock'
          ? 'Ask about restock'
          : compact
            ? 'Check availability'
            : 'Confirm availability on WhatsApp'}
      </span>
      <ArrowUpRight size={14} />
    </a>
  );
}
