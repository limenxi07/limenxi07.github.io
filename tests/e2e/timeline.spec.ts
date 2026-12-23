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

test('an entry with details opens and closes by click and by keyboard', async ({ page }) => {
  await page.goto('/timeline/');
  const entry = page.getByRole('listitem').filter({ hasText: 'NUS Orbital 2026' });
  const summary = entry.getByText('A multiplayer study web app');
  await expect(summary).toBeHidden();

  await entry.getByRole('heading', { name: 'Purrsuit' }).click();
  await expect(summary).toBeVisible();
  await expect(entry.getByText('PostgreSQL')).toBeVisible();
  await expect(entry.getByRole('link', { name: 'Live site' })).toHaveAttribute('href', 'https://purrsuit-sigma.vercel.app/');
  await entry.getByRole('heading', { name: 'Purrsuit' }).click();
  await expect(summary).toBeHidden();

  await entry.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(summary).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(summary).toBeHidden();
});

test('only entries with details have an open control', async ({ page }) => {
  await page.goto('/timeline/');
  // Kneedit, JustSignUp and Purrsuit have summaries so far.
  await expect(page.getByRole('listitem').filter({ hasText: 'NUS MedTech' }).locator('summary')).toHaveCount(1);
  await expect(page.getByRole('listitem').filter({ hasText: 'RateMyNUS' }).locator('summary')).toHaveCount(0);
});

test('an entry address opens the page at that entry, already open', async ({ page }) => {
  await page.goto('/timeline/#purrsuit');
  await expect(page.getByText('A multiplayer study web app')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Purrsuit' })).toBeInViewport();
  await expect(page.getByText('I lead development')).toBeHidden();

  // Following another entry's address while already on the page.
  await page.evaluate(() => (location.hash = 'kneedit'));
  await expect(page.getByText('I lead development')).toBeInViewport();
});

test('an entry address works for entries without details', async ({ page }) => {
  await page.goto('/timeline/#science-research-programme');
  await expect(page.getByRole('heading', { name: 'Science Research Programme' })).toBeInViewport();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every entry is still listed', async ({ page }) => {
    await page.goto('/timeline/');
    // Uses the build date, so later builds may list more.
    expect(await page.getByRole('heading', { level: 2 }).count()).toBeGreaterThanOrEqual(20);
  });
  test('details can still be opened and read', async ({ page }) => {
    await page.goto('/timeline/');
    await page.getByRole('heading', { name: 'Purrsuit' }).click();
    await expect(page.getByText('A multiplayer study web app')).toBeVisible();
  });
});

test('graph lines are drawn in a different colour for each branch', async ({ page }) => {
  await page.goto('/timeline/');
  const colours = await page
    .locator('li svg circle')
    .evaluateAll((nodes) => [...new Set(nodes.map((node) => getComputedStyle(node).fill))]);
  expect(colours).toHaveLength(4);
});

test('opening entries keeps every node beside its title and the lines unbroken', async ({ page }) => {
  await page.goto('/timeline/');
  const measure = () =>
    page.locator('li:has(h2)').evaluateAll((rows) =>
      rows.map((row) => {
        const box = (selector: string) => row.querySelector(selector)!.getBoundingClientRect();
        const [node, title, graph, whole] = [box('circle'), box('h2'), box('svg'), row.getBoundingClientRect()];
        return {
          nodeToTitle: Math.round(node.top + node.height / 2 - title.top),
          graphFillsRow: Math.abs(graph.top - whole.top) < 1 && Math.abs(graph.bottom - whole.bottom) < 1,
          height: whole.height,
        };
      }),
    );
  const closed = await measure();
  for (const summary of await page.locator('summary').all()) await summary.click();
  const open = await measure();

  expect(open.filter((row, i) => row.height > closed[i].height)).toHaveLength(3);
  expect(open.map((row) => row.nodeToTitle)).toEqual(closed.map((row) => row.nodeToTitle));
  expect(open.every((row) => row.graphFillsRow)).toBe(true);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
