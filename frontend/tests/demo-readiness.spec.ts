import { readFile } from 'node:fs/promises';
import { chromium, expect, test, type Page } from '@playwright/test';

const screenshot = async (page: Page, name: string) => {
  await expect(page.getByText('System online')).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  if (process.env.RESCUEROUTE_CAPTURE_DEMO)
    await page.screenshot({
      path: `../artifacts/demo/${name}.png`,
      fullPage: true,
      animations: 'disabled',
    });
};
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const select = (page: Page, name: string | RegExp) => page.getByRole('combobox', { name });
const scenario = (page: Page, id: string) => select(page, 'Scenario').selectOption(id);
const jump = (page: Page, label: string) =>
  select(page, 'Jump to trace event').first().selectOption({ label });
const heading = async (page: Page, name: string) =>
  expect(page.getByRole('heading', { name, exact: true })).toBeVisible();

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('command links, navigation collapse, map zoom, grid, pan and reset', async ({ page, request }) => {
  await request.post('/api/simulation', { data: { action: 'reset' } });
  await page.goto('/legacy.html#command');
  await expect(page.locator('canvas')).toBeVisible();
  await screenshot(page, '01-command-center');
  await button(page, 'Collapse navigation').click();
  await button(page, 'Expand navigation').click();
  const canvas = page.locator('canvas');
  const map = page.getByRole('region', { name: 'Interactive city map' });
  const reset = async () => button(page, 'Reset map view').click();
  await expect
    .poll(async () => {
      const mapBox = await map.boundingBox();
      const canvasBox = await canvas.boundingBox();
      return Math.abs(mapBox!.width - canvasBox!.width);
    })
    .toBeLessThan(2);
  const baseline = await canvas.screenshot();
  await button(page, 'Zoom in').click();
  await expect.poll(async () => (await canvas.screenshot()).equals(baseline)).toBe(false);
  const zoomed = await canvas.screenshot();
  await button(page, 'Zoom out').click();
  await expect.poll(async () => (await canvas.screenshot()).equals(zoomed)).toBe(false);
  const beforeGrid = await canvas.screenshot();
  await button(page, 'Toggle educational grid').click();
  await expect(button(page, 'Toggle educational grid')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await canvas.screenshot()).equals(beforeGrid)).toBe(false);
  await button(page, 'Toggle educational grid').click();
  const beforePan = await canvas.screenshot();
  const rect = (await map.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width / 2 + 80, rect.y + rect.height / 2 + 10, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await canvas.screenshot()).equals(beforePan)).toBe(false);
  const panned = await canvas.screenshot();
  await reset();
  await expect.poll(async () => (await canvas.screenshot()).equals(panned)).toBe(false);
  await page.getByText('Open live simulation', { exact: true }).click();
  await heading(page, 'Live Rescue Simulation');
  await page.getByRole('link', { name: 'Command Center', exact: true }).click();
  await page.getByText('Reports', { exact: true }).click();
  await heading(page, 'Mission Analytics');
  await page.getByRole('link', { name: 'Command Center', exact: true }).click();
  await page.getByText('Open lab', { exact: true }).click();
  await heading(page, 'Search Laboratory');
});

