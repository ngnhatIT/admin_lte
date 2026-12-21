// Khung trang chi tiết một bản ghi: đầu trang, dải số liệu chính, nhóm thông tin, danh sách liên quan.
import type { ReactNode } from 'react';
import { ArrowLeft, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { EMPTY } from '../platform/i18n';
import { useRecordVisit, useShortcuts, type ShortcutRef } from '../platform/shortcuts';
import { IconButton } from '../ui/action/IconButton';
import { Avatar } from '../ui/display/Avatar';
import { cardCls } from '../ui/display/cardStyles';

export function RecordHeader({
  back,
  title,
  code,
  avatar,
  shortcut,
  actions,
}: {
  back?: { to: string; label: string };
  title: string;
  code?: string;
  /** Có thì hiện ảnh đại diện (chữ cái đầu) cạnh tiêu đề, kiểu trang Profile (V2). */
  avatar?: { name: string; src?: string };
  /** Có thì ghi vào "Gần đây" và hiện nút Yêu thích (design §5.5). */
  shortcut?: ShortcutRef;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      {/* basis 16rem: màn hẹp thì nhóm nút xuống dòng, không ép tiêu đề về rộng 0. */}
      <div className="min-w-0 grow basis-64">
        {back && (
          <Link
            to={back.to}
            className="text-text-secondary hover:text-text mb-2 inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft aria-hidden className="size-4" />
            {back.label}
          </Link>
        )}
        <div className="flex min-w-0 items-center gap-4">
          {avatar && <Avatar name={avatar.name} src={avatar.src} size="lg" />}
          <div className="min-w-0">
            <div className="flex items-start gap-1">
              <h1 className="text-text min-w-0 text-2xl leading-tight font-semibold break-words">
                {title}
              </h1>
              {shortcut && <FavoriteToggle shortcut={shortcut} />}
            </div>
            {code && (
              <p data-record-code className="text-text-secondary mt-1 font-mono text-sm">
                {code}
              </p>
            )}
          </div>
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

function FavoriteToggle({ shortcut }: { shortcut: ShortcutRef }) {
  const { t } = useTranslation('shell');
  const { isFavorite, toggleFavorite } = useShortcuts();
  useRecordVisit(shortcut);
  const on = isFavorite(shortcut);
  return (
    <IconButton
      label={t(on ? 'favorite.remove' : 'favorite.add')}
      aria-pressed={on}
      className="-mt-1 shrink-0"
      icon={
        <Star
          aria-hidden
          className={on ? 'fill-solid-warning text-solid-warning size-5' : 'size-5'}
        />
      }
      onClick={() => toggleFavorite(shortcut)}
    />
  );
}

const isEmpty = (v: ReactNode) => v === null || v === undefined || v === '';

/** Các số liệu chính của bản ghi, ngăn bằng đường kẻ; mỗi trường chỉ xuất hiện một lần trên trang. */
export function FactStrip({ facts }: { facts: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {facts.map((f) => (
        <div
          key={f.label}
          className={`${cardCls} border-l-solid-primary min-w-0 border-l-4 px-4 py-3`}
        >
          <dt className="text-text-secondary text-sm">{f.label}</dt>
          <dd className="text-text mt-1 text-xl font-semibold tabular-nums break-words">
            {isEmpty(f.value) ? EMPTY : f.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function RecordLayout({ main, aside }: { main: ReactNode; aside?: ReactNode }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">{main}</div>
      {aside && <aside className="flex min-w-0 flex-col gap-6">{aside}</aside>}
    </div>
  );
}

export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={cardCls}>
      <h2 className="text-text border-border border-b px-4 py-3 text-base font-semibold">
        {title}
      </h2>
      <div className="px-4 py-1">{children}</div>
    </section>
  );
}

export function FieldList({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl>
      {rows.map((r) => (
        <div
          key={r.label}
          className="border-border grid grid-cols-[minmax(0,1fr)] gap-1 border-b py-2.5 last:border-b-0 sm:grid-cols-[9rem_minmax(0,1fr)]"
        >
          <dt className="text-text-secondary text-sm">{r.label}</dt>
          <dd className="text-text min-w-0 text-sm break-words">
            {isEmpty(r.value) ? EMPTY : r.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Danh sách bản ghi liên quan (lấy từ dữ liệu thật của module), mỗi dòng là link. */
export function RelatedList({
  title,
  items,
  empty,
  more,
}: {
  title: string;
  items: { id: string; to: string; primary: string; secondary?: string }[];
  empty: string;
  more?: { to: string; label: string };
}) {
  return (
    <section className={cardCls}>
      <h2 className="text-text border-border border-b px-4 py-3 text-base font-semibold">
        {title}
      </h2>
      {items.length === 0 ? (
        <p className="text-text-secondary px-4 py-3 text-sm">{empty}</p>
      ) : (
        <ul>
          {items.map((i) => (
            <li key={i.id} className="border-border border-b last:border-b-0">
              <Link to={i.to} className="hover:bg-row-hover block min-w-0 px-4 py-2.5">
                <span className="text-primary-text block truncate text-sm">{i.primary}</span>
                {i.secondary && (
                  <span className="text-text-secondary block truncate text-xs">{i.secondary}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {more && (
        <div className="border-border border-t px-4 py-2.5 text-sm">
          <Link to={more.to} className="text-primary-text hover:underline">
            {more.label}
          </Link>
        </div>
      )}
    </section>
  );
}
