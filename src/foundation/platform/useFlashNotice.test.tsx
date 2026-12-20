import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { expect, test } from 'vitest';
import { useFlashNotice } from './useFlashNotice';

function Page() {
  const n = useFlashNotice<'deleted'>();
  const l = useLocation();
  return (
    <p>
      {n ?? 'none'}|{l.state === null ? 'clean' : 'dirty'}
    </p>
  );
}

test('P2: thông báo hiện một lần rồi bị xóa khỏi history state (F5/Back không hiện lại)', async () => {
  const router = createMemoryRouter([{ path: '/', element: <Page /> }], {
    initialEntries: [{ pathname: '/', state: { notice: 'deleted' } }],
  });
  render(<RouterProvider router={router} />);
  expect(await screen.findByText('deleted|clean')).toBeInTheDocument();
  expect(router.state.location.state).toBeNull();
});
