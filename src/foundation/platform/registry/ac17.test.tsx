// AC-17: thêm một manifest vào danh sách thì menu và route xuất hiện, không sửa file nào trong shell/.
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { demoManifests, setupShellI18n, ShellHarness } from '../../shell/testkit';
import type { ModuleManifest } from '.';

beforeAll(setupShellI18n);

const extra: ModuleManifest = {
  id: 'reports',
  version: '1.0.0',
  namespace: 'demo',
  labelKey: 'audit',
  permissions: [],
  routes: [
    { path: '/reports', lazy: () => Promise.resolve({ default: () => <p>Trang báo cáo</p> }) },
  ],
  navigation: [{ id: 'reports', labelKey: 'audit', to: '/reports', group: 'business' }],
};

describe('AC-17', () => {
  it('không có manifest: không có menu/route', async () => {
    render(<ShellHarness path="/reports" />);
    expect(await screen.findByText('Không tìm thấy trang.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nhật ký kiểm tra' })).not.toBeInTheDocument();
  });
  it('thêm manifest: menu và route xuất hiện', async () => {
    render(<ShellHarness path="/reports" manifests={[...demoManifests, extra]} />);
    expect(await screen.findByText('Trang báo cáo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nhật ký kiểm tra' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});
