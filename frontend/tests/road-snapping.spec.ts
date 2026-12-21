import { expect, test, type Page } from '@playwright/test';

async function selectCoordinates(page: Page, value: string) {
  await page.getByRole('textbox', { name: 'Find a mapped location' }).fill(value);
  await page.getByRole('button', { name: 'Go to coordinates (latitude, longitude)' }).click();
  const [response] = await Promise.all([
    page.waitForResponse('**/api/geo/autonomous-location'),
    page.getByRole('button', { name: 'Use as emergency location' }).click(),
  ]);
  return response;
}

test('Swabi rejects an off-network pin and routes a medical dispatch to a road interior', async ({
  page,
  request,
}) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 25000 });
  await page.locator('.region-selector>button').click();
  await page.getByLabel('Search cities').fill('Swabi');
  await page.getByRole('button', { name: 'Swabi Offline routing' }).click();
  await expect(page.getByRole('button', { name: 'Swabi', exact: true })).toBeVisible({
    timeout: 25_000,
  });
  await expect(page.locator('[data-map-loaded=true]')).toBeVisible({ timeout: 25_000 });
  await expect(page).toHaveTitle(/Swabi/);
  await expect(page.getByRole('checkbox', { name: 'Show Completed Missions' })).not.toBeChecked();
  const endpoint = '/api/geo/autonomous?region=swabi';
  const before = await (await request.get(endpoint)).json();
  const report = page.getByRole('button', { name: 'Report Emergency', exact: true });
  const invalid = await selectCoordinates(page, '0, 0');
  expect(invalid.status()).toBe(422);
  await expect(page.getByRole('alert')).toContainText('within 250 m of an open, traversable road');
  await expect(report).toBeDisabled();
  expect(await (await request.get(endpoint)).json()).toEqual(before);

  const interior = await selectCoordinates(page, '34.18560245, 72.5154546');
  expect(interior.ok()).toBe(true);
  const nearest = await interior.json();
  expect(nearest.distance_m).toBeLessThan(0.1);
  expect(nearest.node).toMatch(/^9\d{19}$/);
  const offset = await selectCoordinates(page, '34.18572, 72.5154546');
  expect(offset.ok()).toBe(true);
  const snapped = await offset.json();
  expect(snapped.distance_m).toBeGreaterThan(2);
  await expect(
    page.getByRole('status').filter({ hasText: 'Selected pin and road access point' }),
  ).toBeVisible();
  const [accepted] = await Promise.all([
    page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/geo/autonomous') && response.request().method() === 'POST',
    ),
    report.click(),
  ]);
  expect(accepted.status()).toBe(202);
  const { id } = await accepted.json();
  try {
    await expect(page.getByRole('heading', { name: 'Vehicle moving automatically' })).toBeVisible({
      timeout: 20_000,
    });
    const mission = await (await request.get(`/api/geo/autonomous/${id}?traces=false`)).json();
    expect(mission.stages.response.goal).toBe(snapped.node);
    expect(mission.stages.response.routes).toHaveLength(5);
    const overlay = Object.keys(mission.routing_geometry.roads);
    const route = mission.motion.route.edge_ids as string[];
    expect(route.some((edge) => overlay.includes(edge))).toBe(true);
    await expect(page.locator('.map-host')).toHaveAttribute(
      'data-selected-route-edges',
      route.join(','),
    );
    // Closing the parent of the split road removes all access to the interior goal.
    await page.getByRole('button', { name: 'Pause simulation' }).click();
    await expect(page.getByText('Resume simulation')).toBeVisible();
    await page.getByText('Introduce a simulated road disruption').click();
    const last = route.at(-1)!;
    await page.getByLabel('Road segment').selectOption(last);
    const disruption = page.waitForResponse('**/autonomous/*/disrupt');
    await page.getByRole('button', { name: 'Close road', exact: true }).click();
    const held = await (await disruption).json();
    expect(held.status).toBe('unreachable');
    expect(held.replans.at(-1).comparison.selected).toBeNull();
    await expect(page.getByLabel('Road replanning result')).toContainText('Blocked');
    const reopen = page.waitForResponse('**/autonomous/*/disrupt');
    await page.getByRole('button', { name: 'Reopen road', exact: true }).click();
    const restored = await (await reopen).json();
    expect(restored.status).toBe('paused');
    expect(restored.motion.position).toEqual(held.motion.position);
  } finally {
    await request.post(`/api/geo/autonomous/${id}/control`, { data: { action: 'stop' } });
  }
});
