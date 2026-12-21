// DG-14: thao tác hàng loạt dùng chung cho các danh sách: xác nhận phạm vi, kết quả theo từng bản ghi,
// không tự gửi lại khi mất kết quả (UX-05, PC-25).
// shortcut: Users còn bản riêng trong UsersListPage (viết trước file này), gộp về đây khi sửa màn đó lần tới.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '../../platform/api';
import { Button } from '../../ui/action/Button';
import { Alert } from '../../ui/feedback/Alert';
import { AlertDialog } from '../../ui/overlay/AlertDialog';
import type { SelectionApi } from './types';

export interface BulkItemResult {
  id: string;
  /** Mã + tên để hiển thị; không có khi bản ghi không còn. */
  label?: string;
  ok: boolean;
  /** Khi !ok: lý do máy đọc được; module dịch ra câu ở `bulk.reason.<code>`. */
  code?: string;
}

type Outcome<A> =
  | { kind: 'ok'; action: A; count: number }
  | { kind: 'partial'; ok: number; failed: BulkItemResult[] }
  | { kind: 'failed' | 'unknown'; reference?: string };

interface Pending<A> {
  action: A;
  ids: string[];
  clear: () => void;
}

export function useBulk<A extends string>(
  send: (action: A, ids: string[]) => Promise<{ results: BulkItemResult[] }>,
) {
  const [pending, setPending] = useState<Pending<A> | null>(null);
  const [outcome, setOutcome] = useState<Outcome<A> | null>(null);
  const [reloadSignal, setReload] = useState(0);
  const [running, setRunning] = useState(false);
  // Đang chạy hoặc chưa rõ kết quả thì khóa thanh bulk, không gửi trùng.
  const blocked = running || outcome?.kind === 'unknown';
  return {
    pending,
    outcome,
    reloadSignal,
    blocked,
    ask: (action: A, selection: SelectionApi) =>
      setPending({ action, ids: [...selection.ids], clear: selection.clear }),
    cancel: () => setPending(null),
    dismiss: () => setOutcome(null),
    /** Đọc lại danh sách chính là kiểm tra lại (chỉ đọc); xong thì mở khóa thanh bulk. */
    recheck: () => {
      setReload((n) => n + 1);
      setOutcome(null);
    },
    async confirm() {
      if (!pending || blocked) return;
      const p = pending;
      setRunning(true);
      setOutcome(null);
      try {
        const { results } = await send(p.action, p.ids);
        const failed = results.filter((r) => !r.ok);
        setOutcome(
          failed.length === 0
            ? { kind: 'ok', action: p.action, count: results.length }
            : { kind: 'partial', ok: results.length - failed.length, failed },
        );
        p.clear();
      } catch (e) {
        setOutcome({
          kind: isApiError(e) && e.outcome === 'unknown' ? 'unknown' : 'failed',
          reference: isApiError(e) ? e.correlationId : undefined,
        });
      } finally {
        setRunning(false);
      }
      setReload((n) => n + 1);
    },
  };
}

type Bulk<A extends string> = ReturnType<typeof useBulk<A>>;
/** `t` của module; khóa theo quy ước `bulk.<action>Title|Description|Confirm`, `bulk.done.<action>`, `bulk.reason.<code>`. */
type ModuleT = (key: string, options?: Record<string, unknown>) => string;

/** Hộp thoại xác nhận phạm vi; thao tác trong `typed` phải gõ từ xác nhận. */
export function BulkConfirm<A extends string>({
  bulk,
  t,
  typed = [],
}: {
  bulk: Bulk<A>;
  t: ModuleT;
  typed?: A[];
}) {
  const { t: g } = useTranslation('grid');
  const p = bulk.pending;
  if (!p) return null;
  const count = p.ids.length;
  const danger = typed.includes(p.action);
  return (
    <AlertDialog
      open
      onOpenChange={(o) => !o && bulk.cancel()}
      title={t(`bulk.${p.action}Title`, { count })}
      description={t(`bulk.${p.action}Description`)}
      confirmLabel={t(`bulk.${p.action}Confirm`, { count })}
      cancelLabel={g('bulk.cancel')}
      tone={danger ? 'danger' : 'default'}
      confirmText={danger ? g('bulk.typedWord') : undefined}
      confirmTextLabel={danger ? g('bulk.typedWordLabel') : undefined}
      onConfirm={() => void bulk.confirm()}
    />
  );
}

export function BulkOutcome<A extends string>({ bulk, t }: { bulk: Bulk<A>; t: ModuleT }) {
  const { t: g } = useTranslation('grid');
  const o = bulk.outcome;
  if (!o) return null;
  const close = { onClose: bulk.dismiss, closeLabel: g('bulk.close') };
  if (o.kind === 'ok') {
    return (
      <Alert tone="success" {...close}>
        {t(`bulk.done.${o.action}`, { count: o.count })}
      </Alert>
    );
  }
  if (o.kind === 'partial') {
    return (
      <Alert
        tone="warning"
        title={g('bulk.partialTitle', { ok: o.ok, failed: o.failed.length })}
        {...close}
      >
        <ul className="list-disc pl-5">
          {o.failed.map((f) => (
            <li key={f.id}>
              {f.label ?? g('bulk.unknownItem')}: {t(`bulk.reason.${f.code ?? 'NOT_FOUND'}`)}
            </li>
          ))}
        </ul>
      </Alert>
    );
  }
  const unknown = o.kind === 'unknown';
  return (
    <Alert
      tone={unknown ? 'info' : 'danger'}
      title={g(unknown ? 'bulk.unknownTitle' : 'bulk.failedTitle')}
      actions={
        unknown ? (
          <Button size="sm" onClick={bulk.recheck}>
            {g('bulk.reload')}
          </Button>
        ) : undefined
      }
      {...close}
    >
      {g(unknown ? 'bulk.unknownBody' : 'bulk.failedBody')}
      {o.reference && (
        <>
          {' '}
          {g('bulk.reference')}: <code className="font-mono">{o.reference}</code>
        </>
      )}
    </Alert>
  );
}
