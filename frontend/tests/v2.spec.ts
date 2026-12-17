import { expect, test } from '@playwright/test';

test('fresh city launcher starts the flagship and plays real plans before dispatch', async ({
  page,
}) => {
  await page.goto('/legacy.html');
  await expect(
    page.getByRole('heading', { name: /Intelligent disaster rescue simulator/ }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Preview Urban Fire' })).toBeVisible();
  await page.getByRole('button', { name: 'Start rescue mission', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Central City Disaster Response', exact: true }),
  ).toBeVisible();
  const request = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/simulation') &&
      response.request().postDataJSON()?.action === 'prepare',
  );
  await page.getByRole('button', { name: 'Run AI', exact: true }).click();
  const plan = await (await request).json();
  expect(plan.tick).toBe(0);
  expect(Object.keys(plan.plans)).toHaveLength(3);
  expect(plan.plans.medic_01.trace.length).toBeGreaterThan(2);
  await expect(page.getByRole('button', { name: 'Start mission', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Show final route', exact: true }).click();
  await expect(page.getByText('Route ready to review', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Step', exact: true }).click();
  await expect(page.getByText('T+001', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Step', exact: true }).click();
  await expect(page.getByText(/held position for one tick/).first()).toBeVisible();
});

test('guided steps open a scoped algorithm and the real source inspector', async ({ page }) => {
  await page.goto('/legacy.html');
  await page.getByRole('link', { name: 'Start guided demonstration' }).click();
  await page.getByRole('link', { name: 'Next Demonstration' }).click();
  await expect(page.getByRole('heading', { name: 'Breadth-first search', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'BFS Fewest moves', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page
    .getByRole('region', { name: 'Guided demonstration' })
    .getByRole('button', { name: 'View Python Code' })
    .click();
  await expect(page.getByRole('dialog').getByText('bfs.py', { exact: true })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(
    page.locator('.trace-title strong').getByText('expand node', { exact: true }),
  ).toBeVisible();
});

test('direct city tools place an incident and keep the centralized grid in sync', async ({
  page,
  request,
}) => {
  await request.post('/api/simulation', {
    data: { action: 'load', scenario: await (await request.get('/api/scenarios/basic')).json() },
  });
  await page.goto('/legacy.html#live');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  const area = (await canvas.boundingBox())!;
  await page.getByRole('button', { name: 'Roadblock', exact: true }).click();
  await page.mouse.click(area.x + area.width / 2, area.y + area.height / 2);
  await expect(page.getByText(/Blockage reported at/).first()).toBeVisible();
  expect(
    (await (await request.get('/api/simulation')).json()).incidents.some(
      (item: { kind: string }) => item.kind === 'blockage',
    ),
  ).toBeTruthy();
});
