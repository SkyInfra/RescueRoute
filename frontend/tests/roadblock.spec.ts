import { test, expect, type Page } from '@playwright/test';
const reset = '/api/geo/autonomous-reset?region=park-road';
test.beforeEach(async ({ request }) => {
  expect((await request.post(reset, { data: { confirm: true } })).ok()).toBeTruthy();
});
test.afterEach(async ({ request }) => {
  await request.post(reset, { data: { confirm: true } });
});
async function disrupt(page: Page, button: import('@playwright/test').Locator) {
  const [response] = await Promise.all([
    page.waitForResponse('**/autonomous/*/disrupt'),
    button.click(),
  ]);
  const result = await response.json();
  expect(response.ok(), JSON.stringify(result.detail)).toBe(true);
  return result;
}
async function selectRoad(page: Page) {
  const map = page.locator('.map-host');
  const pop = page.locator('.road-popover');
  for (let x = 220; x < 760; x += 16) {
    await map.click({ position: { x, y: 350 }, force: true });
    if (await pop.isVisible()) return pop;
  }
  throw Error('No road hit');
}
test('manual road action changes the autonomous graph', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Report Emergency', exact: true }).click();
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.getByText('Resume simulation')).toBeVisible();
  const pop = await selectRoad(page);
  const closed = await disrupt(page, pop.getByRole('button', { name: 'Close Road' }));
  const [edge] = closed.motion.closures;
  expect(edge).toBeTruthy();
  await expect(page.locator('.map-host')).toHaveAttribute('data-closed-edges', JSON.stringify([edge]));
  await expect(pop).toContainText('Closed');
  const reopened = await disrupt(page, pop.getByRole('button', { name: 'Reopen Road' }));
  expect(reopened.motion.closures).toEqual([]);
  await expect(page.locator('.map-host')).toHaveAttribute('data-closed-edges', '[]');
  await page.getByLabel('Dismiss road details').click();
  await page.getByText('Introduce a simulated road disruption').click();
  await page.getByLabel('Road segment').selectOption(reopened.motion.remaining.edge_ids[0]);
  const held = await disrupt(page, page.getByRole('button', { name: 'Close road', exact: true }));
  expect(held.status).toBe('unreachable');
  expect(held.motion.position).toEqual(reopened.motion.position);
  const recovered = await disrupt(page, page.getByRole('button', { name: 'Reopen road', exact: true }));
  expect(recovered.status).toBe('paused');
  expect(recovered.motion.position).toEqual(held.motion.position);
});

for (let cycle = 1; cycle <= 3; cycle++)
  test('combined roadblock, transport and replay ' + cycle, async ({ page }) => {
    test.setTimeout(90000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 20000 });
    await page.getByRole('textbox', { name: 'Find a mapped location' }).fill('33.6501, 73.1579');
    await page.getByRole('button', { name: 'Go to coordinates (latitude, longitude)' }).click();
    await page.getByRole('button', { name: 'Use as emergency location' }).click();
    await page.getByLabel('Category', { exact: true }).selectOption('accident');
    await page.getByLabel('Injured people').selectOption('yes');
    await page.getByLabel('Active fire', { exact: true }).check();
    const post = page.waitForResponse('**/api/geo/autonomous');
    await page.getByRole('button', { name: 'Report Emergency', exact: true }).click();
    const id = (await (await post).json()).id;
    const read = async () =>
      (await page.request.get('/api/geo/autonomous/' + id + '?traces=false')).json();
    await expect
      .poll(
        async () =>
          (await read()).responders.filter(
            (item: { motion: { traveled_m: number } }) => item.motion.traveled_m > 0,
          ).length,
      )
      .toBe(2);
    await page
      .getByLabel('Vehicle comparisons')
      .getByRole('button', { name: /Ambulance/ })
      .click();
    const labels = page.locator('.fleet-labels button');
    await expect(labels).toHaveCount(2);
    const [a, b] = await labels.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().toJSON()),
    );
    expect(a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left).toBe(true);
    const before = await read();
    expect(Object.keys(before.analysis.tasks).sort()).toEqual(['firefighting', 'medical']);
    for (const member of before.responders) expect(member.stages.response.routes).toHaveLength(5);
    const result = await disrupt(page, page.getByRole('button', { name: 'Simulate Roadblock Ahead' }));
    const [edge] = result.demo_closures;
    expect(edge).toBeTruthy();
    const [medic, engine] = result.responders;
    expect(medic.type).toBe('ambulance');
    expect(medic.motion.replan_count).toBe(1);
    expect(medic.motion.replan.previous.edge_ids).toContain(edge);
    expect(medic.motion.remaining.edge_ids).not.toContain(edge);
    expect(medic.replans[0].comparison.routes).toHaveLength(5);
    expect(engine.motion.replan_count).toBe(0);
    expect(engine.motion.route.edge_ids).toEqual(before.responders[1].motion.route.edge_ids);
    await expect(page.locator('.map-host')).toHaveAttribute('data-closed-edges', JSON.stringify([edge]));
    await expect
      .poll(async () => (await read()).responders[1].motion.traveled_m)
      .toBeGreaterThan(engine.motion.traveled_m);
    const restored = await disrupt(page, page.getByRole('button', { name: 'Restore Demo Closures' }));
    expect(restored.motion.closures).toEqual([]);
    await page.getByLabel('Simulation speed').selectOption('4');
    await expect(page.getByRole('heading', { name: 'Mission complete' })).toBeVisible({
      timeout: 55000,
    });
    const final = await read();
    expect(final.motion.phase).toBe('transport');
    expect(final.responders[1].motion.status).toBe('complete');
    await page.getByLabel('Recorded calculation').selectOption(medic.replans[0].comparison.id);
    await page.getByRole('button', { name: 'Replay trace' }).click();
    await expect(page.locator('[data-search][data-operation]')).toHaveCount(5);
    await page.getByRole('button', { name: 'Expand Results' }).click();
    const table = page.locator('.dispatch-table').first();
    expect(await table.evaluate((node) => node.clientWidth >= node.scrollWidth)).toBe(true);
    await page.getByRole('button', { name: 'Restore Map' }).click();
    await page.getByRole('slider', { name: 'Results panel width' }).fill('520');
    await page.getByText('Route visibility', { exact: true }).click();
    await page.getByRole('button', { name: 'Show Selected Route Only' }).click();
    const map = page.locator('.map-host');
    await expect(map).toHaveAttribute('data-selected-route-edges', /\S/);
    await expect(map).toHaveAttribute('data-candidate-route-groups', '0');
    await page.getByRole('button', { name: 'Show All Candidate Routes' }).click();
    await expect(map).toHaveAttribute('data-candidate-route-groups', /^[1-9]/);
    await page.getByLabel('Alternative opacity').fill('0.25');
    for (const name of ['BFS', 'DFS', 'IDS', 'UCS', 'A*']) {
      const toggle = page.locator('.route-options').getByRole('checkbox', { name, exact: true });
      await toggle.uncheck();
    }
    await expect(map).toHaveAttribute('data-candidate-route-groups', '0');
    await page.getByRole('button', { name: 'New Emergency', exact: true }).click();
    await expect(page.locator('.map-host')).toHaveAttribute('data-selected-route-edges', '');
    await expect(page.locator('.map-host')).toHaveAttribute('data-search-nodes', '0');
    expect(errors).toEqual([]);
  });

