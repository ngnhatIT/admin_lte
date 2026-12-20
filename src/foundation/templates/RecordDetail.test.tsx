import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import { RecordHeader } from './RecordDetail';

const setup = (avatar?: { name: string }) =>
  render(
    <MemoryRouter>
      <RecordHeader title="Nguyễn Văn An" code="00000014" avatar={avatar} />
    </MemoryRouter>,
  );

it('RecordHeader: có avatar thì hiện chữ cái đầu, tiêu đề vẫn là h1', () => {
  const { container } = setup({ name: 'Nguyễn Văn An' });
  expect(container.querySelector('[data-avatar]')).toHaveTextContent('NA');
  expect(screen.getByRole('heading', { level: 1, name: 'Nguyễn Văn An' })).toBeInTheDocument();
});

it('RecordHeader: không truyền avatar thì không có avatar', () => {
  const { container } = setup();
  expect(container.querySelector('[data-avatar]')).toBeNull();
});
