import {test, expect} from '@playwright/test';

// public/tabletwin.html and public/nanoswarm.html are Claude Design pages rendered by
// public/dc-lite.js. Re-renders must patch the page in place: focus stays on the button
// that was pressed, and the simulation canvas keeps the size its own code gave it.

test('Tabletwin board demo: take it back, undo, redo and ghost layout re-render in place', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/public/tabletwin.html');
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Undo for cardboard.');
  await expect(page.locator('body')).not.toContainText('{{');

  const undo = page.getByRole('button', {name: 'Undo', exact: true});
  const redo = page.getByRole('button', {name: 'Redo', exact: true});
  const ghost = page.getByRole('button', {name: 'Ghost layout'});
  const takeBack = page.getByRole('button', {name: 'Take it back'});
  await expect(redo).toBeDisabled();
  await takeBack.click();
  await expect(takeBack).toHaveCount(0);
  await expect(redo).toBeEnabled();
  await expect(page.getByText('Road runs into a field edge (undone)')).toBeVisible();

  await undo.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Road complete · Orange +4 (undone)')).toBeVisible();
  await expect(undo).toBeFocused();

  await expect(ghost).toHaveAttribute('aria-pressed', 'false');
  await ghost.click();
  await expect(ghost).toHaveAttribute('aria-pressed', 'true');
  await redo.click();
  await redo.click();
  await expect(redo).toBeDisabled();
  await expect(takeBack).toBeVisible();
  expect(errors).toEqual([]);
});

test('Nanoswarm starts its simulation and the canvas keeps its size across re-renders', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/public/nanoswarm.html');
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Medicine that finds its target.');
  await expect(page.getByText(/^(WebGPU · 6,000 agents|Canvas 2D fallback · 900 agents)$/)).toBeVisible();

  const canvas = page.locator('canvas');
  const size = () => canvas.evaluate(c => [c.width, c.height]);
  const sized = await size();
  expect(sized[0]).toBeGreaterThan(300); // sized to its box, not the 300×150 default
  await page.getByRole('button', {name: 'Homing: on'}).click();
  await expect(page.getByRole('button', {name: 'Homing: off'})).toBeVisible();
  expect(await size()).toEqual(sized);
  expect(errors).toEqual([]);
});
