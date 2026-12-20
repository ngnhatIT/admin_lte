import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GridFetcher, GridQuery } from './types';
import { useGridData } from './useGridData';

interface R {
  id: string;
  name: string;
  kind: 'a' | 'b';
}
const DATA: R[] = Array.from({ length: 1204 }, (_, i) => ({
  id: `r${i + 1}`,
  name: `Name ${String(i + 1).padStart(4, '0')}`,
  kind: i % 3 === 0 ? 'b' : 'a',
}));

/** Server giả: search/filter/sort/phân trang trên TOÀN dataset (DG-01). */
const serverFetcher =
  (log: GridQuery[] = []): GridFetcher<R> =>
  (q) => {
    log.push(q);
    let rows = DATA.filter(
      (r) =>
        (!q.search || r.name.includes(q.search)) && (!q.filters.kind || r.kind === q.filters.kind),
    );
    const s = q.sort[0];
    if (s) rows = [...rows].sort((a, b) => (a.name < b.name ? -1 : 1) * (s.desc ? -1 : 1));
    return Promise.resolve({
      rows: rows.slice((q.page - 1) * q.pageSize, q.page * q.pageSize),
      totalCount: rows.length,
    });
  };

const setup = (fetcher: GridFetcher<R>) =>
  renderHook(() => useGridData<R>({ fetcher, getRowId: (r) => r.id, debounceMs: 10 }));

