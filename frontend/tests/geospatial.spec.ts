import { writeFile } from 'node:fs/promises';
import { expect, test, type Page, type TestInfo } from '@playwright/test';

test.use({ video: process.env.RESCUEROUTE_RECORD_GEO === '1' ? 'on' : 'off' });

async function capture(page: Page, info: TestInfo, name: string) {
  await page.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' });
}
async function workspace(page: Page, name: string) {
  await page
    .getByRole('navigation', { name: 'Workspaces' })
    .getByRole('button', { name, exact: true })
    .click();
}

test('Islamabad offline flagship with geographical AI and all eight workspaces', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const evidence: Record<string, unknown> = {};
  const reporting = process.env.RESCUEROUTE_FINAL_EVIDENCE === '1';
  const external: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (!['127.0.0.1', 'localhost', ''].includes(url.hostname)) {
      external.push(url.href);
      return route.abort();
    }
    return route.continue();
  });
  await page.setViewportSize(reporting ? { width: 1440, height: 900 } : { width: 1280, height: 800 });
  await page.goto('/#operations');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 18000 });
  await expect(page.getByText('Backend connected')).toBeVisible();
  await expect(page.getByText('Offline map cached')).toBeVisible();
  await capture(page, info, '01-operations');
  await page.getByRole('button', { name: 'Run AI demonstration' }).click();
  await expect(page.getByText('Orient on the map')).toBeVisible();
  await page.getByRole('button', { name: 'Next stage' }).click();
  await expect(page.getByRole('heading', { name: 'Reasoning' })).toBeVisible();
  await page.getByRole('button', { name: 'Close guided demo' }).click();
  const eligibility = page.waitForResponse('**/api/geo/reason*');
  await page.getByRole('button', { name: 'Run reasoning' }).click();
  evidence.eligibility = await (await eligibility).json();
  await expect(page.getByRole('heading', { name: 'Python knowledge base', exact: true })).toBeVisible();
  await expect(page.getByText(/required equipment missing/).first()).toBeVisible();
  await capture(page, info, '06-reasoning');
  for (const mode of ['reachable_locations', 'recommendations', 'forward', 'backward']) {
    await page.getByLabel('Reasoning mode').selectOption(mode);
    const response = page.waitForResponse('**/api/geo/reason*');
    await page.getByRole('button', { name: 'Run reasoning' }).click();
    const result = await response;
    expect(result.ok()).toBeTruthy();
    evidence[mode] = await result.json();
    if (reporting) await capture(page, info, `reason-${mode}`);
  }

  await workspace(page, 'Allocation');
  const csp = page.waitForResponse('**/api/geo/allocation*');
  await page.getByRole('button', { name: 'Run CSP' }).click();
  evidence.csp = await (await csp).json();
  await expect(page.getByText(/solved · .* backtracks/)).toBeVisible();
  await expect(page.getByRole('cell', { name: 'rescue 02' }).last()).toBeVisible();
  await capture(page, info, '05-allocation');

  await workspace(page, 'Search Lab');
  for (const method of ['bfs', 'dfs', 'ids', 'ucs', 'astar']) {
    await page.getByLabel('Algorithm', { exact: true }).selectOption(method);
    const response = page.waitForResponse('**/api/geo/search');
    await page.getByRole('button', { name: 'Run algorithm' }).click();
    const [result] = await (await response).json();
    expect(result.status).toBe('found');
    evidence[method] = result;
    expect(
      result.trace.some(
        (frame: { event: string; edge_id?: string }) => frame.event === 'expand_node' && frame.edge_id,
      ),
    ).toBeTruthy();
    if (reporting && method !== 'astar') {
      await page.getByRole('slider', { name: 'Replay position' }).fill('45');
      await capture(page, info, `map-${method}`);
    }
    if (method === 'astar') {
      await page.getByRole('button', { name: 'Pause replay' }).click();
      await page.getByRole('slider', { name: 'Replay position' }).fill('50');
      await expect(page.locator('.trace-title')).toBeVisible();
      await page.getByRole('button', { name: 'View AI code' }).click();
      await expect(page.locator('.source-lines')).toContainText('def astar');
      await expect(page.locator('.line-active')).toHaveCount(1);
      await capture(page, info, '02-search-code');
      await page.getByRole('button', { name: 'Close AI source' }).click();
      await expect(page.getByRole('button', { name: 'Route', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await capture(page, info, '02-search-route');
    }
  }
  await workspace(page, 'Compare');
  await page.getByRole('button', { name: 'Run comparison' }).click();
  await expect(page.locator('.map-comparison-item')).toHaveCount(3);
  // Each WebGL map signals idle independently while the comparison is playing.
  await expect(page.locator('.map-comparison-item [data-map-loaded=true]')).toHaveCount(3, {
    timeout: 18_000,
  });
  await page.getByRole('button', { name: 'Pause replay' }).click();
  await page.getByRole('slider', { name: 'Replay position' }).fill('100');
  await capture(page, info, '03-comparison');

  await workspace(page, 'Optimization');
  for (const method of ['hill_climbing', 'genetic_algorithm']) {
    await page.getByLabel('Optimization method').selectOption(method);
    const response = page.waitForResponse('**/api/geo/optimize');
    await page.getByRole('button', { name: 'Run optimization' }).click();
    const result = await (await response).json();
    expect(result.best_cost).toBeLessThan(result.initial_cost);
    evidence[method] = result;
    if (reporting && method === 'hill_climbing') {
      await expect(page.getByText('Measured visit-order cost')).toBeVisible();
      await capture(page, info, 'hill-climbing');
    }
    if (method === 'genetic_algorithm') {
      expect(result.trace.map((frame: { event: string }) => frame.event)).toEqual(
        expect.arrayContaining(['crossover', 'mutation', 'survivors']),
      );
      await expect(page.getByText('Measured visit-order cost')).toBeVisible();
      await capture(page, info, '04-optimization');
    }
  }

  if (reporting) await writeFile(info.outputPath('laboratory.json'), JSON.stringify(evidence));
  await workspace(page, 'Scenario Builder');
  await page.getByRole('button', { name: 'Set location', exact: true }).click();
  await page.locator('.maplibregl-canvas').click({ position: { x: 540, y: 350 } });
  await expect(page.getByText(/Snapped to road intersection/)).toBeVisible();
  await page.getByRole('button', { name: 'Save locally' }).click();
  await expect(page.getByText('Scenario saved locally.')).toBeVisible();
  await page.locator('.panel-scroll').evaluate((el) => {
    el.scrollTop = 0;
  });
  await capture(page, info, '07-scenario');
  await page.getByRole('button', { name: 'Restore flagship scenario' }).click();
  await expect(page.getByText('Flagship scenario loaded.')).toBeVisible();

  await workspace(page, 'Operations');
  await page.getByRole('button', { name: 'Prepare route' }).click();
  await expect(page.locator('.mission-readout')).toContainText('ready');
  const state = page.locator('.mission-readout');
  const before = await state.getAttribute('data-position');
  await page.getByRole('button', { name: 'Dispatch vehicle' }).click();
  await expect.poll(() => state.getAttribute('data-position')).not.toBe(before);
  const closure = page.getByLabel('Close a segment on the remaining route');
  await closure.selectOption('1674164806:5136463888:0');
  await expect(state).toContainText('held');
  await expect(page.getByText('Route recalculation', { exact: true })).toBeVisible();
  await capture(page, info, '09-active-replan');
  await page.getByRole('button', { name: 'Resume vehicle' }).click();
  await expect(state).toContainText('complete', { timeout: 60_000 });
  await expect(page.getByRole('region', { name: 'Mission outcome' })).toContainText(
    'Simulated hospital transport complete.',
  );
  await capture(page, info, '10-hospital-arrival');
  await workspace(page, 'Reports');
  await expect(page.getByText(/mission ·/).first()).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  expect((await download).suggestedFilename()).toBe('rescueroute-reports.json');
  await capture(page, info, '08-reports');
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('MacBook and phone map layout remains operable', async ({ page }, info) => {
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto('/#operations');
    await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 18000 });
    await expect(page.getByRole('heading', { name: 'Emergency operations' })).toBeVisible();
    const bounds = await page.getByRole('region', { name: 'Islamabad geographical map' }).boundingBox();
    expect(bounds?.width).toBeGreaterThan(width * 0.95);
    expect(bounds?.height).toBeGreaterThan(height * (width === 1280 ? 0.8 : 0.45));
    await capture(page, info, `layout-${width}`);
    await page.getByRole('button', { name: 'Collapse AI decision panel' }).click();
    await expect(page.getByRole('heading', { name: 'Emergency operations' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Open AI decision panel' }).click();
    await expect(page.getByRole('heading', { name: 'Emergency operations' })).toBeVisible();
  }
});
