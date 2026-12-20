import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { TabBar } from './TabBar';

const mk = (id: string, fixed = false) => ({
  identity: id,
  url: `/${id}`,
  fixed,
  title: { key: id, namespace: 'x' },
});

// A1 (2.4.3): đóng tab thì focus sang tab kế, không rơi về <body>.
function Harness() {
  const [tabs, setTabs] = useState([mk('a', true), mk('b'), mk('c')]);
  const ws = {
    tabs,
    labels: { a: 'A', b: 'B', c: 'C' },
    activeIdentity: 'a',
    overflow: null,
    maxTabs: 8,
    closeTab: (id: string) => setTabs((t) => t.filter((x) => x.identity !== id)),
    resolveOverflow: vi.fn(),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <TabBar ws={ws as any} />;
}

describe('TabBar A1', () => {
  it('đóng tab giữa: focus sang tab đứng sau; đóng tab cuối: sang tab đứng trước', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Harness />
      </MemoryRouter>,
    );
    await user.click(screen.getAllByRole('button')[0]!);
    expect(screen.getByRole('link', { name: 'C' })).toHaveFocus();
    await user.click(screen.getAllByRole('button')[0]!);
    expect(screen.getByRole('link', { name: 'A' })).toHaveFocus();
  });
});
