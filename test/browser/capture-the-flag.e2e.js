import {test,expect} from '@playwright/test';

test('blog drafts stay private until publication, failed requests preserve text, and public posts can be deleted by their author',async({page,browser})=>{
  await page.goto('/capture-the-flag');
  await expect(page.locator('#blog-status')).toHaveText('Ready when you are.');
  const title='Creative flag '+Date.now();
  const body='A private draft.\n<img src=x onerror=alert(1)> is literal text.';
  await page.locator('#blog-title').fill(title);
  await page.locator('#blog-body').fill(body);
  await page.reload();
  await expect(page.locator('#blog-title')).toHaveValue(title);
  await expect(page.locator('#blog-body')).toHaveValue(body);
  const visitor=await browser.newContext();
  const other=await visitor.newPage();
  await other.goto(new URL('/capture-the-flag',page.url()).href);
  await expect(other.locator('#blog-status')).toHaveText('Ready when you are.');
  await expect(other.locator('#blog-posts')).not.toContainText(title);
  const keys=[];
  let fail=true;
  await page.route('**/api/capture-the-flag/posts',async route=>{
    if(route.request().method()!=='POST')return route.continue();
    keys.push(route.request().headers()['idempotency-key']);
    if(fail)return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Temporary publishing failure.'})});
    return route.continue();
  });
  await page.locator('#blog-submit').click();
  await expect(page.locator('#blog-status')).toHaveText('Temporary publishing failure.');
  await expect(page.locator('#blog-body')).toHaveValue(body);
  await expect(page.locator('#blog-posts')).not.toContainText(title);
  fail=false;
  await page.locator('#blog-submit').click();
  await expect(page.locator('#blog-status')).toHaveText('Posted publicly to the Helios blog.');
  expect(keys).toHaveLength(2);expect(keys[0]).toBe(keys[1]);
  await expect(page.locator('#blog-body')).toHaveValue('');
  const post=page.locator('.blog-post').filter({has:page.getByRole('heading',{name:title,exact:true})});
  await expect(post).toContainText(body);
  await expect(post.locator('img')).toHaveCount(0);
  await other.getByRole('button',{name:'Refresh posts'}).click();
  const visibleToOthers=other.locator('.blog-post').filter({has:other.getByRole('heading',{name:title,exact:true})});
  await expect(visibleToOthers).toBeVisible();
  await expect(visibleToOthers.getByRole('button',{name:'Delete this post'})).toHaveCount(0);
  page.once('dialog',dialog=>dialog.accept());
  await post.getByRole('button',{name:'Delete this post'}).click();
  await expect(page.locator('#blog-status')).toHaveText('Post deleted.');
  await other.getByRole('button',{name:'Refresh posts'}).click();
  await expect(visibleToOthers).toHaveCount(0);
  await visitor.close();
});

test('the microphone recorder produces playable downloadable audio, persists it, and releases the input track',async({page})=>{
  await page.addInitScript(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{
      const context=new AudioContext();
      const oscillator=context.createOscillator();
      const destination=context.createMediaStreamDestination();
      oscillator.connect(destination);oscillator.start();
      window.ctfTestStream=destination.stream;
      window.ctfTestAudio=context;
      return destination.stream;
    };
  });
  await page.goto('/capture-the-flag/');
  await page.getByRole('button',{name:'Record a podcast'}).click();
  await expect(page.locator('#record-stop')).toBeEnabled();
  await page.waitForTimeout(400);
  await page.locator('#record-stop').click();
  await expect(page.locator('#recordings audio')).toHaveCount(1);
  await expect(page.locator('#flag-podcast')).toBeChecked();
  expect(await page.evaluate(()=>window.ctfTestStream.getTracks().every(track=>track.readyState==='ended'))).toBe(true);
  const download=page.waitForEvent('download');
  await page.locator('#recordings a[download]').click();
  expect((await download).suggestedFilename()).toMatch(/\.(webm|ogg|m4a)$/);
  await page.reload();
  await expect(page.locator('#recordings audio')).toHaveCount(1);
});

test('the canvas preserves strokes across reload, exports a PNG, and fits small screens',async({page})=>{
  await page.goto('/public/capture-the-flag.html');
  await expect(page.getByText('“inner compass makes good art”',{exact:true})).toBeVisible();
  await expect(page.getByText('“do whatever”',{exact:true})).toBeVisible();
  await page.locator('#doodle-canvas').scrollIntoViewIfNeeded();
  const box=await page.locator('#doodle-canvas').boundingBox();
  await page.mouse.move(box.x+40,box.y+40);await page.mouse.down();
  await page.mouse.move(box.x+140,box.y+90,{steps:8});await page.mouse.up();
  await expect(page.locator('#doodle-download')).toBeEnabled();
  await expect(page.locator('#flag-doodle')).toBeChecked();
  const download=page.waitForEvent('download');await page.locator('#doodle-download').click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
  await page.reload();await expect(page.locator('#doodle-download')).toBeEnabled();
  await page.locator('#doodle-clear').click();await expect(page.locator('#doodle-download')).toBeDisabled();
  await page.locator('#doodle-undo').click();await expect(page.locator('#doodle-download')).toBeEnabled();
  for(const width of [390,320]){
    await page.setViewportSize({width,height:844});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
