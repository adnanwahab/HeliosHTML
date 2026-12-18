import { test, expect } from '@playwright/test';

for (const [name, width, height] of [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
]) {
  test('Planetary Atlas from the bill studio on ' + name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const failures = [];
    page.on('pageerror', (error) => failures.push(error.message));
    page.on('response', (res) => {
      if (res.status() >= 400 && res.url().includes('/planetary-atlas/')) failures.push(res.url());
    });
    await page.goto('/');
    const atlas = page.getByRole('link', { name: 'Planetary Atlas', exact: true });
    await expect(atlas).toBeInViewport();
    await expect(page.locator('#open-picker')).toBeInViewport({ ratio: 0.95 });
    await atlas.click();
    await expect(page).toHaveURL(/\/planetary-atlas\/?$/);
    await expect(page.locator('#loading')).toBeHidden();
    await expect(page.locator('#row button')).toHaveCount(5);
    await expect(page.locator('#labels .city:visible').first()).toBeVisible();
    if (process.env.ATLAS_CAPTURES) {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: process.env.ATLAS_CAPTURES + '/' + name + '.png' });
    }
    await page.locator('#flat').click();
    await page.locator('#row button').nth(1).click();
    await page
      .locator('#row button')
      .nth(3)
      .click({ modifiers: ['Shift'] });
    await expect(page.locator('#row button[aria-pressed=true]')).toHaveCount(2);
    await expect(page.locator('#flat')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#sphere').click();
    await page.locator('#search').click();
    await page.locator('#q').fill('Chicago');
    await page.locator('#found button').first().click();
    for (const label of ['Explore Pilsen', 'Read the journal', 'View proposed law', 'Compare 100 futures']) {
      await page.getByRole('button', { name: label }).click();
    }
    await expect(page.locator('#grid .cell')).toHaveCount(100);
    await page.locator('#pin').click();
    await page.locator('#grid .cell').last().click();
    await expect(page.locator('#diff')).toHaveText(/pts vs future 56/);
    await page.locator('#globeRun').click();
    await expect(page.locator('#scrub')).toHaveValue('2050');
    await page.locator('#close').click();
    await page.locator('#compare').click();
    await expect(page.locator('#panel')).toBeVisible();
    await page.locator('#close').click();
    await page.locator('#brand').click();
    await expect(page).toHaveURL(/\/$/);
    expect(failures).toEqual([]);
  });
}
