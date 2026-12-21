// Bước 11: Users — chi tiết, tạo, sửa, nhân bản, xóa. AC-02 (UI), AC-06, AC-07..09 trên form thật, FM-13, FM-03.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell, shot, userMoreAction } from './helpers';

async function go(
  page: Page,
  path: string,
  role: 'admin' | 'viewer' | 'manager' | 'operator' = 'admin',
) {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
const detailRow = (page: Page, label: string) =>
  page
    .locator('dl > div', { has: page.locator('dt', { hasText: new RegExp(`^${label}$`) }) })
    .locator('dd');

async function fillForm(
  page: Page,
  v: { code?: string; name?: string; email?: string; credit?: string; birth?: string },
) {
  if (v.code !== undefined) await page.getByLabel(/^Mã/).fill(v.code);
  if (v.name !== undefined) await page.getByLabel(/^Họ tên/).fill(v.name);
  if (v.email !== undefined) await page.getByLabel(/^Email/).fill(v.email);
  if (v.credit !== undefined) await page.getByLabel(/^Hạn mức/).fill(v.credit);
  if (v.birth !== undefined) await page.getByLabel(/^Ngày sinh/).fill(v.birth);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('luồng đầy đủ: tạo → xem → sửa → nhân bản → xóa (AC-06: mã 0 đầu, decimal chính xác)', async ({
  page,
}) => {
  await go(page, '/users');
  await page.getByRole('link', { name: 'Thêm người dùng' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Thêm người dùng' })).toBeVisible();

  // FM-09: mở form không báo required; submit rỗng → error summary, không gọi API
  await expect(page.getByText('Vui lòng nhập thông tin này.')).toHaveCount(0);
  const posts: string[] = [];
  page.on(
    'request',
    (r) => r.method() === 'POST' && r.url().endsWith('/api/users') && posts.push(r.url()),
  );
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('alert').first()).toContainText('trường cần sửa');
  expect(posts).toHaveLength(0);

  await fillForm(page, {
    code: '0000555555',
    name: '田中 Lê Test',
    email: 'tanaka@eaf-demo.vn',
    credit: '128.450',
    birth: '1990-03-05',
  });
  await page.getByRole('button', { name: 'Lưu' }).dblclick(); // AC-08 trên form thật
  await expect(page.getByText('Đã tạo người dùng.', { exact: true })).toBeVisible();
  expect(posts).toHaveLength(1);
  await expect(page).toHaveURL(/\/users\/u\d+$/);
  await expect(page.locator('[data-record-code]')).toHaveText('0000555555');
  await expect(detailRow(page, 'Hạn mức')).toHaveText('128.450');
  await expect(detailRow(page, 'Ngày sinh')).toContainText('1990');
  const createdUrl = page.url();

  // Sửa
  await page.getByRole('link', { name: 'Sửa' }).click();
  await expect(page.getByLabel(/^Mã/)).toHaveValue('0000555555');
  await expect(page.getByRole('button', { name: 'Lưu' })).toBeDisabled(); // chưa dirty
  await fillForm(page, { name: '田中 Đã Sửa', credit: '0.500' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Đã lưu thay đổi.', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('田中 Đã Sửa');
  await expect(detailRow(page, 'Hạn mức')).toHaveText('0.500');
  await expect(page.locator('[data-record-code]')).toHaveText('0000555555');

  // Nhân bản (FM-03): không sao chép mã, email, ngày sinh
  await userMoreAction(page, 'Nhân bản'); // mục 11: Nhân bản nằm trong menu "Thao tác khác"
  await expect(page.getByRole('heading', { level: 1, name: 'Nhân bản người dùng' })).toBeVisible();
  await expect(page.getByLabel(/^Họ tên/)).toHaveValue('田中 Đã Sửa');
  await expect(page.getByLabel(/^Mã/)).toHaveValue('');
  await expect(page.getByLabel(/^Email/)).toHaveValue('');
  await expect(page.getByLabel(/^Ngày sinh/)).toHaveValue('');
  await expect(page.getByText('Sao chép từ người dùng 0000555555')).toBeVisible();
  await fillForm(page, { code: '0000555556', email: 'copy@eaf-demo.vn' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Đã tạo người dùng.', { exact: true })).toBeVisible();
  expect(page.url()).not.toBe(createdUrl);

  // Xóa: gõ mã để xác nhận (UX-03), xong về danh sách
  await userMoreAction(page, 'Xóa');
  const confirm = page.getByRole('button', { name: 'Xóa người dùng', exact: true });
  await expect(confirm).toBeDisabled();
  await page.getByLabel('Nhập mã 0000555556 để xác nhận').fill('0000555556');
  await confirm.click();
  await expect(page).toHaveURL(/\/users$/);
  await expect(page.getByText('Hiển thị 1–25 trên 1205')).toBeVisible(); // 1204 + 2 tạo - 1 xóa
});

test('AC-07 trên form thật: mã trùng → lỗi gắn đúng field, giữ draft, sửa rồi gửi lại', async ({
  page,
}) => {
  await go(page, '/users/new');
  await fillForm(page, { code: '0000021813', name: 'Người Mới', email: 'new@eaf-demo.vn' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByLabel(/^Mã/)).toHaveAccessibleDescription(/Mã đã tồn tại/);
  await expect(page.getByLabel(/^Mã/)).toBeFocused();
  await expect(page.getByLabel(/^Họ tên/)).toHaveValue('Người Mới');
  await fillForm(page, { code: '0000888888' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Đã tạo người dùng.', { exact: true })).toBeVisible();
});

test('AC-09 trên form thật: timeout sau commit → unknown outcome, "Kiểm tra lại" xác định đúng kết quả', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on(
    'request',
    (r) => r.method() === 'POST' && r.url().endsWith('/api/users') && posts.push(r.url()),
  );
  await go(page, '/users/new?mock.unknown=1&mock.timeoutMs=800');
  await fillForm(page, { code: '0000999991', name: 'Unknown Case', email: 'unk@eaf-demo.vn' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Chưa xác định được kết quả')).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole('button', { name: 'Lưu' })).toBeDisabled();
  await expect(page.getByRole('button', { name: /gửi lại/i })).toHaveCount(0);
  await page.evaluate(() =>
    sessionStorage.setItem(
      'eaf.mock.sim',
      JSON.stringify({
        latencyMs: 0,
        error: null,
        errorOn: 'all',
        unknown: false,
        timeoutMs: null,
      }),
    ),
  );
  await page.getByRole('button', { name: 'Kiểm tra lại' }).click();
  await expect(page.getByText('Đã tạo người dùng.', { exact: true })).toBeVisible();
  expect(posts).toHaveLength(1);
});

test('FM-13: phòng ban không còn trong danh sách vẫn hiển thị kèm cảnh báo, không bị thay thế', async ({
  page,
}) => {
  await go(page, '/users/u5/edit');
  const dept = page.getByRole('combobox', { name: /Phòng ban/ });
  await expect(dept).toContainText('Phòng Marketing (đã giải thể)');
  await expect(page.getByText(/không còn trong danh sách phòng ban/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu' })).toBeDisabled(); // không tự đổi giá trị → không dirty
});

test('Conflict: hiện bản gốc / của bạn / mới nhất; "Lưu đè" chỉ gửi field của tôi, giữ thay đổi người kia', async ({
  page,
}) => {
  await go(page, '/users/u1/edit');
  await expect(page.getByLabel(/^Họ tên/)).toBeVisible();
  // Người khác đổi phòng ban (version 1 → 2) trong lúc tôi đang sửa
  const status = await page.evaluate(async () => {
    const r = await fetch('/api/users/u1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'If-Match': '1' },
      body: JSON.stringify({ department: 'Kế toán' }),
    });
    return r.status;
  });
  expect(status).toBe(200);
  await fillForm(page, { name: 'Tên của tôi' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  const panel = page.getByRole('alert').filter({ hasText: 'Bản ghi đã được người khác thay đổi' });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('row', { name: /Họ tên.*Tên của tôi/ })).toBeVisible();
  await expect(panel.getByRole('row', { name: /Phòng ban.*Kế toán/ })).toBeVisible();
  await panel.getByRole('button', { name: 'Lưu đè bằng bản của tôi' }).click();
  await expect(page.getByText('Đã lưu thay đổi.', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tên của tôi');
  await expect(detailRow(page, 'Phòng ban')).toHaveText('Kế toán'); // thay đổi của người kia vẫn còn
});

test('Conflict: "Lấy bản mới nhất" bỏ draft và nạp bản mới', async ({ page }) => {
  await go(page, '/users/u2/edit');
  await expect(page.getByLabel(/^Họ tên/)).toBeVisible();
  await page.evaluate(() =>
    fetch('/api/users/u2', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'If-Match': '1' },
      body: JSON.stringify({ email: 'moi@eaf-demo.vn' }),
    }),
  );
  await fillForm(page, { name: 'Draft Bị Bỏ' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await page.getByRole('button', { name: 'Lấy bản mới nhất' }).click();
  await expect(page.getByLabel(/^Email/)).toHaveValue('moi@eaf-demo.vn');
  await expect(page.getByLabel(/^Họ tên/)).not.toHaveValue('Draft Bị Bỏ');
});

test('xóa: mất phản hồi sau commit → banner unknown; "Kiểm tra lại" thấy đã xóa thì về danh sách', async ({
  page,
}) => {
  const deletes: string[] = [];
  page.on('request', (r) => r.method() === 'DELETE' && deletes.push(r.url()));
  await go(page, '/users/u30?mock.unknown=1&mock.timeoutMs=800');
  await userMoreAction(page, 'Xóa');
  await page.getByRole('alertdialog').getByRole('textbox').fill('0000000030');
  await page.getByRole('button', { name: 'Xóa người dùng', exact: true }).click();
  await expect(page.getByText('Chưa xác định được kết quả')).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'Kiểm tra lại' }).click();
  await expect(page).toHaveURL(/\/users$/);
  expect(deletes).toHaveLength(1);
});

test('không tìm thấy: hiển thị trạng thái not found, không phải trang trắng', async ({ page }) => {
  await go(page, '/users/khong-ton-tai');
  await expect(page.getByText('Không tìm thấy người dùng.')).toBeVisible();
});

test('AC-02 (UI + URL): Viewer không thấy Sửa/Nhân bản/Xóa; mở thẳng URL sửa/tạo → Forbidden', async ({
  page,
}) => {
  await go(page, '/users/u1', 'viewer');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sửa', exact: true })).toHaveCount(0);
  // Mục 11: Nhân bản và Xóa nằm trong menu "Thao tác khác"; không có quyền nào thì không có menu.
  await expect(page.getByRole('button', { name: 'Thao tác khác' })).toHaveCount(0);
  await page.goto('/users/u1/edit');
  await expect(page.getByText('Bạn không có quyền truy cập trang này.')).toBeVisible();
  await expect(page.getByLabel(/^Họ tên/)).toHaveCount(0);
  await page.goto('/users/new');
  await expect(page.getByText('Bạn không có quyền truy cập trang này.')).toBeVisible();
});

test('Operator: tạo/sửa được nhưng không xóa; Manager: sửa được nhưng không tạo', async ({
  page,
}) => {
  await go(page, '/users/u1', 'operator');
  await expect(page.getByRole('link', { name: 'Sửa', exact: true })).toBeVisible();
  // Mục 11: menu "Thao tác khác" chỉ chứa mục người dùng có quyền.
  await page.getByRole('button', { name: 'Thao tác khác' }).click();
  await expect(page.getByRole('menuitem', { name: 'Nhân bản' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Xóa', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await go(page, '/users/u1', 'manager');
  await expect(page.getByRole('link', { name: 'Sửa', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Thao tác khác' })).toHaveCount(0);
});

const PAGES = [
  ['detail', '/users/u1'],
  ['create', '/users/new'],
  ['edit', '/users/u3/edit'],
] as const;
for (const [name, path] of PAGES) {
  for (const [size, vp] of [
    ['desktop', { width: 1440, height: 900 }],
    ['tablet', { width: 1024, height: 768 }],
    ['mobile', { width: 390, height: 844 }],
  ] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      test(`đối chiếu ${name} ${size} ${scheme}: axe, console, không tràn ngang`, async ({
        page,
      }) => {
        const errors: string[] = [];
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.setViewportSize(vp);
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
        await go(page, path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        if (name !== 'detail') await expect(page.getByLabel(/^Họ tên/)).toBeVisible();
        const { violations } = await new AxeBuilder({ page })
          .disableRules(['page-has-heading-one'])
          .analyze();
        expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
          [],
        );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        ).toBe(0);
        expect(errors).toEqual([]);
        await shot(page, {
          path: `docs/evidence/step-11/users-${name}-${size}-${scheme}.png`,
        });
      });
    }
  }
}
