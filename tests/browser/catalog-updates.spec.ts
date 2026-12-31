import { test, expect } from '@playwright/test';
import catalog from '../../data/catalog.json';
import { collectionSlug } from '../../src/lib/catalog-identity.mjs';

/* The migrated catalog replaced the consolidated Gemini 18-month plan.
 * The duration filter must still narrow the collection to exactly the
 * rows carrying that duration, and the hero card's WhatsApp enquiry must
 * carry its exact id, price, duration and warranty. */
test('Gemini duration filter shows only matching plans with exact WhatsApp details', async ({
  page,
}) => {
  const hero = catalog.find((p) => p.id === 'PK-8F188B26F1CE')!;
  const matching = catalog.filter(
    (p) => collectionSlug(p) === 'gemini' && p.duration === hero.duration
  );
  await page.goto(
    `/plans/gemini/?duration=${encodeURIComponent(hero.duration)}`
  );
  const allCards = page.locator('.product-card');
  await expect(allCards).toHaveCount(Math.min(matching.length, 24));
  const cards = allCards.filter({ hasText: 'PKR 7,370' }).first();
  await expect(cards.locator('h3')).toContainText('Veo 3.1');
  await expect(cards).toContainText('full warranty');
  const buy = cards.getByRole('link', { name: /^Buy Now:/ });
  const href = await buy.getAttribute('href');
  expect(href).toBeTruthy();
  const url = new URL(href!);
  expect(url.hostname).toBe('wa.me');
  expect(url.pathname).toBe('/923714549245');
  for (const text of [hero.id, '7,370', hero.duration, hero.warranty])
    expect(url.searchParams.get('text')).toContain(text);
  await cards
    .getByRole('link', { name: 'Gemini plan details', exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`/tool/${hero.slug}/$`));
  await expect(page.locator('.detail-layout')).toContainText('PKR 7,370');
  await expect(page.locator('.detail-layout')).toContainText('full warranty');
});
