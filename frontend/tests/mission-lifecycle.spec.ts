import { expect, test, type Page } from '@playwright/test';

const api = '/api/geo/autonomous';
const resetPath = '/api/geo/autonomous-reset?region=park-road';

test.beforeEach(async ({ request }) => {
  expect((await request.post(resetPath, { data: { confirm: true } })).ok()).toBe(true);
});

test.afterEach(async ({ request }) => {
  await request.post(resetPath, { data: { confirm: true } });
});

async function report(page: Page, category: 'medical' | 'accident', coordinates: string) {
  await page.getByRole('textbox', { name: 'Find a mapped location' }).fill(coordinates);
  await page.getByRole('button', { name: 'Go to coordinates (latitude, longitude)' }).click();
  await page.getByRole('button', { name: 'Use as emergency location' }).click();
  await page.getByLabel('Category', { exact: true }).selectOption(category);
  await page.getByLabel('Injured people').selectOption('yes');
  if (category === 'accident') await page.getByLabel('Active fire', { exact: true }).check();
  await page.getByLabel('Simulated victims').fill('1');
  const [response] = await Promise.all([
    page.waitForResponse(
      (response) => response.url().endsWith(api) && response.request().method() === 'POST',
    ),
    page.getByRole('button', { name: 'Report Emergency', exact: true }).click(),
  ]);
  expect(response.status()).toBe(202);
  return (await response.json()).id as string;
}

async function snapshot(page: Page, id: string) {
  const result = await page.request.get(`${api}/${id}?traces=false`);
  expect(result.ok()).toBe(true);
  return result.json();
}

