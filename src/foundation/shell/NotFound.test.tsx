import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { NotFound } from './NotFound';
import { Routed, setupShellI18n } from './testkit';

beforeAll(setupShellI18n);

describe('NotFound', () => {
  it('dùng ErrorState và có đường về trang đầu', async () => {
    render(
      <Routed>
        <NotFound />
      </Routed>,
    );
    expect(await screen.findByText('Không tìm thấy trang.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/');
  });
});
