import {test,expect} from '@playwright/test';

test('Movo is discoverable from the mobility bill and the feature directory',async({page})=>{
  await page.goto('/?bill=14');
  await expect(page.getByRole('link',{name:'Try Movo · Robotic moving'})).toHaveAttribute('href','/movo');
  await page.goto('/features');
  await expect(page.locator('[data-feature="movo"] .card-open')).toHaveAttribute('href','/movo');
});

test('The chair stays selected through all three stages and the checklist downloads locally',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/movo/');
  await page.getByRole('button',{name:/Armchair, 84 cm/}).click();
  for (const stage of ['Before','In transit','After']) {
    const button=page.getByRole('button',{name:stage,exact:true});
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#item-description')).toContainText('Armchair, 84 centimeters wide');
    await page.locator('#preview .images .on').evaluate(image=>image.decode());
  }
  await page.getByRole('button',{name:'Plan my move'}).first().click();
  await page.getByLabel('Moving from').fill('Houston');
  await page.getByLabel('Moving to').fill('Austin');
  const date=new Date(Date.now()+30*86400000).toISOString().slice(0,10);
  await page.getByLabel('Move date').fill(date);
  await page.getByRole('button',{name:'Create my plan'}).click();
  await expect(page.getByText('Houston to Austin')).toBeVisible();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download checklist'}).click();
  expect((await download).suggestedFilename()).toBe('Movo-plan-'+date+'.txt');
});
