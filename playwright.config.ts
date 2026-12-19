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
  // COMP-01: Chrome (Chromium), Firefox, Safari (WebKit). Edge dùng cùng engine Chromium: chạy thật khi có Edge cài sẵn (EAF_EDGE=1).
  // Snapshot Storybook chỉ so trên Chromium (render font/AA khác nhau giữa engine).
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    // Firefox bản Playwright 1586 không khởi động được trên máy dev hiện tại ("Could not find profile folder"): bật bằng EAF_FIREFOX=1.
    ...(process.env.EAF_FIREFOX
      ? [{ name: 'firefox', use: { browserName: 'firefox' as const }, testIgnore: /stories\.spec/ }]
      : []),
    { name: 'webkit', use: { browserName: 'webkit' }, testIgnore: /stories\.spec/ },
    ...(process.env.EAF_EDGE
      ? [
          {
            name: 'edge',
            use: { browserName: 'chromium' as const, channel: 'msedge' },
            testIgnore: /stories\.spec/,
          },
        ]
      : []),
  ],
});
