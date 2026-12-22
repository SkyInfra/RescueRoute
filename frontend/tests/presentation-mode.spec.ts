import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  test.setTimeout(160000);
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 25000 });
});
test.afterEach(async ({ request }) => {
  for (const region of ['swabi', 'park-road'])
    await request.post('/api/geo/autonomous-reset?region=' + region, { data: { confirm: true } });
});

const panel = (page: Page) => page.getByRole('region', { name: 'Demonstration Mode' });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function submit(page: Page) {
  await page.getByLabel('Execution mode').selectOption('demonstration');
  const [accepted] = await Promise.all([
    page.waitForResponse('**/api/geo/autonomous'),
    button(page, 'Report Emergency').click(),
  ]);
  const url = '/api/geo/autonomous/' + (await accepted.json()).id;
  await expect(panel(page)).toHaveAttribute('data-phase', 'analysis', { timeout: 30000 });
  await page.getByLabel('Automatic demonstration').uncheck();
  expect(
    (await page.request.post(url + '/control', { data: { action: 'speed', speed: 4 } })).ok(),
  ).toBeTruthy();
  return url;
}
async function explore(page: Page, controls = false) {
  const demo = panel(page);
  await button(page, 'Start exploration').click();
  await expect(demo.locator('[data-operation]')).toHaveCount(5);
  await expect(page.locator('.map-host')).toHaveAttribute('data-search-nodes', /^[1-9]/);
  await expect(demo.locator('table,.selected-route-result')).toHaveCount(0);
  await expect(page.locator('.map-host')).toHaveAttribute('data-candidate-route-groups', '0');
  if (controls) {
    await button(page, 'Pause').click();
    await button(page, 'Next step').click();
    await button(page, 'Previous step').click();
    await demo.getByLabel('Playback speed').selectOption('4');
    await button(page, 'Resume').click();
    await button(page, 'Replay exploration').click();
  }
}
async function decide(page: Page, skip = true, single = true) {
  if (skip) await button(page, 'Skip exploration').click();
  await expect(panel(page)).toHaveAttribute('data-phase', 'comparison', { timeout: 18000 });
  await expect(panel(page).locator('tbody tr')).toHaveCount(5);
  const map = page.locator('.map-host');
  await expect(map).toHaveAttribute('data-candidate-route-groups', /^[1-9]/);
  if (single) await expect(map).toHaveAttribute('data-selected-route-edges', '');
  await button(page, 'Show AI decision').click();
  await expect(panel(page).locator('.selected-route-result')).toBeVisible();
  await expect(map).toHaveAttribute('data-selected-route-edges', /.+/);
}
async function dispatch(page: Page) {
  const [response] = await Promise.all([
    page.waitForResponse('**/presented/*'),
    button(page, 'Continue to dispatch').click(),
  ]);
  expect(response.status()).toBe(200);
  return response.url();
}
test('Swabi medical presentation gates both response and transport', async ({ page }) => {
  await page.locator('.region-selector>button').click();
  await page.getByLabel('Search cities').fill('Swabi');
  await button(page, 'Swabi Offline routing').click();
  await expect(page).toHaveTitle(/Swabi/);
  await page.getByLabel('Category', { exact: true }).selectOption('medical');
  const url = await submit(page);
  const position = async () =>
    (await (await page.request.get(url + '?traces=false')).json()).motion.position;
  let previous = '';
  for (const stage of ['Emergency response', 'Hospital transport']) {
    await expect(panel(page)).toContainText(stage, { timeout: 65000 });
    const start = await position();
    await explore(page, !previous);
    await expect(page.locator('.map-host')).toHaveAttribute('data-selected-route-edges', '');
    if (previous) expect((await page.request.post(previous, { data: {} })).status()).toBe(409);
    await decide(page, false);
    expect(await position()).toEqual(start);
    previous = await dispatch(page);
    await expect.poll(position).not.toEqual(start);
  }
  await expect(page.getByRole('heading', { name: 'Mission complete' })).toBeVisible({ timeout: 60000 });
  const history = page.getByLabel('Recorded calculation');
  for (const stage of ['Emergency response', 'Hospital transport']) {
    await history.selectOption({ label: stage });
    await button(page, 'Replay trace').click();
    await button(page, 'Pause trace').click();
    await expect(page.locator('.map-host')).toHaveAttribute('data-search-nodes', /^[1-9]/);
    expect((await (await page.request.get(url + '?traces=false')).json()).status).toBe('complete');
  }
  await button(page, 'New Emergency').click();
  await expect(page.locator('.map-host')).toHaveAttribute('data-selected-route-edges', '');
  await page.getByRole('textbox', { name: 'Find a mapped location' }).fill('34.18560245, 72.5154546');
  await button(page, 'Go to coordinates (latitude, longitude)').click();
  await button(page, 'Use as emergency location').click();
  await page.getByLabel('Category', { exact: true }).selectOption('fire');
  await page.getByLabel('Injured people').selectOption('no');
  const fire = await submit(page);
  await explore(page);
  await decide(page);
  await dispatch(page);
  await expect
    .poll(async () => (await (await page.request.get(fire + '?traces=false')).json()).motion.traveled_m)
    .toBeGreaterThan(0);
});

