import { defineConfig } from '@playwright/test';

const webPort = process.env.RESCUEROUTE_TEST_WEB_PORT ?? '5174';
const apiPort = process.env.RESCUEROUTE_TEST_API_PORT ?? '8001';
const python = process.platform === 'win32' ? '..\\.venv\\Scripts\\python.exe' : '../.venv/bin/python';
const webOrigin = `http://127.0.0.1:${webPort}`;

export default defineConfig({
  testDir: './tests',
  workers: 1,
  outputDir: process.env.RESCUEROUTE_TEST_OUTPUT ?? 'test-results',
  timeout: 45_000,
  use: {
    baseURL: webOrigin,
    channel: process.env.RESCUEROUTE_BROWSER ?? 'chrome',
    viewport: { width: 1440, height: 970 },
    launchOptions: {
      args: [
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--proxy-server=http://127.0.0.1:9',
      ],
    },
  },
  webServer: [
    {
      command: `"${python}" -m uvicorn backend.app.main:app --app-dir .. --host 127.0.0.1 --port ${apiPort}`,
      url: `http://127.0.0.1:${apiPort}/api/health`,
      reuseExistingServer: false,
      env: {
        RESCUEROUTE_ORIGIN: webOrigin,
        PYTHONUTF8: '1',
        RESCUEROUTE_DATABASE: `test-results/verification-${apiPort}.sqlite3`,
      },
    },
    {
      command: `npm run dev -- --port ${webPort}`,
      url: webOrigin,
      reuseExistingServer: false,
      env: { RESCUEROUTE_BACKEND_PORT: apiPort },
    },
  ],
});
