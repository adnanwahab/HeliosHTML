import {test,expect} from '@playwright/test';

const BILL_19='Global Consensus';
const BILL_22='Biotech Reactors in Every City · 10× Medical Research Funding';
const BILL_20='Longevity Clock · Zerg Biotech Research';
const BILL_21='StarCraft in Real Life';
const BILL_100='Fake news or grand design or improv comedy?';

test('moving Biotech to 22 preserves its private response without attributing it to Global Consensus',async({page})=>{
 await page.addInitScript(()=>{if(!localStorage.getItem('helios.published.v2.reading.19'))localStorage.setItem('helios.published.v2.reading.19','support');});
 await page.goto('/?bill=19');
 await expect(page.locator('#law-19 [data-choice][aria-pressed="true"]')).toHaveCount(0);
 await page.goto('/?bill=22');
 await expect(page.locator('#law-22 [data-choice="support"]')).toHaveAttribute('aria-pressed','true');
 await page.locator('#law-22 [data-choice="amend"]').click();
 await page.reload();
 await expect(page.locator('#law-22 [data-choice="amend"]')).toHaveAttribute('aria-pressed','true');
 await page.goto('/?bill=19');
 await expect(page.locator('#law-19 [data-choice][aria-pressed="true"]')).toHaveCount(0);
});

