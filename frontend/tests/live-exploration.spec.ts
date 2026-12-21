import { readFile, writeFile } from 'node:fs/promises';
import { expect, test, type Page, type TestInfo } from '@playwright/test';

test.use({
  viewport:
    process.env.RESCUEROUTE_FINAL_EVIDENCE === '1'
      ? { width: 1440, height: 900 }
      : { width: 1280, height: 800 },
  video: process.env.RESCUEROUTE_RECORD_AUTO === '1' ? 'on' : 'off',
});

const base = '/api/geo/autonomous';
const methods = ['bfs', 'dfs', 'ids', 'ucs', 'astar'];
const names = ['BFS', 'DFS', 'IDS', 'UCS', 'A*'];
const fmt = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
type Frame = {
  step: number;
  file: string;
  event: string;
  edge_id?: string;
  frontier_edges?: string[];
  g?: number;
  h?: number;
  f?: number;
  depth_limit?: number;
};
type Row = {
  algorithm: string;
  status: string;
  trace: Frame[];
  edge_ids: string[];
  path_cost: number | null;
  distance_m: number;
  travel_seconds: number;
  expanded: number;
  unique: number;
  max_frontier: number;
};
type Plan = { id: string; vehicle: string; start: string; goal: string; selected: Row; routes: Row[] };
type Responder = {
  id: string;
  type: string;
  stages: { response: Plan; transport?: Plan };
  replans: { comparison: Plan; previous: { path_cost: number }; replacement: { path_cost: number } }[];
  motion: {
    status: string;
    traveled_m: number;
    closures: string[];
    route: Row;
    remaining: Row;
    destination: string;
  };
};
type Road = { corridor: string; u: string; v: string };
type Report = {
  id: string;
  status: string;
  responders: Responder[];
  routing_geometry?: { nodes: Record<string, unknown>; roads: Record<string, Road> };
};

async function readReport(page: Page, id: string): Promise<Report> {
  return (await page.request.get(`${base}/${id}`)).json();
}

async function openOffline(page: Page) {
  page.setDefaultTimeout(9000);
  const outside: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', (route) => {
    if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue();
    outside.push(route.request().url());
    return route.abort();
  });
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 18_000 });
  return () => {
    expect(outside).toEqual([]);
    expect(errors).toEqual([]);
  };
}

async function report(page: Page, category: string, coords: string, injuries: string, fire = false) {
  const reopen = page.getByRole('button', { name: 'Report another emergency' });
  if (await reopen.isVisible()) await reopen.click();
  await page.getByRole('textbox', { name: 'Find a mapped location' }).fill(coords);
  await page.getByRole('button', { name: 'Go to coordinates (latitude, longitude)' }).click();
  await page.getByRole('button', { name: 'Use as emergency location' }).click();
  await page.getByLabel('Category', { exact: true }).selectOption(category);
  await page.getByLabel('Injured people').selectOption(injuries);
  await page.getByLabel('Active fire', { exact: true }).setChecked(fire);
  const received = page.waitForResponse(
    (response) => response.url().endsWith(base) && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Report Emergency', exact: true }).click();
  const accepted = await received;
  expect(accepted.status()).toBe(202);
  const { id } = await accepted.json();
  await expect.poll(async () => (await readReport(page, id)).status).toBe('moving');
  return readReport(page, id);
}

async function showExploration(page: Page, plan: Plan, info: TestInfo, title: string) {
  const search = page.getByRole('region', { name: 'Geographical search exploration' });
  await expect(search.getByRole('button', { name: 'Pause trace' })).toBeEnabled();
  await search.getByRole('button', { name: 'Pause trace' }).click();
  const next = search.getByRole('button', { name: 'Next step' });
  for (let step = 0; step < 5; step++) await next.click();
  const map = page.locator('.map-host');
  const actualEdges = new Set(
    plan.routes.flatMap((row) =>
      row.trace.flatMap((frame) => [frame.edge_id, ...(frame.frontier_edges ?? [])].filter(Boolean)),
    ),
  );
  await expect
    .poll(async () => JSON.parse((await map.getAttribute('data-search-roads')) ?? '[]').length)
    .toBeGreaterThan(4);
  const drawn: [string, string][] = JSON.parse((await map.getAttribute('data-search-roads')) ?? '[]');
  expect(drawn.every(([, edge]) => actualEdges.has(edge))).toBe(true);
  expect(new Set(drawn.map(([kind]) => kind.split('-')[1])).size).toBeGreaterThan(2);
  await expect.poll(async () => Number(await map.getAttribute('data-search-nodes'))).toBeGreaterThan(5);
  await search.getByLabel('Map mode').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath(`${title}-exploration.png`) });
  return search;
}

