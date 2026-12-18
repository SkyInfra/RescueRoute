import { chromium } from '../../frontend/node_modules/playwright/index.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [html, pdf] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(resolve(html)).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const images = await page.locator('img').evaluateAll((elements) =>
    elements.filter((item) => !item.complete || item.naturalWidth === 0).map((item) => item.src),
  );
  if (images.length) throw new Error(`Missing report figures: ${images.join(', ')}`);
  await page.pdf({ path: resolve(pdf), preferCSSPageSize: true, printBackground: true, tagged: true });
} finally {
  await browser.close();
}
