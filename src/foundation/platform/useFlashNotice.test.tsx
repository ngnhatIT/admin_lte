import { render, screen } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { expect, test } from 'vitest';
import { useFlashNotice } from './useFlashNotice';

function Page() {
  const [seen, setSeen] = useState<string[]>([]);
  useFlashNotice<'deleted'>((n) => setSeen((s) => [...s, n]));
  const l = useLocation();
  return (
    <p>
      {seen.join(',') || 'none'}|{l.state === null ? 'clean' : 'dirty'}
    </p>
  );
}

test('P2: thông báo báo đúng một lần rồi bị xóa khỏi history state (F5/Back không báo lại)', async () => {
  const router = createMemoryRouter([{ path: '/', element: <Page /> }], {
    initialEntries: [{ pathname: '/', state: { notice: 'deleted' } }],
  });
  render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
  expect(await screen.findByText('deleted|clean')).toBeInTheDocument();
  expect(router.state.location.state).toBeNull();
});
