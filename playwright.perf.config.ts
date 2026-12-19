// Đo hiệu năng lab (Bước 19, §8.4). Không phải cổng chặn: ghi số đo và phương pháp vào docs/evidence/step-19.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/perf',
  timeout: 900_000,
  workers: 1,
  webServer: { command: 'pnpm preview', url: 'http://localhost:4173', reuseExistingServer: false },
  use: { baseURL: 'http://localhost:4173', reducedMotion: 'no-preference' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
