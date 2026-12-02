import { defineConfig, devices } from '@playwright/test';

/**
 * Real Chromium against the production build (`vite build` + `vite preview` on :4173).
 * WebGL runs on SwiftShader so MapLibre and three.js render headless (locally and in CI).
 *
 *   npm run test:e2e                       # e2e + perf
 *   npx playwright test --project=e2e      # e2e only
 *   npx playwright test --project=perf     # perf only (prints raw numbers)
 *   E2E_BASE_URL=https://… npx playwright test --project=e2e   # against a deployment (no local server)
 */
const PORT = 4173;
const externalBaseURL = process.env.E2E_BASE_URL;
const baseURL = externalBaseURL ?? `http://localhost:${PORT}`;

const SWIFTSHADER_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

export default defineConfig({
  testDir: './tests',
  testMatch: ['e2e/**/*.spec.ts', 'perf/**/*.spec.ts'],
  outputDir: 'test-results',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : 2,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }], ['github']]
    : [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    viewport: { width: 1366, height: 768 },
    actionTimeout: 15_000,
    navigationTimeout: 60_000,
    launchOptions: { args: SWIFTSHADER_ARGS },
  },
  projects: [
    {
      name: 'e2e',
      testMatch: 'e2e/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 }, launchOptions: { args: SWIFTSHADER_ARGS } },
    },
    {
      name: 'perf',
      testMatch: 'perf/**/*.spec.ts',
      // perf numbers are meaningless when tests compete for the CPU
      fullyParallel: false,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 }, launchOptions: { args: SWIFTSHADER_ARGS } },
    },
  ],
  webServer: externalBaseURL
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --strictPort',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
        stdout: 'ignore',
        stderr: 'pipe',
      },
});
