import {test,expect} from '@playwright/test';

const COURTROOM='https://digital-pensieve.fly.dev/visualizations/courtroom-of-the-future-wikipedia-exhibit.html';
async function fixtureExhibits(page){
  const requests=[];
  await page.route('https://digital-pensieve.fly.dev/**',async route=>{
    requests.push(route.request().url());
    await route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html lang="en"><title>Exhibit fixture</title><h1>Fixture exhibit</h1><p>A read-only stand-in for the external Pensieve.</p></html>'});
  });
  return requests;
}

test('Bill 12 loads its Pensieve exhibit only on request and unloads it on close',async({page})=>{
  const requests=await fixtureExhibits(page);
  await page.goto('/?bill=12');
  const slot=page.locator('[data-pensieve-bill="12"]');
  await expect(slot.getByRole('button').first()).toBeVisible();
  expect(requests).toEqual([]);
  await expect(page.locator('#pensieve-exhibit-frame[src]')).toHaveCount(0);
  await slot.getByRole('button').first().click();
  const dialog=page.locator('#pensieve-exhibit-dialog'),frame=page.locator('#pensieve-exhibit-frame');
  await expect(dialog).toBeVisible();
  await expect(frame).toHaveAttribute('src',COURTROOM);
  await expect(frame).toHaveAttribute('title',/Courtroom.*Wikipedia.*Digital Pensieve/);
  await expect(page.frameLocator('#pensieve-exhibit-frame').getByRole('heading',{name:'Fixture exhibit'})).toBeVisible();
  await expect(page.locator('#pensieve-exhibit-external')).toHaveAttribute('href',COURTROOM);
  await expect(page.locator('#pensieve-exhibit-external')).toHaveAttribute('target','_blank');
  await expect(page.locator('#pensieve-exhibit-external')).toHaveAttribute('rel',/noopener/);
  expect(requests).toEqual([COURTROOM]);
  await page.getByRole('button',{name:'Close Pensieve exhibit',exact:true}).click();
  await expect(dialog).toBeHidden();
  await expect(frame).not.toHaveAttribute('src');
  await expect(slot.getByRole('button').first()).toBeFocused();
});

test('the Global Consensus landing maps all eighteen bills without inventing an embed for Bill 8',async({page})=>{
  const requests=await fixtureExhibits(page);
  await page.goto('/public/global-consensus.html');
  const cards=page.locator('#pensieve-bill-map .pensieve-map-card');
  await expect(cards).toHaveCount(18);
  const nitrous=cards.filter({has:page.locator('a[href="/?bill=8"]')});
  await expect(nitrous).toHaveCount(1);
  await expect(nitrous).toContainText(/No direct Pensieve exhibit matched/i);
  await expect(nitrous.getByRole('button')).toHaveCount(0);
  expect(requests).toEqual([]);
  const courtroom=cards.filter({has:page.locator('a[href="/?bill=12"]')});
  await courtroom.getByRole('button').first().click();
  await expect(page.locator('#pensieve-exhibit-frame')).toHaveAttribute('src',COURTROOM);
  await expect(page.locator('#pensieve-exhibit-external')).toHaveAttribute('href',COURTROOM);
  await page.getByRole('button',{name:'Close Pensieve exhibit',exact:true}).click();
  await expect(page.locator('#pensieve-exhibit-frame')).not.toHaveAttribute('src');
});


test('Global Consensus links directly to the playable Druid Sphere game',async({page})=>{
  await page.goto('/public/global-consensus.html');
  await expect(page.locator('#experiments .exhibit')).toHaveCount(4);
  const card=page.locator('#experiments .exhibit').filter({hasText:'Druid Sphere'});
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('fictional');
  const play=card.getByRole('link',{name:/Play Druid Sphere/});
  await expect(play).toHaveAttribute('href','/public/druid-sphere-consensus.html');
  await play.click();
  await expect(page).toHaveURL(/\/public\/druid-sphere-consensus\.html$/);
  await expect(page.getByRole('heading',{name:/Druid Sphere/})).toBeVisible();
});
