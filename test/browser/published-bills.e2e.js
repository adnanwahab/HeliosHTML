import {test,expect} from '@playwright/test';

const BILL_19='Biotech Reactors in Every City · 10× Medical Research Funding';
const BILL_100='Fake news or grand design or improv comedy?';

test('the main index opens Bill 100 and the picker preserves the 20 published bill IDs',async({page})=>{
 await page.goto('/?bill=100');
 await expect(page.locator('#screens .law-screen')).toHaveCount(20);
 await expect(page.locator('#law-100 .law-title')).toHaveText(BILL_100);
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('100');
 await expect(page.locator('#open-picker')).toContainText('ALL 20');
 await expect(page.locator('#law-100 a[href="/public/daily-quest.html"]')).toBeVisible();
 // Keeping the established bill numbers matters: the gap is not 80 fabricated
 // empty proposals and Bill 100 must not be silently renumbered to Bill 20.
 for(let number=1;number<=18;number++)await expect(page.locator('#law-'+number)).toHaveCount(1);
 await expect(page.locator('#law-18 .law-title')).toContainText('SimTube');
 await expect(page.locator('#law-19 .law-title')).toHaveText(BILL_19);
 await expect(page.locator('#law-20')).toHaveCount(0);
 await page.locator('#open-picker').click();
 await expect(page.locator('#bill-picker')).toBeVisible();
 await expect(page.locator('#picker-grid .pick')).toHaveCount(20);
 for(let number=1;number<=19;number++)await expect(page.locator(`#picker-grid a[href="#law-${number}"]`)).toHaveCount(1);
 await expect(page.locator('#picker-grid a[href="#law-100"]')).toContainText(BILL_100);
 await expect(page.locator('#picker-grid a[href="#law-20"]')).toHaveCount(0);
 await page.locator('#picker-grid a[href="#law-19"]').click();
 await expect(page.locator('#bill-picker')).toBeHidden();
 await expect(page.locator('#law-19 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('19');
 await expect(page).toHaveURL(/\?bill=19(?:#.*)?$/);
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-100"]').click();
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('100');
 await expect(page).toHaveURL(/\?bill=100(?:#.*)?$/);
});

test('keyboard next and previous navigation crosses directly between Bill 19 and Bill 100',async({page})=>{
 await page.goto('/?bill=19');
 await expect(page.locator('#law-19 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('19');
 await page.keyboard.press('PageDown');
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('100');
 await expect(page).toHaveURL(/\?bill=100(?:#.*)?$/);
 await page.keyboard.press('PageUp');
 await expect(page.locator('#law-19 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('19');
 await expect(page).toHaveURL(/\?bill=19(?:#.*)?$/);
 await page.keyboard.press('ArrowDown');
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await page.keyboard.press('ArrowUp');
 await expect(page.locator('#law-19 .law-title')).toBeInViewport();
 await expect(page.locator('#law-20')).toHaveCount(0);
});
