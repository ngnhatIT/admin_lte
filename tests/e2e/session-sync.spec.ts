// Bước 15: đồng bộ đa cửa sổ, đổi quyền, hết hạn session. AC-12, AC-25, AC-28 (trên mock); WS-13, WS-15, PC-05, PC-12, FM-20.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { ACCOUNT, shot, waitForShell } from './helpers';

async function twoWindows(context: BrowserContext, path: string, fakeClock = false) {
  await context.addInitScript(
    (id) =>
      !localStorage.getItem('eaf.mock.session') && localStorage.setItem('eaf.mock.session', id),
    ACCOUNT.admin,
  );
  const [a, b] = [await context.newPage(), await context.newPage()];
  if (fakeClock) await a.clock.install(); // phải trước goto để setInterval của app dùng đồng hồ giả
  for (const p of [a, b]) {
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(path);
    await waitForShell(p);
  }
  return { a, b };
}
const addLink = (p: Page) => p.getByRole('link', { name: 'Thêm người dùng' });
/**
 * Bấm Lưu để gây 401. Một request nền (refetch khi cửa sổ lấy lại focus) có thể đã gây 401 trước đó và
 * hộp thoại reauth đã che nút Lưu; khi đó coi như đã bị khóa, việc kiểm hộp thoại ở bước sau.
 */
const saveOrAlreadyLocked = (p: Page) =>
  p
    .getByRole('button', { name: 'Lưu' })
    .click({ timeout: 3000 })
    .catch(() => undefined);
const dialog = (p: Page) => p.getByRole('dialog', { name: 'Phiên đăng nhập đã hết hạn' });

test('AC-25: logout ở window A → window B về đăng nhập trong ≤2s, dữ liệu bị dọn', async ({
  context,
}) => {
  const { a, b } = await twoWindows(context, '/users');
  await a.getByRole('button', { name: /Đăng xuất/ }).click();
  const t0 = Date.now();
  await expect(b.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible({ timeout: 2000 });
  expect(Date.now() - t0).toBeLessThan(2000);
  await expect(b.getByText('Bạn đã đăng xuất ở một cửa sổ khác')).toBeVisible();
  await shot(b, { path: 'docs/evidence/step-15/logout-other-window-desktop.png' });
  expect(await b.evaluate(() => sessionStorage.getItem('eaf.workspace'))).toBeNull();
  const { violations } = await new AxeBuilder({ page: b }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
});

test('AC-28/AC-25: server thu hồi quyền → chu kỳ PC-12 chặn action, window B đồng bộ', async ({
  context,
}) => {
  const { a, b } = await twoWindows(context, '/users', true);
  await expect(addLink(a)).toBeVisible();
  await expect(addLink(b)).toBeVisible();
  await a.evaluate(() => localStorage.setItem('eaf.mock.revoked', '["users.create"]'));
  await a.clock.fastForward('16:00'); // quá chu kỳ 15 phút
  await expect(addLink(a)).toHaveCount(0);
  await expect(addLink(b)).toHaveCount(0, { timeout: 2000 }); // B nhận sự kiện, không chờ chu kỳ riêng
  // Thao tác ghi thẳng tới backend vẫn bị chặn (PC-11)
  const status = await a.evaluate(
    async () =>
      (
        await fetch('/api/users', {
          method: 'POST',
          body: '{}',
          headers: { 'Content-Type': 'application/json' },
        })
      ).status,
  );
  expect(status).toBe(403);
});

test('AC-12/FM-20: hết phiên khi đang sửa → reauth tại chỗ, draft còn nguyên', async ({
  context,
}) => {
  const { a } = await twoWindows(context, '/users/u3/edit');
  const name = a.getByLabel(/^Họ tên/);
  await name.fill('Draft đang gõ dở');
  await expect(a.getByRole('button', { name: 'Lưu' })).toBeEnabled(); // form đã dirty trước khi bấm
  await a.evaluate(() => localStorage.removeItem('eaf.mock.session')); // server hết hạn phiên
  await saveOrAlreadyLocked(a); // 401 → khóa + reauth
  await expect(dialog(a)).toBeVisible();
  await shot(a, { path: 'docs/evidence/step-15/reauth-desktop.png' });
  expect(new URL(a.url()).pathname).toBe('/users/u3/edit'); // không rời trang
  const { violations } = await new AxeBuilder({ page: a }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await a.getByLabel(/Mật khẩu/).fill('sai');
  await a.getByRole('button', { name: 'Đăng nhập lại' }).click();
  await expect(dialog(a).getByText('Email hoặc mật khẩu không đúng.')).toBeVisible();
  await a.getByLabel(/Mật khẩu/).fill('demo');
  await a.getByRole('button', { name: 'Đăng nhập lại' }).click();
  await expect(dialog(a)).toHaveCount(0);
  await expect(name).toHaveValue('Draft đang gõ dở');
  expect(new URL(a.url()).pathname).toBe('/users/u3/edit');
});

test('FM-20: hết phiên được phát hiện ở A → B cũng khóa; reauth ở A mở khóa B', async ({
  context,
}) => {
  const { a, b } = await twoWindows(context, '/users', true);
  await a.evaluate(() => localStorage.removeItem('eaf.mock.session'));
  await a.clock.fastForward('16:00');
  await expect(dialog(a)).toBeVisible();
  await expect(dialog(b)).toBeVisible({ timeout: 2000 });
  await a.getByLabel(/Mật khẩu/).fill('demo');
  await a.getByRole('button', { name: 'Đăng nhập lại' }).click();
  await expect(dialog(a)).toHaveCount(0);
  await expect(dialog(b)).toHaveCount(0, { timeout: 2000 });
});

test('FM-20: logout từ hộp thoại reauth purge draft', async ({ context }) => {
  const { a } = await twoWindows(context, '/users/u3/edit');
  await a.getByLabel(/^Họ tên/).fill('Draft bí mật');
  await expect(a.getByRole('button', { name: 'Lưu' })).toBeEnabled();
  await a.evaluate(() => localStorage.removeItem('eaf.mock.session'));
  await saveOrAlreadyLocked(a);
  await dialog(a)
    .getByRole('button', { name: /Đăng xuất/ })
    .click();
  await expect(a.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
  expect(
    await a.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage)),
  ).not.toContain('Draft bí mật');
});
