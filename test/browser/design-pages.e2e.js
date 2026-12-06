import {test, expect} from '@playwright/test';

// public/tabletwin.html, public/nanoswarm.html, public/security-level-triangle.html and the
// December 1 landing pages are Claude Design pages rendered by public/dc-lite.js. Re-renders
// must patch the page in place: focus stays on the button that was pressed, and the
// simulation canvas keeps the size its own code gave it. The December 1 pages draw their 3D
// figures with public/lp3d.js, which loads three.js from jsdelivr; these tests block it, so
// they check that the pages still read and work without the figure.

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

test('Security Level Triangle: a stripe or a row picks the level, and the board fits the window', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({width: 900, height: 700});
  await page.goto('/public/security-level-triangle.html');
  const heading = page.getByRole('heading', {level: 1});
  await expect(heading).toHaveText('Onsite analysis'); // yellow by default
  await expect(page.locator('body')).not.toContainText('{{');

  const red = page.locator('.row', {hasText: 'Onsite, gloved analysis'});
  const green = page.locator('.row', {hasText: 'Public anonymized'});
  await page.locator('.stripe', {hasText: 'Red'}).click();
  await expect(heading).toHaveText('Onsite, gloved analysis');
  await expect(red).toHaveAttribute('aria-pressed', 'true');
  await expect(red).toContainText('Selected');

  await green.focus();
  await page.keyboard.press('Enter');
  await expect(heading).toHaveText('Public anonymized');
  await expect(green).toBeFocused();
  await expect(red).toHaveAttribute('aria-pressed', 'false');

  // The 1280×840 board is zoomed down to fit the 900×700 window.
  const box = await page.locator('[data-dc-root] > div').boundingBox();
  expect(box.width).toBeLessThanOrEqual(900);
  expect(box.height).toBeLessThanOrEqual(700);
  expect(errors).toEqual([]);
});

const DECEMBER_1 = {
  'forkworld': 'Fork a world, not just a repo',
  'pensieve-studio': 'Edit a shared dream like a film',
  'recipitivity': 'Practice receiving well, and giving back',
  'talk-to-helios': 'Argue with Helios, and change a law',
  'happybearlandia-bioreactors': 'Place a bioreactor, and feed it a neighborhood',
  'mirrorworld': 'A notebook shaped like the world',
  'hundredfold': 'One list in, a hundred ideas out',
  'firmament': 'Every registered company, simulated',
  'holdfast': 'Hold on to the why. Let go of the how.',
  'last-chapter': 'Finish the English degree you started',
  'portmanteau-arcology': 'A city where every floor is two things at once',
  'brief-legal': 'From filing to decision in one day',
  'four-nodes': 'Four cities, one network state',
};
const offline = page => page.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/, r => r.abort());

test('December 1 landing pages read fine without three.js, with the figure labels kept hidden', async ({page}) => {
  const errors = [], warnings = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'warning' && m.text().startsWith('LP3D')) warnings.push(m.text()); });
  await offline(page);
  for (const [name, h1] of Object.entries(DECEMBER_1)) {
    warnings.length = 0;
    await page.goto(`/public/${name}.html`);
    await expect(page.getByRole('heading', {level: 1})).toHaveText(h1);
    await expect(page.locator('body')).not.toContainText('{{');
    await expect.poll(() => warnings.length).toBe(1); // LP3D says why there is no figure
    // With no figure to pin them to, the labels stay invisible instead of piling up in a corner.
    for (const label of await page.locator('[data-lab]').all()) await expect(label).toHaveCSS('opacity', '0');
  }
  expect(errors).toEqual([]);
});

test('Hundredfold: Pick one for today lights another idea, and keeps focus on the button', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await offline(page);
  await page.goto('/public/hundredfold.html');
  const pick = page.getByRole('button', {name: 'Pick one for today'});
  const lit = page.locator('p', {hasText: 'Lit now'}).locator('strong');
  await expect(lit).toHaveText(/^37\. \S/);
  const first = await lit.textContent();
  await pick.focus();
  // The pick is random, so press until it lands on a different idea.
  await expect(async () => {
    await page.keyboard.press('Enter');
    await expect(lit).not.toHaveText(first, {timeout: 100});
  }).toPass({timeout: 5000});
  await expect(lit).toHaveText(/^\d+\. \S/);
  await expect(pick).toBeFocused();
  // The figure's label (hidden until three.js draws) names the same idea.
  await expect(page.locator('[data-lab="pick"]')).toHaveText((await lit.textContent()).replace(/^\d+\. /, ''));
  expect(errors).toEqual([]);
});
