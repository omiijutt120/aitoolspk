import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';
const serverPort = new URL(baseURL).port || '3000';
const localChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const executablePath =
  process.env.CHROME_PATH ||
  (process.platform === 'win32' && existsSync(localChrome)
    ? localChrome
    : undefined);
const chromiumSandbox = process.getuid?.() !== 0;
export default defineConfig({
  testDir: './tests/browser',
  timeout: 45000,
  // One CI retry absorbs a slow first paint or a cold static server. It does not
  // hide a broken assertion: a real regression fails twice and still reports.
  retries: process.env.CI ? 1 : 0,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL,
    // The redesign's reveal/drift animations leave elements mid-fade or
    // perpetually moving, which axe reads as near-zero contrast and
    // Playwright reads as unstable click targets. Tests audit the settled
    // page; real visitors still get the full motion.
    reducedMotion: 'reduce',
    launchOptions: {
      ...(executablePath ? { executablePath } : process.env.CI ? { channel: 'chrome' } : {}),
      chromiumSandbox,
    },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command:
      serverPort === '3000'
        ? 'npm run start'
        : `node node_modules/serve/build/main.js out -l ${serverPort}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
