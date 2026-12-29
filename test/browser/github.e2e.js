import {test, expect} from '@playwright/test';
import {FILES, FIXTURE_REPO, HISTORY, routeGitHub} from '../fixtures/github-api.js';

// GitHub's API is replayed from test/fixtures/github-api.js, so these tests never spend the
// unsigned budget (60 requests an hour per IP) and never depend on a live repository.
const map = page => page.locator('#map');
const details = requests => requests.filter(r => /\/commits\/[0-9a-f]{40}$/.test(r));
const bornIn = commits => commits.flatMap(c => c.files).filter(([, status]) => status === 'added' || status === 'renamed').length;
const setScrub = (page, value) => page.locator('#scrub').evaluate((input, v) => {
  input.value = String(v);
  input.dispatchEvent(new Event('input', {bubbles: true}));
  input.dispatchEvent(new Event('change', {bubbles: true}));
}, value);
async function clickHub(page) {
  const [x, y] = (await map(page).getAttribute('data-hub')).split(',').map(Number);
  const box = await map(page).boundingBox();
  await page.mouse.click(box.x + x, box.y + y);
}

test('GitHub visualizer maps every file, lists the commits and replays them', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const requests = [];
  await routeGitHub(page, {requests});
  await page.setViewportSize({width: 1440, height: 900});
  await page.goto('/github?repo=' + FIXTURE_REPO);
  await expect(map(page)).toHaveAttribute('data-state', 'ready');
  await expect(map(page)).toHaveAttribute('data-activity', 'ready');
  await expect(page.locator('#repo-link')).toHaveText(FIXTURE_REPO);
  await expect(page.locator('#repo-link')).toHaveAttribute('href', 'https://github.com/' + FIXTURE_REPO);
  await expect(page.locator('#stats')).toContainText(`${FILES.length} files`);
  await expect(page.locator('#stats')).toContainText('42 stars');
  await expect(page.locator('#commit-list .row')).toHaveCount(HISTORY.length);
  await expect(page.locator('#commit-list .row').first()).toContainText('Add /github: a live map of this repo (#24)');

  // The 15 newest commits replay, and the map starts after all of them.
  await expect(map(page)).toHaveAttribute('data-replay', '15/15');
  await expect(map(page)).toHaveAttribute('data-files', String(FILES.length));
  await expect(page.locator('#caption')).toContainText('Latest Add /github: a live map of this repo (#24)');
  // A first visit: repo, commits, pull requests and tree, then 15 commits' details.
  expect(details(requests)).toHaveLength(15);
  expect(requests).toHaveLength(19);
  await expect(page.locator('#budget')).toContainText('41 of 60 requests left this hour');

  // Before those 15 commits, the files they added are not on the map yet.
  await setScrub(page, 0);
  await expect(map(page)).toHaveAttribute('data-replay', '0/15');
  await expect(map(page)).toHaveAttribute('data-files', String(FILES.length - bornIn(HISTORY.slice(-15))));
  await expect(page.locator('#caption')).toContainText('Before 15 commits');
  await page.getByRole('button', {name: 'Next commit'}).click();
  await expect(map(page)).toHaveAttribute('data-replay', '1/15');
  await expect(page.locator('#caption')).toContainText('1 of 15 Rename the radar backdrop (#9)');
  await expect(page.locator('#commit-list .row.now')).toContainText('Rename the radar backdrop');
  await page.keyboard.press('ArrowRight');
  await expect(map(page)).toHaveAttribute('data-replay', '2/15');
  await page.keyboard.press('ArrowLeft');
  await expect(map(page)).toHaveAttribute('data-replay', '1/15');

  // Play runs to the end, here at 4x.
  await page.getByRole('button', {name: 'Replay speed: 1 times'}).click();
  await page.getByRole('button', {name: 'Replay speed: 2 times'}).click();
  await expect(page.getByRole('button', {name: 'Replay speed: 4 times'})).toHaveText('4×');
  await page.getByRole('button', {name: 'Replay the loaded commits'}).click();
  await expect(page.getByRole('button', {name: 'Pause the replay'})).toBeVisible();
  await expect(map(page)).toHaveAttribute('data-replay', '15/15', {timeout: 15000});
  await expect(page.getByRole('button', {name: 'Replay the loaded commits'})).toBeVisible();

  // Older commits load when asked, and join the replay.
  await page.getByRole('button', {name: 'Load 5 older commits'}).click();
  await expect(map(page)).toHaveAttribute('data-replay', '20/20');
  expect(details(requests)).toHaveLength(20);
  await expect(page.locator('#more')).toBeHidden();

  // Highlights: one commit's files, one file type, a search.
  await page.locator('#commit-list .row').filter({hasText: 'Add twelve more flags'}).hover();
  await expect(map(page)).toHaveAttribute('data-highlight', '13');
  await page.mouse.move(700, 20);
  await expect(map(page)).toHaveAttribute('data-highlight', '0');
  const images = page.locator('#legend').getByRole('button', {name: /^Images/});
  await images.click();
  await expect(images).toHaveAttribute('aria-pressed', 'true');
  await expect(map(page)).toHaveAttribute('data-highlight', String(FILES.filter(f => /\.(svg|png|webp)$/.test(f)).length));
  await images.click();
  await expect(map(page)).toHaveAttribute('data-highlight', '0');
  await page.getByLabel('Find a file').fill('world-map');
  const matches = FILES.filter(f => f.includes('world-map')).length;
  await expect(page.locator('#find-count')).toHaveText(`${matches} files match`);
  await expect(map(page)).toHaveAttribute('data-highlight', String(matches));
  await page.getByLabel('Find a file').fill('');
  await expect(map(page)).toHaveAttribute('data-highlight', '0');

  // Clicking the hub pins a card that links to the repository on GitHub.
  await clickHub(page);
  await expect(page.locator('#tip')).toContainText(`${FILES.length} files`);
  await expect(page.locator('#tip a')).toHaveAttribute('href', 'https://github.com/' + FIXTURE_REPO);
  await page.keyboard.press('Escape');
  await expect(page.locator('#tip')).toBeHidden();
  expect(errors).toEqual([]);
});