test('new emergencies clear their presentation while reports and concurrent navigation survive', async ({
  page,
  request,
}) => {
  test.setTimeout(155_000);
  await page.goto('/');
  const map = page.locator('.map-host');
  const workspaces = page.getByRole('navigation', { name: 'Workspaces' });
  const newEmergency = page.getByRole('button', { name: 'New Emergency', exact: true });
  const another = page.getByRole('button', { name: 'Report another emergency' });
  const clear = page.getByRole('button', { name: 'Clear Map Overlays' });
  const history = page.getByRole('checkbox', { name: 'Show Completed Missions' });
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 20_000 });
  await expect(history).not.toBeChecked();
  await expect(map).toHaveAttribute('data-dispatch-incidents', '[]');

  const first = await report(page, 'medical', '33.6501, 73.1579');
  await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
  await expect(map).toHaveAttribute('data-dispatch-incidents', JSON.stringify([first]));
  await expect(map).toHaveAttribute('data-selected-route-edges', /\S/);
  await page.getByLabel('Simulation speed').selectOption('4');
  await expect(page.getByRole('heading', { name: 'Mission complete' })).toBeVisible({ timeout: 45_000 });
  const finished = await snapshot(page, first);
  expect(finished.motion.phase).toBe('transport');
  await expect(newEmergency).toBeVisible();
  await expect(map).toHaveAttribute('data-dispatch-incidents', '[]');
  await expect(map).toHaveAttribute('data-completed-incidents', JSON.stringify([first]));
  await expect(map).toHaveAttribute(
    'data-selected-route-edges',
    finished.responders[0].stages.transport.selected.edge_ids.join(','),
  );
  await expect(map).toHaveAttribute('data-candidate-route-groups', /^[1-9]/);
  await expect(map).toHaveAttribute('data-search-nodes', /^[1-9]/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Mission complete' })).toBeVisible();
  await expect(history).not.toBeChecked();
  const calculation = page.getByLabel('Recorded calculation');
  const search = page.getByRole('region', { name: 'Geographical search exploration' });
  const replay = search.getByRole('button', { name: 'Replay trace' });
  type Stage = { id: string; start: string; goal: string; selected: { edge_ids: string[] } };
  async function review(plan: Stage) {
    await calculation.selectOption(plan.id);
    await expect(map).toHaveAttribute(
      'data-dispatch-endpoints',
      JSON.stringify([plan.start, plan.goal]),
    );
    await expect(map).toHaveAttribute('data-selected-route-edges', plan.selected.edge_ids.join(','));
    await expect(map).toHaveAttribute('data-candidate-route-groups', /^[1-9]/);
    await replay.click();
    await expect(search.locator('[data-search][data-operation]')).toHaveCount(5);
    await expect(map).toHaveAttribute('data-search-nodes', /^[1-9]/);
    await search.getByRole('button', { name: 'Pause trace' }).click();
    await search.getByRole('button', { name: 'Next step' }).click();
  }
  await review(finished.responders[0].stages.response);
  await clear.click();
  await expect(map).toHaveAttribute('data-selected-route-edges', '');
  await expect(map).toHaveAttribute('data-search-nodes', '0');
  await expect(calculation).toHaveValue(finished.responders[0].stages.response.id);
  await expect(replay).toBeEnabled();
  await replay.click();
  await expect(map).toHaveAttribute('data-search-nodes', /^[1-9]/);
  await page.getByRole('button', { name: /candidate routes on map/i }).click();
  await review(finished.responders[0].stages.transport);

  await workspaces.getByRole('button', { name: 'Reports' }).click();
  const archive = page.getByRole('region', { name: 'Autonomous mission reports' });
  await archive.getByLabel('Completed incident').selectOption(first);
  await expect(archive).toContainText(first);
  await expect(archive.getByRole('button', { name: 'Download autonomous JSON' })).toBeEnabled();
  await workspaces.getByRole('button', { name: 'Autonomous' }).click();
  await history.check();
  await expect(map).toHaveAttribute('data-completed-incidents', new RegExp(first));
  await another.click();
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('medical');
  await expect(history).not.toBeChecked();
  await expect(map).toHaveAttribute('data-completed-incidents', '[]');
  await expect(map).toHaveAttribute('data-selected-route-edges', '');
  await expect(map).toHaveAttribute('data-candidate-route-groups', '0');
  await expect(map).toHaveAttribute('data-search-nodes', '0');
  await expect(map).toHaveAttribute('data-search-roads', '[]');
  await expect(map).toHaveAttribute('data-dispatch-endpoints', '[]');
  await expect(page.getByRole('region', { name: 'Autonomous mission status' })).toHaveCount(0);
  const idle = await (await request.get('/api/geo/autonomous-map?region=park-road')).json();
  expect(idle.positions[finished.motion.vehicle]).toEqual(finished.motion.position);

  const traceEndpoint = /\/api\/geo\/autonomous\/[^/]+\/comparisons\//;
  let traceWaiting = false;
  let releaseTrace!: () => void;
  const holdTrace = new Promise<void>((resolve) => {
    releaseTrace = resolve;
  });
  await page.route(traceEndpoint, async (route) => {
    const response = await route.fetch();
    traceWaiting = true;
    await holdTrace;
    await route.fulfill({ response });
  });
  const combined = await report(page, 'accident', '33.6501, 73.1579');
  await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
  await expect(map).toHaveAttribute('data-dispatch-incidents', JSON.stringify([combined]));
  await expect(map).toHaveAttribute('data-selected-route-edges', /\S/);
  const active = await snapshot(page, combined);
  expect(active.responders.map((responder: { type: string }) => responder.type).sort()).toEqual([
    'ambulance',
    'firetruck',
  ]);
  try {
    await expect.poll(() => traceWaiting).toBe(true);
    await clear.click();
  } finally {
    releaseTrace();
  }
  await page.unrouteAll({ behavior: 'wait' });
  await expect(map).toHaveAttribute('data-search-roads', '[]');
  await expect(map).toHaveAttribute('data-dispatch-endpoints', '[]');
  await expect(map).toHaveAttribute('data-selected-route-edges', /\S/);
  await expect
    .poll(async () => (await snapshot(page, combined)).motion.traveled_m)
    .toBeGreaterThan(active.motion.traveled_m);
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.getByRole('heading', { name: 'Paused by supervisor' })).toBeVisible();

  await another.click();
  await expect(map).toHaveAttribute('data-dispatch-incidents', JSON.stringify([combined]));
  await expect(map).toHaveAttribute('data-other-route-edges', /\S/);
  const third = await report(page, 'medical', '33.6499, 73.1550');
  await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
  await expect(map).toHaveAttribute('data-dispatch-incidents', JSON.stringify([third, combined]));
  const thirdRun = await snapshot(page, third);
  expect(active.responders.map((responder: { id: string }) => responder.id)).not.toContain(
    thirdRun.motion.vehicle,
  );
  await page.reload();
  await expect(map).toHaveAttribute('data-dispatch-incidents', JSON.stringify([third, combined]));
  await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
  await workspaces.getByRole('button', { name: 'Reports' }).click();
  await archive.getByLabel('Completed incident').selectOption(first);
  await expect(archive).toContainText(first);
  await workspaces.getByRole('button', { name: 'Autonomous' }).click();
  await expect(map).toHaveAttribute('data-dispatch-incidents', JSON.stringify([third, combined]));
  expect((await snapshot(page, combined)).status).toBe('paused');
  await page.getByLabel('Simulation speed').selectOption('4');
  await page.getByLabel('Active missions').selectOption(combined);
  await expect(page.getByRole('heading', { name: 'Paused by supervisor' })).toBeVisible();
  await page.getByLabel('Simulation speed').selectOption('4');
  await page.getByRole('button', { name: 'Resume simulation' }).click();
  await expect
    .poll(async () => [(await snapshot(page, combined)).status, (await snapshot(page, third)).status], {
      timeout: 55_000,
    })
    .toEqual(['complete', 'complete']);
  await expect(map).toHaveAttribute('data-dispatch-incidents', '[]');
  await expect(map).toHaveAttribute('data-other-route-edges', '');
  await expect(page.getByRole('heading', { name: 'Mission complete' })).toBeVisible();
  const team = await snapshot(page, combined);
  const tabs = page.getByRole('group', { name: 'Vehicle comparisons' });
  // Restore the layers explicitly hidden earlier, then review each responder independently.
  const layers = search.getByRole('button', { name: 'Exploration layers' });
  if ((await layers.getAttribute('aria-pressed')) === 'false') await layers.click();
  for (const responder of team.responders) {
    await tabs
      .getByRole('button', { name: responder.type === 'ambulance' ? /Ambulance/ : /Fire brigade/ })
      .click();
    for (const stage of Object.values(responder.stages)) await review(stage as Stage);
  }
  await history.check();
  for (const id of [first, combined, third])
    await expect(map).toHaveAttribute('data-completed-incidents', new RegExp(id));
  await newEmergency.click();
  await page.reload();
  await expect(map).toHaveAttribute('data-completed-incidents', '[]');
  await expect(map).toHaveAttribute('data-selected-route-edges', '');
  await expect(page.getByRole('button', { name: 'Report Emergency', exact: true })).toBeEnabled();

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: 'Reset Simulation' }).click();
  expect(
    (await (await request.get('/api/geo/autonomous-map?region=park-road')).json()).positions,
  ).not.toEqual({});
  page.once('dialog', (dialog) => dialog.accept());
  const reset = page.waitForResponse('**/api/geo/autonomous-reset?region=park-road');
  await page.getByRole('button', { name: 'Reset Simulation' }).click();
  expect((await reset).ok()).toBe(true);
  expect(
    (await (await request.get('/api/geo/autonomous-map?region=park-road')).json()).positions,
  ).toEqual({});
  const fourth = await report(page, 'medical', '33.6501, 73.1579');
  await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Reset Simulation' }).click();
  await expect(map).toHaveAttribute('data-dispatch-incidents', '[]');
  expect((await snapshot(page, fourth)).status).toBe('cancelled');
  await workspaces.getByRole('button', { name: 'Reports' }).click();
  for (const id of [first, combined, third, fourth]) {
    await archive.getByLabel('Completed incident').selectOption(id);
    await expect(archive).toContainText(id);
  }
});
