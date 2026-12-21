// Nút chuyển trạng thái theo `actions` server trả (PO-R01, R04–R07, R11). Không retry khi mất kết quả (PC-25).
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/foundation/platform/api';
import { useFormat } from '@/foundation/platform/i18n';
import { Button } from '@/foundation/ui/action/Button';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { OutcomeBanner } from '@/foundation/ui/feedback/OutcomeBanner';
import { AlertDialog } from '@/foundation/ui/overlay/AlertDialog';
import { Dialog } from '@/foundation/ui/overlay/Dialog';
import { Textarea } from '@/foundation/ui/input/Textarea';
import { purchaseOrdersService } from '../../api/purchaseOrders.service';
import {
  REASON_MAX,
  TARGET_STATUS,
  type PurchaseOrder,
  type TransitionAction,
} from '../../api/types';

interface Props {
  order: PurchaseOrder;
  onDone: (o: PurchaseOrder, action: TransitionAction) => void;
  /** Đọc lại đơn (Kiểm tra lại); trả bản mới nhất. */
  reload: () => Promise<PurchaseOrder | undefined>;
}

type Outcome = {
  kind: 'failed' | 'unknown';
  action: TransitionAction;
  message: string;
  reference?: string;
};

export function TransitionBar({ order, onDone, reload }: Props) {
  const { t } = useTranslation('purchaseOrders');
  const fmt = useFormat();
  const [busy, setBusy] = useState<TransitionAction | null>(null);
  const [dialog, setDialog] = useState<TransitionAction | null>(null);
  const keepReason = useRef<TransitionAction | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkNote, setCheckNote] = useState<'notDone' | 'checkFailed' | null>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  // Lỗi lý do (bắt buộc / quá dài / từ server) phải nhận focus để người dùng sửa ngay (FM-11, 3.3.1).
  useEffect(() => {
    if (reasonError) reasonRef.current?.focus();
  }, [reasonError]);
  const has = (a: TransitionAction) => order.actions.includes(a);

  const run = async (action: TransitionAction, why?: string) => {
    if (busy || outcome?.kind === 'unknown') return; // FM-18: không gửi trùng, không gửi lại khi chưa rõ kết quả
    setBusy(action);
    setOutcome(null);
    setCheckNote(null);
    try {
      const saved = await purchaseOrdersService.transition(order.id, {
        action,
        expectedStatus: order.status,
        reason: why,
      });
      setDialog(null);
      setReason('');
      onDone(saved, action);
    } catch (e) {
      const field = isApiError(e) ? e.fieldErrors : undefined;
      if (field?.reason) {
        setReasonError(field.reason);
        return;
      }
      setDialog(null);
      if (action === 'reject' || action === 'cancel') keepReason.current = action;
      setOutcome({
        kind: isApiError(e) && e.outcome === 'unknown' ? 'unknown' : 'failed',
        action,
        message:
          (isApiError(e) && (field?.expectedDate ?? errorText(e.code))) ||
          (isApiError(e) ? e.safeMessage : t('transition.failed')),
        reference: isApiError(e) ? e.correlationId : undefined,
      });
      // Xung đột/bị chặn: đơn trên server đã khác, đọc lại để nút và thông báo đúng trạng thái mới.
      if (isApiError(e) && (e.category === 'conflict' || e.category === 'forbidden'))
        void reload().catch(() => undefined);
    } finally {
      setBusy(null);
    }
  };
  const errorText = (code?: string) =>
    code &&
    [
      'PO_STATUS_CHANGED',
      'PO_OWN_ORDER',
      'PO_OVER_LIMIT',
      'PO_INVALID_TRANSITION',
      'PO_MISSING_PRODUCT',
    ].includes(code)
      ? t(`transition.error.${code}`)
      : null;

  // Kiểm tra lại: chỉ đọc. Đã đúng trạng thái đích → coi như xong; chưa → cho làm lại.
  const check = async () => {
    if (!outcome) return;
    setChecking(true);
    setCheckNote(null);
    try {
      const cur = await reload();
      if (cur && cur.status === TARGET_STATUS[outcome.action]) onDone(cur, outcome.action);
      else setCheckNote('notDone'); // chắc chắn chưa ghi nhận: báo và cho làm lại
      setOutcome(null);
    } catch {
      // Không đọc được: giữ banner, vẫn không cho gửi lại, và báo cho người dùng.
      setCheckNote('checkFailed');
    } finally {
      setChecking(false);
    }
  };

  const openReason = (a: 'reject' | 'cancel') => {
    // Lần trước lỗi (không phải hủy hộp thoại) thì giữ lý do đã gõ.
    if (keepReason.current !== a) setReason('');
    keepReason.current = null;
    setReasonError(null);
    setDialog(a);
  };
  const submitReason = () => {
    const r = reason.trim();
    if (dialog === 'reject' && !r) return setReasonError(t('transition.reasonRequired'));
    if (r.length > REASON_MAX) return setReasonError(t('v.max', { count: REASON_MAX }));
    void run(dialog!, r || undefined);
  };

  if (!order.actions.some((a) => a !== 'edit') && !outcome && !checkNote && !order.approvalBlock)
    return null;
  return (
    <div className="flex flex-col gap-3">
      {order.approvalBlock && (
        <Alert tone="info">
          {order.approvalBlock.reason === 'own'
            ? t('transition.block.own')
            : t('transition.block.limit', {
                limit: fmt.currency(order.approvalBlock.limit, order.currency),
              })}
        </Alert>
      )}
      {outcome?.kind === 'failed' && (
        <Alert tone="danger" title={t('transition.failedTitle')}>
          {outcome.message}
          {outcome.reference && (
            <>
              {' '}
              {t('load.reference')}: <code className="font-mono">{outcome.reference}</code>
            </>
          )}
        </Alert>
      )}
      {checkNote && (
        <Alert tone={checkNote === 'notDone' ? 'info' : 'warning'}>
          {t(`transition.${checkNote}`)}
        </Alert>
      )}
      {outcome?.kind === 'unknown' && (
        <OutcomeBanner
          title={t('transition.unknownTitle')}
          message={t('transition.unknownBody')}
          reference={outcome.reference ?? ''}
          referenceLabel={t('load.reference')}
          actions={
            <Button size="sm" loading={checking} onClick={() => void check()}>
              {t('transition.check')}
            </Button>
          }
        />
      )}
      <div className="flex flex-wrap gap-2">
        {has('submit') && (
          <AlertDialog
            title={t('transition.submitTitle', { code: order.code })}
            description={t('transition.submitDescription')}
            confirmLabel={t('transition.submit')}
            cancelLabel={t('transition.back')}
            onConfirm={() => void run('submit')}
            trigger={
              <Button
                variant="primary"
                loading={busy === 'submit'}
                disabled={outcome?.kind === 'unknown'}
              >
                {t('transition.submit')}
              </Button>
            }
          />
        )}
        {has('approve') && (
          <AlertDialog
            title={t('transition.approveTitle', { code: order.code })}
            description={t('transition.approveDescription', {
              total: fmt.currency(order.total, order.currency),
            })}
            confirmLabel={t('transition.approve')}
            cancelLabel={t('transition.back')}
            onConfirm={() => void run('approve')}
            trigger={
              <Button
                variant="primary"
                loading={busy === 'approve'}
                disabled={outcome?.kind === 'unknown'}
              >
                {t('transition.approve')}
              </Button>
            }
          />
        )}
        {has('reject') && (
          <Button
            variant="danger"
            disabled={outcome?.kind === 'unknown'}
            onClick={() => openReason('reject')}
          >
            {t('transition.reject')}
          </Button>
        )}
        {has('cancel') && (
          <Button
            variant="secondary"
            disabled={outcome?.kind === 'unknown'}
            onClick={() => openReason('cancel')}
          >
            {t('transition.cancel')}
          </Button>
        )}
      </div>
      <Dialog
        open={dialog === 'reject' || dialog === 'cancel'}
        onOpenChange={(o) => !o && !busy && setDialog(null)}
        title={dialog ? t(`transition.${dialog}Title`, { code: order.code }) : ''}
        closeLabel={t('transition.close')}
        footer={
          <>
            <Button variant="secondary" disabled={!!busy} onClick={() => setDialog(null)}>
              {t('transition.back')}
            </Button>
            <Button variant="danger" loading={!!busy} onClick={submitReason}>
              {dialog ? t(`transition.${dialog}Confirm`) : ''}
            </Button>
          </>
        }
      >
        <Textarea
          ref={reasonRef}
          label={dialog === 'reject' ? t('transition.rejectReason') : t('transition.cancelReason')}
          required={dialog === 'reject'}
          rows={3}
          maxLength={REASON_MAX}
          value={reason}
          error={reasonError ?? undefined}
          onChange={(e) => {
            setReason(e.target.value);
            setReasonError(null);
          }}
        />
      </Dialog>
    </div>
  );
}
