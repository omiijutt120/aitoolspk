import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ShieldCheck, Zap, Headphones, Sparkles, Search } from 'lucide-react';
import { products, featured } from '@/lib/catalog';
import { categories } from '@/lib/categories';
import { CategoryIcon } from '@/components/icon';
import { Steps } from '@/components/steps';
import { FaqList } from '@/components/faq';
import { BlogCard } from '@/components/blog-card';
import { CollectionCard } from '@/components/collection-card';
import { groupCollections, homeCollections } from '@/lib/collections';
import { heroSkus, heroPrice } from '@/lib/hero-skus';
import { logoThumbnail } from '@/lib/logo-thumbnail';
import { blogPosts } from '@/lib/blog';
import { freeTools } from '@/lib/free-tools';
import { guides } from '@/lib/guides';
import { PRIORITY_COLLECTIONS } from '@/lib/indexable-allowlist.mjs';
import type { Metadata } from 'next';
import { metadata as makeMetadata, origin } from '@/lib/seo';

const approvedCount = products.filter(
  (product) => product.approval === 'approved'
).length;

export const metadata: Metadata = {
  ...makeMetadata('AI Subscriptions in Pakistan — Easypaisa/JazzCash', 'ChatGPT Plus, Canva Pro, Netflix, Cursor and more AI subscriptions in Pakistan with clear PKR prices. Pay via Easypaisa or JazzCash — no card needed.', '/'),
  title: { absolute: 'AI Subscriptions in Pakistan — Easypaisa/JazzCash | Ai Tools PK' },
  alternates: { canonical: `${origin}/`, types: { 'text/plain': `${origin}/llms.txt` } },
};

const heroBrands = ['chatgpt','google','canva','claude','notion','elevenlabs'];
const money = (value: number) => new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(value);

