import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// End-to-end tests and screenshots at phone and desktop sizes (`npm run e2e`); e2e/ci.txt lists the
// cases CI runs. The dev server serves public/data/. Its command first writes the fixture bundle there
// when no bundle exists (it never overwrites one): vite notes the files of public/ as it starts, and
// global setup runs only once the server is up, so a bundle written there could be answered with 404.
// ATLAS_E2E_PORT lets several runs (e.g. parallel agents) use their own dev server.
const PORT = Number(process.env.ATLAS_E2E_PORT ?? 5179);
// ATLAS_E2E_OUT selects the output folder (default test-results/, relative paths from the current
// directory). Playwright empties it at the start of every run, so parallel runs need one each.
// Specs write screenshots to <output folder>/screens: `${test.info().project.outputDir}/screens`.
const OUT = process.env.ATLAS_E2E_OUT ? resolve(process.env.ATLAS_E2E_OUT) : 'test-results';

export default defineConfig({
  testDir: 'e2e',
  outputDir: OUT,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    locale: 'zh-CN',
    timezoneId: 'America/Los_Angeles',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `npm run -s fixture && npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 60_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