async function checkResults(page: Page, plan: Plan) {
  expect(plan.routes.map(({ algorithm }) => algorithm)).toEqual(methods);
  const section = page.getByRole('region', { name: 'Emergency response searches' }).first();
  const result = section.getByLabel('AI selected route');
  await expect(result).toContainText('AI SELECTED BEST ROUTE');
  await expect(result).toContainText('ETA');
  await expect(result).toContainText(fmt.format(plan.selected.path_cost!));
  await expect(result).toHaveAttribute('data-algorithm', plan.selected.algorithm);
  const map = page.locator('.map-host');
  const shown = (await map.getAttribute('data-selected-route-edges'))?.split(',') ?? [];
  expect(plan.selected.edge_ids.every((edge) => shown.includes(edge))).toBe(true);
  await expect(page.locator('.legend-dispatch')).toHaveCSS('background-color', 'rgb(22, 112, 71)');
  for (const row of plan.routes) {
    const element = section.locator(`tr[data-algorithm="${row.algorithm}"]`);
    await expect(element).toHaveAttribute('data-status', row.status);
    await expect(element.getByRole('cell').nth(2)).toContainText(
      row.path_cost == null ? '—' : fmt.format(row.path_cost),
    );
    await expect(element.getByRole('cell').nth(5)).toHaveText(row.unique.toLocaleString());
    await expect(element.getByRole('cell').nth(6)).toHaveText(row.max_frontier.toLocaleString());
    expect(row.trace.every((frame) => frame.file === `${row.algorithm}.py`)).toBe(true);
  }
  await expect(
    section.getByRole('region', { name: 'Algorithm performance charts' }).locator('figure'),
  ).toHaveCount(5);
  return section;
}

async function complete(page: Page, id: string, info: TestInfo, title: string) {
  const speed = page.getByLabel('Simulation speed');
  if (await speed.isVisible()) await speed.selectOption('4');
  await expect
    .poll(async () => (await readReport(page, id)).status, { timeout: 48_000 })
    .toBe('complete');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export mission report' }).click();
  const body = await readFile(await (await download).path(), 'utf8');
  const finished: Report = JSON.parse(body);
  expect(finished.status).toBe('complete');
  expect(finished.responders.every((vehicle) => vehicle.motion.traveled_m > 0)).toBe(true);
  expect(
    finished.responders.every((vehicle) =>
      vehicle.stages.response.routes.every((row) => row.trace.length),
    ),
  ).toBe(true);
  await writeFile(info.outputPath(`${title}-mission.json`), body);
}

// A stopped vehicle can be parked mid-edge. Independent tests need the original roster.
test.beforeEach(async ({ request }) => {
  const reset = await request.post('/api/geo/autonomous-reset?region=park-road', {
    data: { confirm: true },
  });
  expect(reset.ok()).toBe(true);
});

