import {test, expect} from '@playwright/test';

test('Bill 19 opens the world vote, with preferences separate from personal ballots', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/?bill=19');
  await page.getByRole('link', {name: 'Explore 100 Worlds'}).click();
  await expect(page).toHaveURL(/\/civilizations\/?$/);
  await expect(page.locator('.map-name.focus')).toContainText('Arcadia');
  await page.getByRole('button', {name: 'Voter priorities'}).click();
  await page.locator('#w0').press('End');
  await page.getByRole('button', {name: 'Apply priorities'}).click();
  await expect(page.locator('#name')).toHaveText('Lucent');
  const votes = await page.locator('#votes').innerText();
  await page.locator('#vote').click();
  await expect(page.locator('#vote')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#votes')).toHaveText(votes);
  await page.locator('#clock').press('Home');
  await expect(page.locator('#votes')).toHaveText('80,000,000');
  await page.getByRole('button', {name: 'Rankings',exact:true}).click();
  await expect(page.locator('#results button')).toHaveCount(100);
  await page.locator('#search').fill('Verdant');
  await page.locator('#results button').click();
  await page.getByRole('button', {name: 'Compare'}).click();
  await expect(page.locator('#leftDetail')).toContainText('Ecologism');
  await expect(page.locator('#rightDetail')).not.toContainText('Ecologism');
});
