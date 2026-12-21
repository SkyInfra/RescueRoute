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

// A stopped vehicle can be parked mid-edge. Independent tests need the original roster.
test.beforeEach(async ({ request }) => {
  const reset = await request.post('/api/geo/autonomous-reset?region=park-road', {
    data: { confirm: true },
  });
  expect(reset.ok()).toBe(true);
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
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 18_000 });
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
    await expect(row.getByRole('cell').nth(3)).toHaveText(
      route.path_length == null ? '—' : String(route.path_length),
    );
    await expect(row.getByRole('cell').nth(4)).toHaveText(route.expanded?.toLocaleString() ?? '—');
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
    report.timeline.some((entry: { algorithm: string }) =>
      entry.algorithm.includes('Python knowledge base'),
    ),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath('05-autonomous-completed.png') });
  await page.getByRole('button', { name: 'Inspect Python knowledge base rules' }).click();
  await expect(page.locator('.source-lines')).toContainText('eligible_transport');
  await page.screenshot({ path: info.outputPath('06-autonomous-prolog.png') });
  expect(outside).toEqual([]);
});

test('optimized emergency visits advance automatically and concurrent reports reserve different vehicles', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 18_000 });
  const intake = page.getByRole('button', { name: 'Report another emergency' });
  const optimization = page.getByRole('button', { name: 'Run optimized on-site visits' });
  await expect(intake.or(optimization)).toBeVisible();
  if (await intake.isVisible()) await intake.click();
  const submit = page.waitForResponse('**/autonomous/on-site-sequence');
  await page.getByRole('button', { name: 'Run optimized on-site visits' }).click();
  const accepted = await submit;
  expect(accepted.status()).toBe(202);
  const first = await accepted.json();
  const optimized = page.getByLabel('Optimized visits', { exact: true });
  const batch = first.batch;
  expect(batch.sequence).toHaveLength(3);
  expect(batch.best_cost).toBeLessThan(batch.initial_cost);
  expect(batch.best_cost).toBe(
    Math.min(...batch.results.map((row: { best_cost: number }) => row.best_cost)),
  );
  await expect(optimized).toContainText('Visit 1 of 3');
  await expect(optimized).toContainText(/hill climbing/i);
  await expect(optimized).toContainText(/genetic algorithm/i);
  await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
  await optimized.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('01-optimized-visits.png') });
  await page.getByLabel('Simulation speed').selectOption('4');
  await expect(optimized).toContainText('All optimized visits complete', { timeout: 55_000 });
  const overview = await (await page.request.get('/api/geo/autonomous?region=park-road')).json();
  const visits = overview
    .filter((row: { batch?: { id: string } }) => row.batch?.id === batch.id)
    .sort(
      (a: { batch: { stop: number } }, b: { batch: { stop: number } }) => a.batch.stop - b.batch.stop,
    );
  expect(visits).toHaveLength(3);
  const finished = await Promise.all(
    visits.map(async (visit: { id: string }) =>
      (await page.request.get(`/api/geo/autonomous/${visit.id}`)).json(),
    ),
  );
  expect(finished.map((visit) => visit.status)).toEqual(['complete', 'complete', 'complete']);
  expect(finished.map((visit) => visit.motion.vehicle)).toEqual(Array(3).fill(batch.unit));
  expect(finished.every((visit) => visit.motion.traveled_m > 0)).toBe(true);
  for (let index = 1; index < finished.length; index++) {
    expect(finished[index].stages.response.position).toEqual(finished[index - 1].motion.position);
  }
  await optimized.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('02-optimized-sequence-complete.png') });

  const incompatible = await page.request.post('/api/geo/autonomous/on-site-sequence', {
    data: {
      reports: finished.slice(0, 2).map((visit, index) => ({
        ...visit.report,
        condition: index === 0 ? 'danger' : 'clear',
      })),
    },
  });
  expect(incompatible.status()).toBe(422);
  expect((await incompatible.json()).detail).toContain('moderate-priority');

  async function reportEmergency(note: string, condition: string) {
    if (await intake.isVisible()) await intake.click();
    await page.getByLabel('Incident details').fill(note);
    await page.getByLabel('Observable condition').selectOption(condition);
    const reply = page.waitForResponse(
      (value) => value.request().method() === 'POST' && value.url().endsWith('/api/geo/autonomous'),
    );
    await page.getByRole('button', { name: 'Report Emergency', exact: true }).click();
    const result = await reply;
    expect(result.status()).toBe(202);
    const entry = await result.json();
    await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
    return entry.id as string;
  }

  const ordinary = await reportEmergency('Acceptance ordinary report', 'clear');
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.getByRole('heading', { name: 'Paused by supervisor' })).toBeVisible();
  const urgent = await reportEmergency('Acceptance urgent report', 'danger');
  const current = await Promise.all(
    [ordinary, urgent].map(async (id) => (await page.request.get(`/api/geo/autonomous/${id}`)).json()),
  );
  expect(current.map((run) => run.analysis.requirements.severity)).toEqual(['moderate', 'critical']);
  expect(current[0].motion.vehicle).not.toBe(current[1].motion.vehicle);
  const allocation = current[1].timeline.find(
    (entry: { agent: string }) => entry.agent === 'Resource allocation',
  );
  expect(allocation.inputs.reserved).toContain(current[0].motion.vehicle);
  await page.getByLabel('Autonomous mission status').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('03-priority-and-reservation.png') });
  const { writeFile } = await import('node:fs/promises');
  await writeFile(
    info.outputPath('optimized-visits.json'),
    JSON.stringify({ finished, current }, null, 2),
  );
  for (const id of [ordinary, urgent]) {
    const endpoint = `/api/geo/autonomous/${id}/control`;
    await page.request.post(endpoint, { data: { action: 'speed', speed: 4 } });
    if (id === ordinary) await page.request.post(endpoint, { data: { action: 'resume' } });
  }
  await expect
    .poll(
      async () =>
        Promise.all(
          [ordinary, urgent].map(
            async (id) => (await (await page.request.get(`/api/geo/autonomous/${id}`)).json()).status,
          ),
        ),
      { timeout: 45_000 },
    )
    .toEqual(['complete', 'complete']);
});

test('clears an interrupted mission after the backend loses its live state', async ({
  page,
  request,
}) => {
  const dispatched = await request.post('/api/geo/autonomous', {
    data: { region: 'park-road', category: 'accident', demonstration: true },
  });
  expect(dispatched.status()).toBe(202);
  const started = await dispatched.json();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.getByRole('heading', { name: 'Paused by supervisor' })).toBeVisible();

  // Exercise the 404 returned by the mission endpoint when live state is lost on restart.
  await page.route(
    (url) =>
      url.pathname === `/api/geo/autonomous/${started.id}` && url.searchParams.get('traces') === 'false',
    (route) => route.fulfill({ status: 404, json: { detail: 'Mission not found.' } }),
  );
  await expect(page.getByRole('alert')).toHaveText(
    'The interrupted simulation is no longer available. Report a new emergency to restart.',
  );
  await expect(page.getByRole('heading', { name: 'Paused by supervisor' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('alert')).toHaveText(
    'The interrupted simulation is no longer available. Report a new emergency to restart.',
  );
  await expect(page.getByRole('button', { name: 'Report Emergency', exact: true })).toBeEnabled();
});