export default function Home() {
  const picks = featured.slice(0, 6);
  const selected = homeCollections(products);
  const allCollections = groupCollections(products);
  const collectionCount = allCollections.length;
  return (
    <div className="reference-home">
      <section className="reference-hero">
        <div className="reference-hero-copy">
          <span className="reference-kicker"><Sparkles size={14}/> {approvedCount} APPROVED PLANS TO EXPLORE</span>
          <h1>Unlock the power of AI with <strong>Ai Tools PK.</strong></h1>
          <p>Discover AI tools, premium subscriptions and creative software at clear, competitive prices in Pakistan.</p>
          <div className="reference-actions">
            <Link className="reference-primary" href="/tools/" prefetch={false}>Browse products <ArrowRight size={17}/></Link>
            <Link className="reference-secondary" href="/how-to-order/" prefetch={false}>How it works <ArrowUpRight size={16}/></Link>
          </div>
          <p className="reference-payment">Pay in PKR via Easypaisa or JazzCash — no international card needed. International clients can pay via Binance. Confirm the exact plan and price on WhatsApp before paying.</p>
          <div className="reference-trust">
            <span><ShieldCheck/> <b>Clear plan details</b></span>
            <span><Zap/> <b>Quick order support</b></span>
            <span><Headphones/> <b>Human assistance</b></span>
          </div>
        </div>
        <div className="reference-hero-art" aria-label="Featured AI tools">
          <div className="reference-orbit orbit-one"/><div className="reference-orbit orbit-two"/>
          <div className="reference-art-glow"/>
          <div className="reference-art-title">YOUR AI TOOLKIT<br/><b>STARTS HERE.</b></div>
          <div className="reference-float-card float-chat"><Image className="reference-float-logo" src="/logos/chatgpt.small.webp" alt="ChatGPT logo" width={38} height={38} unoptimized/><b>ChatGPT</b><small>Think bigger</small></div>
          <div className="reference-float-card float-google"><Image className="reference-float-logo" src="/logos/google.small.webp" alt="Google logo" width={38} height={38} unoptimized/><b>Google AI</b><small>Create faster</small></div>
          <div className="reference-float-card float-canva"><Image className="reference-float-logo" src="/logos/canva.small.webp" alt="Canva logo" width={38} height={38} unoptimized/><b>Canva</b><small>Design beautifully</small></div>
          <Image className="reference-robot" src="/brand/robot-mascot.webp" alt="Ai Tools PK robot mascot" width={420} height={420} priority />
          <div className="reference-art-caption">Smarter tools. Better possibilities. <ArrowUpRight size={15}/></div>
        </div>
      </section>

      <section className="reference-category-rail" aria-label="Explore categories">
        <Link className="reference-category-lead" href="/categories/" prefetch={false}>Explore<br/>categories <ArrowRight size={16}/></Link>
        {categories.slice(0,7).map(category => <Link key={category.slug} href={`/category/${category.slug}/`} prefetch={false}><CategoryIcon name={category.icon} size={22}/><span>{category.name}</span></Link>)}
        <Link href="/categories/" prefetch={false}><span className="reference-more-icon">•••</span><span>And more</span></Link>
      </section>

      <section className="reference-products" id="featured-tools">
        <div className="reference-section-heading">
          <div><span className="reference-overline">✦ TRENDING PRODUCTS</span><h2>Popular AI tools</h2><p>Explore real listed plans from the Ai Tools PK catalogue.</p></div>
          <Link className="reference-view-all" href="/tools/">View all products <ArrowRight size={16}/></Link>
        </div>
        <div className="reference-product-grid">
          {picks.map(product => <Link className="reference-product-card" key={product.id} href={`/plans/${product.brandSlug}/`} prefetch={false}>
            <div className="reference-product-top">
              {product.logo ? <Image src={logoThumbnail(product.logo, 'card')} alt={product.brand} width={52} height={52} unoptimized/> : <span className="reference-product-fallback">{product.brand.slice(0,1)}</span>}
              <div><b>{product.brand}</b><small>{heroSkus[product.brandSlug]?.label ?? product.name}</small></div>
            </div>
            <div className="reference-product-meta"><span>{product.duration || 'Plan details'}</span><span>{product.approval === 'approved' ? 'Listed plan' : 'Details to confirm'}</span></div>
            <div className="reference-price"><b>Rs. {money(product.price)}</b><small>PKR · listed quote</small></div>
            <span className="reference-card-cta">Explore plans <ArrowRight size={15}/></span>
          </Link>)}
        </div>
        <p className="reference-price-note">Prices are seller-listed quotes and may change. Confirm the current price, access and warranty before payment.</p>
      </section>

      <section className="reference-products" aria-labelledby="hero-prices-heading">
        <div className="reference-section-heading">
          <div><span className="reference-overline">✦ CLEAR PRICES IN PAKISTAN</span><h2 id="hero-prices-heading">Popular tools, one clear price each</h2><p>Most buyable plan per tool. Seller quotes dated October–December 2026 — confirm on WhatsApp, pay via Easypaisa or JazzCash.</p></div>
        </div>
        <div className="comparison-scroll" role="region" aria-label="Most buyable plan per tool" tabIndex={0}>
        <table>
          <caption>Most buyable plan per tool, with seller quote price and warranty</caption>
          <thead><tr><th scope="col">Tool</th><th scope="col">Plan</th><th scope="col">Price in Pakistan</th><th scope="col">Warranty</th></tr></thead>
          <tbody>
            {Object.entries(heroSkus).map(([slug, hero]) => (
              <tr key={slug}>
                <td><Link href={`/plans/${slug}/`} prefetch={false}>{hero.label.split(' ')[0]}</Link></td>
                <td>{hero.label}</td>
                <td><strong>{heroPrice(hero)}</strong></td>
                <td>{hero.warranty}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      <section className="reference-products" aria-labelledby="priority-collections-heading">
        <div className="reference-section-heading">
          <div><span className="reference-overline">✦ MOST SEARCHED IN PAKISTAN</span><h2 id="priority-collections-heading">Popular subscriptions, priced in PKR</h2><p>ChatGPT, Gemini, Claude, Canva, CapCut, Cursor, Lovable, Netflix, ElevenLabs, Perplexity, Figma and Adobe — one clear price each, pay via Easypaisa or JazzCash.</p></div>
          <Link className="reference-view-all" href="/price-index/">Full price index <ArrowRight size={16}/></Link>
        </div>
        <nav aria-label="Popular subscription collections">
          <ul className="flex flex-wrap gap-x-6">
            {PRIORITY_COLLECTIONS.map((slug) => {
              const collection = allCollections.find((c) => c.slug === slug);
              if (!collection) return null;
              return (
                <li key={slug}>
                  <Link href={`/plans/${slug}/`} prefetch={false} className="text-link">
                    {collection.brand} price in Pakistan
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <nav aria-label="Buying guides" className="mt-6">
          <p>Before you pay, read the buying guides:</p>
          <ul className="flex flex-wrap gap-x-6">
            {guides.slice(0, 6).map((guide) => (
              <li key={guide.slug}>
                <Link href={`/guides/${guide.slug}/`} prefetch={false} className="text-link">
                  {guide.title}
                </Link>
              </li>
            ))}
            <li><Link href="/guides/" prefetch={false} className="text-link">All buying guides</Link></li>
            <li><Link href="/blog/" prefetch={false} className="text-link">Blog &amp; product guides</Link></li>
          </ul>
        </nav>
      </section>

      <section className="reference-benefits">
        <div className="reference-benefit-copy"><span className="reference-overline">WHY CHOOSE AI TOOLS PK?</span><h2>Your trusted place to discover digital tools.</h2><p>Compare plan details, understand what is included and get help confirming the right option before you order.</p><Link className="reference-primary" href="/about/">About us <ArrowRight size={16}/></Link></div>
        <div className="reference-benefit-list"><div><ShieldCheck/><b>Transparent listings</b><small>Clear details before you decide.</small></div><div><Zap/><b>Fast assistance</b><small>Get help with plan questions.</small></div><div><Headphones/><b>Personal support</b><small>Talk through your requirements.</small></div></div>
        <Link className="reference-promo" href="/tools/"><span>THE RIGHT TOOLS<br/>FOR YOUR NEXT IDEA.</span><b>Find your next favourite tool <ArrowUpRight size={18}/></b></Link>
      </section>

      <section className="reference-catalog" aria-labelledby="featured-heading">
        <div className="reference-section-heading featured-catalog-heading">
          <div><span className="reference-overline">✦ EXPLORE THE CATALOGUE</span><h2 id="featured-heading">Featured tools</h2><p className="featured-catalog-count">{selected.length} featured collections · <strong>{approvedCount} approved plans</strong> across {collectionCount} collections</p></div>
          <span className="reference-catalog-actions"><Link className="reference-secondary" href="/tools/?focus=search">Find your next tool</Link><Link className="reference-view-all" href="/tools/">Show all tools <ArrowRight size={16}/></Link></span>
        </div>
        <div className="collection-grid home-collection-grid">
          {selected.map((collection) => (
            <CollectionCard key={collection.slug} collection={collection} />
          ))}
        </div>
      </section>

      <section className="reference-how" id="ordering"><div><span className="reference-overline">SIMPLE & STRAIGHTFORWARD</span><h2>Find it. Confirm it. Get started.</h2></div><Steps/></section>
      <section className="reference-faq"><div><span className="reference-overline">NEED A LITTLE CLARITY?</span><h2>Frequently asked questions</h2><Link href="/faq/">See all FAQs <ArrowUpRight size={16}/></Link></div><FaqList limit={4} headingLevel={3}/></section>
      <section className="reference-journal"><div className="reference-section-heading"><div><span className="reference-overline">FREE, NO SIGN-UP</span><h2>Free browser tools</h2><p>Compress images, remove a solid background, count words, or make a WhatsApp link — everything runs on your device.</p></div><Link href="/tools/">All free tools <ArrowRight size={16}/></Link></div><div className="free-tool-grid">{freeTools.filter(tool => ['background-remover','image-compressor','whatsapp-link-generator','word-counter'].includes(tool.slug)).map(tool => <Link key={tool.slug} className="free-tool-card" href={`/tools/${tool.slug}/`}><small>{tool.category}</small><b>{tool.name}</b><span>{tool.description}</span></Link>)}</div><p><Link className="text-link" href="/blog/netflix-prices-pakistan-2026/">Netflix prices in Pakistan 2026 — official plans vs store quotes <ArrowUpRight size={15}/></Link></p></section>
      <section className="reference-journal"><div className="reference-section-heading"><div><span className="reference-overline">FROM THE JOURNAL</span><h2>Ideas, guides & inspiration</h2></div><Link href="/blog/">Visit the blog <ArrowRight size={16}/></Link></div><div className="blog-grid blog-grid-related">{blogPosts.filter(post => ['chatgpt','canva','elevenlabs'].includes(post.collection)).slice(0,3).map(post => <BlogCard key={post.slug} post={post}/>)}</div></section>
    </div>
  );
}
