import { expect, test } from '@playwright/test';

test.use({
  viewport: { width: 1280, height: 800 },
  video: process.env.RESCUEROUTE_RECORD_AUTO === '1' ? 'on' : 'off',
});

test.afterEach(async ({ request }) => {
  const list = await request.get('/api/geo/autonomous?region=park-road');
  if (!list.ok()) return;
  for (const item of await list.json()) {
    if (['analyzing', 'moving', 'paused', 'unreachable'].includes(item.status)) {
      await request.post(`/api/geo/autonomous/${item.id}/control`, { data: { action: 'stop' } });
    }
  }
});

test('offline autonomous Islamabad incident dispatches, replans and exports its report', async ({
  page,
}, info) => {
  test.setTimeout(100_000);
  const outside: string[] = [];
  await page.route('**/*', (request) => {
    if (new URL(request.request().url()).hostname === '127.0.0.1') return request.continue();
    outside.push(request.request().url());
    return request.abort();
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Autonomous Emergency Response' })).toBeVisible();
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible();
  expect(
    await page
      .getByRole('navigation', { name: 'Workspaces' })
      .evaluate((header) => header.scrollWidth <= header.clientWidth),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath('01-autonomous-intake.png') });
  await page.getByRole('button', { name: 'Autonomous AI Emergency Response — Islamabad' }).click();
  await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Emergency response searches' })).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Autonomous mission status' })
      .getByText('Islamabad Medical Complex', { exact: true }),
  ).toBeVisible();
  const search = page.getByRole('heading', { name: 'Emergency response searches' }).locator('..');
  await expect(search.getByRole('row')).toHaveCount(6);
  await search.getByRole('button', { name: 'DFS', exact: true }).click();
  await expect(search.getByRole('button', { name: 'DFS', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await search.getByRole('button', { name: 'Inspect recorded search source' }).click();
  await expect(page.locator('.source-lines')).toContainText('def dfs');
  await expect(page.locator('.source-lines .line-active')).toHaveCount(1);
  await page.screenshot({ path: info.outputPath('02-autonomous-python.png') });
  await page.getByRole('button', { name: 'Close AI source' }).click();
  await page.getByRole('button', { name: 'Clear candidate overlay' }).click();
  await page.getByText('Introduce a simulated road disruption').click();
  await page.getByLabel('Road segment').selectOption('1674164806:5136463888:0');
  const replan = page.waitForResponse('**/autonomous/*/disrupt');
  await page.getByRole('button', { name: 'Close road', exact: true }).click();
  const changed = await (await replan).json();
  expect(changed.status).toBe('moving');
  expect(changed.motion.replan.replacement.edge_ids).not.toEqual(
    changed.motion.replan.previous.edge_ids,
  );
  await expect(page.getByLabel('Road replanning result')).toContainText('updated');
  await page.screenshot({ path: info.outputPath('03-autonomous-replan.png') });
  await page.getByLabel('Simulation speed').selectOption('4');
  await expect(page.getByRole('heading', { name: 'Mission complete' })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole('heading', { name: 'Hospital transport searches' })).toBeVisible();
  const completed = page.getByRole('button', { name: 'Export mission report' });
  const download = page.waitForEvent('download');
  await completed.click();
  const file = await (await download).path();
  const { readFile, writeFile } = await import('node:fs/promises');
  const output = await readFile(file, 'utf8');
  await writeFile(info.outputPath('islamabad-mission.json'), output);
  const report = JSON.parse(output);
  expect(report.status).toBe('complete');
  expect(report.motion.traveled_m).toBeGreaterThan(0);
  expect(report.motion.phase).toBe('transport');
  expect(report.stages.transport.routes).toHaveLength(5);
  expect(
    report.timeline.some((entry: { algorithm: string }) => entry.algorithm.includes('SWI-Prolog')),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath('04-autonomous-completed.png') });
  await page.getByRole('button', { name: 'Inspect SWI-Prolog rules' }).click();
  await expect(page.locator('.source-lines')).toContainText('eligible_transport');
  await page.screenshot({ path: info.outputPath('05-autonomous-prolog.png') });
  expect(outside).toEqual([]);
});
