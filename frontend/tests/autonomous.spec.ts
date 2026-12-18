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
  await page.getByRole('textbox', { name: 'Find a mapped location' }).fill('33.6501, 73.1579');
  await page.getByRole('button', { name: 'Go to coordinates (latitude, longitude)' }).click();
  await page.getByRole('button', { name: 'Use as emergency location' }).click();
  const posted = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' && response.url().endsWith('/api/geo/autonomous'),
  );
  await page.getByRole('button', { name: 'Report Emergency', exact: true }).click();
  const started = await (await posted).json();
  expect(started.report.position).toEqual([73.1579, 33.6501]);
  await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
  const search = page.getByRole('region', { name: 'Emergency response searches' });
  const map = page.locator('.map-host');
  await expect(search.getByRole('row')).toHaveCount(6);
  let live = await (await page.request.get(`/api/geo/autonomous/${started.id}`)).json();
  const response = live.stages.response;
  const shown = search.getByLabel('AI selected route');
  await expect(shown).toHaveAttribute('data-algorithm', response.selected.algorithm);
  await expect(shown).toContainText('Same road sequence');
  expect(response.groups).toHaveLength(2);
  for (const route of response.routes) {
    const row = search.locator(`tr[data-algorithm="${route.algorithm}"]`);
    await expect(row).toHaveAttribute('data-status', route.status);
    await expect(row.getByRole('cell').nth(3)).toHaveText(String(route.path_length));
    await expect(row.getByRole('cell').nth(4)).toHaveText(route.expanded.toLocaleString());
  }
  await expect(map).toHaveAttribute('data-selected-route-edges', response.selected.edge_ids.join(','));
  await expect(map).toHaveAttribute('data-candidate-route-groups', '2');
  await expect(search.getByRole('row').last()).toBeInViewport();
  await page.screenshot({ path: info.outputPath('02-five-results-and-highlight.png') });
  await search.getByRole('button', { name: 'Candidate routes on map' }).click();
  await expect(map).toHaveAttribute('data-candidate-route-groups', '0');
  await expect(map).toHaveAttribute('data-selected-route-edges', response.selected.edge_ids.join(','));
  await search.getByRole('button', { name: 'Candidate routes on map' }).click();
  await expect(map).toHaveAttribute('data-candidate-route-groups', '2');
  const firstPosition = live.motion.position;
  const displayedPosition = await map.getAttribute('data-simulated-position');
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/geo/autonomous/${started.id}`)).json()).motion.position,
    )
    .not.toEqual(firstPosition);
  live = await (await page.request.get(`/api/geo/autonomous/${started.id}`)).json();
  expect(live.motion.traveled_m).toBeGreaterThan(0);
  await expect(map).not.toHaveAttribute('data-simulated-position', displayedPosition!);
  await page.screenshot({ path: info.outputPath('03-authoritative-movement.png') });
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
  const updated = page.getByRole('region', { name: 'Updated route comparison' });
  await expect(updated.getByRole('row')).toHaveCount(6);
  expect(changed.replans.at(-1).comparison.id).not.toBe(response.id);
  await expect(updated.getByLabel('AI selected route')).toHaveAttribute(
    'data-algorithm',
    changed.motion.algorithm,
  );
  await expect(map).toHaveAttribute(
    'data-selected-route-edges',
    changed.motion.route.edge_ids.join(','),
  );
  await page.locator('.panel-scroll').evaluate((panel) => {
    panel.scrollTop = 0;
  });
  await page.screenshot({ path: info.outputPath('04-autonomous-replan.png') });
  await page.getByLabel('Simulation speed').selectOption('4');
  await expect(page.getByRole('heading', { name: 'Mission complete' })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole('heading', { name: 'Hospital transport searches' })).toBeVisible();
  await expect(page.getByLabel('Final mission outcome')).toContainText('Emergency to hospital');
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
  expect(report.motion.events.some((event: { event: string }) => event.event === 'pickup')).toBe(true);
  expect(report.leg_distance_m.response + report.leg_distance_m.transport).toBeCloseTo(
    report.motion.traveled_m,
    1,
  );
  expect(
    report.timeline.some((entry: { algorithm: string }) => entry.algorithm.includes('SWI-Prolog')),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath('05-autonomous-completed.png') });
  await page.getByRole('button', { name: 'Inspect SWI-Prolog rules' }).click();
  await expect(page.locator('.source-lines')).toContainText('eligible_transport');
  await page.screenshot({ path: info.outputPath('06-autonomous-prolog.png') });
  expect(outside).toEqual([]);
});
