import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (path) => readFileSync(path, 'utf8');
// TITAN implement 2026-12-23: homepage meta was 166 chars (truncation risk
// on the highest-impression page) and the payment-checklist guide had a
// single internal inlink despite matching the Easypaisa/JazzCash intent.
test('homepage meta fits 160 chars with payment line intact', () => {
  const src = read('src/app/page.tsx');
  const m = src.match(/makeMetadata\('AI Subscriptions in Pakistan[^']*', '([^']*)', '\/'\)/);
  assert.ok(m, 'homepage metadata template found');
  const rendered = m[1].replace('${approvedCount}', '816');
  assert.ok(rendered.length <= 160, `${rendered.length}: ${rendered}`);
  assert.match(rendered, /Easypaisa or JazzCash/);
  assert.match(rendered, /ChatGPT Plus, Canva Pro, Netflix, Cursor/);
});
test('payment checklist guide is linked from FAQ and how-to-order', () => {
  for (const path of ['src/app/faq/page.tsx', 'src/app/how-to-order/page.tsx']) {
    assert.match(
      read(path),
      /href="\/guides\/buy-ai-subscription-pakistan-payment-checklist\/"/,
      path
    );
  }
});
