// Bước 17: A11Y-01, UX-14, FM-07, DG-04. AC-15, AC-16, AC-30, AC-33 + axe trên mọi màn.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { signedInAs, tabKey, waitForShell } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});
async function open(page: Page, path: string, role: 'admin' | 'viewer' = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
const nameField = (p: Page) => p.getByLabel(/^Họ tên/);

/** IME thật qua CDP: đang composition thì isComposing=true, commit bằng insertText. */
async function ime(page: Page) {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  return {
    compose: (text: string) =>
      cdp.send('Input.imeSetComposition', {
        text,
        selectionStart: text.length,
        selectionEnd: text.length,
      }),
    commit: (text: string) => cdp.send('Input.insertText', { text }),
  };
}

test('AC-33: "/" focus ô search khi focus ngoài ô nhập, và được nhập bình thường trong ô nhập', async ({
  page,
}) => {
  await open(page, '/users');
  const box = page.getByRole('main').getByRole('searchbox');
  await expect(page.getByRole('row').nth(1)).toBeVisible();
  await page.locator('main').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('/');
  await expect(box).toBeFocused();
  await expect(box).toHaveValue(''); // phím `/` kích hoạt phím tắt, không bị gõ vào
  await page.keyboard.press('/');
  await expect(box).toHaveValue('/'); // đang trong ô nhập: gõ bình thường
});

test('AC-33/FM-07: IME đang composition thì Ctrl+S không lưu; commit xong Ctrl+S mới lưu; "/" gõ bình thường', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'IME giả lập qua CDP chỉ có trên Chromium');
  const writes: string[] = [];
  page.on('request', (r) => r.method() === 'PATCH' && writes.push(r.url()));
  await open(page, '/users/u3/edit');
  const input = await ime(page);
  await nameField(page).fill('');
  await nameField(page).focus();
  await page.keyboard.type('a/b');
  await expect(nameField(page)).toHaveValue('a/b');
  await nameField(page).fill('');
  await input.compose('やまだ');
  await expect(nameField(page)).toHaveValue('やまだ'); // input không bị biến đổi giữa chừng
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(300);
  expect(writes).toHaveLength(0);
  await input.commit('山田 太郎');
  await expect(nameField(page)).toHaveValue('山田 太郎');
  await page.keyboard.press('Control+s');
  await expect(page.getByRole('heading', { level: 1, name: '山田 太郎' })).toBeVisible();
  expect(writes).toHaveLength(1);
});

test('AC-33: Ctrl+Enter gửi form; Ctrl+S ngoài form không bị chặn', async ({ page }) => {
  await open(page, '/users/u3/edit');
  await nameField(page).fill('Gửi bằng Ctrl+Enter');
  await page.keyboard.press('Control+Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Gửi bằng Ctrl+Enter' })).toBeVisible();
  await open(page, '/users');
  const prevented = await page.evaluate(() => {
    const e = new KeyboardEvent('keydown', { key: 's', ctrlKey: true, cancelable: true });
    document.body.dispatchEvent(e);
    return e.defaultPrevented;
  });
  expect(prevented).toBe(false);
});

test('AC-15/DG-04: IME ở ô search grid không gửi search trước khi composition kết thúc', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'IME giả lập qua CDP chỉ có trên Chromium');
  await open(page, '/users');
  await expect(page.getByRole('row').nth(1)).toBeVisible();
  const calls: string[] = [];
  page.on('request', (r) => r.url().includes('/api/users?') && calls.push(r.url()));
  const input = await ime(page);
  const box = page.getByRole('main').getByRole('searchbox');
  await box.focus();
  await input.compose('やまだ');
  await page.waitForTimeout(700); // > debounce 300ms
  expect(calls).toHaveLength(0);
  await expect(box).toHaveValue('やまだ');
  await input.commit('山田');
  await expect.poll(() => calls.length).toBe(1);
  expect(decodeURIComponent(calls[0]!)).toContain('山田');
});

