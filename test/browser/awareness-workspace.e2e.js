import {test,expect} from '@playwright/test';

const studio='/awareness';
const ready=async page=>{await page.goto(studio);await expect(page.locator('#filmstrip .snapshot')).toHaveCount(8);};
const jsonDownload=async page=>{const download=page.waitForEvent('download');await page.locator('#export-json').click();const file=await (await download).path();return JSON.parse(await (await import('node:fs/promises')).readFile(file,'utf8'));};
const uploadJSON=(page,value)=>page.locator('#import-file').setInputFiles({name:'sequence.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});

test('personal labels, notes and tags survive reload and filter the filmstrip',async({page})=>{
 await ready(page);await page.locator('#add-snapshot').click();await page.locator('#snapshot-title').fill('A morning moment');
 await page.locator('[data-category="Thought"]').click();await page.locator('[data-category="Emotion"]').click();
 await page.locator('#attention').selectOption('Focused');await page.locator('#snapshot-notes').fill('A test note about a changing moment.');
 await page.locator('#tag-input').fill('curiosity');await page.locator('#tag-input').press('Enter');await page.locator('#save-labels').click();
 await expect(page.locator('#save-status')).toHaveText('Saved on this device');await page.reload();
 await expect(page.locator('#filmstrip .snapshot')).toHaveCount(9);await page.locator('#search').fill('curiosity');
 await expect(page.locator('#filmstrip .snapshot')).toHaveCount(1);await expect(page.locator('#snapshot-title')).toHaveValue('A morning moment');
 await expect(page.locator('#snapshot-notes')).toHaveValue('A test note about a changing moment.');await expect(page.locator('#attention')).toHaveValue('Focused');
 await expect(page.locator('[data-category="Emotion"]')).toHaveAttribute('aria-pressed','true');
 await page.locator('#clear-filters').click();await page.locator('#label-filter').selectOption('unlabeled');await expect(page.locator('#filmstrip .snapshot')).toHaveCount(6);
});

test('delete undo preserves later edits and new snapshots; filtered export preserves the full sequence',async({page})=>{
 await ready(page);await page.locator('#delete-snapshot').click();await expect(page.locator('#filmstrip .snapshot')).toHaveCount(7);
 await page.locator('#snapshot-title').fill('An edited surviving frame');await page.locator('#add-snapshot').click();await page.locator('#snapshot-title').fill('A later new frame');
 await page.locator('#undo').click();await expect(page.locator('#filmstrip .snapshot')).toHaveCount(9);
 await page.locator('#search').fill('no matching moment');await expect(page.locator('#empty-workspace')).toBeVisible();
 const exported=await jsonDownload(page);expect(exported.snapshots).toHaveLength(9);expect(exported.snapshots.some(s=>s.title==='An edited surviving frame')).toBe(true);expect(exported.snapshots.some(s=>s.title==='A later new frame')).toBe(true);
});

test('imports validate before replacement, require review, and can be undone',async({page})=>{
 await ready(page);const document=await jsonDownload(page);const invalid=structuredClone(document);invalid.snapshots[0].tags=['breath',' breath '];
 await uploadJSON(page,invalid);await expect(page.locator('#transfer-status')).toHaveClass(/error/);await expect(page.locator('#import-review')).not.toBeVisible();await expect(page.locator('#filmstrip .snapshot')).toHaveCount(8);
 const imported={...document,snapshots:[{...document.snapshots[0],id:'imported-moment',title:'<img src=x onerror=alert(1)>',tags:['imported']} ]};
 await uploadJSON(page,imported);await expect(page.locator('#import-review')).toBeVisible();await page.locator('#cancel-import').click();await expect(page.locator('#filmstrip .snapshot')).toHaveCount(8);
 await uploadJSON(page,imported);await page.locator('#confirm-import').click();await expect(page.locator('#filmstrip .snapshot')).toHaveCount(1);await expect(page.locator('#selected-title')).toHaveText(imported.snapshots[0].title);await expect(page.locator('#selected-title img')).toHaveCount(0);
 await page.locator('#undo').click();await expect(page.locator('#filmstrip .snapshot')).toHaveCount(8);
});