test('all five searches have different replay states and matching Python source', async ({ page }) => {
  test.setTimeout(80_000);
  await page.goto('/legacy.html#search');
  await page.getByText('Algorithm menu', { exact: true }).click();
  const algorithm = select(page, 'Algorithm');
  const canvas = page.locator('canvas');
  const slider = page.getByRole('slider', { name: 'Trace timeline' });
  const patterns = new Set<string>();
  async function captureCanvas() {
    let image = Buffer.alloc(0);
    await expect(async () => {
      // The archived map can replace its canvas when the next run adopts the scenario.
      image = Buffer.from(await canvas.screenshot({ timeout: 1500 }));
    }).toPass({ timeout: 6500 });
    return image;
  }
  for (const [id, preset, event, container] of [
    ['bfs', 'bfs', 'discover', 'FIFO queue'],
    ['dfs', 'dfs', 'expand node', 'DFS stack'],
    ['ids', 'ids', 'expand node', 'Depth-limited stack'],
    ['ucs', 'weighted', 'relax', 'Priority queue by g'],
    ['astar', 'weighted', 'relax', 'Priority queue by f'],
  ]) {
    await scenario(page, preset);
    await algorithm.selectOption(id);
    if (id === 'ids') await page.getByRole('spinbutton', { name: 'Depth limit' }).fill('4');
    const response = page.waitForResponse('**/api/search');
    await button(page, 'Run search').click();
    const [run] = await (await response).json();
    expect(run.status).toBe('found');
    patterns.add(
      JSON.stringify(
        run.trace
          .filter((frame: { event: string }) => frame.event === 'expand_node')
          .slice(0, 8)
          .map((frame: { current_node: number[] }) => frame.current_node),
      ),
    );
    await jump(page, event);
    await expect(page.getByRole('region', { name: container })).toBeVisible();
    await expect(page.getByText(`${id}.py`, { exact: true })).toBeVisible();
    const active = page.locator('.active-line');
    await expect(active).toHaveCount(1);
    await expect
      .poll(() =>
        active.evaluate((line) => {
          if (!(line instanceof HTMLElement) || !line.parentElement) return false;
          const pane = line.parentElement;
          return line.offsetTop >= pane.scrollTop && line.offsetTop < pane.scrollTop + pane.clientHeight;
        }),
      )
      .toBe(true);
    const before = await captureCanvas();
    await slider.press('End');
    await expect.poll(async () => (await captureCanvas()).equals(before)).toBe(false);
    if (id === 'dfs') {
      await jump(page, 'backtrack');
      await expect(
        page.locator('.trace-title strong').getByText('backtrack', { exact: true }),
      ).toBeVisible();
    }
    if (id === 'ids') {
      await jump(page, 'cutoff');
      await expect(
        page.locator('.trace-details').getByText('Depth limit', { exact: true }),
      ).toBeVisible();
    }
    if (id === 'astar') {
      await jump(page, 'relax');
      await expect(page.getByText('f · queue priority')).toBeVisible();
      await page.getByText('Search tree and parent relationships').click();
      await screenshot(page, '03-search-laboratory');
    }
  }
  expect(patterns.size).toBe(5);
  await button(page, 'Restart trace').click();
  await button(page, 'Next step').click();
  await button(page, 'Previous step').click();
  await expect(slider).toHaveValue('0');
  await select(page, 'Playback speed').selectOption('2');
  await button(page, 'Play trace').click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(0);
  await button(page, 'Pause trace').click();
  await slider.press('End');
  const beforeMovement = await captureCanvas();
  await button(page, 'Animate vehicle').click();
  await expect.poll(async () => (await captureCanvas()).equals(beforeMovement)).toBe(false);
  const target = select(page, 'Map click target');
  await target.selectOption('start');
  const box = (await canvas.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByRole('spinbutton', { name: 'Start X' })).not.toHaveValue('1');
  await page.getByRole('spinbutton', { name: 'Goal X' }).fill('48');
  await button(page, 'Run search').click();
  await expect(page.getByRole('alert')).toBeVisible();
});

