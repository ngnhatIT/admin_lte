// Mỗi story: axe 0 serious/critical + visual snapshot ≤0,1% (CLAUDE.md §5, §6), light và dark.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

interface Entry {
  id: string;
  type: string;
  title: string;
}
const index = JSON.parse(readFileSync('storybook-static/index.json', 'utf8')) as {
  entries: Record<string, Entry>;
};
const stories = Object.values(index.entries).filter(
  (e) => e.type === 'story' && e.title !== 'Foundation/Sanity',
);

test.use({ baseURL: 'http://localhost:6006' });

for (const story of stories) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${story.id} (${theme})`, async ({ page }) => {
      await page.goto(`/iframe.html?id=${story.id}&viewMode=story`);
      await page.locator('#storybook-root').waitFor({ state: 'attached' });
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      await page.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
      await page.waitForTimeout(150);
      const { violations } = await new AxeBuilder({ page })
        .disableRules(['region', 'page-has-heading-one'])
        .analyze();
      const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(bad).toEqual([]);
      await expect(page).toHaveScreenshot(`${story.id}-${theme}.png`);
    });
  }
}
