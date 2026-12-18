import { expect, test } from '@playwright/test';
import { signedInAs } from './helpers';

test.beforeEach(({ page }) => signedInAs(page));

// App chỉ render sau khi MSW sẵn sàng, nên chờ vùng main (shell, đăng nhập hay màn lỗi) trước khi gọi API.
const open = async (page: import('@playwright/test').Page, url: string) => {
  await page.goto(url);
  await expect(page.getByRole('main')).toBeVisible();
};

const get = (page: import('@playwright/test').Page) =>
  page.evaluate(async () => {
    const r = await fetch('/api/users');
    return { status: r.status, cid: r.headers.get('X-Correlation-Id'), body: await r.json() };
  });

test('badge MOCK DATA, tiền tố [MOCK], API mock chạy, không lỗi Console', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, '/?mock.reset=1');
  await expect(page).toHaveTitle(/^\[MOCK\]/);
  const ok = await get(page);
  expect(ok.status).toBe(200);
  expect(ok.body.rows).toHaveLength(25);
  expect(ok.body.rows[0].code).toBe('0000021813');
  expect(errors).toEqual([]); // Network chỉ có lỗi khi bật mô phỏng
});

test('công tắc mô phỏng qua query: lỗi 503 và trễ, rồi reset', async ({ page }) => {
  await open(page, '/?mock.error=503');
  expect((await get(page)).status).toBe(503);
  await open(page, '/?mock.error=401&mock.latency=300');
  const t = Date.now();
  expect((await get(page)).status).toBe(401);
  expect(Date.now() - t).toBeGreaterThanOrEqual(290);
  await open(page, '/?mock.reset=1');
  expect((await get(page)).status).toBe(200);
});

test('backend mock enforce quyền: Viewer ghi → 403, Admin hợp lệ → không bị 403', async ({
  page,
}) => {
  await signedInAs(page, 'viewer');
  await open(page, '/');
  const post = () =>
    page.evaluate(async () => {
      const r = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      return r.status;
    });
  expect(await post()).toBe(403);
  await page.evaluate(() => localStorage.setItem('eaf.mock.session', 'a1'));
  expect(await post()).toBe(422); // Admin qua kiểm quyền, rơi vào validate
});
