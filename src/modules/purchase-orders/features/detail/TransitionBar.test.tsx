// U4: sau "Kiểm tra lại" luôn có thông báo, kể cả khi đơn chưa đổi trạng thái hoặc không đọc được.
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@/foundation/platform/api';
import { addModuleResources, i18n, initI18n } from '@/foundation/platform/i18n';
import en from '../../locales/en.json';
import type { PurchaseOrder } from '../../api/types';
import { TransitionBar } from './TransitionBar';

vi.mock('../../api/purchaseOrders.service', () => ({
  purchaseOrdersService: {
    transition: vi.fn(() =>
      Promise.reject(
        new ApiError({
          category: 'timeout',
          safeMessage: 'x',
          correlationId: 'c-1',
          retryable: false,
          outcome: 'unknown',
        }),
      ),
    ),
  },
}));

const order = {
  id: 'po1',
  code: 'PO-000001',
  status: 'draft',
  currency: 'VND',
  total: '1000',
  actions: ['submit'],
  approvalBlock: null,
} as unknown as PurchaseOrder;

beforeAll(async () => {
  initI18n();
  addModuleResources('purchaseOrders', { en });
  await i18n.changeLanguage('en');
});

async function reachUnknown(reload: () => Promise<PurchaseOrder | undefined>) {
  const u = userEvent.setup();
  render(<TransitionBar order={order} onDone={() => undefined} reload={reload} />);
  await u.click(screen.getByRole('button', { name: 'Submit for approval' }));
  await u.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Submit for approval',
    }),
  );
  await screen.findByRole('button', { name: 'Check again' });
  return u;
}

describe('TransitionBar: Kiểm tra lại (U4)', () => {
  test('đơn chưa đổi trạng thái → báo chưa được ghi nhận, cho làm lại', async () => {
    const u = await reachUnknown(() => Promise.resolve(order));
    await u.click(screen.getByRole('button', { name: 'Check again' }));
    expect(await screen.findByText(/was not recorded/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit for approval' })).toBeEnabled();
  });

  test('không đọc được → báo không kiểm tra được, vẫn khóa thao tác', async () => {
    const u = await reachUnknown(() => Promise.reject(new Error('network')));
    await u.click(screen.getByRole('button', { name: 'Check again' }));
    expect(await screen.findByText(/could not check/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit for approval' })).toBeDisabled();
  });
});

// A (P2, 3.3.1): lỗi "lý do bắt buộc" khi từ chối phải nhận focus.
describe('TransitionBar: lỗi lý do nhận focus', () => {
  test('từ chối không có lý do → focus vào ô lý do', async () => {
    const u = userEvent.setup();
    const o = { ...order, actions: ['reject'] } as unknown as PurchaseOrder;
    render(<TransitionBar order={o} onDone={() => undefined} reload={() => Promise.resolve(o)} />);
    await u.click(screen.getByRole('button', { name: 'Reject' }));
    const dlg = await screen.findByRole('dialog');
    await u.click(
      within(dlg)
        .getAllByRole('button', { name: /Reject/ })
        .at(-1)!,
    );
    expect(within(dlg).getByRole('textbox')).toHaveFocus();
  });
});
