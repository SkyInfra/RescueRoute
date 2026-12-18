import { expect, test } from '@playwright/test';

test('result appears in view, stays visible during replay, and clears on input change', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#search');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 18000 });
  const reply = page.waitForResponse('**/api/geo/search');
  await page.getByRole('button', { name: 'Run algorithm' }).click();
  const [run] = await (await reply).json();
  const output = page.getByRole('region', { name: 'Final algorithm output' });
  await expect(output).toBeInViewport({ ratio: 0.45 });
  await expect(output).toContainText('Route found');
  await expect(output).toContainText(String(run.expanded));
  await expect(output).toContainText(`${run.path_length} road segments`);
  await expect(page.getByRole('button', { name: 'Route', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Pause replay' }).click();
  await expect(output).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss final output' }).click();
  await expect(output).toHaveCount(0);
  await page.getByRole('button', { name: 'View result', exact: true }).click();
  await expect(output).toBeVisible();
  await page.screenshot({ path: info.outputPath('result-visible.png') });
  await page.getByLabel('Objective', { exact: true }).selectOption('distance');
  await expect(output).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Route', exact: true })).toBeDisabled();
});

test('failure and cancelled responses replace previous results and allow retry', async ({
  page,
}, info) => {
  await page.goto('/#search');
  await expect(page.getByRole('button', { name: 'Run algorithm' })).toBeVisible();
  await page.getByRole('button', { name: 'Run algorithm' }).click();
  const out = page.getByRole('region', { name: 'Final algorithm output' });
  await expect(out).toContainText('Route found');
  // Test the browser's error contract independently of the worker cancellation timing.
  let complete!: () => void;
  const pause = new Promise<void>((resolve) => {
    complete = resolve;
  });
  await page.route('**/api/geo/search', async (route) => {
    await pause;
    await route.fulfill({
      status: 409,
      headers: { 'X-Execution-Outcome': 'cancelled' },
      json: { detail: 'AI job cancelled.' },
    });
  });
  await page.route('**/api/jobs/*/cancel', async (route) => {
    await route.fulfill({ status: 200, json: { status: 'cancelling' } });
    complete();
  });
  await page.getByRole('button', { name: 'Run algorithm' }).click();
  await expect(out).toHaveCount(0);
  await page.getByRole('button', { name: 'Cancel job' }).click();
  await expect(page.getByRole('alert').getByRole('heading', { name: 'Cancelled' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run algorithm' })).toBeEnabled();
  await page.screenshot({ path: info.outputPath('cancelled.png') });
  await page.unroute('**/api/geo/search');
  await page.getByLabel('Algorithm', { exact: true }).selectOption('ids');
  await page.getByLabel('IDS depth limit').fill('0');
  await page.getByRole('button', { name: 'Run algorithm' }).click();
  await expect(out).toContainText('Depth limit reached');
  await expect(page.getByRole('button', { name: 'Run algorithm' })).toBeEnabled();
});

test('saved executions can be pinned and compared without rerunning them', async ({ page }, info) => {
  await page.goto('/#search');
  const output = page.getByRole('region', { name: 'Final algorithm output' });
  for (const algorithm of ['ucs', 'astar']) {
    await page.getByLabel('Algorithm', { exact: true }).selectOption(algorithm);
    await page.getByRole('button', { name: 'Run algorithm' }).click();
    await expect(
      output.getByRole('heading', { name: algorithm === 'ucs' ? 'UCS' : 'A*', exact: true }),
    ).toBeVisible();
  }
  await page.getByRole('button', { name: 'Reports', exact: true }).click();
  const history = page.locator('.history-list');
  await history
    .getByRole('button', { name: /^astar · found/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Pin for comparison' }).click();
  await history
    .getByRole('button', { name: /^ucs · found/ })
    .first()
    .click();
  const comparison = page.getByRole('region', { name: 'Saved run comparison' });
  await expect(comparison).toContainText('same endpoints, dataset and road conditions');
  await expect(comparison.getByRole('row')).toHaveCount(3);
  await comparison.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('saved-run-comparison.png') });
});

test('loss and restoration of the live socket are visible while the local map remains usable', async ({
  page,
}) => {
  let closeFirst: (() => void) | undefined;
  await page.routeWebSocket(/\/api\/geo\/ws\?region=park-road/, (route) => {
    route.connectToServer();
    closeFirst ??= () => route.close({ code: 1012, reason: 'Test restart' });
  });
  await page.goto('/#operations');
  await expect(page.getByText('Backend connected')).toBeVisible();
  closeFirst?.();
  await expect(page.getByText('Live connection lost · retrying')).toBeVisible();
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible();
  await expect(page.getByText('Backend connected')).toBeVisible();
});

test('geolocation permission and layer controls are explicit, with recovery outside the pack', async ({
  page,
}) => {
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 33.6501, longitude: 73.1579 });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#operations');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible();
  const map = page.getByRole('region', { name: 'Islamabad geographical map' });
  await map.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByLabel('Map style', { exact: true }).selectOption('dark');
  await page.getByLabel('Map style', { exact: true }).selectOption('analysis');
  await page.getByLabel('Map style', { exact: true }).selectOption('street');
  const legend = page.getByLabel('Map legend');
  for (const name of ['Hospitals', 'Visited roads', 'Waiting to explore']) {
    const toggle = legend.getByRole('button', { name, exact: true });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  }
  await page.getByRole('button', { name: 'Use my location', exact: true }).click();
  await expect(page.getByText('Your current location', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss location' }).click();
  await page.getByRole('textbox', { name: 'Find a mapped location' }).fill('0, 0');
  await page.getByRole('button', { name: 'Go to coordinates (latitude, longitude)' }).click();
  await page.getByRole('button', { name: 'Use as origin', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('No mapped road vertex');
  await page.getByRole('button', { name: 'Dismiss location' }).click();
  await page.getByRole('button', { name: 'Reset map view' }).click();
});
