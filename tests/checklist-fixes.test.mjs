import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 2026-12-16 technical-SEO checklist fixes. Source-level guards so a later
// edit cannot silently drop the schema, alt text, OG images or contact form.
const read = (path) => readFileSync(path, 'utf8');

test('faq page carries FAQPage schema from its visible Q&As', () => {
  const source = read('src/app/faq/page.tsx');
  assert.match(source, /'@type': 'FAQPage'/);
  assert.match(source, /faqs\.map/);
});

test('template images carry meaningful alt text', () => {
  for (const path of [
    'src/components/header.tsx',
    'src/components/footer.tsx',
    'src/components/catalog-browser.tsx',
  ]) {
    assert.doesNotMatch(read(path), /alt=""/, path);
  }
  assert.match(read('src/components/header.tsx'), /alt="Ai Tools PK logo"/);
});

test('product and category pages use their own OG images', () => {
  assert.match(
    read('src/app/tool/[slug]/page.tsx'),
    /`\/og\/collections\/\$\{collectionSlug\(p\)\}\.png`/
  );
  assert.match(
    read('src/app/category/[slug]/page.tsx'),
    /`\/og\/categories\/\$\{slug\}\.png`/
  );
  assert.match(
    read('scripts/generate-discovery-assets.mjs'),
    /public\/og\/categories/
  );
});

test('author entity id is consistent and footer links the author page', () => {
  assert.match(
    read('src/app/author/[slug]/page.tsx'),
    /about: \{ '@id': `\$\{origin\}\/#author-\$\{author\.slug\}` \}/
  );
  assert.match(read('src/components/footer.tsx'), /href=\{authorPath\}/);
});

test('404 page has metadata and helpful links', () => {
  const source = read('src/app/not-found.tsx');
  assert.match(source, /title: 'Page not found'/);
  assert.match(source, /robots: \{ index: false, follow: true \}/);
  assert.match(source, /href="\/price-index\/"/);
  assert.match(source, /wa\.me\/923714549245/);
});

test('product breadcrumb schema matches the visible levels', () => {
  const source = read('src/app/tool/[slug]/page.tsx');
  assert.match(source, /name: 'Tools',\s*\n\s*item: `\$\{origin\}\/tools\/`/);
  assert.match(source, /position: 5/);
});

test('contact page states payment methods and offers a WhatsApp form', () => {
  const page = read('src/app/contact/page.tsx');
  assert.match(page, /Easypaisa or JazzCash/);
  assert.match(page, /Binance/);
  assert.match(page, /<ContactForm \/>/);
  const form = read('src/components/contact-form.tsx');
  assert.match(form, /wa\.me\/923714549245\?text=/);
  assert.match(form, /encodeURIComponent/);
  // No fake backend: the form must say WhatsApp is where sending happens.
  assert.match(form, /opens WhatsApp with your message prefilled/);
});