test('live step moves on the assigned route and a manual blockage changes it', async ({ page }) => {
  await page.goto('/legacy.html#live');
  await page.getByText('Scenario, speed & advanced controls', { exact: true }).click();
  await scenario(page, 'basic');
  await button(page, 'Load / restart scenario').click();
  await heading(page, 'Basic Rescue');
  const newAlgorithm = page.waitForResponse('**/api/simulation');
  await select(page, 'Algorithm').selectOption('ucs');
  expect((await (await newAlgorithm).json()).algorithm).toBe('ucs');
  await select(page, 'Algorithm').selectOption('astar');
  await select(page, /Simulation speed/).selectOption('2');
  const before = await page.locator('canvas').screenshot();
  async function step() {
    const response = page.waitForResponse('**/api/simulation');
    await button(page, 'Step').click();
    return (await response).json();
  }
  const first = await step();
  expect(first.vehicles[0].position).toEqual(first.last_search.path[1]);
  await expect.poll(async () => (await page.locator('canvas').screenshot()).equals(before)).toBe(false);
  const blocked = first.vehicles[0].route[0];
  await select(page, /Incident type/).selectOption('blockage');
  await page.getByRole('spinbutton', { name: 'Incident cell X' }).fill(String(blocked[0]));
  await page.getByRole('spinbutton', { name: 'Incident cell Y' }).fill(String(blocked[1]));
  await button(page, 'Add incident').click();
  await expect(page.getByText(/Blockage reported at/).first()).toBeVisible();
  const after = await step();
  expect(after.last_search.run_id).not.toBe(first.last_search.run_id);
  expect(after.last_search.path).not.toContainEqual(blocked);
  await expect(page.getByText('replan', { exact: true })).toBeVisible();
  await button(page, 'Inspect latest route').click();
  await expect(page.getByText('f · queue priority')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Show planned routes' }).uncheck();
  await page.getByRole('checkbox', { name: 'Show search overlay' }).uncheck();
  await page.getByRole('checkbox', { name: 'Show planned routes' }).check();
  await page.getByRole('checkbox', { name: 'Show search overlay' }).check();
  await screenshot(page, '02-live-simulation');
  await button(page, 'Stop').click();
  await expect(button(page, 'Step')).toBeDisabled();
  await button(page, 'Reset').click();
  await expect(button(page, 'Start mission')).toBeEnabled();
});

test('comparison selects algorithms and advances synchronized trace', async ({ page }) => {
  await page.goto('/legacy.html#compare');
  await expect(button(page, 'Compare algorithms')).toBeEnabled();
  const bfs = page.getByRole('checkbox', { name: 'BFS', exact: true });
  await bfs.uncheck();
  await expect(bfs).not.toBeChecked();
  await page.getByRole('checkbox', { name: 'UCS', exact: true }).uncheck();
  await expect(button(page, 'Compare algorithms')).toBeDisabled();
  await page.getByRole('checkbox', { name: 'UCS', exact: true }).check();
  await button(page, 'Compare algorithms').click();
  await heading(page, 'Experiment results');
  await expect(page.locator('.comparison-card')).toHaveCount(2);
  await button(page, 'Next step').click();
  await expect(page.locator('.comparison-card .trace-title span')).toHaveText(['Step 2', 'Step 2']);
  await screenshot(page, '04-comparison-arena');
});

test('optimization shows accepted swaps, real fitness and every genetic operator', async ({ page }) => {
  await page.goto('/legacy.html#optimize');
  await button(page, 'Optimize route').click();
  await jump(page, 'accept');
  await expect(page.locator('.trace-title strong').getByText('accept', { exact: true })).toBeVisible();
  await select(page, 'Optimization method').selectOption('genetic_algorithm');
  await scenario(page, 'genetic');
  for (const [name, value] of [
    ['Population', '4'],
    ['Generations', '2'],
    ['Mutation', '1'],
    ['Crossover', '1'],
    ['Seed', '42'],
  ])
    await page.getByRole('spinbutton', { name: new RegExp(name, 'i') }).fill(value);
  const response = page.waitForResponse('**/api/optimization');
  await button(page, 'Optimize route').click();
  const result = await (await response).json();
  const generation = result.trace.find((item: { event: string }) => item.event === 'generation');
  for (const item of generation.population) expect(item.fitness).toBeCloseTo(1 / (1 + item.cost), 12);
  for (const label of ['select parents', 'crossover', 'mutation', 'survivors']) {
    await jump(page, label);
    await expect(page.locator('.trace-title')).toContainText(label);
  }
  await jump(page, 'generation');
  await select(page, 'Convergence metric').selectOption('fitness');
  await page.getByText('Population and fitness', { exact: true }).click();
  await expect(page.getByRole('columnheader', { name: 'fitness' })).toBeVisible();
  await button(page, 'Compare methods').click();
  await heading(page, 'Measured comparison');
  await screenshot(page, '05-rescue-optimization');
});

test('allocation shows domain pruning, rejection, backtracking and a valid result', async ({ page }) => {
  await page.goto('/legacy.html#allocation');
  await page.getByRole('spinbutton', { name: 'Hospital capacity' }).fill('0');
  await page.getByRole('checkbox', { name: 'Available' }).last().uncheck();
  await button(page, 'Solve allocation').click();
  await expect(page.getByText('unsatisfiable · 0 backtracks')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Available' }).last().check();
  await scenario(page, 'backtrack');
  await button(page, 'Solve allocation').click();
  await jump(page, 'reject');
  await expect(page.locator('.trace-title')).toContainText('reject');
  await jump(page, 'empty domain');
  await expect(page.locator('.trace-title')).toContainText('empty domain');
  await jump(page, 'backtrack');
  await expect(
    page.getByRole('row').filter({ has: page.getByRole('cell', { name: 'a', exact: true }) }),
  ).toContainText('second');
  await expect(page.locator('.active-line')).toContainText('backtrack');
  await screenshot(page, '06-resource-allocation');
});

test('Prolog templates query real Python knowledge base, bind variables and expose recursive rules', async ({
  page,
}) => {
  await page.goto('/legacy.html#knowledge');
  const query = select(page, /Query template/);
  for (const name of ['suitability', 'recommendations', 'reasons', 'eligibility', 'connections']) {
    await query.selectOption(name);
    const pending = page.waitForResponse('**/api/prolog');
    await button(page, 'Execute query').click();
    const response = await pending;
    expect(response.ok()).toBe(true);
    const result = await response.json();
    if (name === 'eligibility')
      expect(result.rows).toContainEqual({ vehicle: 'unit_02', victim: 'victim_01' });
    if (name === 'connections') expect(result.rows.length).toBeGreaterThan(0);
  }
  await expect(page.getByText(/reachable\(A, C\) :- reachable\(A, B\)/)).toBeVisible();
  await page.getByText(/Scenario facts \(/).click();
  await expect(page.getByText(/vehicle\(unit_01, ambulance\)/).first()).toBeVisible();
  const graph = page.locator('.react-flow');
  for (const title of ['zoom in', 'zoom out', 'fit view'])
    await graph.getByRole('button', { name: title, exact: false }).click();
  await select(page, 'Prolog source file').selectOption('facts.pl');
  await select(page, 'Prolog source file').selectOption('expert.pl');
  await expect(page.getByText(/priority\(critical, 1\)/)).toBeVisible();
  await select(page, 'Prolog source file').selectOption('rules.pl');
  await page.getByText('Edit structured scenario facts', { exact: true }).click();
  await select(page, /victim_01 requires/).selectOption('medical');
  await query.selectOption('eligibility');
  await button(page, 'Execute query').click();
  await expect(page.getByRole('row').filter({ hasText: /unit_01.*victim_01/ })).toBeVisible();
  await page.getByText(/Scenario facts \(/).click();
  await screenshot(page, '07-knowledge-base');
});

test('expert system presents forward facts, backward proof and Prolog conclusions', async ({ page }) => {
  await page.goto('/legacy.html#expert');
  const mode = select(page, /Inference mode/);
  await button(page, 'Run inference').click();
  await expect(page.getByText('forward_chaining.py', { exact: true })).toBeVisible();
  await expect(page.locator('.active-line')).toContainText('rule_fired');
  await mode.selectOption('backward');
  await page.getByRole('textbox', { name: 'Goal' }).fill('victim_01:high_priority');
  await button(page, 'Run inference').click();
  await expect(page.locator('.proof').getByText('proved', { exact: true })).toBeVisible();
  await screenshot(page, '08-expert-system');
  await mode.selectOption('prolog');
  await button(page, 'Run inference').click();
  await expect(page.getByText(/priority\(critical, 1\)/)).toBeVisible();
});

test('analytics refreshes, filters, expands reports and exports JSON', async ({ page }) => {
  await page.goto('/legacy.html#analytics');
  await button(page, 'Refresh results').click();
  await select(page, 'Report type').selectOption('search');
  await page
    .locator('summary')
    .filter({ hasText: /search ·/ })
    .first()
    .click();
  await expect(page.getByRole('columnheader', { name: 'compute ms' }).first()).toBeVisible();
  const download = page.waitForEvent('download');
  await button(page, 'Export JSON').click();
  expect((await download).suggestedFilename()).toBe('rescueroute-reports.json');
  await screenshot(page, '09-mission-analytics');
});

test('editor validates imports, edits incident and victim parameters, exports and resets', async ({
  page,
  request,
}) => {
  await page.goto('/legacy.html#editor');
  const file = page.locator('input[type=file]');
  await file.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  });
  await expect(page.getByRole('alert')).toBeVisible();
  const basic = await (await request.get('/api/scenarios/basic')).json();
  await file.setInputFiles({
    name: 'demo.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...basic, name: 'Demo import' })),
  });
  await expect(page.getByRole('textbox', { name: 'Scenario name' })).toHaveValue('Demo import');
  const brush = select(page, /Brush/);
  const setCell = async (x: string, y: string) => {
    await page.getByRole('spinbutton', { name: 'Selected cell X' }).fill(x);
    await page.getByRole('spinbutton', { name: 'Selected cell Y' }).fill(y);
  };
  await page.getByRole('textbox', { name: 'Description' }).fill('Saved scenario for audit');
  await setCell('7', '5');
  await select(page, /Victim severity/).selectOption('severe');
  await select(page, /Required equipment/).selectOption('fire');
  await page.getByRole('checkbox', { name: /Hospital transport/ }).uncheck();
  await setCell('1', '5');
  await page.getByRole('checkbox', { name: 'water', exact: true }).check();
  await setCell('4', '5');
  await brush.selectOption('incident');
  await select(page, /Incident/)
    .filter({ visible: true })
    .last()
    .selectOption('fire');
  await page.getByRole('spinbutton', { name: 'Scheduled tick' }).fill('2');
  await button(page, 'Apply brush').click();
  await brush.selectOption('terrain');
  await select(page, 'Terrain').selectOption('road');
  await page.getByRole('spinbutton', { name: 'Movement cost' }).fill('2');
  await button(page, 'Apply brush').click();
  await screenshot(page, '10-scenario-editor');
  const download = page.waitForEvent('download');
  await button(page, 'Export JSON').click();
  expect((await download).suggestedFilename()).toBe('rescueroute-scenario.json');
  await button(page, 'Reset draft').click();
  await expect(page.getByRole('textbox', { name: 'Scenario name' })).toHaveValue('Basic Rescue');
  await page.getByRole('spinbutton', { name: 'Width', exact: true }).fill('6');
  await page.getByRole('spinbutton', { name: 'Height', exact: true }).fill('5');
  await button(page, 'New city').click();
  await expect(page.getByRole('textbox', { name: 'Scenario name' })).toHaveValue('New City');
  for (const [x, tool] of [
    ['1', 'ambulance'],
    ['2', 'firetruck'],
    ['3', 'rescue'],
    ['4', 'victim'],
    ['2', 'erase'],
  ]) {
    await brush.selectOption(tool);
    await setCell(x, '1');
    await button(page, 'Apply brush').click();
  }
  const brushExport = page.waitForEvent('download');
  await button(page, 'Export JSON').click();
  const data = JSON.parse(await readFile(await (await brushExport).path(), 'utf8'));
  expect(
    data.vehicles.map((unit: { kind: string; position: number[] }) => [unit.kind, unit.position]),
  ).toEqual([
    ['ambulance', [1, 1]],
    ['rescue', [3, 1]],
  ]);
  expect(data.victims.map((victim: { position: number[] }) => victim.position)).toEqual([[4, 1]]);
});

test('compact viewport keeps every screen within horizontal bounds', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const id of [
    'command',
    'live',
    'search',
    'compare',
    'optimize',
    'allocation',
    'knowledge',
    'expert',
    'analytics',
    'editor',
  ]) {
    await page.goto(`/legacy.html#${id}`);
    await expect(page.getByText('System online')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBeLessThanOrEqual(390);
  }
});

test('Chrome with external networking blocked still runs local search and Prolog', async ({
  baseURL,
}) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--proxy-server=http://127.0.0.1:9',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  try {
    const page = await browser.newPage();
    const external: string[] = [];
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === '127.0.0.1') return route.continue();
      external.push(url.origin);
      return route.abort();
    });
    await page.goto(`${baseURL}/legacy.html#search`);
    await expect(page.getByText('System online')).toBeVisible();
    await button(page, 'Run search').click();
    await expect(page.getByText('f · queue priority')).toBeVisible();
    await expect(page.locator('canvas')).toBeVisible();
    await page.getByRole('link', { name: 'Knowledge Base', exact: true }).click();
    await select(page, /Query template/).selectOption('connections');
    await button(page, 'Execute query').click();
    await expect(page.getByText(/\d+ solutions/)).toBeVisible();
    const apiPort = process.env.RESCUEROUTE_TEST_API_PORT ?? '8001';
    const docs = await page.goto(`http://127.0.0.1:${apiPort}/docs`);
    expect(docs?.ok()).toBe(true);
    await expect(page.getByRole('heading', { name: 'RescueRoute', exact: false }).first()).toBeVisible();
    expect(external).toEqual([]);
  } finally {
    await browser.close();
  }
});

test('map fallback supports grid, zoom and coordinate selection without canvas graphics', async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/legacy.html#search');
  const fallback = page.locator('svg.svg-map');
  await expect(fallback).toBeVisible();
  await button(page, 'Zoom in').click();
  await expect(fallback).toHaveCSS('transform', 'matrix(1.25, 0, 0, 1.25, 0, 0)');
  await button(page, 'Reset map view').click();
  await button(page, 'Toggle educational grid').click();
  await expect(fallback.locator('rect[stroke="#7890ae"]').first()).toBeVisible();
  await select(page, 'Map click target').selectOption('start');
  await fallback.locator('rect[x="96"][y="96"]').click();
  await expect(page.getByRole('spinbutton', { name: 'Start X' })).toHaveValue('2');
  await expect(page.getByRole('spinbutton', { name: 'Start Y' })).toHaveValue('2');
});
