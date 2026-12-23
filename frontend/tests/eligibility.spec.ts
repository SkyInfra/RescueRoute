import { expect, test } from '@playwright/test';

test('Swabi ambulance eligibility agrees with rejection explanations', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 25000 });
  await page.locator('.region-selector>button').click();
  await page.getByLabel('Search cities').fill('Swabi');
  await page.getByRole('button', { name: 'Swabi Offline routing' }).click();
  await expect(page).toHaveTitle(/Swabi/, { timeout: 25000 });
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 25000 });
  const work = (name: string) =>
    page
      .getByRole('navigation', { name: 'Workspaces' })
      .getByRole('button', { name, exact: true })
      .click();
  await work('Scenario Builder');
  await page.getByLabel('Required vehicle').selectOption('ambulance');
  await page.getByLabel('Required equipment').selectOption('medical');
  await page.getByLabel('Simulated victims').fill('2');
  await page.getByLabel('Hospital transport').check();
  await page.getByLabel('Capacity', { exact: true }).fill('3');
  await work('Reasoning');
  const mode = page.getByLabel('Reasoning mode');
  await expect(mode).not.toContainText('Prolog');
  const bindings = page.locator('details').filter({ hasText: 'Unification bindings' }).locator('pre');
  const rejected = page.locator('details').filter({ hasText: 'Why resources were rejected' });
  for (const query of [
    'eligibility',
    'recommendations',
    'connections',
    'reachable_locations',
    'forward',
    'backward',
  ]) {
    await mode.selectOption(query);
    const response = page.waitForResponse('**/api/geo/reason*');
    await page.getByRole('button', { name: 'Run reasoning' }).click();
    const reply = await response;
    expect(reply.ok()).toBeTruthy();
    expect(reply.request().postDataJSON().scenario.units[0].capacity).toBe(3);
    if (query === 'eligibility' || query === 'recommendations') {
      await expect(bindings).toContainText('medic_01');
      await expect(bindings).toContainText('accident_01');
      await expect(bindings).not.toContainText('rescue_02');
      await expect(rejected).toContainText(/rescue 02 · wrong vehicle type/i);
    } else if (query === 'connections' || query === 'reachable_locations') {
      await expect(bindings).toContainText('rescue_02');
      await expect(rejected).toHaveCount(0);
    } else {
      await expect(page.getByText('Working memory and proof', { exact: true })).toBeVisible();
      await expect(rejected).toContainText(/rescue 02 · wrong vehicle type/i);
    }
  }
});
