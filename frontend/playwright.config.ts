import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: 'http://127.0.0.1:5174',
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
      command:
        '../.venv/bin/python -m uvicorn backend.app.main:app --app-dir .. --host 127.0.0.1 --port 8001',
      url: 'http://127.0.0.1:8001/api/health',
      reuseExistingServer: false,
      env: {
        RESCUEROUTE_ORIGIN: 'http://127.0.0.1:5174',
        RESCUEROUTE_DATABASE: 'test-results/verification.sqlite3',
      },
    },
    {
      command: 'npm run dev -- --port 5174',
      url: 'http://127.0.0.1:5174',
      reuseExistingServer: false,
      env: { RESCUEROUTE_BACKEND_PORT: '8001' },
    },
  ],
});
