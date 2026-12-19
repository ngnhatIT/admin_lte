import { useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Outlet,
  NavigationType,
  UNSAFE_LocationContext as LocationContext,
  useLocation,
  useNavigationType,
  useOutlet,
} from 'react-router';
import type { Location } from 'react-router';
import { ErrorBoundary } from '../../ui/feedback/ErrorBoundary';
import { TabScope } from './dirty';
import type { useWorkspace } from './useWorkspace';

type Entry = { element: ReactElement; location: Location };

/**
 * WS-10: thay cho <Outlet />. Mỗi tab đã mở giữ nguyên instance trang (ẩn bằng `hidden`) nên draft và
 * mutation đang chạy không mất khi chuyển tab. Tab sạch chỉ bị unmount khi số tab mounted vượt N;
 * tab dirty hoặc pending thì không bao giờ. Dựng lại từ URL khi mở lại.
 */
export function KeepAlive({ ws }: { ws: ReturnType<typeof useWorkspace> }) {
  const { t } = useTranslation('shell');
  const outlet = useOutlet();
  const location = useLocation();
  const navType = useNavigationType();
  const active = ws.activeIdentity;
  const [entries, setEntries] = useState<ReadonlyMap<string, Entry>>(new Map());
  const [seenKey, setSeenKey] = useState('');

  const key = `${active}|${location.key}`;
  if (seenKey !== key && active && outlet && ws.tabs.some((t) => t.identity === active)) {
    setSeenKey(key);
    const next = new Map(entries);
    next.delete(active); // đưa lên cuối = mới dùng gần nhất
    next.set(active, { element: outlet, location });
    const open = new Set(ws.tabs.map((t) => t.identity));
    for (const id of [...next.keys()]) {
      if (!open.has(id)) next.delete(id);
    }
    for (const id of [...next.keys()]) {
      if (next.size <= ws.maxMounted) break;
      if (id !== active && !ws.store.get(id)) next.delete(id);
    }
    setEntries(next);
  }

  const open = new Set(ws.tabs.map((t) => t.identity));
  const kept = [...entries].filter(([id]) => open.has(id));
  const hasActive = active !== null && kept.some(([id]) => id === active);
  return (
    <>
      {kept.map(([id, e]) => (
        <div key={id} hidden={id !== active}>
          <TabScope id={id} active={id === active}>
            <LocationContext
              value={{
                location: e.location,
                navigationType: id === active ? navType : NavigationType.Pop,
              }}
            >
              {/* REL-02: trang một tab lỗi không kéo sập shell và các tab khác. */}
              <ErrorBoundary
                title={t('tabError.title')}
                description={t('tabError.description')}
                retryLabel={t('tabError.retry')}
                referenceLabel={t('tabError.reference')}
              >
                {e.element}
              </ErrorBoundary>
            </LocationContext>
          </TabScope>
        </div>
      ))}
      {/* Route không phải tab (404, Forbidden) hoặc tab chưa được nhận (workspace đầy). */}
      {!hasActive && <Outlet />}
    </>
  );
}
