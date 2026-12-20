import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import Chart from './Chart';

afterEach(cleanup);

it('có bảng dữ liệu cho trình đọc màn hình với tiêu đề và đủ dòng', () => {
  render(
    <Chart
      kind="donut"
      title="Sản phẩm theo danh mục"
      data={[
        { label: 'Phần cứng', value: 80 },
        { label: 'Phần mềm', value: 1234 },
      ]}
      valueFormat={(n) => n.toLocaleString('vi-VN')}
    />,
  );
  const table = screen.getByRole('table', { name: 'Sản phẩm theo danh mục' });
  const rows = within(table).getAllByRole('row');
  expect(rows).toHaveLength(2);
  expect(rows[1]).toHaveTextContent('Phần mềm1.234');
});
