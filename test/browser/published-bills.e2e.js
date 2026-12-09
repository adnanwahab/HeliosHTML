import {test,expect} from '@playwright/test';

const BILL_19='Biotech Reactors in Every City · 10× Medical Research Funding';
const BILL_20='Longevity Clock · Zerg Biotech Research';
const BILL_21='StarCraft in Real Life';
const BILL_100='Fake news or grand design or improv comedy?';

test('the main index opens Bill 100 and the picker preserves the 22 published bill IDs',async({page})=>{
 await page.goto('/?bill=100');
 await expect(page.locator('#screens .law-screen')).toHaveCount(22);
 await expect(page.locator('#law-100 .law-title')).toHaveText(BILL_100);
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('100');
 await expect(page.locator('#open-picker')).toContainText('ALL 22');
 await expect(page.locator('#law-100 a[href="/public/daily-quest.html"]')).toBeVisible();
 // The unpublished gap stays empty, and Bill 100 keeps its explicit identity.
 for(let number=1;number<=18;number++)await expect(page.locator('#law-'+number)).toHaveCount(1);
 await expect(page.locator('#law-18 .law-title')).toContainText('SimTube');
 await expect(page.locator('#law-19 .law-title')).toHaveText(BILL_19);
 await expect(page.locator('#law-20 .law-title')).toHaveText(BILL_20);
 await expect(page.locator('#law-21 .law-title')).toHaveText(BILL_21);
 await expect(page.locator('#law-22')).toHaveCount(0);
 await page.locator('#open-picker').click();
 await expect(page.locator('#bill-picker')).toBeVisible();
 await expect(page.locator('#picker-grid .pick')).toHaveCount(22);
 for(let number=1;number<=21;number++)await expect(page.locator(`#picker-grid a[href="#law-${number}"]`)).toHaveCount(1);
 await expect(page.locator('#picker-grid a[href="#law-20"]')).toContainText(BILL_20);
 await expect(page.locator('#picker-grid a[href="#law-21"]')).toContainText(BILL_21);
 await expect(page.locator('#picker-grid a[href="#law-100"]')).toContainText(BILL_100);
 await expect(page.locator('#picker-grid a[href="#law-22"]')).toHaveCount(0);
 await page.locator('#picker-grid a[href="#law-19"]').click();
 await expect(page.locator('#bill-picker')).toBeHidden();
 await expect(page.locator('#law-19 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('19');
 await expect(page).toHaveURL(/\?bill=19(?:#.*)?$/);
 await expect(page.locator('#law-19 a[href="/public/bioreactor-neighborhood.html"]')).toBeVisible();
 await expect(page.locator('#law-19 .next')).toHaveAttribute('href','#law-20');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-20"]').click();
 await expect(page.locator('#law-20 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('20');
 await expect(page).toHaveURL(/\?bill=20(?:#.*)?$/);
 await expect(page.locator('#law-20 a[href="/public/longevity-clock.html"]')).toBeVisible();
 await expect(page.locator('#law-20 .next')).toHaveAttribute('href','#law-21');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-21"]').click();
 await expect(page.locator('#law-21 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('21');
 await expect(page).toHaveURL(/\?bill=21(?:#.*)?$/);
 await expect(page.locator('#law-21 .next')).toHaveAttribute('href','#law-100');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-100"]').click();
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('100');
 await expect(page).toHaveURL(/\?bill=100(?:#.*)?$/);
});

test('keyboard navigation advances through Bills 19, 20, 21 and 100 in published order',async({page})=>{
 await page.goto('/?bill=19');
 await expect(page.locator('#law-19 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('19');
 for(const number of [20,21,100]){
  await page.keyboard.press('PageDown');
  await expect(page.locator(`#law-${number} .law-title`)).toBeInViewport();
  await expect(page.locator('#current-number')).toHaveText(String(number));
  await expect(page).toHaveURL(new RegExp(`\\?bill=${number}(?:#.*)?$`));
 }
 for(const number of [21,20,19]){
  await page.keyboard.press('PageUp');
  await expect(page.locator(`#law-${number} .law-title`)).toBeInViewport();
  await expect(page.locator('#current-number')).toHaveText(String(number));
 }
 for(const number of [20,21,100]){
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(`#law-${number} .law-title`)).toBeInViewport();
 }
 for(const number of [21,20,19]){
  await page.keyboard.press('ArrowUp');
  await expect(page.locator(`#law-${number} .law-title`)).toBeInViewport();
 }
 await expect(page.locator('#law-22')).toHaveCount(0);
});

test('Bill 20 opens directly on the index with its research clock and demo link',async({page})=>{
 await page.goto('/?bill=20');
 await expect(page.locator('#screens .law-screen')).toHaveCount(22);
 await expect(page.locator('#law-20 .law-title')).toHaveText(BILL_20);
 await expect(page.locator('#law-20 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('20');
 await expect(page.locator('#current-position')).toContainText('20 / 22');
 await expect(page.locator('#law-20 .longevity-clock')).toContainText('2027');
 await expect(page.locator('#law-20 .longevity-clock')).toContainText('2036');
 await expect(page.locator('#law-20 .longevity-clock')).toContainText('not a clinical ETA');
 await expect(page.locator('#law-20 a[href="/public/longevity-clock.html"]')).toBeVisible();
});

test('Bill 21 embeds the existing lunar game and links to its full-screen route',async({page})=>{
 await page.goto('/?bill=21');
 await expect(page.locator('#screens .law-screen')).toHaveCount(22);
 await expect(page.locator('#law-21 .law-title')).toHaveText(BILL_21);
 await expect(page.locator('#law-21 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('21');
 await expect(page.locator('#current-position')).toContainText('21 / 22');
 await expect(page.locator('#law-21 iframe')).toHaveAttribute('src','/lunar-city-design-challenge');
 await expect(page.locator('#law-21 iframe')).toHaveAttribute('title','StarCraft in Real Life — Lunar City Design Challenge playable prototype');
 await expect(page.locator('#law-21 .actions a[href="/lunar-city-design-challenge"]')).toHaveText(/Play Lunar City full screen/);
 await expect(page.locator('#law-21 .meta-line')).toContainText('Fan-inspired prototype');
 await expect(page.locator('#law-21 .next')).toHaveAttribute('href','#law-100');
});
