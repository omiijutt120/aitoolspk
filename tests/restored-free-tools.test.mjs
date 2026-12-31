import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { qrMatrix } from '../src/lib/qr-encode.mjs';

const registry = readFileSync('src/lib/free-tools.ts', 'utf8');
const slugs = [...registry.matchAll(/^ {4}slug: '([a-z0-9-]+)',/gm)].map(
  (m) => m[1]
);

const EXPECTED_TOOLS = [
  'background-remover',
  'image-compressor',
  'image-resizer',
  'image-converter',
  'image-to-pdf',
  'color-palette-generator',
  'word-counter',
  'text-case-converter',
  'whatsapp-link-generator',
  'password-generator',
  'qr-code-generator',
  'bmi-calculator',
  'json-formatter',
  'base64-encoder',
  'markdown-to-html',
  'seo-analyzer',
  'instagram-downloader',
  'youtube-downloader',
  'facebook-downloader',
];

const EXPECTED_BLOG = [
  'netflix-prices-pakistan-2026',
  'best-free-ai-tools-for-students-in-pakistan',
  'ai-tools-for-small-businesses-in-pakistan',
  'how-to-make-money-online-in-pakistan-with-ai',
  'how-to-use-chatgpt-for-assignments',
];

test('restored free tools are registered at their exact original slugs', () => {
  assert.deepEqual([...slugs].sort(), [...EXPECTED_TOOLS].sort());
  assert.equal(new Set(slugs).size, slugs.length);
  assert.ok(existsSync('src/app/tools/[slug]/page.tsx'));
  const sitemap = readFileSync('src/app/sitemap.ts', 'utf8');
  assert.match(sitemap, /freeTools\.map/);
  assert.match(sitemap, /\/tools\/\$\{tool\.slug\}\//);
});

test('downloader URLs are honest explainers, not fake download widgets', () => {
  assert.equal((registry.match(/^ {4}explainer: true,/gm) ?? []).length, 3);
  const widget = readFileSync('src/components/free-tool.tsx', 'utf8');
  for (const slug of [
    'instagram-downloader',
    'youtube-downloader',
    'facebook-downloader',
  ])
    assert.ok(!widget.includes(`case '${slug}'`), slug);
});

test('every working tool has a widget implementation', () => {
  const widget = readFileSync('src/components/free-tool.tsx', 'utf8');
  for (const slug of EXPECTED_TOOLS.filter((s) => !s.endsWith('downloader')))
    assert.ok(widget.includes(`case '${slug}'`), slug);
});

test('restored blog posts exist with the Netflix guide stating dated prices', () => {
  const posts = JSON.parse(readFileSync('data/blog/posts.json', 'utf8'));
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  for (const slug of EXPECTED_BLOG) assert.ok(bySlug.has(slug), slug);
  const netflix = bySlug.get('netflix-prices-pakistan-2026');
  const text = JSON.stringify(netflix);
  // Official Pakistan plan prices + the catalog hero quote, all dated.
  for (const fact of ['PKR 250', 'PKR 450', 'PKR 800', 'PKR 1,100', 'PKR 740'])
    assert.ok(text.includes(fact), fact);
  assert.match(text, /Easypaisa/);
  assert.match(text, /JazzCash/);
  assert.match(text, /29 December 2026/);
  assert.equal(netflix.collection, 'netflix');
});

test('QR encoder produces structurally valid codes within capacity', () => {
  const qr = qrMatrix('https://aitoolspk.tech/tools/qr-code-generator/');
  assert.ok(qr);
  assert.equal(qr.modules.length, qr.size);
  // Finder pattern corners are dark, separators light.
  assert.equal(qr.modules[0][0], true);
  assert.equal(qr.modules[0][qr.size - 1], true);
  assert.equal(qr.modules[qr.size - 1][0], true);
  assert.equal(qr.modules[7][0], false);
  // Dark module.
  assert.equal(qr.modules[qr.size - 8][8], true);
  // Capacity guard: version 10-M byte capacity is 213.
  assert.ok(qrMatrix('x'.repeat(213)));
  assert.equal(qrMatrix('x'.repeat(214)), null);
  assert.equal(qrMatrix(''), null);
});

test('image compressor target-KB mode and blob CSP are wired', () => {
  // 2026-12-30: target-size presets shipped; the CSP must allow blob:
  // images or URL.createObjectURL uploads/results are blocked and every
  // free image tool fails with "could not be read as an image".
  const widget = readFileSync('src/components/free-tool-image.tsx', 'utf8');
  assert.ok(widget.includes('compressToTarget'));
  assert.ok(widget.includes('[20, 50, 100, 200]'));
  assert.ok(registry.includes('Free Image Compressor — 50KB, 100KB, Any Size'));
  assert.ok(registry.includes('target-size mode'));
  for (const file of ['src/app/layout.tsx', 'public/_headers'])
    assert.ok(
      readFileSync(file, 'utf8').includes("img-src 'self' data: blob:"),
      `${file} CSP allows blob: images`
    );
});