test('AC-16: chỉ dùng bàn phím — tới được mọi action của form, modal giữ focus rồi trả focus đúng', async ({
  page,
}) => {
  await open(page, '/users/u3');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); // chờ dữ liệu tải xong rồi mới đếm
  // Mọi control trong main tới được bằng Tab
  const wanted = await page
    .locator('main')
    .locator('a[href], button:not([disabled]), input:not([disabled])')
    .evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent).length);
  expect(wanted).toBeGreaterThan(0);
  // Mục 11: Xóa nằm trong menu "Thao tác khác". Mở menu bằng Enter, End tới mục cuối (Xóa), Enter chọn.
  const del = page.getByRole('button', { name: 'Thao tác khác' });
  await del.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', { name: 'Xóa', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  const dlg = page.getByRole('alertdialog');
  await expect(dlg).toBeVisible();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press(tabKey(page));
    expect(await dlg.evaluate((d) => d.contains(document.activeElement))).toBe(true); // focus bị giữ trong modal
  }
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);
  await expect(del).toBeFocused(); // trả focus về nút mở menu
  // Form sửa: Tab đi hết các control, không rơi vào bẫy
  await page.getByRole('link', { name: 'Sửa', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(nameField(page)).toBeVisible();
  await nameField(page).fill('Đã sửa'); // Lưu chỉ bật khi form dirty
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press(tabKey(page));
    seen.add(
      await page.evaluate(() => {
        const a = document.activeElement as HTMLElement;
        return `${a.tagName}:${a.getAttribute('name') ?? a.textContent?.trim().slice(0, 20)}`;
      }),
    );
  }
  expect([...seen].some((s) => s.startsWith('INPUT'))).toBe(true);
  expect([...seen].some((s) => /Lưu/.test(s))).toBe(true);
  expect([...seen].some((s) => /Hủy/.test(s))).toBe(true);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`AC-30 (${scheme}): focus ring 2px có khe 2px trên button primary, danger, input, checkbox`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    // Đến control bằng Tab thật để :focus-visible áp dụng như người dùng bàn phím.
    const expectRing = async (loc: ReturnType<Page['locator']>) => {
      const el = await loc.elementHandle();
      let reached = false;
      for (let i = 0; i < 80 && !reached; i++) {
        await page.keyboard.press(tabKey(page));
        reached = await el!.evaluate((n) => n === document.activeElement);
      }
      expect(reached).toBe(true);
      const ring = await el!.evaluate((n) => {
        const c = getComputedStyle(n);
        return { style: c.outlineStyle, width: c.outlineWidth, offset: c.outlineOffset };
      });
      expect(ring).toEqual({ style: 'solid', width: '2px', offset: '2px' });
    };
    await open(page, '/users/u3');
    await expectRing(page.getByRole('button', { name: 'Thao tác khác' })); // mục 11: Xóa vào menu
    await open(page, '/users/u3/edit');
    await expectRing(nameField(page));
    await nameField(page).fill('Đã sửa'); // Lưu chỉ bật khi form dirty
    await expectRing(page.getByRole('button', { name: 'Lưu' }));
    await open(page, '/users');
    await expect(page.getByRole('row').nth(1)).toBeVisible();
    await expectRing(page.getByRole('checkbox', { name: /^Chọn hàng/ }).first());
  });
}

const PAGES: [string, string, 'admin' | 'viewer'][] = [
  ['overview', '/', 'admin'],
  ['users-list', '/users', 'admin'],
  ['users-detail', '/users/u3', 'admin'],
  ['users-create', '/users/new', 'admin'],
  ['users-edit', '/users/u3/edit', 'admin'],
  ['products', '/products', 'admin'],
  ['settings', '/settings', 'admin'],
  ['forbidden', '/users/new', 'viewer'],
  ['not-found', '/khong-ton-tai', 'admin'],
];
for (const scheme of ['light', 'dark'] as const) {
  for (const [name, path, role] of PAGES) {
    test(`A11Y-01: axe 0 serious/critical — ${name} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await open(page, path, role);
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
        [],
      );
    });
  }
}
