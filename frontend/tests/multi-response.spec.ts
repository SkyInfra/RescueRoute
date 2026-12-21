import { readFile, writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

test.use({
  viewport:
    process.env.RESCUEROUTE_FINAL_EVIDENCE === '1'
      ? { width: 1440, height: 900 }
      : { width: 1280, height: 800 },
  video: process.env.RESCUEROUTE_RECORD_AUTO === '1' ? 'on' : 'off',
});

const api = '/api/geo/autonomous';
const scene = '33.6501, 73.1579';
type Road = { corridor: string; u: string; v: string };
type Member = {
  id: string;
  type: string;
  capability: string;
  motion: {
    status: string;
    position: [number, number];
    traveled_m: number;
    phase: string;
    destination: string;
    remaining: { edge_ids: string[] };
    route: { edge_ids: string[]; algorithm: string };
    events: { event: string }[];
  };
  stages: { response: { id: string; routes: { algorithm: string }[] } };
  replans: { edge: string }[];
};
type MissionResult = {
  id: string;
  status: string;
  responders: Member[];
  missing_capabilities: string[];
  analysis: { prolog: { bindings: { capability: string }[] } };
  routing_geometry?: { nodes: Record<string, unknown>; roads: Record<string, Road> };
};

async function snapshot(page: Page, id: string): Promise<MissionResult> {
  return (await page.request.get(`${api}/${id}`)).json();
}

async function intake(
  page: Page,
  category: string,
  position = scene,
  injuries = 'yes',
  activeFire = false,
  trapped = false,
) {
  const report = page.getByRole('button', { name: 'Report Emergency', exact: true });
  const reopen = page.getByRole('button', { name: 'Report another emergency' });
  await expect(report.or(reopen)).toBeVisible();
  if (await reopen.isVisible()) await reopen.click();
  await page.getByRole('textbox', { name: 'Find a mapped location' }).fill(position);
  await page.getByRole('button', { name: 'Go to coordinates (latitude, longitude)' }).click();
  await page.getByRole('button', { name: 'Use as emergency location' }).click();
  await page.getByLabel('Category', { exact: true }).selectOption(category);
  await page.getByLabel('Injured people').selectOption(injuries);
  await page.getByLabel('Active fire', { exact: true }).setChecked(activeFire);
  await page.getByLabel('Trapped people', { exact: true }).setChecked(trapped);
  await page.getByLabel('Simulated victims').fill('1');
  const requested = page.waitForResponse(
    (response) => response.url().endsWith(api) && response.request().method() === 'POST',
  );
  await report.click();
  const accepted = await requested;
  expect(accepted.status()).toBe(202);
  const { id } = await accepted.json();
  await expect.poll(async () => (await snapshot(page, id)).status).not.toBe('analyzing');
  return snapshot(page, id);
}

async function finish(page: Page, run: MissionResult, status = 'complete') {
  if (run.status === 'moving') await page.getByLabel('Simulation speed').selectOption('4');
  await expect.poll(async () => (await snapshot(page, run.id)).status, { timeout: 38_000 }).toBe(status);
  return snapshot(page, run.id);
}

function verifyTeam(run: MissionResult, expected: string[]) {
  expect(run.responders.map((vehicle) => vehicle.type).sort()).toEqual(expected.sort());
  expect(new Set(run.responders.map((vehicle) => vehicle.id)).size).toBe(expected.length);
  for (const vehicle of run.responders) {
    expect(vehicle.stages.response.routes.map((row) => row.algorithm).sort()).toEqual([
      'astar',
      'bfs',
      'dfs',
      'ids',
      'ucs',
    ]);
  }
}

async function closureAhead(page: Page, run: MissionResult) {
  const ambulance = run.responders.find((vehicle) => vehicle.type === 'ambulance')!;
  const engine = run.responders.find((vehicle) => vehicle.type === 'firetruck')!;
  const baseRoads: Record<string, Road> = await (
    await page.request.post('/api/geo/geometry', {
      data: {
        edges: [
          ...new Set([...ambulance.motion.remaining.edge_ids, ...engine.motion.remaining.edge_ids]),
        ],
      },
    })
  ).json();
  const roads = { ...baseRoads, ...run.routing_geometry?.roads };
  const unaffected = new Set(engine.motion.remaining.edge_ids.map((edge) => roads[edge].corridor));
  const medical = ambulance.motion.remaining.edge_ids;
  const virtualNodes = run.routing_geometry?.nodes ?? {};
  const start = medical.map((edge) => roads[edge].v).find((node) => !(node in virtualNodes));
  const goal =
    ambulance.motion.destination in virtualNodes
      ? [...medical]
          .reverse()
          .map((edge) => roads[edge].u)
          .find((node) => !(node in virtualNodes))
      : ambulance.motion.destination;
  expect(start).toBeTruthy();
  expect(goal).toBeTruthy();
  for (const edge of medical.slice(2)) {
    if (!baseRoads[edge] || unaffected.has(roads[edge].corridor)) continue;
    const search = await page.request.post('/api/geo/search', {
      data: {
        start,
        goal,
        algorithms: ['astar'],
        conditions: { closures: [edge] },
      },
    });
    const [alternative] = await search.json();
    if (alternative.status === 'found') return edge;
  }
  throw new Error('The selected real route has no isolated, recoverable closure ahead.');
}

// A stopped vehicle can be parked mid-edge. Independent tests need the original roster.
test.beforeEach(async ({ request }) => {
  const reset = await request.post('/api/geo/autonomous-reset?region=park-road', {
    data: { confirm: true },
  });
  expect(reset.ok()).toBe(true);
});

test('seven offline emergency scenarios exercise multi-vehicle routes, protected reservations and completion', async ({
  page,
}, info) => {
  test.setTimeout(165_000);
  page.setDefaultTimeout(9000);
  const outside: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', (request) => {
    if (new URL(request.request().url()).hostname === '127.0.0.1') return request.continue();
    outside.push(request.request().url());
    return request.abort();
  });
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 18_000 });
  const combined = await intake(page, 'accident', '33.6509, 73.1604', 'yes', true);
  verifyTeam(combined, ['ambulance', 'firetruck']);
  expect(combined.analysis.prolog.bindings.map((row) => row.capability).sort()).toEqual([
    'firefighting',
    'medical',
  ]);
  const fire = combined.responders.find((vehicle) => vehicle.type === 'firetruck')!;
  const medical = combined.responders.find((vehicle) => vehicle.type === 'ambulance')!;
  const map = page.locator('.map-host');
  await expect(map).toHaveAttribute('data-dispatch-vehicles', new RegExp(`"${fire.id}"`));
  const tabs = page.getByRole('group', { name: 'Vehicle comparisons' });
  await tabs.getByRole('button', { name: /Fire brigade/ }).click();
  await expect(page.getByLabel('AI selected route')).toHaveAttribute(
    'data-algorithm',
    fire.motion.route.algorithm,
  );
  await expect(
    page.getByRole('region', { name: 'Emergency response searches' }).getByRole('row'),
  ).toHaveCount(6);
  await tabs.getByRole('button', { name: /Ambulance/ }).click();
  await expect
    .poll(async () => {
      const live = await snapshot(page, combined.id);
      return live.responders.map((vehicle) => vehicle.motion.traveled_m > 0);
    })
    .toEqual([true, true]);
  await page.screenshot({ path: info.outputPath('04-combined-dispatch.png') });
  if (process.env.RESCUEROUTE_FINAL_EVIDENCE === '1') {
    const brief = page.locator('.incident-brief').filter({ hasText: 'Assigned responders' });
    await brief.locator('summary').click();
    await brief.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('04-classification.png') });
    await brief.locator('summary').click();
  }
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect.poll(async () => (await snapshot(page, combined.id)).status).toBe('paused');
  const edge = await closureAhead(page, await snapshot(page, combined.id));
  await page.getByText('Introduce a simulated road disruption').click();
  await page.getByLabel('Road segment').selectOption(edge);
  const update = page.waitForResponse('**/autonomous/*/disrupt');
  await page.getByRole('button', { name: 'Close road', exact: true }).click();
  const replanned: MissionResult = await (await update).json();
  expect(replanned.responders.find((vehicle) => vehicle.id === medical.id)?.replans).toHaveLength(1);
  expect(replanned.responders.find((vehicle) => vehicle.id === fire.id)?.replans).toHaveLength(0);
  expect(replanned.responders.find((vehicle) => vehicle.id === fire.id)?.motion.route.edge_ids).toEqual(
    fire.motion.route.edge_ids,
  );
  await expect(page.getByRole('region', { name: 'Updated route comparison' })).toBeVisible();
  await page.locator('.panel-scroll').evaluate((element) => {
    element.scrollTop = 0;
  });
  await page.screenshot({ path: info.outputPath('06-independent-replanning.png') });
  await page.getByRole('button', { name: 'Resume simulation' }).click();
  await expect.poll(async () => (await snapshot(page, combined.id)).status).toBe('moving');
  const afterClosure = await finish(page, await snapshot(page, replanned.id));
  expect(afterClosure.responders.every((vehicle) => vehicle.motion.status === 'complete')).toBe(true);
  expect(
    afterClosure.responders
      .find((vehicle) => vehicle.type === 'ambulance')
      ?.motion.events.some((event) => event.event === 'pickup'),
  ).toBe(true);
  expect(
    afterClosure.responders
      .find((vehicle) => vehicle.type === 'firetruck')
      ?.motion.events.some((event) => event.event === 'on_site_response'),
  ).toBe(true);

  const building = await intake(page, 'fire', '33.6462, 73.1633', 'no');
  verifyTeam(building, ['firetruck']);
  await page.screenshot({ path: info.outputPath('02-fire-route.png') });
  const fireComplete = await finish(page, building);
  expect(fireComplete.responders[0].motion.phase).toBe('firefighting');
  expect(fireComplete.responders[0].motion.events.some((event) => event.event === 'pickup')).toBe(false);
  await expect(page.getByLabel('Final mission outcome')).toContainText(
    'Simulated firefighting response',
  );
  await page.locator('.panel-scroll').evaluate((element) => {
    element.scrollTop = 0;
  });
  await page.screenshot({ path: info.outputPath('02-fire-complete.png') });

  const accident = await intake(page, 'accident');
  verifyTeam(accident, ['ambulance']);
  await page.screenshot({ path: info.outputPath('03-injury-dispatch.png') });
  const accidentComplete = await finish(page, accident);
  expect(accidentComplete.responders[0].motion.phase).toBe('transport');

  const collapse = await intake(page, 'collapse', '33.6501, 73.1579', 'yes', false, true);
  verifyTeam(collapse, ['ambulance', 'rescue']);
  await tabs.getByRole('button', { name: /Specialized rescue/ }).click();
  await expect(page.getByLabel('AI selected route')).toHaveAttribute(
    'data-algorithm',
    collapse.responders.find((vehicle) => vehicle.type === 'rescue')!.motion.route.algorithm,
  );
  await page.screenshot({ path: info.outputPath('05-collapse-rescue.png') });
  const collapseComplete = await finish(page, collapse);
  expect(collapseComplete.responders.find((vehicle) => vehicle.type === 'rescue')?.motion.phase).toBe(
    'extrication',
  );

  const medicalOnly = await intake(page, 'medical', '33.6494, 73.1594');
  verifyTeam(medicalOnly, ['ambulance']);
  const medicalComplete = await finish(page, medicalOnly);
  expect(medicalComplete.responders[0].motion.phase).toBe('transport');
  await page.locator('.panel-scroll').evaluate((element) => {
    element.scrollTop = 0;
  });
  if (process.env.RESCUEROUTE_FINAL_EVIDENCE === '1') {
    await page.getByLabel('Final mission outcome').scrollIntoViewIfNeeded();
  }
  await page.screenshot({ path: info.outputPath('01-medical-complete.png') });

  const reserved = await intake(page, 'fire', scene, 'no');
  expect(reserved.responders[0].type).toBe('firetruck');
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect.poll(async () => (await snapshot(page, reserved.id)).status).toBe('paused');
  const unavailable = await intake(page, 'accident', '33.6494, 73.1594', 'yes', true);
  verifyTeam(unavailable, ['ambulance']);
  expect(unavailable.missing_capabilities).toEqual(['firefighting']);
  const partial = await finish(page, unavailable, 'partial');
  await expect(page.getByRole('heading', { name: 'Partial response complete' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Missing Firefighting');
  await page.locator('.panel-scroll').evaluate((element) => {
    element.scrollTop = 0;
  });
  await page.screenshot({ path: info.outputPath('07-missing-firefighting.png') });
  const exported = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export mission report' }).click();
  const body = await readFile(await (await exported).path(), 'utf8');
  expect(JSON.parse(body).missing_capabilities).toEqual(['firefighting']);
  await writeFile(info.outputPath('partial-mission.json'), body);
  await page
    .getByRole('navigation', { name: 'Workspaces' })
    .getByRole('button', { name: 'Reports', exact: true })
    .click();
  const archive = page.getByRole('region', { name: 'Autonomous mission reports' });
  await archive.getByLabel('Completed incident').selectOption(partial.id);
  await expect(archive).toContainText('Firefighting');
  const reportDownload = page.waitForEvent('download');
  await archive.getByRole('button', { name: 'Download autonomous JSON' }).click();
  const stored = JSON.parse(await readFile(await (await reportDownload).path(), 'utf8'));
  expect(stored.id).toEqual(partial.id);
  if (process.env.RESCUEROUTE_FINAL_EVIDENCE === '1') {
    await page.screenshot({ path: info.outputPath('08-autonomous-reports.png') });
  }
  await writeFile(
    info.outputPath('results.json'),
    JSON.stringify(
      {
        medicalComplete,
        fireComplete,
        accidentComplete,
        combined,
        replanned,
        afterClosure,
        collapseComplete,
        partial,
      },
      null,
      2,
    ),
  );
  await page.request.post(`${api}/${reserved.id}/control`, { data: { action: 'speed', speed: 4 } });
  await page.request.post(`${api}/${reserved.id}/control`, { data: { action: 'resume' } });
  await expect
    .poll(async () => (await snapshot(page, reserved.id)).status, { timeout: 38_000 })
    .toBe('complete');
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});