test('the main index opens Bill 100 and the picker preserves the 23 published bill IDs',async({page})=>{
 await page.goto('/?bill=100');
 await expect(page.locator('#screens .law-screen')).toHaveCount(23);
 await expect(page.locator('#law-100 .law-title')).toHaveText(BILL_100);
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('100');
 await expect(page.locator('#open-picker')).toContainText('ALL 23');
 await expect(page.locator('#law-100 a[href="/public/daily-quest.html"]')).toBeVisible();
 // The unpublished gap stays empty, and Bill 100 keeps its explicit identity.
 for(let number=1;number<=18;number++)await expect(page.locator('#law-'+number)).toHaveCount(1);
 await expect(page.locator('#law-18 .law-title')).toContainText('SimTube');
 await expect(page.locator('#law-19 .law-title')).toHaveText(BILL_19);
 await expect(page.locator('#law-20 .law-title')).toHaveText(BILL_20);
 await expect(page.locator('#law-21 .law-title')).toHaveText(BILL_21);
 await expect(page.locator('#law-23')).toHaveCount(0);
 await page.locator('#open-picker').click();
 await expect(page.locator('#bill-picker')).toBeVisible();
 await expect(page.locator('#picker-grid .pick')).toHaveCount(23);
 for(let number=1;number<=22;number++)await expect(page.locator(`#picker-grid a[href="#law-${number}"]`)).toHaveCount(1);
 await expect(page.locator('#picker-grid a[href="#law-20"]')).toContainText(BILL_20);
 await expect(page.locator('#picker-grid a[href="#law-21"]')).toContainText(BILL_21);
 await expect(page.locator('#picker-grid a[href="#law-100"]')).toContainText(BILL_100);
 await expect(page.locator('#picker-grid a[href="#law-23"]')).toHaveCount(0);
 await page.locator('#picker-grid a[href="#law-19"]').click();
 await expect(page.locator('#bill-picker')).toBeHidden();
 await expect(page.locator('#law-19 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('19');
 await expect(page).toHaveURL(/\?bill=19(?:#.*)?$/);
 await expect(page.locator('#law-19 a[href="/public/global-consensus.html"]')).toBeVisible();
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
 await expect(page.locator('#law-21 .next')).toHaveAttribute('href','#law-22');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-22"]').click();
 await expect(page.locator('#law-22 .law-title')).toBeInViewport();
 await expect(page.locator('#law-22 .law-title')).toHaveText(BILL_22);
 await expect(page.locator('#law-22 .next')).toHaveAttribute('href','#law-100');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-100"]').click();
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('100');
 await expect(page).toHaveURL(/\?bill=100(?:#.*)?$/);
});

test('keyboard navigation advances through Bills 19, 20, 21, 22 and 100 in published order',async({page})=>{
 await page.goto('/?bill=19');
 await expect(page.locator('#law-19 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('19');
 for(const number of [20,21,22,100]){
  await page.keyboard.press('PageDown');
  await expect(page.locator(`#law-${number} .law-title`)).toBeInViewport();
  await expect(page.locator('#current-number')).toHaveText(String(number));
  await expect(page).toHaveURL(new RegExp(`\\?bill=${number}(?:#.*)?$`));
 }
 for(const number of [22,21,20,19]){
  await page.keyboard.press('PageUp');
  await expect(page.locator(`#law-${number} .law-title`)).toBeInViewport();
  await expect(page.locator('#current-number')).toHaveText(String(number));
 }
 for(const number of [20,21,22,100]){
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(`#law-${number} .law-title`)).toBeInViewport();
 }
 for(const number of [22,21,20,19]){
  await page.keyboard.press('ArrowUp');
  await expect(page.locator(`#law-${number} .law-title`)).toBeInViewport();
 }
 await expect(page.locator('#law-23')).toHaveCount(0);
});

test('Bill 20 opens directly on the index with its research clock and demo link',async({page})=>{
 await page.goto('/?bill=20');
 await expect(page.locator('#screens .law-screen')).toHaveCount(23);
 await expect(page.locator('#law-20 .law-title')).toHaveText(BILL_20);
 await expect(page.locator('#law-20 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('20');
 await expect(page.locator('#current-position')).toContainText('20 / 23');
 await expect(page.locator('#law-20 .longevity-clock')).toContainText('2027');
 await expect(page.locator('#law-20 .longevity-clock')).toContainText('2036');
 await expect(page.locator('#law-20 .longevity-clock')).toContainText('not a clinical ETA');
 await expect(page.locator('#law-20 a[href="/public/longevity-clock.html"]')).toBeVisible();
});

test('Bill 21 embeds the existing lunar game and links to its full-screen route',async({page})=>{
 await page.goto('/?bill=21');
 await expect(page.locator('#screens .law-screen')).toHaveCount(23);
 await expect(page.locator('#law-21 .law-title')).toHaveText(BILL_21);
 await expect(page.locator('#law-21 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('21');
 await expect(page.locator('#current-position')).toContainText('21 / 23');
 await expect(page.locator('#law-21 iframe')).toHaveAttribute('src','/lunar-city-design-challenge');
 await expect(page.locator('#law-21 iframe')).toHaveAttribute('title','StarCraft in Real Life — Lunar City Design Challenge playable prototype');
 await expect(page.locator('#law-21 .actions a[href="/lunar-city-design-challenge"]')).toHaveText(/Play Lunar City full screen/);
 await expect(page.locator('#law-21 .meta-line')).toContainText('Fan-inspired prototype');
 await expect(page.locator('#law-21 .next')).toHaveAttribute('href','#law-22');
});


test('Global Consensus keeps the project loop exploratory and loads exhibits only on request',async({page})=>{
 await page.goto('/public/global-consensus.html');
 await expect(page.locator('h1')).toContainText('Global');
 await expect(page.locator('.proposal-status')).toContainText('Proposed integration');
 await expect(page.locator('#exhibit-frame')).not.toHaveAttribute('src');
 await page.locator('[data-step="civic"]').click();
 await expect(page.locator('#step-title')).toHaveText('Make the disagreement useful.');
 await expect(page.locator('#step-project-link')).toHaveAttribute('href','https://civic-synthesis.fly.dev/');
 await page.locator('[data-exhibit="observatory"]').click();
 await expect(page.locator('#exhibit-dialog')).toBeVisible();
 await expect(page.locator('#exhibit-frame')).toHaveAttribute('src','https://digital-pensieve.fly.dev/visualizations/helios-planetary-consensus-observatory.html');
 await expect(page.locator('#exhibit-note')).toContainText('Hypothetical');
 await page.locator('#close-exhibit').click();
 await expect(page.locator('#exhibit-dialog')).toBeHidden();
 await expect(page.locator('#exhibit-frame')).not.toHaveAttribute('src');
});
