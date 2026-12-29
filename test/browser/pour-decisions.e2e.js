import {test, expect} from '@playwright/test';

// Pour Decisions (public/double-date.html): every other morning Port Veil's spy services hold an
// emergency council about Ottilie Brask's latest invention, and the player casts the deciding vote.

test('the pensieve councils take your vote, and the city texts you about it', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const card = page.locator('#card');
  const foot = page.locator('#foot');
  const sleepThroughTheDay = async () => {
    await foot.getByRole('button', {name: 'Skip to evening'}).click();
    await card.getByRole('button', {name: 'Lie low'}).click();
    await card.getByRole('button', {name: 'Sleep'}).click();
    await foot.getByRole('button', {name: 'Play ahead'}).click();
  };

  await page.goto('/public/double-date.html');
  await expect(page.locator('h1')).toHaveText('Pour Decisions');
  await expect(card.locator('#coverName')).toHaveValue('happybear'); // the default cover name
  await card.locator('#coverName').fill('Avery');
  await card.getByRole('button', {name: 'Begin'}).click();

  // Day 1: the pensieve itself.
  await expect(card).toContainText('Ottilie Brask has invented a pensieve');
  await card.getByRole('button', {name: 'Go to the council'}).click();
  await expect(card.locator('h2')).toHaveText('Grandmother builds a bowl that holds memories, wins argument');
  await expect(card).toContainText('Minutes: what do we do?');
  await expect(card).toContainText('Marlowe wants “classify it”');
  await card.locator('.opt', {hasText: 'Classify it'}).click();
  await expect(card.locator('h2')).toHaveText('Carried: Classify it');
  await expect(card).toContainText('Standing +5');
  await expect(card).toContainText('Theo, Juno and Rafi have texted you about it.');
  await card.getByRole('button', {name: 'Start the day'}).click();
  await expect(page.locator('#mStd')).toHaveText('55');

  await page.locator('#tabDos').click();
  await expect(page.locator('#vDos')).toContainText('Day 1 · The Pensieve: Classified, and kept in a basement next to a fern.');
  await expect(page.locator('#vDos')).toContainText('Next emergency council: day 3.');
  await page.locator('#tabMsgs').click();

  // Day 2 has no council; day 3 brings the ladle, and everyone has an opinion.
  await sleepThroughTheDay();
  await expect(card).not.toContainText('council');
  await card.getByRole('button', {name: 'Start the day'}).click();
  await sleepThroughTheDay();
  await expect(card).toContainText('Emergency council this morning: the ladle.');
  await expect(card).toContainText('Everyone is texting you about the ladle.');
  await card.getByRole('button', {name: 'Go to the council'}).click();
  await card.locator('.opt', {hasText: 'Tax the jars'}).click();
  await expect(card.locator('h2')).toHaveText('Carried: Tax the jars');
  await expect(card).toContainText('Theo and Juno have texted you about it.');
  await card.getByRole('button', {name: 'Start the day'}).click();

  await page.locator('#vList').getByText('Ilse', {exact: false}).first().click();
  await expect(page.locator('#msgs')).toContainText("ladled out a guard's memory of the Rembrandt incident");
  expect(errors).toEqual([]);
});

