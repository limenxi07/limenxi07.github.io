import { expect, test, type Page } from '@playwright/test';

// A fixed date, so the tests do not change as entries start and end.
test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-24T12:00:00')));

test('every entry so far is listed, nothing is cut off, and rows are evenly spaced', async ({ page }) => {
  await page.goto('/timeline/?branch=all');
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
  await page.goto('/timeline/?branch=all');
  const entry = page.getByRole('listitem').filter({ hasText: 'Tote Board' });
  await expect(entry).toHaveText(/^(2026)?Software Engineering InternTote BoardWork · Dec 2026 – Mar 2027$/);
});

test('an entry appears once it starts, using the visitor\'s date', async ({ page }) => {
  await page.goto('/timeline/?branch=all');
  await expect(page.getByText('LMU Munich')).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00'));
  await page.reload();
  await expect(page.getByRole('listitem').first()).toContainText('LMU Munich');
});

test('an entry with details opens and closes by click and by keyboard', async ({ page }) => {
  await page.goto('/timeline/?branch=all');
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
  await page.goto('/timeline/?branch=all');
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
  await page.goto('/timeline/?branch=all');
  const colours = await page
    .locator('li svg circle')
    .evaluateAll((nodes) => [...new Set(nodes.map((node) => getComputedStyle(node).fill))]);
  expect(colours).toHaveLength(4);
});

test('opening entries keeps every node beside its title and the lines unbroken', async ({ page }) => {
  await page.goto('/timeline/?branch=all');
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

test.describe('branch filters', () => {
  const titles = (page: Page) => page.getByRole('heading', { level: 2 });

  test('Work is shown first, for employers', async ({ page }) => {
    await page.goto('/timeline/');
    await expect(titles(page)).toHaveCount(4);
    await expect(page.getByRole('button', { pressed: true })).toHaveText('Work');
  });

  test('a filter shows one branch, redraws the graph and keeps the main line', async ({ page }) => {
    await page.goto('/timeline/');
    const filters = page.getByRole('group', { name: 'Show' }).getByRole('button');
    await expect(filters).toHaveText(['All', 'Work', 'Projects', 'Education', 'Community']);

    for (const [name, count] of [['Work', 4], ['Projects', 6], ['Education', 3], ['Community', 7]] as const) {
      await page.getByRole('button', { name }).click();
      await expect(titles(page)).toHaveCount(count);
      await expect(page.getByRole('button', { pressed: true })).toHaveText(name);
      await expect(page.getByRole('listitem').filter({ hasText: `${name} · ` })).toHaveCount(count);
      const graph = await page.locator('li > svg').evaluateAll((slices) =>
        slices.map((slice) => {
          const [mainLine, ...lanes] = slice.querySelectorAll('line, circle');
          return {
            mainLineIsWhole: mainLine.getBoundingClientRect().height === slice.getBoundingClientRect().height,
            colours: lanes.map((mark) => getComputedStyle(mark)[mark.tagName === 'circle' ? 'fill' : 'stroke']),
          };
        }),
      );
      expect(graph.map((slice) => slice.mainLineIsWhole)).toEqual(Array(count + 1).fill(true));
      expect(new Set(graph.flatMap((slice) => slice.colours)).size).toBe(1);
    }

    await page.getByRole('button', { name: 'All' }).click();
    await expect(titles(page)).toHaveCount(20);
  });

  test('the filter is kept in the address, and opening that address shows the same view', async ({ page }) => {
    await page.goto('/timeline/');
    await page.getByRole('button', { name: 'Projects' }).click();
    await expect(page).toHaveURL('/timeline/?branch=projects');
    await page.reload();
    await expect(titles(page)).toHaveCount(6);
    await expect(page.getByRole('button', { pressed: true })).toHaveText('Projects');

    await page.getByRole('button', { name: 'All' }).click();
    await expect(page).toHaveURL('/timeline/?branch=all');
    await page.reload();
    await expect(titles(page)).toHaveCount(20);

    await page.getByRole('button', { name: 'Work' }).click();
    await expect(page).toHaveURL('/timeline/');

    await page.goto('/timeline/?branch=nonsense');
    await expect(titles(page)).toHaveCount(4);
  });

  test('an entry address opens its entry when the filter would hide it', async ({ page }) => {
    await page.goto('/timeline/?branch=work#purrsuit');
    await expect(page.getByText('A multiplayer study web app')).toBeInViewport();
    await expect(page.getByRole('button', { pressed: true })).toHaveText('All');

    // Following an address while already on the page, first to a hidden entry, then back.
    await page.goto('/timeline/?branch=work');
    await expect(titles(page)).toHaveCount(4);
    await page.evaluate(() => (location.hash = 'purrsuit'));
    await expect(page.getByText('A multiplayer study web app')).toBeInViewport();
    await page.goBack();
    await expect(titles(page)).toHaveCount(4);
  });

  test('an entry address keeps the filter when the entry is part of it', async ({ page }) => {
    await page.goto('/timeline/?branch=projects#purrsuit');
    await expect(page.getByText('A multiplayer study web app')).toBeInViewport();
    await expect(titles(page)).toHaveCount(6);
  });

  test('choosing a filter forgets the entry address, so reloading keeps the filter', async ({ page }) => {
    await page.goto('/timeline/#purrsuit');
    await page.getByRole('button', { name: 'Work' }).click();
    await page.reload();
    await expect(titles(page)).toHaveCount(4);
  });

  test('every filter is big enough to tap', async ({ page }) => {
    await page.goto('/timeline/');
    for (const button of await page.getByRole('group', { name: 'Show' }).getByRole('button').all()) {
      const { width, height } = (await button.boundingBox())!;
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    }
  });

  test('filters work by keyboard, with visible focus', async ({ page, browserName }) => {
    await page.goto('/timeline/');
    // Safari only tabs to buttons with Option held, unless its settings are changed.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    // Past the three page links, then All and Work.
    for (let i = 0; i < 6; i++) await page.keyboard.press(tab);
    const projects = page.getByRole('button', { name: 'Projects' });
    await expect(projects).toBeFocused();
    expect(await projects.evaluate((button) => getComputedStyle(button).outlineStyle)).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(titles(page)).toHaveCount(6);
    await expect(projects).toBeFocused();
    await page.keyboard.press(tab);
    await page.keyboard.press('Space');
    await expect(titles(page)).toHaveCount(3);
  });

  test('the full list never flashes up before the filter applies', async ({ page }) => {
    // Holds the scripts back, to see the page as it first arrives.
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/*.js', async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/timeline/', { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Purrsuit')).toBeHidden();
    release();
    await expect(titles(page)).toHaveCount(4);
    await expect(titles(page).first()).toBeVisible();
  });

  test('the entries still appear if the scripts never load', async ({ page }) => {
    await page.route('**/*.js', (route) => route.abort());
    await page.goto('/timeline/');
    await expect(page.getByText('Purrsuit')).toBeVisible();
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('the filters, which cannot work, are hidden', async ({ page }) => {
      await page.goto('/timeline/');
      expect(await titles(page).count()).toBeGreaterThanOrEqual(20);
      await expect(titles(page).first()).toBeVisible();
      await expect(page.getByRole('group', { name: 'Show' })).toBeHidden();
    });
  });
});
