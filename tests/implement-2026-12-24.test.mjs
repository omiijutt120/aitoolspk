import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (path) => readFileSync(path, 'utf8');
// TITAN implement 2026-12-24 (REVIEW-DATE-TEMPLATE): collection-guide used a
// hard-coded DEFAULT_CHECKED of 2026-10-23, so every collection without a
// hand-recorded guide check claimed "Reviewed 2026-10-23" and "Vendor
// context checked 2026-10-23" -- including PixVerse/Crunchyroll, created
// 2026-12-22. Only a recorded guide.checked date may be shown.
test('collection guide shows no template-default review date', () => {
  const src = read('src/components/collection-guide.tsx');
  assert.doesNotMatch(src, /DEFAULT_CHECKED/);
  assert.doesNotMatch(src, /2026-10-23/);
  assert.match(src, /const checked = guide\?\.checked;/);
  // Both date claims are conditional on a recorded check.
  assert.equal((src.match(/\{checked && \(/g) || []).length, 2);
});
