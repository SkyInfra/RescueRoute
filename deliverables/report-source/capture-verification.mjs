import { chromium } from '../../frontend/node_modules/playwright/index.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(pathToFileURL(resolve('artifacts/final-report/verification-view.html')).href);
  await page.screenshot({ path: 'artifacts/final-report/screenshots/verification.png' });
} finally {
  await browser.close();
}
