import { expect, test } from '@playwright/test';

const workspaces = [
  'Autonomous',
  'Operations',
  'Search Lab',
  'Compare',
  'Optimization',
  'Allocation',
  'Reasoning',
  'Scenario Builder',
  'Reports',
];

test('projector, laptop and desktop workspaces render inside the viewport', async ({ page }, info) => {
  test.setTimeout(105_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 18000 });
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    for (const name of workspaces) {
      const button = page
        .getByRole('navigation', { name: 'Workspaces' })
        .getByRole('button', { name, exact: true });
      await button.click();
      await expect(button).toHaveAttribute('aria-current', 'page');
      expect(await page.locator('body').evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(width);
      const rect = await page.getByRole('complementary', { name: 'AI decision panel' }).boundingBox();
      expect(rect).not.toBeNull();
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
      if (process.env.RESCUEROUTE_FINAL_EVIDENCE === '1') {
        await page.screenshot({
          path: info.outputPath(`${width}-${name.toLowerCase().replaceAll(' ', '-')}.jpg`),
          quality: 86,
        });
      }
    }
  }
  await page.getByRole('button', { name: 'Autonomous', exact: true }).click();
  await expect(page.locator('.roster-status')).toContainText(/\d+ active · \d+ available/);
  await page.getByRole('button', { name: 'Presentation', exact: true }).click();
  await page.getByText('Classroom scenarios').click();
  const response = page.waitForResponse('**/api/geo/reason*');
  await page.getByRole('button', { name: 'Run expert reasoning' }).click();
  expect((await response).ok()).toBe(true);
  await expect(page.getByRole('heading', { name: 'Python knowledge base', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
