import { expect, test } from '@playwright/test';

// A fixed date, so the tests do not change as entries start and end.
test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-24T12:00:00')));

test('every entry so far is listed, nothing is cut off, and rows are evenly spaced', async ({ page }) => {
  await page.goto('/timeline/');
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(20);
  const { overflow, heights } = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    heights: [...document.querySelectorAll('li:has(h2)')].map((li) => li.getBoundingClientRect().height),
  }));
  expect(overflow).toBe(0);
  // The fading row at the top is hidden from screen readers.
  await expect(page.getByRole('listitem')).toHaveCount(20);
  expect(new Set(heights).size).toBe(1);
});

test('Tote Board shows only title, organisation and dates', async ({ page }) => {
  await page.goto('/timeline/');
  const entry = page.getByRole('listitem').filter({ hasText: 'Tote Board' });
  await expect(entry).toHaveText(/^(2026)?Software Engineering InternTote BoardWork · Dec 2026 – Mar 2027$/);
});

test('an entry appears once it starts, using the visitor\'s date', async ({ page }) => {
  await page.goto('/timeline/');
  await expect(page.getByText('LMU Munich')).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00'));
  await page.reload();
  await expect(page.getByRole('listitem').first()).toContainText('LMU Munich');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every entry is still listed', async ({ page }) => {
    await page.goto('/timeline/');
    // Uses the build date, so later builds may list more.
    expect(await page.getByRole('heading', { level: 2 }).count()).toBeGreaterThanOrEqual(20);
  });
});

test('graph lines are drawn in a different colour for each branch', async ({ page }) => {
  await page.goto('/timeline/');
  const colours = await page
    .locator('li svg circle')
    .evaluateAll((nodes) => [...new Set(nodes.map((node) => getComputedStyle(node).fill))]);
  expect(colours).toHaveLength(4);
});
