import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const root = process.env.RESCUEROUTE_CAPTURE_BASE ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const routes = [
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
];
const shot = async (page, path) => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.screenshot({ path, quality: 86, fullPage: true, animations: 'disabled' });
};
const button = (page, name) => page.getByRole('button', { name, exact: true });
const section = (page, title) => page.getByRole('heading', { name: title, exact: true }).waitFor();
try {
  if (!process.argv.includes('--evidence-only'))
    for (const [width, height] of [
      [1440, 900],
      [1280, 800],
    ]) {
      await mkdir(`../artifacts/v2/after/${width}`, { recursive: true });
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      const failures = [];
      page.on('pageerror', (error) => failures.push(error.message));
      for (const id of routes) {
        const query =
          {
            live: '?scenario=central',
            search: '?demo=astar',
            optimize: '?demo=genetic',
            allocation: '?demo=backtrack',
          }[id] ?? '';
        await page.goto(`${root}/#${id}${query}`);
        await page.locator('main h1').waitFor();
        await page.getByText('System online', { exact: true }).waitFor();
        if (['command', 'live', 'search', 'optimize', 'editor'].includes(id))
          await page.locator('canvas').first().waitFor();
        if (id === 'live') {
          await section(page, 'Central City Disaster Response');
          await button(page, 'Run AI').click();
          await page.getByText('Exploring the city', { exact: false }).first().waitFor();
        } else if (id === 'search') {
          await page.getByRole('combobox', { name: 'Scenario', exact: true }).selectOption('weighted');
          await button(page, 'Run search').click();
          await page
            .getByRole('combobox', { name: 'Jump to trace event' })
            .selectOption({ label: 'relax' });
          await button(page, 'View Python Code').click();
        } else if (id === 'compare') {
          await button(page, 'Compare algorithms').click();
          await section(page, 'Experiment results');
          await page.getByRole('slider', { name: 'Trace timeline' }).press('End');
        } else if (id === 'optimize') {
          await button(page, 'Optimize route').click();
          await section(page, 'Convergence');
          await page
            .getByRole('combobox', { name: 'Jump to trace event' })
            .selectOption({ label: 'crossover' });
        } else if (id === 'allocation') {
          await button(page, 'Solve allocation').click();
          await page
            .getByRole('combobox', { name: 'Jump to trace event' })
            .selectOption({ label: 'reject' });
        } else if (id === 'knowledge') {
          await button(page, 'Execute query').click();
          await page.getByText(/\d+ solutions/).waitFor();
        } else if (id === 'expert') {
          await button(page, 'Run inference').click();
          await button(page, 'Why this decision?').click();
        }
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        if (overflow) throw new Error(`Horizontal overflow on ${id} at ${width} px`);
        if (failures.length) throw new Error(`${id}: ${failures.join('; ')}`);
        await shot(page, `../artifacts/v2/after/${width}/${id}.jpg`);
        console.log(width, id);
      }
      await page.close();
    }
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
  });
  await page.goto(`${root}/#live?scenario=central`);
  await section(page, 'Central City Disaster Response');
  await button(page, 'Run AI').click();
  await button(page, 'Show final route').click();
  const snapshot = async () => (await page.request.get(`${root}/api/simulation`)).json();
  await mkdir('../artifacts/v2/evidence', { recursive: true });
  const ledger = [];
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const recorder = new MediaRecorder(canvas.captureStream(18), { mimeType: 'video/webm' });
    const pieces = [];
    recorder.ondataavailable = (event) => pieces.push(event.data);
    window.routeEvidence = new Promise((resolve) => {
      recorder.onstop = () => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(new Blob(pieces, { type: 'video/webm' }));
      };
    });
    window.finishRouteEvidence = () => recorder.stop();
    recorder.start();
  });
  for (let tick = 0; tick <= 3; tick++) {
    if (tick > 0) {
      await button(page, 'Step').click();
      await page
        .getByText(`T+${String(tick).padStart(3, '0')}`, { exact: true })
        .first()
        .waitFor();
    }
    const current = await snapshot();
    ledger.push({
      tick: current.tick,
      vehicles: current.vehicles.map(({ id, position, route }) => ({ id, position, route })),
      events: current.events.filter((event) => event.tick === current.tick),
    });
    await shot(page, `../artifacts/v2/evidence/tick-${tick}.jpg`);
  }
  await writeFile(
    '../artifacts/v2/evidence/mission-frames.json',
    JSON.stringify(ledger, null, 2) + '\n',
  );
  const video = await page.evaluate(async () => {
    window.finishRouteEvidence();
    return await window.routeEvidence;
  });
  await writeFile('../artifacts/v2/evidence/movement.webm', Buffer.from(video.split(',')[1], 'base64'));
  await page.request.post(`${root}/api/simulation`, { data: { action: 'configure', speed: 5 } });
  await button(page, 'Resume').click();
  await page.getByText('4 of 4 victims rescued.', { exact: true }).waitFor();
  await shot(page, `../artifacts/v2/evidence/mission-complete.jpg`);
  await button(page, 'Reset').click();
} finally {
  await browser.close();
}
