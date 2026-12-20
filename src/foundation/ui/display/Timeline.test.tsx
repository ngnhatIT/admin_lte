import { cleanup, render, screen } from '@testing-library/react';
import { Pencil } from 'lucide-react';
import { afterEach, expect, it } from 'vitest';
import { Timeline } from './Timeline';

afterEach(cleanup);

it('nhóm theo ngày, giữ thứ tự xuất hiện', () => {
  const base = { icon: Pencil, tone: 'info' as const };
  render(
    <Timeline
      items={[
        { ...base, id: '1', group: '19/12/2026', time: '08:23', content: 'A' },
        { ...base, id: '2', group: '19/12/2026', time: '07:46', content: 'B' },
        { ...base, id: '3', group: '18/12/2026', time: '23:10', content: 'C' },
      ]}
    />,
  );
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  const labels = screen.getAllByText(/\/12\/2026$/);
  expect(labels.map((l) => l.textContent)).toEqual(['19/12/2026', '18/12/2026']);
});
