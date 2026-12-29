import {test, expect} from '@playwright/test';

const route = '/public/free-therapy.html';

async function openDemo(page, suffix = '') {
  await page.goto(route + suffix, {waitUntil:'domcontentloaded'});
  await expect(page.locator('#conversation-scene .conversation-person')).toHaveCount(2);
  await expect(page.locator('#care-map .care-client')).toHaveCount(20);
}

function watchTransmissions(page) {
  const writes = [], apiRequests = [];
  page.on('request', request => {
    if (!['GET','HEAD'].includes(request.method())) writes.push({url:request.url(),method:request.method()});
    if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url());
  });
  return {writes, apiRequests};
}

test('D3 renders two people, rainbow glass and a twenty-person individual caseload on desktop and mobile', async ({page}) => {
  test.setTimeout(45000);
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const viewport of [{width:1440,height:1000},{width:390,height:844}]) {
    await page.setViewportSize(viewport);
    await openDemo(page);
    await expect(page.locator('#conversation-scene .rainbow-glass')).toHaveCount(1);
    await expect(page.locator('#conversation-scene')).toHaveAttribute('role','img');
    await expect(page.locator('#conversation-scene title')).not.toBeEmpty();
    await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-pressed','true');
    await page.locator('#motion-toggle').click();
    await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-pressed','false');
    await page.locator('#motion-toggle').click();
    await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-pressed','true');
    const layout = await page.evaluate(() => ({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width);
    const scene = await page.locator('#conversation-scene').boundingBox();
    expect(scene.width).toBeGreaterThan(250);
    expect(scene.height).toBeGreaterThan(150);
  }
});

test('sharing requires a reviewed publish action and publishes a snapshot of only the selected scopes', async ({page}) => {
  const transmissions = watchTransmissions(page);
  await openDemo(page);
  await expect(page.locator('#share-journal')).not.toBeChecked();
  await expect(page.locator('#share-pensieve')).not.toBeChecked();
  await expect(page.locator('#therapist-view')).toHaveAttribute('data-published','false');

  await page.locator('#share-journal').check();
  await page.locator('#preview-share').click();
  await expect(page.locator('#share-dialog')).toHaveJSProperty('open',true);
  await expect(page.locator('#share-items')).toContainText(/journal/i);
  await expect(page.locator('#share-items')).not.toContainText(/pensieve/i);
  await page.keyboard.press('Escape');
  await expect(page.locator('#share-dialog')).toHaveJSProperty('open',false);
  await expect(page.locator('#therapist-view')).toHaveAttribute('data-published','false');

  await page.locator('#preview-share').click();
  await page.locator('#confirm-share').click();
  await expect(page.locator('#therapist-view')).toHaveAttribute('data-published','true');
  await expect(page.locator('#therapist-view [data-scope="journal"]')).toHaveCount(1);
  await expect(page.locator('#therapist-view [data-scope="pensieve"]')).toHaveCount(0);

  // Changing the draft selection cannot silently expand a therapist's access.
  await page.locator('#share-pensieve').check();
  await expect(page.locator('#therapist-view [data-scope="pensieve"]')).toHaveCount(0);
  await page.locator('#preview-share').click();
  await expect(page.locator('#share-items')).toContainText(/pensieve/i);
  await page.locator('#confirm-share').click();
  await expect(page.locator('#therapist-view [data-scope="journal"]')).toHaveCount(1);
  await expect(page.locator('#therapist-view [data-scope="pensieve"]')).toHaveCount(1);
  expect(transmissions.writes).toEqual([]);
  expect(transmissions.apiRequests).toEqual([]);
});

test('revoking the demo access clears the visible scopes and a reload retains no publication', async ({page}) => {
  await openDemo(page,'?embed=1');
  await expect(page.locator('body')).toHaveClass(/\bembed\b/);
  await page.locator('#share-journal').check();
  await page.locator('#share-pensieve').check();
  await page.locator('#preview-share').click();
  await page.locator('#confirm-share').click();
  await expect(page.locator('#therapist-view [data-scope]')).toHaveCount(2);
  await page.locator('#revoke-share').click();
  await expect(page.locator('#therapist-view')).toHaveAttribute('data-published','false');
  await expect(page.locator('#therapist-view [data-scope]')).toHaveCount(0);
  expect(await page.evaluate(() => ({local:localStorage.length,session:sessionStorage.length}))).toEqual({local:0,session:0});
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#therapist-view')).toHaveAttribute('data-published','false');
  await expect(page.locator('#share-journal')).not.toBeChecked();
  await expect(page.locator('#share-pensieve')).not.toBeChecked();
});

test('escalation stays a consented local preview and never contacts a person or service', async ({page}) => {
  const transmissions = watchTransmissions(page);
  await openDemo(page);
  await page.locator('#preview-escalation').click();
  await expect(page.locator('#escalation-dialog')).toHaveJSProperty('open',true);
  await expect(page.locator('#escalation-approval')).not.toBeChecked();
  await expect(page.locator('#confirm-escalation')).toBeDisabled();
  await page.locator('#escalation-recipient').selectOption('caseworker');
  await page.locator('#escalation-approval').check();
  await expect(page.locator('#confirm-escalation')).toBeEnabled();
  await page.locator('#escalation-recipient').selectOption('support-service');
  await expect(page.locator('#escalation-approval')).not.toBeChecked();
  await expect(page.locator('#confirm-escalation')).toBeDisabled();
  await page.locator('#escalation-approval').check();
  await expect(page.locator('#confirm-escalation')).toBeEnabled();
  await page.locator('#confirm-escalation').click();
  await expect(page.locator('#escalation-dialog')).toHaveJSProperty('open',false);
  await expect(page.locator('#escalation-status')).toContainText(/no person or service has been contacted/i);
  expect(transmissions.writes).toEqual([]);
  expect(transmissions.apiRequests).toEqual([]);
});
