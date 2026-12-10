import {test,expect} from '@playwright/test';

test('the alternate index browses every page through a 10×10 grid and preserves paging on reload',async({page})=>{
  await page.goto('/?bill=100');
  await page.locator('#view-toggle').click();
  await expect(page).toHaveURL(/\bview=alternate\b/);
  await expect(page.locator('#alternate-view')).toBeVisible();
  await expect(page.locator('#page-grid .page-tile')).toHaveCount(100);
  await expect(page.locator('#grid-prev')).toBeDisabled();
  await expect(page.locator('#grid-next')).toBeEnabled();
  const firstPage=await page.locator('#page-grid a.page-card').evaluateAll(cards=>cards.map(card=>card.getAttribute('href')));
  expect(firstPage).toHaveLength(100);
  expect(new Set(firstPage).size).toBe(100);
  await page.locator('#grid-next').click();
  await expect(page).toHaveURL(/\bpage=2\b/);
  await expect(page.locator('#grid-prev')).toBeEnabled();
  await expect(page.locator('#page-grid .page-tile')).toHaveCount(100);
  const secondPage=await page.locator('#page-grid a.page-card').evaluateAll(cards=>cards.map(card=>card.getAttribute('href')));
  expect(secondPage.length).toBeGreaterThan(0);
  expect(secondPage.every(href=>!firstPage.includes(href))).toBe(true);
  const pageStatus=await page.locator('#grid-page-status').textContent();
  await page.reload();
  await expect(page.locator('#grid-page-status')).toHaveText(pageStatus);
  await expect(page.locator('#page-grid a.page-card').first()).toHaveAttribute('href',secondPage[0]);
  await page.locator('#grid-prev').click();
  await expect(page.locator('#page-grid a.page-card').first()).toHaveAttribute('href',firstPage[0]);
});

test('search and category filters reset paging and a bill tile opens its full slide',async({page})=>{
  await page.goto('/?view=alternate&page=2');
  await page.locator('#page-search').fill('longevity');
  await expect(page).toHaveURL(/\bq=longevity\b/);
  await expect(page.locator('#grid-prev')).toBeDisabled();
  await expect(page.locator('#page-grid a.page-card').first()).toBeVisible();
  const searchCards=await page.locator('#page-grid a.page-card').allTextContents();
  expect(searchCards.length).toBeGreaterThan(0);
  await page.locator('#page-search').fill('');
  await page.locator('#page-category').selectOption('Bill');
  await expect(page).toHaveURL(/\bcategory=Bill\b/);
  await expect(page.locator('#grid-prev')).toBeDisabled();
  await expect(page.locator('#page-grid a.page-card[href="/?bill=100"]')).toBeVisible();
  await page.locator('#page-grid a.page-card[href="/?bill=100"]').click();
  await expect(page).toHaveURL(/\?bill=100(?:#.*)?$/);
  await expect(page.locator('#law-100 .law-title')).toBeInViewport();
  await expect(page.locator('#view-toggle')).toContainText('Alternate view');
});

test('an empty search does not invent pages or lose the 100-cell grid',async({page})=>{
  await page.goto('/?view=alternate');
  await page.locator('#page-search').fill('no-such-helios-page-938274');
  await expect(page.locator('#page-grid a.page-card')).toHaveCount(0);
  await expect(page.locator('#page-grid .page-tile')).toHaveCount(100);
  await expect(page.locator('#grid-next')).toBeDisabled();
  await expect(page.locator('#grid-prev')).toBeDisabled();
  await page.reload();
  await expect(page.locator('#page-search')).toHaveValue('no-such-helios-page-938274');
  await expect(page.locator('#page-grid a.page-card')).toHaveCount(0);
  await page.locator('#page-search').fill('');
  await expect(page.locator('#page-grid a.page-card')).toHaveCount(100);
});
