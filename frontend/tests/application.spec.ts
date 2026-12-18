import { expect, test } from '@playwright/test';

test('all ten screens navigate and command center renders a live Pixi city', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/legacy.html');
  await expect(page.getByText('System online')).toBeVisible();
  await expect(page.locator('canvas')).toBeVisible();
  const destinations = [
    ['Live Simulation', 'Live Rescue Simulation'],
    ['Scenario Editor', 'Scenario & Map Editor'],
    ['Search Laboratory', 'Search Laboratory'],
    ['Comparison Arena', 'Algorithm Comparison'],
    ['Rescue Optimization', 'Rescue Optimization'],
    ['Resource Allocation', 'Resource Allocation'],
    ['Knowledge Base', 'Intelligent Knowledge Base'],
    ['Expert System', 'Expert System'],
    ['Mission Analytics', 'Mission Analytics'],
    ['Command Center', 'Intelligent disaster rescue simulator.'],
  ];
  for (const [link, heading] of destinations) {
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('search runs against Python and exposes actual trace and source', async ({ page }) => {
  await page.goto('/legacy.html#search');
  await page.getByText('Algorithm menu', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Algorithm', exact: true }).selectOption('bfs');
  await page.getByRole('button', { name: 'Run search' }).click();
  await expect(
    page.locator('.trace-title strong').getByText('expand node', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('bfs.py', { exact: true })).toBeVisible();
  await expect(page.locator('.active-line')).toContainText('run.expand');
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.locator('.trace-title strong').getByText('discover', { exact: true })).toBeVisible();
});

test('live mission pauses, advances a tick and resumes with a route', async ({ page }) => {
  await page.goto('/legacy.html#live');
  await page.getByText('Scenario, speed & advanced controls', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Scenario', exact: true }).selectOption('replan');
  await page.getByRole('button', { name: 'Load / restart scenario' }).click();
  await expect(page.getByRole('heading', { name: 'Dynamic Road Blockage' })).toBeVisible();
  await page.getByRole('button', { name: 'Step', exact: true }).click();
  await expect(page.getByText('T+001', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(page.getByText('replan', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeEnabled();
});

test('optimization, CSP, Prolog and expert reasoning yield real results', async ({ page }) => {
  await page.goto('/legacy.html#optimize');
  await page.getByRole('button', { name: 'Optimize route' }).click();
  await expect(page.getByRole('heading', { name: 'Convergence' })).toBeVisible();
  await page.getByRole('link', { name: 'Resource Allocation', exact: true }).click();
  await page.getByRole('button', { name: 'Solve allocation' }).click();
  await expect(page.getByText('solved · 0 backtracks')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'unit_02', exact: true }).first()).toBeVisible();
  await page.getByRole('link', { name: 'Knowledge Base', exact: true }).click();
  await page.getByRole('button', { name: 'Execute query' }).click();
  await expect(page.getByText('6 solutions')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'victim_01' }).first()).toBeVisible();
  await page.getByRole('link', { name: 'Expert System', exact: true }).click();
  await page.getByRole('button', { name: 'Run inference' }).click();
  await expect(page.getByRole('cell', { name: 'victim_01:prioritize' })).toBeVisible();
});

test('editor paints, undoes, saves and reloads a custom city', async ({ page }) => {
  await page.goto('/legacy.html#editor');
  await expect(page.getByRole('region', { name: 'Interactive city map' })).toBeVisible();
  await page.getByRole('button', { name: 'New city' }).click();
  const name = page.getByRole('textbox', { name: 'Scenario name' });
  await expect(name).toHaveValue('New City');
  await name.fill('Browser Verification City');
  await expect(name).toHaveValue('Browser Verification City');
  await page.getByLabel('Terrain', { exact: true }).selectOption('hospital');
  await page.getByRole('button', { name: 'Apply brush' }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(name).toHaveValue('Browser Verification City');
  const save = page.waitForResponse(
    (response) => response.request().method() === 'POST' && response.url().endsWith('/api/scenarios'),
  );
  await page.getByRole('button', { name: 'Save scenario' }).click();
  expect((await save).request().postDataJSON().name).toBe('Browser Verification City');
  await expect(page.getByRole('status')).toContainText('Scenario saved');
  await expect(
    page.getByRole('combobox', { name: 'Scenario', exact: true }).locator('option:checked'),
  ).toHaveText('Browser Verification City');
});

test('disconnected state is surfaced without fabricated live values', async ({ page }) => {
  await page.routeWebSocket('**/ws', (socket) => socket.close());
  await page.goto('/legacy.html');
  await expect(page.getByText('Backend disconnected')).toBeVisible();
  await expect(page.getByText('Awaiting backend').first()).toBeVisible();
});

test('weighted comparison and analytics report the actual cheapest route', async ({ page }) => {
  await page.goto('/legacy.html#compare');
  await page.getByRole('button', { name: 'Compare algorithms' }).click();
  const results = page.getByRole('heading', { name: 'Experiment results' }).locator('..').locator('..');
  await expect(results.getByRole('row').filter({ hasText: /ucs/ })).toContainText('8');
  await expect(results.getByRole('row').filter({ hasText: /astar/ })).toContainText('8');
  await page.getByRole('link', { name: 'Mission Analytics', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Recent pathfinding performance' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Export CSV' }).click();
  expect((await download).suggestedFilename()).toBe('rescueroute-reports.csv');
});

test('genetic fitness, backward proof and Prolog source are available', async ({ page }) => {
  await page.goto('/legacy.html#optimize');
  const optimize = page.getByRole('button', { name: 'Optimize route' });
  await expect(optimize).toBeEnabled();
  const method = page.getByRole('combobox', { name: 'Optimization method' });
  await method.selectOption('genetic_algorithm');
  await expect(method).toHaveValue('genetic_algorithm');
  const executed = page.waitForResponse('**/api/optimization');
  await optimize.click();
  expect((await (await executed).json()).algorithm).toBe('genetic_algorithm');
  await page.getByRole('combobox', { name: 'Convergence metric' }).selectOption('fitness');
  await expect(page.getByText('Population and fitness', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Expert System', exact: true }).click();
  await page.getByRole('combobox', { name: /Inference mode/ }).selectOption('backward');
  await page.getByRole('button', { name: 'Run inference' }).click();
  await expect(page.locator('.proof').getByText('proved', { exact: true }).first()).toBeVisible();
  await page.getByRole('combobox', { name: /Inference mode/ }).selectOption('prolog');
  await page.getByRole('button', { name: 'Run inference' }).click();
  await expect(page.getByText('expert.pl', { exact: true })).toBeVisible();
  await expect(page.getByText('priority(critical, 1).', { exact: false })).toBeVisible();
});

test('complete disaster mission delivers four victims and writes the mission report', async ({
  page,
}) => {
  await page.goto('/legacy.html#live');
  await page.getByText('Scenario, speed & advanced controls', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Scenario', exact: true }).selectOption('complete');
  await page.getByRole('button', { name: 'Load / restart scenario' }).click();
  await expect(page.getByRole('heading', { name: 'Complete Disaster Mission' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Simulation speed' }).selectOption('5');
  await page.getByRole('button', { name: 'Start mission' }).click();
  await expect(page.getByText('Mission concluded.', { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('T+031', { exact: true }).first()).toBeVisible();
  await page.getByRole('link', { name: 'Command Center', exact: true }).click();
  await expect(page.getByText('4 of 4 victims', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Mission Analytics', exact: true }).click();
  await expect(
    page
      .locator('summary')
      .getByText(/mission ·/)
      .first(),
  ).toBeVisible();
});
