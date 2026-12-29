import { test, expect } from '@playwright/test';

for (const [device, width, height] of [
  ['desktop', 1360, 930],
  ['mobile', 390, 844],
]) {
  test('Bill 02 opens Memory Chorus and keeps playback controls reachable on ' + device, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?bill=2');
    const entry = page.getByRole('link', { name: 'Explore Memory Chorus', exact: true });
    await expect(entry).toHaveAttribute('href', '/memory-chorus');
    await entry.click();
    await expect(page).toHaveURL(/\/memory-chorus\/?$/);
    await expect(page.getByRole('heading', { name: 'The empty seats' })).toBeVisible();
    await expect(page.locator('#caption')).toContainText('100,000 circles');
    await expect(page.locator('aside #idea-delivery-launcher')).toBeAttached();
    await expect(page.locator('aside #idea-delivery-launcher')).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Open forum' }).click();
    await expect(page.locator('#thread')).toContainText('votes');
    await page.getByRole('button', { name: 'Compare', exact: true }).click();
    await expect(page.locator('#dialog .compareGrid article')).toHaveCount(4);
    await page.getByRole('button', { name: 'View council' }).click();
    await expect(page.locator('#thread')).toContainText('Council clerk');
    await page.getByRole('button', { name: 'Mixed panels' }).click();
    await expect(page.locator('#caption')).toContainText('50,000 panels');
    await expect(page.locator('#story')).toContainText('2008');
    await page.getByRole('button', { name: /2033 review · 2026/ }).click();
    await expect(page.locator('#progress')).toHaveText('Year 7 of 7');
    await page.getByRole('button', { name: 'Return to the first memory' }).click();
    await expect(page.locator('#story')).toContainText('1992');
    await page.getByRole('button', { name: 'Play review' }).click();
    await page.getByRole('button', { name: 'Pause review' }).click();
    await page.getByRole('link', { name: 'Return to Helios Bill 02' }).click();
    await expect(entry).toBeVisible();
  });
}