test('ambulance replays genuine Python search with control, source and synchronized comparison', async ({
  page,
}, info) => {
  test.setTimeout(105_000);
  const verifiedOffline = await openOffline(page);
  const started = await report(page, 'medical', '33.6501, 73.1579', 'yes');
  const [ambulance] = started.responders;
  expect(ambulance.type).toBe('ambulance');
  const plan = ambulance.stages.response;
  const search = await showExploration(page, plan, info, 'ambulance');
  await search.getByRole('button', { name: 'Previous step' }).click();
  const still = await search.locator('.trace-position').textContent();
  const prior = (await readReport(page, started.id)).responders[0].motion.traveled_m;
  await expect
    .poll(async () => (await readReport(page, started.id)).responders[0].motion.traveled_m)
    .toBeGreaterThan(prior);
  await expect(search.locator('.trace-position')).toHaveText(still!);
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect.poll(async () => (await readReport(page, started.id)).status).toBe('paused');
  await search.getByLabel('Map mode').selectOption('individual');
  for (const [index, method] of methods.entries()) {
    await search.getByLabel('Inspect algorithm').selectOption(method);
    await expect(search.locator(`[data-search="${method}"]`)).toHaveAttribute('data-operation', /.+/);
    if (process.env.RESCUEROUTE_FINAL_EVIDENCE === '1') {
      await search.locator('.trace-data').scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath(`autonomous-${method}.png`) });
    }
    await search.getByRole('button', { name: `View ${names[index]} source`, exact: true }).click();
    const source = page.getByLabel('AI source code');
    await expect(source.getByRole('heading')).toHaveText(`${method}.py`);
    await expect(source.locator('.line-active')).toHaveCount(1);
    if (method === 'astar') {
      await expect(source.locator('.runtime')).toContainText('g');
      await expect(source.locator('.runtime')).toContainText('h');
      await expect(source.locator('.runtime')).toContainText('f');
      await page.screenshot({ path: info.outputPath('astar-source.png') });
    }
    await source.getByRole('button', { name: 'Close AI source' }).click();
  }
  await search.getByLabel('Map mode').selectOption('side');
  await search.getByLabel('Left algorithm').selectOption('bfs');
  await search.getByLabel('Right algorithm').selectOption('astar');
  await expect(page.getByRole('region', { name: 'BFS replay map' }).locator('canvas')).toBeVisible();
  await expect(page.getByRole('region', { name: 'A* replay map' }).locator('canvas')).toBeVisible();
  await page.screenshot({ path: info.outputPath('synchronized-exploration.png') });
  await search.getByLabel('Map mode').selectOption('combined');
  await search.getByRole('button', { name: 'Exploration layers' }).click();
  await expect(page.locator('.map-host')).toHaveAttribute('data-search-roads', '[]');
  await search.getByRole('button', { name: 'Exploration layers' }).click();
  await search.getByLabel('Playback speed').selectOption('16');
  await search.getByRole('button', { name: 'Replay trace' }).click();
  await expect(search.getByRole('button', { name: 'Pause trace' })).toBeEnabled();
  const results = await checkResults(page, plan);
  await results.getByLabel('AI selected route').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('ambulance-comparison.png') });
  await page.getByRole('button', { name: 'Resume simulation' }).click();
  await complete(page, started.id, info, 'ambulance');
  verifiedOffline();
});

test('fire brigade shows its own five searches, performance, and simulated completion', async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const verifiedOffline = await openOffline(page);
  const started = await report(page, 'fire', '33.655, 73.152', 'no');
  const [engine] = started.responders;
  expect(engine.type).toBe('firetruck');
  await showExploration(page, engine.stages.response, info, 'fire');
  const result = await checkResults(page, engine.stages.response);
  await result
    .getByRole('region', { name: 'Algorithm performance charts' })
    .locator('figure')
    .first()
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('fire-performance.png') });
  await complete(page, started.id, info, 'fire');
  await expect(page.getByLabel('Final mission outcome')).toContainText(
    'Simulated firefighting response',
  );
  verifiedOffline();
});

