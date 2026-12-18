import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  webServer: [
    { command: 'pnpm preview', url: 'http://localhost:4173', reuseExistingServer: false },
    {
      command: 'pnpm exec http-server storybook-static -p 6006 -s',
      url: 'http://localhost:6006',
      reuseExistingServer: false,
    },
  ],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.001 } },
  use: { baseURL: 'http://localhost:4173', reducedMotion: 'reduce' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