test('medical report with fire and entrapment exposes all three inferred responders', async ({
  page,
}) => {
  test.setTimeout(85000);
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 20000 });
  await page.getByRole('textbox', { name: 'Find a mapped location' }).fill('33.6501, 73.1579');
  await page.getByRole('button', { name: 'Go to coordinates (latitude, longitude)' }).click();
  await page.getByRole('button', { name: 'Use as emergency location' }).click();
  await page.getByLabel('Active fire', { exact: true }).check();
  await page.getByLabel('Trapped people', { exact: true }).check();
  await page.getByRole('button', { name: 'Report Emergency', exact: true }).click();
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.getByRole('button', { name: 'Resume simulation' })).toBeVisible();
  const brief = page.locator('.incident-brief').filter({ hasText: 'Applied rules' });
  await expect(brief.locator('summary')).toContainText(
    'Medical response + Firefighting + Specialized rescue',
  );
  await brief.locator('summary').click();
  for (const rule of ['medical_category', 'reported_fire', 'reported_entrapment'])
    await expect(brief).toContainText(new RegExp(rule.replace('_', ' '), 'i'));
  const labels = page.locator('.fleet-labels button');
  await expect(labels).toHaveCount(3);
  for (let index = 0; index < 3; index++) {
    const label = labels.nth(index);
    await expect(label).toHaveAttribute('title', /paused.*s remaining/);
    await label.click({ timeout: 5000 });
    await expect(label).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.route-comparison').first().locator('tbody tr')).toHaveCount(5);
  }
  await page.getByLabel('Simulation speed').selectOption('4');
  await page.getByRole('button', { name: 'Resume simulation' }).click();
  await expect(page.getByRole('heading', { name: 'Mission complete' })).toBeVisible({ timeout: 55000 });
  await expect(page.locator('.dispatch-final-task')).toHaveCount(3);
});

test('a closure behind the vehicle disappears from green navigation without losing the recorded route', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 20000 });
  const post = page.waitForResponse('**/api/geo/autonomous');
  await page.getByRole('button', { name: 'Report Emergency', exact: true }).click();
  const { id } = await (await post).json();
  const read = async () =>
    (await (await page.request.get('/api/geo/autonomous/' + id + '?traces=false')).json()).motion;
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.getByText('Resume simulation')).toBeVisible();
  const before = await read();
  const edge = before.remaining.edge_ids[0];
  await page.getByText('Introduce a simulated road disruption').click();
  await page.getByLabel('Road segment').selectOption(edge);
  await page.getByText('Resume simulation').click();
  await expect
    .poll(async () => (await read()).remaining.edge_ids.includes(edge), { timeout: 15000 })
    .toBe(false);
  const after = await disrupt(page, page.getByRole('button', { name: 'Close road', exact: true }));
  expect(after.motion.road_change.affected).toBe(false);
  expect(after.motion.replan_count).toBe(0);
  expect(after.stages.response.selected.edge_ids).toContain(edge);
  const map = page.locator('.map-host');
  await expect(map).toHaveAttribute('data-closed-edges', JSON.stringify([edge]));
  await expect(map).toHaveAttribute('data-selected-route-edges', /\S/);
  expect((await map.getAttribute('data-selected-route-edges'))?.split(',')).not.toContain(edge);
  await expect.poll(async () => (await read()).traveled_m).toBeGreaterThan(after.motion.traveled_m);
});
