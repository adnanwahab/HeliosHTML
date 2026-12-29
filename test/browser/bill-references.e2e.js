import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const read = name => JSON.parse(readFileSync(new URL('../../public/' + name, import.meta.url), 'utf8'));
const published = read('helios-published-bills.json').slots.filter(bill => bill.title);
const index = read('bill-references.json');

test('a shared link opens one reading list, and All bills searches the published catalog', async ({page}) => {
  await page.goto('/laws?bill=3#references');
  const dialog = page.locator('#bill-references');
  await expect(dialog).toBeVisible();
  await expect(page.locator('.refs-link')).toHaveCount(published.length);
  await expect(page.locator('#law-15 .refs-link')).toHaveCount(0);
  await expect(dialog.locator('h3')).toHaveText(index[3].title);
  await expect(dialog.locator('li a')).toHaveText(index[3].papers.map(p => p.title));
  await dialog.getByRole('button',{name:'All bills'}).click();
  await expect(dialog.locator('section')).toHaveCount(published.length);
  const urls = await dialog.locator('li a').evaluateAll(links => links.map(a => a.getAttribute('href')));
  expect(urls).toEqual(published.flatMap(b => index[b.number].papers.map(p => p.url)));
  const query = dialog.getByRole('searchbox');
  await query.fill('no results expected here');
  await expect(dialog.getByText(/No matches/)).toBeVisible();
  await query.fill('#100');
  await expect(dialog.locator('h3')).toHaveText(index[100].title + ' →');
  await dialog.locator('h3 a').click();
  await expect(page).toHaveURL(/bill=100#references$/);
  await expect(dialog.locator('h3')).toHaveText(index[100].title);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/bill=100$/);
});

test('mobile view supports keyboard activation, retry and long paper titles', async ({page}) => {
  await page.setViewportSize({width:360, height:740});
  await page.route('**/bill-references.json', route => route.fulfill({status:503}), {times:1});
  await page.goto('/?bill=3');
  const opener = page.locator('#law-3 .refs-link');
  await opener.press('Enter');
  await expect(page.locator('#refs-count')).toHaveText('Unavailable');
  await page.locator('#refs-close').click();
  await expect(opener).toBeFocused();
  await opener.press('Enter');
  await expect(page.locator('#refs-list li')).toHaveCount(index[3].papers.length);
  expect(await page.locator('#refs-list').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator('#refs-close').click();
  await expect(page.locator('#law-3 .safeguards')).toBeVisible();
});