test('GitHub visualizer sorts pull requests by state and links each one to GitHub', async ({page}) => {
  await routeGitHub(page);
  await page.goto('/github?repo=' + FIXTURE_REPO);
  await expect(map(page)).toHaveAttribute('data-activity', 'ready');
  const tab = page.getByRole('tab', {name: /Pull requests/});
  await expect(tab).toContainText('25');
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#view-commits')).toBeHidden();
  const summary = page.locator('#pr-summary');
  await expect(summary.locator('[data-state=merged]')).toHaveText('21 merged');
  await expect(summary.locator('[data-state=open]')).toHaveText('1 open');
  await expect(summary.locator('[data-state=draft]')).toHaveText('1 draft');
  await expect(summary.locator('[data-state=closed]')).toHaveText('2 closed');
  await expect(page.locator('#pr-spark rect:not(.zero)')).not.toHaveCount(0);
  const rows = page.locator('#pr-list .row');
  await expect(rows).toHaveCount(25);
  await expect(rows.first()).toContainText('#25 Translate the welcome page into Spanish');
  await expect(rows.first()).toContainText('Open');
  await expect(rows.first()).toHaveAttribute('href', `https://github.com/${FIXTURE_REPO}/pull/25`);
  await expect(rows.first()).toHaveAttribute('target', '_blank');
  await expect(rows.filter({hasText: '#23 '})).toContainText('Draft');
  await expect(rows.filter({hasText: '#18 '})).toContainText('Closed');
  // A merged pull request lights up the files of its squash commit.
  await rows.filter({hasText: '#21 Add the four-app page'}).hover();
  await expect(map(page)).toHaveAttribute('data-highlight', '5');
});

test('GitHub visualizer defaults to HeliosHTML, and a quick reload costs no requests', async ({page}) => {
  const requests = [];
  await routeGitHub(page, {repo: 'adnanwahab/HeliosHTML', requests});
  await page.goto('/github');
  await expect(map(page)).toHaveAttribute('data-activity', 'ready');
  await expect(page.locator('#repo-link')).toHaveText('adnanwahab/HeliosHTML');
  await expect(page).toHaveTitle('adnanwahab/HeliosHTML · GitHub visualizer');
  expect(requests).toContain('/repos/adnanwahab/HeliosHTML');
  expect(requests.every(r => r.startsWith('/repos/adnanwahab/HeliosHTML'))).toBe(true);
  const spent = requests.length;
  await page.reload();
  await expect(map(page)).toHaveAttribute('data-activity', 'ready');
  await expect(map(page)).toHaveAttribute('data-replay', '15/15');
  await expect(page.locator('#commit-list .row')).toHaveCount(HISTORY.length);
  expect(requests).toHaveLength(spent);
});

