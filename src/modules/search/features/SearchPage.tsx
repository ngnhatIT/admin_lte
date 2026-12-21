import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LoadState } from '@/foundation/templates';
import { Button } from '@/foundation/ui/action/Button';
import { cardCls } from '@/foundation/ui/display/cardStyles';
import { EmptyState } from '@/foundation/ui/display/EmptyState';
import { Input } from '@/foundation/ui/input/Input';
import { searchService, type SearchType } from '../api';
import { splitMatch } from './splitMatch';

const DETAIL: Record<SearchType, (id: string) => string> = {
  users: (id) => `/users/${encodeURIComponent(id)}`,
  products: (id) => `/products/${encodeURIComponent(id)}`,
  roles: (id) => `/roles/${encodeURIComponent(id)}`,
  purchaseOrders: (id) => `/purchase-orders/${encodeURIComponent(id)}`,
};
// Danh sách Users/Products/Đơn mua hàng đọc `q` từ URL. Roles là ma trận, không có ô tìm kiếm:
// "Xem tất cả" sẽ làm mất từ khóa nên nhóm Vai trò không có link này.
const LIST: Partial<Record<SearchType, (q: string) => string>> = {
  users: (q) => `/users?q=${encodeURIComponent(q)}`,
  products: (q) => `/products?q=${encodeURIComponent(q)}`,
  purchaseOrders: (q) => `/purchase-orders?q=${encodeURIComponent(q)}`,
};

/** Tô phần khớp từ khóa để người dùng thấy vì sao dòng này có trong kết quả. */
function Highlight({ text, q }: { text: string; q: string }) {
  return (
    <>
      {splitMatch(text, q).map((p, i) =>
        p.match ? (
          <mark key={i} className="bg-warning-bg text-text rounded-sm">
            {p.text}
          </mark>
        ) : (
          p.text
        ),
      )}
    </>
  );
}

/** /search?q=: kết quả nhóm theo loại. q chỉ nằm trên URL, không lưu storage (SEC-01). */
export default function SearchPage() {
  const { t } = useTranslation('search');
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const [draft, setDraft] = useState(q);
  const [shown, setShown] = useState(q);
  // URL đổi từ ô tìm kiếm ở header khi đang ở trang này: đồng bộ lại ô nhập.
  if (shown !== q) {
    setShown(q);
    setDraft(q);
  }
  const res = useQuery({
    queryKey: ['search', q],
    queryFn: ({ signal }) => searchService.search(q, signal),
    enabled: q.length > 0,
  });
  const groups = res.data?.groups ?? [];
  const total = groups.reduce((n, g) => n + g.total, 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = draft.trim();
    setParams(next ? { q: next } : {});
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
      <form role="search" onSubmit={submit} className="flex max-w-xl items-end gap-2">
        <Input
          label={t('input')}
          type="search"
          className="flex-1"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button type="submit" variant="primary">
          <Search aria-hidden className="size-4" />
          {t('submit')}
        </Button>
      </form>
      {!q ? (
        <EmptyState variant="empty" title={t('prompt')} />
      ) : (
        <LoadState
          ns="search"
          loading={res.isPending}
          error={res.error}
          onRetry={() => void res.refetch()}
        >
          <p role="status" className="text-text-secondary text-sm">
            {t('summary', { count: total, q })}
          </p>
          {total === 0 ? (
            <EmptyState variant="no-results" title={t('none', { q })} description={t('noneHint')} />
          ) : (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {groups
                .filter((g) => g.total > 0)
                .map((g) => {
                  const listOf = LIST[g.type];
                  return (
                    <section key={g.type} aria-labelledby={`sg-${g.type}`} className={cardCls}>
                      <h2
                        id={`sg-${g.type}`}
                        className="text-text border-border border-b px-4 py-3 text-base font-semibold"
                      >
                        {t(`type.${g.type}`)}{' '}
                        <span className="text-text-secondary font-normal">({g.total})</span>
                      </h2>
                      <ul>
                        {g.items.map((i) => (
                          <li key={i.id} className="border-border border-b last:border-b-0">
                            <Link
                              to={DETAIL[g.type](i.id)}
                              className="hover:bg-row-hover block min-w-0 px-4 py-2.5"
                            >
                              <span className="text-primary-text block truncate text-sm">
                                <Highlight text={i.label} q={q} />
                              </span>
                              {i.secondary && (
                                <span className="text-text-secondary block truncate text-xs">
                                  <Highlight text={i.secondary} q={q} />
                                </span>
                              )}
                            </Link>
                          </li>
                        ))}
                      </ul>
                      {listOf && g.total > g.items.length && (
                        <div className="border-border border-t px-4 py-2.5 text-sm">
                          <Link to={listOf(q)} className="text-primary-text hover:underline">
                            {t('all', { count: g.total, type: t(`type.${g.type}`) })}
                          </Link>
                        </div>
                      )}
                    </section>
                  );
                })}
            </div>
          )}
        </LoadState>
      )}
    </div>
  );
}
