import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { MockBadge } from './MockBadge';

it('hiển thị MOCK DATA', () => {
  render(<MockBadge />);
  expect(screen.getByText('MOCK DATA')).toBeVisible();
});