// Everyone has a pocket pensieve: a good deed a day earns forecasts from your dates' pensieves, and
// on day 2 the dinner-party memory goes missing. Witnesses are persuaded, not asked.
test('good deeds get pensieve forecasts, and witnesses can be persuaded to publish memories', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const card = page.locator('#card');
  const foot = page.locator('#foot');
  const dos = page.locator('#vDos');
  const msgs = page.locator('#msgs');
  const chip = page.locator('#chips').getByRole('button', {name: 'Ask about that night…'});
  const openContact = name => page.locator('#vList .cn', {hasText: new RegExp(`^${name}`)}).click();

  await page.goto('/public/double-date.html');
  await card.locator('#coverName').fill('Avery');
  await card.getByRole('button', {name: 'Begin'}).click();
  await expect(card).toContainText('everyone has a pocket pensieve now, you included');
  await card.getByRole('button', {name: 'Go to the council'}).click();
  await card.locator('.opt', {hasText: 'Classify it'}).click();
  await card.getByRole('button', {name: 'Start the day'}).click();

  // Day 1's first deed is the harbor cat. Rafi's pensieve loves kindness; Theo's skips to the end.
  await page.locator('#vList').getByRole('button', {name: /Your pensieve/}).click();
  await card.locator('.opt', {hasText: 'Feed the harbor cat'}).click();
  await expect(card.locator('h2')).toHaveText('You, feeding the harbor cat sardines.');
  await expect(card).toContainText('Rafi: Warm, with bread in the oven');
  await expect(card).toContainText('Theo: No change.');
  await card.getByRole('button', {name: 'Back to the day'}).click();
  await expect(page.locator('#vList')).not.toContainText('Your pensieve');

  await foot.getByRole('button', {name: 'Skip to evening'}).click();
  await card.getByRole('button', {name: 'Lie low'}).click();
  await card.getByRole('button', {name: 'Sleep'}).click();
  await foot.getByRole('button', {name: 'Play ahead'}).click();

  // Day 2: the case opens. Juno answers to conscience; Ilse needs evidence.
  await expect(card).toContainText('New case: Who drank the dinner party?');
  await expect(card).toContainText('in the Lantern basement, under the nose of a fern');
  await card.getByRole('button', {name: 'Start the day'}).click();
  await openContact('Juno');
  await chip.click();
  await expect(card.locator('h2')).toHaveText('Ask Juno about that night');
  await expect(card.locator('.opt', {hasText: 'Show evidence'})).toBeDisabled();
  await card.locator('.opt', {hasText: 'Appeal to conscience'}).click();
  await expect(msgs).toContainText('information wants to be free (this one actually does)');
  await expect(msgs).toContainText('Convinced 3 of 5');
  await chip.click();
  await card.locator('.opt', {hasText: 'Appeal to conscience'}).click();
  await expect(msgs).toContainText('In the public bowl · Juno, 2:45 a.m.');
  await expect(chip).toHaveCount(0);

  await page.getByRole('button', {name: 'Back to contacts'}).click();
  await openContact('Ilse');
  await chip.click();
  await card.locator('.opt', {hasText: 'Show evidence'}).click();
  await expect(msgs).toContainText("Juno's memory is already in the public bowl.");
  await expect(msgs).toContainText('Then mine is a footnote');
  await card.getByRole('button', {name: 'Lie low'}).click(); // that was the last text of the day
  await card.getByRole('button', {name: 'Sleep'}).click();

  await page.locator('#tabDos').click();
  await expect(dos).toContainText('Juno: poured in on day 2.');
  await expect(dos).toContainText('Ilse: convinced 3 of 5.');
  await expect(dos).toContainText('Get 2 more memories into the public bowl to name the thief.');
  await expect(dos).toContainText('Day 1 · You, feeding the harbor cat sardines. Warmest forecast: Rafi.');

  // Skip ahead to three published memories, then name the thief: wrong once, then right.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('double-date-save-v1'));
    s.mys.pub = ['juno', 'ilse', 'rafi'];
    s.mys.pubDay = {juno: 2, ilse: 2, rafi: 2};
    localStorage.setItem('double-date-save-v1', JSON.stringify(s));
  });
  await page.reload();
  await page.locator('#tabDos').click();
  await dos.getByRole('button', {name: 'Name the thief…'}).click();
  await card.locator('.opt', {hasText: 'Undertow'}).click();
  await expect(card.locator('h2')).toHaveText('Not Undertow.');
  await expect(card).toContainText('Juno heard about it. Affection −5.');
  await card.getByRole('button', {name: 'Think again'}).click();
  await expect(card.locator('.opt', {hasText: 'Undertow'})).toBeDisabled();
  await card.locator('.opt', {hasText: 'Gus Brask'}).click();
  await expect(card.locator('h2')).toHaveText('It was Gus.');
  await expect(card).toContainText('peppermint tea');
  await expect(card).toContainText('Standing +10.');
  await card.getByRole('button', {name: 'Back to the day'}).click();
  await expect(dos).toContainText('Solved on day 2.');
  await expect(page.locator('#mStd')).toHaveText('59'); // 50, +5 for the vote, −6 wrong, +10 right
  expect(errors).toEqual([]);
});
