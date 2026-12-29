import {test,expect} from '@playwright/test';

test('event-tree selection preserves dream and future labels in diagram and readable list',async({page})=>{
  await page.goto('/public/personal-event-tree.html');
  await expect(page.locator('#event-plot [data-event-id]')).toHaveCount(13);
  await page.locator('#event-plot [data-event-id="friends-best-buy"]').click();
  await expect(page.locator('#selected-kind')).toContainText('quoted account');
  await expect(page.locator('#selected-description')).toContainText('"clinical psychologist"');
  await expect(page.locator('#selected-context')).toContainText('roles and intentions described are not established');
  await expect(page.locator('.future-note')).toContainText('2027-12-10 is a future storyboard');
  await page.locator('#event-plot [data-event-id="white-space-dream"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#selected-kind')).toHaveText('Dream');
  await expect(page.locator('#selected-title')).toContainText('being crushed by a foot');
  await page.locator('#show-list').click();
  await expect(page.locator('#plot-scroll')).toBeHidden();
  await expect(page.locator('#event-list')).toBeVisible();
  await page.locator('#event-list [data-event-id="got-married"]').click();
  await expect(page.locator('#selected-title')).toHaveText('Got married');
  await expect(page.locator('#selected-date')).toHaveText('2027-12-10');
  await expect(page.locator('#selected-kind')).toHaveText('Future storyboard / imagined');
  await expect(page.locator('#selected-description')).toContainText('not presented as an actual marriage record');
  await expect(page.locator('#event-list [data-event-id="got-married"]')).toHaveAttribute('aria-pressed','true');
  await page.locator('#show-diagram').click();
  await expect(page.locator('#event-plot [data-event-id="got-married"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.future-note')).toBeVisible();
});

test('the lab task queue advances through four hours and stops at the handoff',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/public/bioreactor-neighborhood.html');
  await expect(page.locator('#shift-queue li')).toHaveCount(8);
  await expect(page.locator('#shift-clock')).toHaveText('08:00');
  await expect(page.locator('#shift-state')).toHaveText('Ready');
  await page.locator('#shift-advance').click();
  await expect(page.locator('#shift-clock')).toHaveText('08:15');
  await expect(page.locator('#shift-queue [data-status="active"]')).toHaveCount(1);
  for(let task=0;task<8;task++)await page.locator('#shift-next').click();
  await expect(page.locator('#shift-clock')).toHaveText('12:00');
  await expect(page.locator('#shift-state')).toHaveText('Complete');
  await expect(page.locator('#shift-progress')).toHaveAttribute('value','240');
  await expect(page.locator('#shift-queue [data-status="done"]')).toHaveCount(8);
  await expect(page.locator('#shift-next')).toBeDisabled();
  await expect(page.locator('#shift-advance')).toBeDisabled();
  await expect(page.locator('#shift-start')).toHaveText('Restart shift');
});

test('editing the longevity roadmap updates its bar and selected-year activity',async({page})=>{
  await page.goto('/public/longevity-clock.html');
  const evidence=page.locator('.track-bar[data-track="evidence"]');
  await expect(page.locator('.track-bar')).toHaveCount(6);
  await evidence.click();
  await page.locator('#track-start').fill('2030');
  await page.locator('#track-end').fill('2032');
  await page.locator('#track-form button[type="submit"]').click();
  await expect(evidence).toContainText('2030–2032');
  await expect(page.locator('#plan-status')).toContainText('Planning window updated');
  await page.locator('#planning-year').focus();
  await page.keyboard.press('End');
  await expect(page.locator('#planning-year-label')).toHaveText('2036');
  await expect(evidence).not.toHaveClass(/is-active/);
  for(let year=0;year<5;year++)await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#planning-year-label')).toHaveText('2031');
  await expect(evidence).toHaveClass(/is-active/);
  await page.locator('#reset-plan').click();
  await expect(evidence).toContainText('2027–2028');
  await expect(page.locator('#planning-year-label')).toHaveText('2027');
});