describe('useGridData', () => {
  it('AC-03: sort trên toàn query, trang 2 và 3 nối tiếp ổn định', async () => {
    const { result } = setup(serverFetcher());
    await waitFor(() => expect(result.current.rows).toHaveLength(25));
    act(() => result.current.setSort([{ id: 'name', desc: true }]));
    await waitFor(() => expect(result.current.rows[0]?.name).toBe('Name 1204'));
    const seen: string[] = [];
    for (const p of [1, 2, 3]) {
      act(() => result.current.setPage(p));
      await waitFor(() => expect(result.current.query.page).toBe(p));
      await waitFor(() => expect(result.current.loading).toBe(false));
      seen.push(...result.current.rows.map((r) => r.name));
    }
    expect(seen).toHaveLength(75);
    expect(seen[0]).toBe('Name 1204');
    expect(seen[74]).toBe('Name 1130'); // liền mạch, không trùng, không hụt
    expect(result.current.totalCount).toBe(1204);
  });

  it('AC-04: response của query cũ trả về sau không ghi đè query mới', async () => {
    const pending: Record<string, (v: { rows: R[]; totalCount: number }) => void> = {};
    const fetcher: GridFetcher<R> = (q) =>
      new Promise((resolve) => (pending[q.filters.kind ?? 'all'] = resolve));
    const { result } = setup(fetcher);
    act(() => result.current.setFilter('kind', 'a')); // query cũ (chậm)
    act(() => result.current.setFilter('kind', 'b')); // query mới
    await act(async () => pending.b?.({ rows: [DATA[0]!], totalCount: 1 }));
    await act(async () => pending.a?.({ rows: [DATA[1]!, DATA[2]!], totalCount: 2 }));
    expect(result.current.rows.map((r) => r.id)).toEqual(['r1']);
    expect(result.current.totalCount).toBe(1);
  });

  it('DG-03: đổi query thì về trang 1 và abort request cũ', async () => {
    const signals: AbortSignal[] = [];
    const fetcher: GridFetcher<R> = (q, signal) => {
      signals.push(signal);
      return serverFetcher()(q, signal);
    };
    const { result } = setup(fetcher);
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setPage(3));
    act(() => result.current.setFilter('kind', 'a'));
    expect(result.current.query.page).toBe(1);
    expect(signals[1]?.aborted).toBe(true);
  });

  it('AC-05: selection giữ qua trang; đổi filter thì bị xóa, không mở rộng phạm vi', async () => {
    const { result } = setup(serverFetcher());
    await waitFor(() => expect(result.current.rows).toHaveLength(25));
    act(() => result.current.selection.toggle('r1'));
    act(() => result.current.setPage(2));
    await waitFor(() => expect(result.current.rows[0]?.id).toBe('r26'));
    expect(result.current.selection.pageState).toBe('none'); // header chỉ tính trang hiện tại
    act(() => result.current.selection.togglePage());
    expect(result.current.selection.count).toBe(26);
    expect(result.current.selection.pageState).toBe('all');
    act(() => result.current.setPage(1));
    await waitFor(() => expect(result.current.rows[0]?.id).toBe('r1'));
    expect(result.current.selection.pageState).toBe('some');
    expect(result.current.selection.count).toBe(26);
    act(() => result.current.setFilter('kind', 'a'));
    expect(result.current.selection.count).toBe(0);
    act(() => result.current.setFilter('kind', ''));
    expect(result.current.selection.count).toBe(0); // quay lại query cũ cũng không khôi phục
  });

  it('DG-11: isSelectable loại row không eligible khỏi header checkbox', async () => {
    const { result } = renderHook(() =>
      useGridData<R>({
        fetcher: serverFetcher(),
        getRowId: (r) => r.id,
        isSelectable: (r) => r.kind === 'a',
      }),
    );
    await waitFor(() => expect(result.current.rows).toHaveLength(25));
    act(() => result.current.selection.togglePage());
    expect(result.current.selection.ids.has('r1')).toBe(false); // r1 kind b
    expect(result.current.selection.ids.has('r2')).toBe(true);
  });

  it('DG-04/AC-15: không search khi IME đang composition, search sau compositionend', async () => {
    const log: GridQuery[] = [];
    const { result } = setup(serverFetcher(log));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.searchInput.onCompositionStart());
    act(() => result.current.searchInput.onChange('山田'));
    await new Promise((r) => setTimeout(r, 60));
    expect(log.every((q) => q.search === '')).toBe(true);
    act(() => result.current.searchInput.onCompositionEnd());
    await waitFor(() => expect(log.at(-1)?.search).toBe('山田'));
  });

  it('DG-04: debounce gộp nhiều lần gõ thành một request', async () => {
    const log: GridQuery[] = [];
    const { result } = setup(serverFetcher(log));
    await waitFor(() => expect(result.current.loading).toBe(false));
    const before = log.length;
    act(() => result.current.searchInput.onChange('N'));
    act(() => result.current.searchInput.onChange('Na'));
    act(() => result.current.searchInput.onChange('Name 000'));
    await waitFor(() => expect(result.current.query.search).toBe('Name 000'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(log.length - before).toBe(1);
    expect(result.current.totalCount).toBe(9);
  });

  it('DG-06: trang hiện tại mất hiệu lực → lùi về trang cuối và refetch', async () => {
    let total = 60;
    const fetcher: GridFetcher<R> = (q) =>
      Promise.resolve({
        rows: DATA.slice((q.page - 1) * q.pageSize, Math.min(total, q.page * q.pageSize)),
        totalCount: total,
      });
    const { result } = setup(fetcher);
    await waitFor(() => expect(result.current.rows).toHaveLength(25));
    act(() => result.current.setPage(3)); // 10 row
    await waitFor(() => expect(result.current.rows).toHaveLength(10));
    total = 50; // xóa 10 row: trang 3 không còn
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.query.page).toBe(2));
    await waitFor(() => expect(result.current.rows).toHaveLength(25));
  });

  it('lỗi fetch được trả ra; reload thử lại', async () => {
    const f = vi
      .fn<GridFetcher<R>>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockImplementation(serverFetcher());
    const { result } = setup(f);
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.rows).toHaveLength(25));
    expect(result.current.error).toBeNull();
  });

  it('U2: truy vấn mới lỗi thì không giữ dòng cũ và không còn dòng được chọn', async () => {
    const ok = serverFetcher();
    const f = vi
      .fn<GridFetcher<R>>()
      .mockImplementationOnce(ok)
      .mockRejectedValueOnce(new Error('boom'));
    const { result } = setup(f);
    await waitFor(() => expect(result.current.rows).toHaveLength(25));
    act(() => result.current.selection.toggle('r1'));
    expect(result.current.selection.count).toBe(1);
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    expect(result.current.rows).toHaveLength(0);
    expect(result.current.selection.count).toBe(0);
  });
});