test('GitHub visualizer explains a missing repository and a used-up hourly limit', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let limited = false;
  await routeGitHub(page, {respond: () => limited ? {
    status: 403,
    headers: {'x-ratelimit-remaining': '0'},
    body: {message: "API rate limit exceeded for 203.0.113.9. (But here's the good news: Authenticated requests get a higher rate limit.)", documentation_url: 'https://docs.github.com/rest/overview/rate-limits-for-the-rest-api'},
  } : null});
  await page.goto('/github?repo=example/missing');
  await expect(map(page)).toHaveAttribute('data-state', 'error');
  await expect(page.locator('#empty-text')).toHaveText("Can't find example/missing on GitHub. It may be private, renamed or misspelled.");
  await expect(page.locator('#status')).toHaveAttribute('data-kind', 'error');

  // Switch repositories with the form while the network is out of requests.
  limited = true;
  await page.getByLabel('Show another public repository').fill('https://github.com/' + FIXTURE_REPO + '.git');
  await page.getByRole('button', {name: 'Show', exact: true}).click();
  await expect(page).toHaveURL(new RegExp(`/github\\?repo=${FIXTURE_REPO}$`));
  await expect(map(page)).toHaveAttribute('data-state', 'error');
  await expect(page.locator('#empty-text')).toContainText('GitHub allows 60 requests an hour without sign-in, and your network has used them all.');
  await expect(page.locator('#status')).toHaveAttribute('data-kind', 'limited');
  await expect(page.locator('#budget')).toContainText('0 of 60 requests left this hour');
  await expect(page.locator('#retry')).toBeHidden();

  // A name that is not owner/repo is refused before anything is asked of GitHub.
  await page.getByLabel('Show another public repository').fill('not a repo');
  await page.getByRole('button', {name: 'Show', exact: true}).click();
  expect(await page.getByLabel('Show another public repository').evaluate(i => i.validationMessage)).toContain('owner/repo');
  await expect(page).toHaveURL(new RegExp(`/github\\?repo=${FIXTURE_REPO}$`));
  expect(errors).toEqual([]);
});

test('GitHub visualizer keeps showing what it saved when the hourly limit runs out', async ({page}) => {
  let limited = false;
  await routeGitHub(page, {respond: () => limited ? {status: 403, headers: {'x-ratelimit-remaining': '0'}, body: {message: 'API rate limit exceeded for 203.0.113.9.'}} : null});
  await page.goto('/github?repo=' + FIXTURE_REPO);
  await expect(map(page)).toHaveAttribute('data-activity', 'ready');
  // Age the saved copy past the 4-minute reuse window, then run out of requests.
  await page.evaluate(key => {
    const saved = JSON.parse(localStorage.getItem(key));
    saved.t -= 10 * 60e3;
    localStorage.setItem(key, JSON.stringify(saved));
  }, `ghviz:v1:${FIXTURE_REPO}:base`);
  limited = true;
  await page.reload();
  await expect(map(page)).toHaveAttribute('data-state', 'ready');
  await expect(page.locator('#status')).toHaveAttribute('data-kind', 'limited');
  await expect(page.locator('#status-text')).toContainText('Limited until');
  await expect(page.locator('#empty')).toBeHidden();
  await expect(map(page)).toHaveAttribute('data-files', String(FILES.length));
  await expect(map(page)).toHaveAttribute('data-replay', '15/15');
  await expect(page.locator('#commit-list .row')).toHaveCount(HISTORY.length);
});

test('Check now picks up a new commit and plays it in', async ({page}) => {
  const data = await routeGitHub(page);
  await page.goto('/github?repo=' + FIXTURE_REPO);
  await expect(map(page)).toHaveAttribute('data-activity', 'ready');
  const check = page.getByRole('button', {name: 'Check now'});
  await check.click();
  await expect(page.locator('#announce')).toHaveText(/^No new commits since /);
  await expect(page.locator('#status')).toHaveAttribute('data-kind', 'live');

  data.push({title: 'Document the GitHub visualizer', files: [['docs/github-visualizer.md', 'added', 60, 0], ['README.md', 'modified', 1, 0]]});
  await check.click();
  await expect(page.locator('#announce')).toHaveText('1 new commit');
  await expect(page.locator('#commit-list .row')).toHaveCount(HISTORY.length + 1);
  await expect(page.locator('#commit-list .row').first()).toContainText('Document the GitHub visualizer');
  await expect(map(page)).toHaveAttribute('data-replay', '16/16', {timeout: 10000});
  await expect(map(page)).toHaveAttribute('data-files', String(FILES.length + 1));
  await expect(page.locator('#stats')).toContainText(`${FILES.length + 1} files`);
  await expect(page.locator('#caption')).toContainText('Latest Document the GitHub visualizer');
});

test('GitHub visualizer fits a phone, with the panel under the map', async ({page}) => {
  await routeGitHub(page);
  await page.setViewportSize({width: 360, height: 780});
  await page.goto('/github?repo=' + FIXTURE_REPO);
  await expect(map(page)).toHaveAttribute('data-activity', 'ready');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // The type legend scrolls sideways inside the dock instead of widening the page.
  await expect(page.locator('#legend button')).toHaveCount(7);
  const stage = await map(page).boundingBox(), panel = await page.locator('.panel').boundingBox();
  expect(stage.width).toBeGreaterThan(320);
  expect(panel.y).toBeGreaterThanOrEqual(stage.y + stage.height);
  await page.getByRole('tab', {name: /Pull requests/}).click();
  await expect(page.locator('#pr-list .row')).toHaveCount(25);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
