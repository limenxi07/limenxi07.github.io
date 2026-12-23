import { expect, test } from '@playwright/test';

test('every entry is listed, nothing is cut off, and rows are evenly spaced', async ({ page }) => {
  await page.goto('/timeline/');
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(21);
  const { overflow, heights } = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    heights: [...document.querySelectorAll('li:has(h2)')].map((li) => li.getBoundingClientRect().height),
  }));
  expect(overflow).toBe(0);
  expect(new Set(heights).size).toBe(1);
});

test('Tote Board shows only title, organisation and dates', async ({ page }) => {
  await page.goto('/timeline/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Tote Board' });
  await expect(entry).toHaveText(/^(2026)?Software Engineering InternTote BoardWork · Dec 2026 – Mar 2027$/);
});

test('Now follows the visitor\'s date, not the build date', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-04-15T12:00:00'));
  await page.goto('/timeline/');
  await expect(page.getByRole('listitem').first()).toHaveText('Now');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every entry is still listed', async ({ page }) => {
    await page.goto('/timeline/');
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(21);
  });
});

test('graph lines are drawn in a different colour for each branch', async ({ page }) => {
  await page.goto('/timeline/');
  const strokes = await page
    .locator('li svg circle')
    .evaluateAll((nodes) => [...new Set(nodes.map((node) => getComputedStyle(node).stroke))]);
  expect(strokes).toHaveLength(4);
  expect(strokes).not.toContain('none');
});