for (const count of [2, 3])
  test('presentation gates ' + count + ' responders independently', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Find a mapped location' }).fill('33.6501, 73.1579');
    await button(page, 'Go to coordinates (latitude, longitude)').click();
    await button(page, 'Use as emergency location').click();
    await page.getByLabel('Category', { exact: true }).selectOption('accident');
    await page.getByLabel('Injured people').selectOption('yes');
    await page.getByLabel('Active fire', { exact: true }).check();
    if (count === 3) await page.getByLabel('Trapped people', { exact: true }).check();
    const url = await submit(page);
    const read = async () => (await (await page.request.get(url + '?traces=false')).json()).responders;
    const initial = await read();
    expect(initial.length).toBe(count);
    for (let i = 0; i < count; i++) {
      await expect(panel(page)).toHaveAttribute(
        'data-calculation',
        initial[i].motion.pending_comparison,
      );
      await explore(page);
      const members = await read();
      if (i > 0) expect(members[0].motion.traveled_m).toBeGreaterThan(0);
      expect(members[i].motion.traveled_m).toBe(0);
      await decide(page, true, i === 0);
      await dispatch(page);
    }
    if (count === 2) {
      await page
        .getByLabel('Vehicle comparisons')
        .getByRole('button', { name: /Ambulance/ })
        .click();
      await page.getByRole('button', { name: 'Simulate Roadblock Ahead' }).click();
      await expect(panel(page)).toContainText('Replanning');
      const before = (await read())[0];
      await explore(page);
      await decide(page, true, false);
      expect((await read())[0].motion.position).toEqual(before.motion.position);
      await dispatch(page);
    }
    await expect(panel(page)).toContainText('Hospital transport', { timeout: 60000 });
    await page.getByLabel('Automatic demonstration').check();
    for (const phase of ['exploration', 'comparison', 'decision']) {
      await expect(panel(page)).toHaveAttribute('data-phase', phase, { timeout: 20000 });
    }
    await expect(page.getByRole('heading', { name: 'Mission complete' })).toBeVisible({
      timeout: 60000,
    });
  });

test('reopening an occupied road requires a new presentation and respects supervisor pause', async ({
  page,
}) => {
  await button(page, 'Presentation').click();
  await expect(page.getByLabel('Execution mode')).toHaveValue('demonstration');
  const url = await submit(page);
  const motion = async () => (await (await page.request.get(url + '?traces=false')).json()).motion;
  expect((await page.request.post(url + '/control', { data: { action: 'resume' } })).status()).toBe(409);
  await explore(page);
  await decide(page);
  await dispatch(page);
  await expect.poll(async () => (await motion()).traveled_m).toBeGreaterThan(0);
  await button(page, 'Pause simulation').click();
  await expect(button(page, 'Resume simulation')).toBeVisible();
  const before = await motion();
  await page.getByText('Introduce a simulated road disruption').click();
  await page.getByLabel('Road segment').selectOption(before.remaining.edge_ids[0]);
  await button(page, 'Close road').click();
  await expect.poll(async () => (await motion()).status).toBe('unreachable');
  await button(page, 'Reopen road').click();
  await expect(panel(page)).toContainText('Replanning');
  await explore(page);
  await decide(page);
  await dispatch(page);
  await expect(button(page, 'Resume simulation')).toBeVisible();
  expect((await motion()).position).toEqual(before.position);
  await button(page, 'Resume simulation').click();
  await expect.poll(async () => (await motion()).position).not.toEqual(before.position);
});
