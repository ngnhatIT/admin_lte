// Error summary (FM-11) và banner theo phase của vòng đời form (UX-05, FM-15, FM-16).
import { useTranslation } from 'react-i18next';
import { Button } from '../../ui/action/Button';
import { Alert } from '../../ui/feedback/Alert';
import { EMPTY } from '../../platform/i18n';
import { OutcomeBanner } from '../../ui/feedback/OutcomeBanner';
import type { FormFailure, FormPhase, SummaryItem } from './useEntityForm';

export function ErrorSummary({
  items,
  labels,
  onSelect,
}: {
  items: SummaryItem[];
  /** field path → nhãn đã dịch */
  labels: Record<string, string>;
  /** Focus vào field lỗi (thường là form.setFocus). */
  onSelect: (name: string) => void;
}) {
  const { t } = useTranslation('form');
  if (items.length === 0) return null;
  return (
    <Alert tone="danger" title={t('summaryTitle', { count: items.length })}>
      <ul className="list-disc pl-5">
        {items.map((i) => (
          <li key={i.name}>
            <button
              type="button"
              onClick={() => onSelect(i.name)}
              className="text-danger-fg rounded-sm underline"
            >
              {labels[i.name] ?? i.name}
            </button>
            : {i.message}
          </li>
        ))}
      </ul>
    </Alert>
  );
}

export function FormOutcome({
  phase,
  failure,
  onCheck,
  checking,
  canCheck,
  notSaved,
  checkFailed,
}: {
  phase: FormPhase;
  failure: FormFailure | null;
  onCheck?: () => void;
  checking?: boolean;
  canCheck?: boolean;
  /** Vừa kiểm tra xong và bản ghi chưa lưu. */
  notSaved?: boolean;
  /** Lần kiểm tra vừa rồi thất bại (vẫn chưa rõ kết quả). */
  checkFailed?: boolean;
}) {
  const { t } = useTranslation('form');
  const ref = failure?.reference;
  if (phase === 'unknown') {
    return (
      <div className="flex flex-col gap-2">
        <OutcomeBanner
          title={t('unknownTitle')}
          message={t('unknownBody')}
          reference={ref ?? ''}
          referenceLabel={t('reference')}
          copyLabel={t('copy')}
          copiedLabel={t('copied')}
          // UX-05d: không có "Gửi lại"; chỉ có kiểm tra lại (đọc).
          actions={
            canCheck && (
              <Button size="sm" loading={checking} loadingLabel={t('checking')} onClick={onCheck}>
                {t('check')}
              </Button>
            )
          }
        />
        {checkFailed && <Alert tone="warning">{t('checkFailed')}</Alert>}
      </div>
    );
  }
  if (notSaved && phase === 'ready') return <Alert tone="info">{t('notSaved')}</Alert>;
  if (phase !== 'failed' && phase !== 'conflict') return null;
  const conflict = phase === 'conflict';
  return (
    <Alert
      tone={conflict ? 'warning' : 'danger'}
      title={t(conflict ? 'conflictTitle' : 'failedTitle')}
    >
      <p>{failure?.message ?? t(conflict ? 'conflictBody' : 'failedBody')}</p>
      {ref && (
        <p className="mt-1">
          {t('reference')}: <code className="font-mono">{ref}</code>
        </p>
      )}
    </Alert>
  );
}

export interface ConflictRow {
  key: string;
  label: string;
  original: string;
  mine: string;
  latest: string;
}

/**
 * Xung đột phiên bản (412): cho người dùng chọn rõ ràng, không mặc định last-write-wins (FM-25, AC-21).
 * Dùng chung cho mọi form có version/ETag.
 */
export function ConflictResolver({
  rows,
  onUseLatest,
  onOverwrite,
}: {
  rows: ConflictRow[];
  onUseLatest: () => void;
  onOverwrite: () => void;
}) {
  const { t } = useTranslation('form');
  return (
    <Alert tone="warning" title={t('conflictTitle')}>
      <div className="overflow-x-auto">
        <table className="my-2 w-full text-left [&_td]:px-2 [&_td]:py-1 [&_th]:px-2 [&_th]:py-1">
          <thead>
            <tr>
              <th scope="col">{t('conflictField')}</th>
              <th scope="col">{t('conflictOriginal')}</th>
              <th scope="col">{t('conflictMine')}</th>
              <th scope="col">{t('conflictLatest')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row">{r.label}</th>
                <td>{r.original || EMPTY}</td>
                <td>{r.mine || EMPTY}</td>
                <td>{r.latest || EMPTY}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        {/* UX-03: lựa chọn an toàn (không ghi đè) là nút chính. */}
        <Button size="sm" variant="primary" onClick={onUseLatest}>
          {t('conflictUseLatest')}
        </Button>
        <Button size="sm" onClick={onOverwrite}>
          {t('conflictOverwrite')}
        </Button>
      </div>
    </Alert>
  );
}
