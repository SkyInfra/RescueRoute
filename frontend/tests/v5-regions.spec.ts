import { expect, test, type Page, type TestInfo } from '@playwright/test';

test.use({ video: process.env.RESCUEROUTE_RECORD_GEO === '1' ? 'on' : 'off' });

async function work(page: Page, name: string) {
  await page
    .getByRole('navigation', { name: 'Workspaces' })
    .getByRole('button', { name, exact: true })
    .click();
}
async function capture(page: Page, info: TestInfo, name: string) {
  await page.locator('.panel-scroll').evaluate((el) => {
    el.scrollTop = 0;
  });
  await page.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' });
}
async function pickCity(page: Page, name: string) {
  await page.locator('.region-selector>button').click();
  await page.getByLabel('Search cities').fill(name);
  await page
    .locator('.region-options')
    .getByRole('button', { name: new RegExp(`^${name} Offline routing$`) })
    .click();
  await expect(page.locator('.region-selector>button')).toHaveText(name, { timeout: 30_000 });
  await expect(page.locator('[data-map-loaded=true]').first()).toBeVisible({ timeout: 25_000 });
}

test('Pakistan offline overview, connected corridor and switching city packs', async ({
  page,
}, info) => {
  test.setTimeout(145_000);
  const errors: string[] = [];
  const external: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1' || !url.hostname) return route.continue();
    external.push(url.href);
    return route.abort();
  });
  await page.goto('/#operations');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible();
  await page.locator('.region-selector>button').click();
  await page.getByRole('button', { name: 'Browse Pakistan' }).click();
  await expect(page.locator('.country-pin').getByText('Rawalpindi', { exact: true })).toBeVisible();
  await expect(page.getByText('Loading geography…')).toHaveCount(0, { timeout: 20000 });
  await page.screenshot({ path: info.outputPath('01-pakistan.png') });
  await page.getByRole('button', { name: 'Return to workspace' }).click();
  await pickCity(page, 'Islamabad');
  const trip = page.waitForResponse('**/api/geo/intercity?*');
  await page.getByRole('button', { name: 'Route Islamabad ↔ Rawalpindi' }).click();
  const response = await trip;
  expect(response.ok()).toBeTruthy();
  const data = await response.json();
  expect(data.route.distance_m).toBeGreaterThan(10_000);
  await expect(page.getByRole('region', { name: 'Final algorithm output' })).toContainText('A*');
  await expect(page.getByRole('button', { name: 'Route', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await capture(page, info, '02-connected-metro');

  for (const city of ['Lahore', 'Karachi', 'Swabi']) {
    await pickCity(page, city);
    await work(page, 'Search Lab');
    const reply = page.waitForResponse('**/api/geo/search*');
    await page.getByRole('button', { name: 'Run algorithm' }).click();
    const [route] = await (await reply).json();
    expect(route.status).toBe('found');
    expect(route.region).toBe(city.toLowerCase());
    await expect(page.getByRole('button', { name: 'Route', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await capture(page, info, `03-${city.toLowerCase()}`);
  }

  await work(page, 'Operations');
  const facilities = page.waitForResponse('**/api/geo/hospitals?*');
  await page.getByRole('button', { name: 'Compare mapped hospitals' }).click();
  expect((await facilities).ok()).toBeTruthy();
  await expect(page.getByText('Lowest estimated travel time')).toBeVisible();
  await page.getByLabel('Find a mapped location').fill('hospital');
  await expect(page.locator('.facility-results button').first()).toBeVisible();
  await page.locator('.region-selector>button').click();
  await page.getByRole('button', { name: 'Manage routing datasets' }).click();
  const mgr = page.getByRole('dialog', { name: 'Routing dataset manager' });
  await expect(mgr.getByText('Swabi', { exact: true })).toBeVisible();
  await mgr
    .locator('.dataset-list>div')
    .filter({ hasText: 'Swabi' })
    .getByRole('button', { name: 'Verify' })
    .click();
  await expect(mgr.getByText('Pack verified.')).toBeVisible();
  await expect(mgr.getByText(/2,508 intersections/)).toBeVisible();
  await expect.poll(() => errors).toEqual([]);
  expect(external).toEqual([]);
});

test('visible actual algorithm outputs, replay and exports', async ({ page }, info) => {
  test.setTimeout(115_000);
  await page.goto('/#operations');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible();
  await work(page, 'Search Lab');
  const final = page.getByRole('region', { name: 'Final algorithm output' });
  for (const algorithm of ['bfs', 'dfs', 'ids', 'ucs', 'astar']) {
    await page.getByLabel('Algorithm', { exact: true }).selectOption(algorithm);
    const response = page.waitForResponse('**/api/geo/search*');
    await page.getByRole('button', { name: 'Run algorithm' }).click();
    const [run] = await (await response).json();
    expect(run.status).toBe('found');
    expect(run.trace.length).toBeGreaterThan(2);
    await expect(final).toContainText(`${run.path_length} road segments`);
    await expect(final).toContainText(String(run.expanded));
    await page.getByRole('button', { name: 'Pause replay' }).click();
    await page.getByRole('slider', { name: 'Replay position' }).fill('25');
    await page.getByRole('button', { name: 'Previous step', exact: true }).click();
    await expect(page.getByRole('slider', { name: 'Replay position' })).toHaveValue('24');
    await final.getByRole('button', { name: 'Inspect source' }).click();
    await expect(page.locator('.source-lines')).toContainText(`def ${algorithm}`);
    await page.getByRole('button', { name: 'Close AI source' }).click();
    await expect(page.getByRole('button', { name: 'Route', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await capture(page, info, `search-${algorithm}`);
  }
  const download = page.waitForEvent('download');
  await final.getByRole('button', { name: 'Export result' }).click();
  expect((await download).suggestedFilename()).toBe('rescueroute-execution.json');
  await page.getByLabel('Algorithm', { exact: true }).selectOption('ids');
  await page.getByLabel('IDS depth limit').fill('1');
  await page.getByRole('button', { name: 'Run algorithm' }).click();
  await expect(final).toContainText('depth limit');

  await work(page, 'Optimization');
  for (const method of ['hill_climbing', 'genetic_algorithm']) {
    await page.getByLabel('Optimization method').selectOption(method);
    const response = page.waitForResponse('**/api/geo/optimize*');
    await page.getByRole('button', { name: 'Run optimization' }).click();
    const result = await (await response).json();
    expect(result.best_cost).toBeLessThanOrEqual(result.initial_cost);
    await expect(final).toContainText('Measured change');
    await capture(page, info, method);
  }
  await work(page, 'Allocation');
  await page.getByRole('button', { name: 'Run CSP' }).click();
  await expect(final).toContainText('rescue 02');
  await capture(page, info, 'csp');
  await work(page, 'Reasoning');
  for (const mode of ['eligibility', 'forward', 'backward']) {
    await page.getByLabel('Reasoning mode').selectOption(mode);
    const response = page.waitForResponse('**/api/geo/reason*');
    await page.getByRole('button', { name: 'Run reasoning' }).click();
    expect((await response).ok()).toBeTruthy();
    await expect(final).toBeVisible();
    if (mode === 'backward') await final.getByText('Why this decision?').click();
    await capture(page, info, mode);
  }
  await work(page, 'Reports');
  await expect(page.getByText('Execution history', { exact: true })).toBeVisible();
  await page.locator('.history-list button').first().click();
  await expect(page.getByText('Selected execution', { exact: true })).toBeVisible();
  await capture(page, info, 'execution-history');
});
