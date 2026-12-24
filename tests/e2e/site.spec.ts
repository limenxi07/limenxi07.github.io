import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** Reads a field from a content file, so that rewording the site does not break these tests. */
const field = (file: string, name: string) =>
  readFileSync(`src/content/${file}.md`, 'utf8').match(new RegExp(`^${name}: *(.*)$`, 'm'))?.[1];

/** In the order they should appear. Add tote-board after justsignup once its text is cleared. */
const FEATURED = ['kneedit', 'justsignup', 'purrsuit'];
const CARD_LINK = 'a[href^="/timeline/#"]';

test('home does not scroll sideways', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test('her name, intro and links are visible without scrolling, with room for the resume link', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lim En Xi');
  await expect(page.getByText(field('home', 'intro')!)).toBeInViewport({ ratio: 1 });
  const github = page.getByRole('link', { name: 'GitHub', exact: true });
  const linkedin = page.getByRole('link', { name: 'LinkedIn', exact: true });
  await expect(github).toHaveAttribute('href', 'https://github.com/limenxi07');
  await expect(linkedin).toHaveAttribute('href', 'https://www.linkedin.com/in/limenxi7/');
  for (const link of [github, linkedin]) {
    const box = (await link.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    // Leaves space for one more row of links.
    expect(box.y + box.height + 44).toBeLessThanOrEqual(page.viewportSize()!.height);
  }
});

test('featured work is in order, without Tote Board until it is cleared', async ({ page }) => {
  await page.goto('/');
  const addresses = await page.locator(CARD_LINK).evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  expect(addresses).toEqual(FEATURED.map((id) => `/timeline/#${id}`));
  await expect(page.getByText('Tote Board')).toHaveCount(0);
});

for (const [index, id] of FEATURED.entries()) {
  test(`the ${id} card shows its details, and leaves out what does not exist`, async ({ page }) => {
    await page.goto('/');
    const card = page.getByRole('listitem').filter({ has: page.locator(CARD_LINK) }).nth(index);
    const entry = (name: string) => field(`entries/${id}`, name);
    for (const name of ['title', 'role', 'summary']) await expect(card).toContainText(entry(name)!);
    await expect(card).toContainText(/[A-Z][a-z]{2} \d{4}|Present/);
    const tools = entry('tools');
    if (tools) await expect(card).toContainText(`Tools: ${tools.slice(1, -1)}`);
    else await expect(card).not.toContainText('Tools');
    await expect(card.getByRole('list')).toHaveCount(entry('links') === undefined ? 0 : 1);
    await expect(card.getByRole('img')).toHaveCount(entry('image') === undefined ? 0 : 1);
  });

  test(`the ${id} card opens its entry on the timeline`, async ({ page }) => {
    await page.goto('/');
    // The whole card can be clicked, not only its title.
    const card = page.getByRole('listitem').filter({ has: page.locator(CARD_LINK) }).nth(index);
    await card.click({ position: { x: 5, y: 5 } });
    await expect(page).toHaveURL(`/timeline/#${id}`);
    await expect(page.locator(`#${id} details`)).toHaveAttribute('open');
    await expect(page.locator(`#${id} h2`)).toBeInViewport();
  });
}

test('a link on a card opens its own address, not the timeline', async ({ page }) => {
  await page.goto('/');
  const link = page.getByRole('link', { name: 'Live site' });
  // A trial click fails if the card's own link covers this one.
  await link.click({ trial: true });
  await expect(link).toHaveAttribute('href', 'https://purrsuit-sigma.vercel.app/');
});

test('about has at most 250 words, her languages and her links', async ({ page }) => {
  await page.goto('/about/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About');
  const main = page.getByRole('main');
  const words = (await main.innerText()).trim().split(/\s+/).length;
  expect(words).toBeGreaterThan(50);
  expect(words).toBeLessThanOrEqual(250);
  await expect(main).toContainText(/native English|English.*native/);
  await expect(main).toContainText(/C1 Mandarin|Mandarin.*C1/);
  await expect(main).toContainText(/A1 German|German.*A1/);
  const addresses = await main.getByRole('listitem').getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  expect(addresses).toEqual([
    `mailto:${field('about', 'email')}`,
    'https://github.com/limenxi07',
    'https://www.linkedin.com/in/limenxi7/',
  ]);
});

test('about does not scroll sideways, and its links are big enough to tap', async ({ page }) => {
  await page.goto('/about/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  const links = page.getByRole('main').getByRole('listitem').getByRole('link');
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    const { width, height } = (await link.boundingBox())!;
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  }
});

test('the pages link to each other', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation').getByRole('link', { name: 'Timeline' }).click();
  await expect(page).toHaveURL('/timeline/');
  await page.getByRole('navigation').getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL('/about/');
  await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL('/');
});

test('the page links are big enough to tap', async ({ page }) => {
  await page.goto('/timeline/');
  for (const link of await page.getByRole('navigation').getByRole('link').all()) {
    const { width, height } = (await link.boundingBox())!;
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  }
});