test('combined emergency keeps independent vehicle traces and records genuine replacement routes', async ({
  page,
}, info) => {
  test.setTimeout(110_000);
  const verifiedOffline = await openOffline(page);
  const started = await report(page, 'accident', '33.6501, 73.1579', 'yes', true);
  const ambulance = started.responders.find((vehicle) => vehicle.type === 'ambulance')!;
  const engine = started.responders.find((vehicle) => vehicle.type === 'firetruck')!;
  expect(ambulance.stages.response.id).not.toBe(engine.stages.response.id);
  const tabs = page.getByLabel('Vehicle comparisons');
  await tabs.getByRole('button', { name: /Fire brigade/ }).click();
  await showExploration(page, engine.stages.response, info, 'combined');
  await checkResults(page, engine.stages.response);
  await tabs.getByRole('button', { name: /Ambulance/ }).click();
  await checkResults(page, ambulance.stages.response);
  await expect
    .poll(async () =>
      (await readReport(page, started.id)).responders.every((vehicle) => vehicle.motion.traveled_m > 0),
    )
    .toBe(true);
  const now = await readReport(page, started.id);
  const aid = now.responders.find((vehicle) => vehicle.id === ambulance.id)!;
  const other = now.responders.find((vehicle) => vehicle.id === engine.id)!;
  const baseRoads: Record<string, Road> = await (
    await page.request.post('/api/geo/geometry', {
      data: {
        edges: [...new Set([...aid.motion.remaining.edge_ids, ...other.motion.remaining.edge_ids])],
      },
    })
  ).json();
  const roads = { ...baseRoads, ...now.routing_geometry?.roads };
  const otherRoads = new Set(other.motion.remaining.edge_ids.map((edge) => roads[edge].corridor));
  let closure = '';
  const edges = aid.motion.remaining.edge_ids;
  const virtualNodes = now.routing_geometry?.nodes ?? {};
  const start = edges.map((edge) => roads[edge].v).find((node) => !(node in virtualNodes));
  // Probe the permanent road network to pick a candidate, then assert the real
  // replanner's result against the projected destination below.
  const goal =
    aid.motion.destination in virtualNodes
      ? [...edges]
          .reverse()
          .map((edge) => roads[edge].u)
          .find((node) => !(node in virtualNodes))
      : aid.motion.destination;
  expect(start).toBeTruthy();
  expect(goal).toBeTruthy();
  for (const edge of edges.slice(4)) {
    if (!baseRoads[edge] || otherRoads.has(roads[edge].corridor)) continue;
    const [alternative] = await (
      await page.request.post('/api/geo/search', {
        data: {
          start,
          goal,
          algorithms: ['astar'],
          conditions: { closures: [edge] },
        },
      })
    ).json();
    if (alternative.status === 'found') {
      closure = edge;
      break;
    }
  }
  expect(closure).toBeTruthy();
  await page.getByText('Introduce a simulated road disruption').click();
  await page.getByLabel('Road segment').selectOption(closure);
  const changed = page.waitForResponse('**/autonomous/*/disrupt');
  await page.getByRole('button', { name: 'Close road', exact: true }).click();
  const replanned: Report = await (await changed).json();
  const [replacement] = replanned.responders.find((vehicle) => vehicle.id === ambulance.id)!.replans;
  expect(replacement.comparison.id).not.toBe(ambulance.stages.response.id);
  expect(replacement.comparison.goal).toBe(ambulance.stages.response.goal);
  expect(replacement.comparison.routes.map(({ algorithm }) => algorithm)).toEqual(methods);
  expect(replacement.replacement.path_cost).not.toBe(replacement.previous.path_cost);
  expect(replanned.responders.find((vehicle) => vehicle.id === engine.id)!.replans).toHaveLength(0);
  await showExploration(page, replacement.comparison, info, 'replacement');
  await page.getByLabel('Recorded calculation').selectOption(ambulance.stages.response.id);
  await expect(page.locator('.search-endpoints')).toContainText(ambulance.stages.response.start);
  await page.getByLabel('Recorded calculation').selectOption('');
  await complete(page, started.id, info, 'combined');
  await page.getByLabel('Recorded calculation').selectOption(replacement.comparison.id);
  const review = page.getByRole('region', { name: 'Updated route comparison' });
  await expect(review.getByLabel('AI selected route')).toContainText(
    fmt.format(replacement.comparison.selected.path_cost!),
  );
  await review.getByRole('button', { name: 'Replay trace' }).click();
  await expect(page.locator('.map-host')).toHaveAttribute(
    'data-dispatch-endpoints',
    JSON.stringify([replacement.comparison.start, replacement.comparison.goal]),
  );
  await expect(review.locator('[data-search][data-operation]')).toHaveCount(5);
  verifiedOffline();
});
