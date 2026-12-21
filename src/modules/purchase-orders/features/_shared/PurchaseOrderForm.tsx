// Form master-detail: đầu đơn + dòng hàng (SKU, số lượng, đơn giá, thuế suất). Tiền chỉ xem trước, server tính lại (PO-R10).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Controller, useFieldArray, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import {
  ConflictResolver,
  ErrorSummary,
  FormOutcome,
  useEntityForm,
  useLatestOnConflict,
  useSubmitHotkeys,
} from '@/foundation/enterprise/form';
import { useDirtyGuard } from '@/foundation/shell';
import { Button } from '@/foundation/ui/action/Button';
import { IconButton } from '@/foundation/ui/action/IconButton';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { cardCls } from '@/foundation/ui/display/cardStyles';
import { EMPTY, useFormat } from '@/foundation/platform/i18n';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { Input } from '@/foundation/ui/input/Input';
import { Select } from '@/foundation/ui/input/Select';
import { productsService } from '@/modules/products';
import { Textarea } from '@/foundation/ui/input/Textarea';
import { purchaseOrdersService } from '../../api/purchaseOrders.service';
import {
  CURRENCY,
  PRICE_RE,
  TAX_RATES,
  computeTotals,
  lineCents,
  fromCents,
} from '../../api/money';
import { MAX_LINES, type PurchaseOrder } from '../../api/types';
import { emptyLine, makePoSchema, toForm, toRequest, type PoFormValues } from './poFormModel';

/** Tóm tắt một field (kể cả khối dòng hàng) thành chuỗi để so sánh/hiển thị trong bảng xung đột. */
const summarize = (k: 'supplier' | 'expectedDate' | 'note' | 'lines', v: PoFormValues) =>
  k === 'lines' ? v.lines.map((l) => `${l.sku} × ${l.quantity} @ ${l.unitPrice}`).join('; ') : v[k];

interface Props {
  mode: 'create' | 'edit';
  initial: PoFormValues;
  order?: PurchaseOrder;
}

export function PurchaseOrderForm({ mode, initial, order }: Props) {
  const { t, i18n } = useTranslation('purchaseOrders');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const schema = useMemo(() => makePoSchema((k, o) => t(k, o ?? {})), [t]);
  const [baseline, setBaseline] = useState(initial);
  const version = useRef(order?.version ?? '');
  const savedOk = useRef(false);
  // U3: một khóa cho mỗi lần mở form tạo (đổi khóa sau khi chắc chắn chưa lưu); gửi lại cùng khóa không tạo đơn thứ hai.
  const [createKey, setCreateKey] = useState(() => crypto.randomUUID());
  const req = {
    required: true,
    requiredMark: i18n.language === 'ja' ? ('badge' as const) : ('asterisk' as const),
    requiredBadgeText: '必須',
  };

  const f = useEntityForm({
    schema,
    defaultValues: initial,
    editing: mode === 'edit',
    submit: (v) =>
      mode === 'edit' && order
        ? purchaseOrdersService.update(order.id, toRequest(v), version.current)
        : purchaseOrdersService.create(toRequest(v), createKey),
    toFormValues: (saved: PurchaseOrder) => toForm(saved),
    // Sửa: so bản trên server với bản đã gửi. Tạo mới: tìm theo khóa idempotency của lần gửi (UX-05c).
    verify:
      mode === 'edit' && order
        ? async (v) => {
            const cur = await purchaseOrdersService.get(order.id);
            return JSON.stringify(toRequest(toForm(cur))) === JSON.stringify(toRequest(v))
              ? cur
              : null;
          }
        : () => purchaseOrdersService.findByRef(createKey),
    onSaved: (saved) => {
      setBaseline(toForm(saved));
      version.current = saved.version;
      savedOk.current = true;
      void qc.invalidateQueries({ queryKey: ['purchaseOrders'] });
      void navigate(`/purchase-orders/${encodeURIComponent(saved.id)}`, {
        replace: true,
        state: { notice: mode === 'edit' ? 'updated' : 'created' },
      });
    },
  });
  const { form } = f;
  // Chắc chắn chưa lưu: lần gửi lại dùng khóa mới (khóa cũ có thể đã được server ghi nhớ).
  useEffect(() => {
    // Khóa ngẫu nhiên không sinh được trong render (hàm không thuần) nên đặt trong effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (f.notSaved && mode !== 'edit') setCreateKey(crypto.randomUUID());
  }, [f.notSaved, mode]);
  const lines = useFieldArray({ control: form.control, name: 'lines' });
  const fmt = useFormat();
  const money = (v: string | null) => (v === null ? EMPTY : fmt.currency(v, CURRENCY));
  // Xem trước tiền chỉ với dòng đã hợp lệ; tổng chỉ hiện khi mọi dòng hợp lệ.
  const watched = useWatch({ control: form.control, name: 'lines' });
  const ok = (l: { quantity: string; unitPrice: string }) =>
    /^[1-9]\d{0,6}$/.test(l.quantity) &&
    Number(l.quantity) <= 1_000_000 &&
    PRICE_RE.test(l.unitPrice);
  const preview = watched.map((l) =>
    ok(l)
      ? fromCents(
          lineCents({
            unitPrice: l.unitPrice,
            quantity: Number(l.quantity),
            taxRate: Number(l.taxRate),
          }).amount,
        )
      : null,
  );
  const totals =
    watched.length > 0 && watched.every(ok)
      ? computeTotals(
          watched.map((l) => ({
            unitPrice: l.unitPrice,
            quantity: Number(l.quantity),
            taxRate: Number(l.taxRate),
          })),
        )
      : null;
  // Tổng đọc cho screen reader sau khi ngừng gõ ~1s, không đọc lại sau mỗi phím.
  const totalText = totals ? money(totals.total) : '';
  const [announced, setAnnounced] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setAnnounced(totalText), 1000);
    return () => clearTimeout(id);
  }, [totalText]);
  // Gợi ý đơn giá từ giá sản phẩm khi nhập SKU và ô đơn giá còn trống (PO-R08).
  const suggestPrice = (i: number, sku: string) => {
    if (!/^\d{4,12}$/.test(sku) || form.getValues(`lines.${i}.unitPrice`)) return;
    productsService
      .list({ search: sku, pageSize: 25 })
      .then((page) => {
        const p = page.rows.find((r) => r.sku === sku);
        // Dòng có thể đã bị xóa/dồn chỗ trong lúc chờ: chỉ điền nếu vẫn đúng SKU đó.
        if (
          p &&
          form.getValues(`lines.${i}.sku`) === sku &&
          !form.getValues(`lines.${i}.unitPrice`)
        )
          form.setValue(`lines.${i}.unitPrice`, p.price, {
            shouldDirty: true,
            shouldValidate: true,
          });
      })
      .catch(() => undefined); // chỉ là gợi ý: lỗi thì người dùng tự nhập, server vẫn kiểm
  };
  const formRef = useRef<HTMLFormElement>(null);
  useSubmitHotkeys(formRef);
  const { confirmLeave } = useDirtyGuard({
    dirty: f.isDirty,
    pending: f.phase === 'submitting' || f.phase === 'unknown',
    discard: () => f.resetTo(baseline),
    save: async () => {
      savedOk.current = false;
      if (!(await form.trigger())) return false;
      await f.onSubmit();
      return savedOk.current;
    },
  });
  // Conflict: 412 (đơn đã đổi nội dung) → chọn lấy bản mới / ghi đè; 409 PO_NOT_EDITABLE (đơn đã sang trạng thái
  // không sửa được) → không có gì để ghi đè, chỉ có lối ra là xem đơn hiện tại (U1).
  const [latest, setLatest] = useLatestOnConflict(
    f.phase,
    order ? () => purchaseOrdersService.get(order.id) : null,
    order?.id,
  );
  const values = form.watch();
  const errors = form.formState.errors;
  const labels: Record<string, string> = {
    supplier: t('fields.supplier'),
    expectedDate: t('fields.expectedDate'),
    note: t('fields.note'),
    lines: t('lines.title'),
    'lines.root': t('lines.title'),
  };
  lines.fields.forEach((_, i) => {
    labels[`lines.${i}.sku`] = t('lines.skuOf', { n: i + 1 });
    labels[`lines.${i}.quantity`] = t('lines.quantityOf', { n: i + 1 });
    labels[`lines.${i}.unitPrice`] = t('lines.unitPriceOf', { n: i + 1 });
    labels[`lines.${i}.taxRate`] = t('lines.taxRateOf', { n: i + 1 });
  });
  const linesError = errors.lines?.message ?? errors.lines?.root?.message;
  // Nhãn nhìn thấy ngắn ("Số lượng"); "dòng N" chỉ dành cho trình đọc màn hình để phân biệt các dòng.
  const lineLabel = (key: 'sku' | 'quantity' | 'unitPrice' | 'taxRate' | 'amount', n: number) => (
    <>
      {t(`lines.${key}`)}
      <span className="sr-only">{t('lines.ofLine', { n })}</span>
    </>
  );
  const cancelTo = order ? `/purchase-orders/${encodeURIComponent(order.id)}` : '/purchase-orders';

  return (
    <form
      ref={formRef}
      onSubmit={f.onSubmit}
      noValidate
      className={`${cardCls} flex flex-col gap-4 p-5`}
      aria-label={t(`form.title.${mode}`)}
    >
      <p className="text-text-secondary text-sm">{t('form.requiredNote')}</p>
      {order?.status === 'rejected' && <Alert tone="info">{t('form.rejectedNote')}</Alert>}
      <ErrorSummary
        items={f.summary}
        labels={labels}
        onSelect={(n) => form.setFocus(n as 'supplier')}
      />
      <FormOutcome
        phase={f.phase === 'conflict' && latest ? 'ready' : f.phase}
        failure={f.failure}
        onCheck={() => void f.check()}
        checking={f.checking}
        canCheck
        notSaved={f.notSaved}
        checkFailed={f.checkFailed}
      />

      {f.phase === 'conflict' && latest && order && !latest.actions.includes('edit') && (
        <Alert tone="warning" title={t('form.notEditableTitle')}>
          <p>{t('form.notEditable', { status: t(`status.${latest.status}`) })}</p>
          <Button
            size="sm"
            className="mt-2"
            onClick={() => {
              f.resetTo(baseline); // bỏ draft: đơn không còn sửa được
              void navigate(cancelTo);
            }}
          >
            {t('form.viewCurrent')}
          </Button>
        </Alert>
      )}
      {f.phase === 'conflict' && latest && order && latest.actions.includes('edit') && (
        <ConflictResolver
          rows={(['supplier', 'expectedDate', 'note', 'lines'] as const)
            .map((k) => ({
              key: k,
              label: labels[k]!,
              original: summarize(k, baseline),
              mine: summarize(k, values),
              latest: summarize(k, toForm(latest)),
            }))
            .filter((r) => r.original !== r.mine || r.original !== r.latest)}
          onUseLatest={() => {
            setBaseline(toForm(latest));
            version.current = latest.version;
            f.resetTo(toForm(latest));
            setLatest(null);
          }}
          onOverwrite={() => {
            version.current = latest.version;
            setLatest(null);
            void f.onSubmit();
          }}
        />
      )}

      <fieldset
        disabled={f.phase === 'unknown'}
        className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('fields.supplier')}
            autoComplete="organization"
            error={errors.supplier?.message}
            {...req}
            {...form.register('supplier')}
          />
          <Input
            label={t('fields.expectedDate')}
            type="date"
            error={errors.expectedDate?.message}
            {...form.register('expectedDate')}
          />
        </div>
        <Textarea
          label={t('fields.note')}
          rows={3}
          error={errors.note?.message}
          {...form.register('note')}
        />

        <fieldset className="flex flex-col gap-3">
          <legend className="text-text mb-1 text-base font-semibold">{t('lines.title')}</legend>
          <p className="text-text-secondary text-sm">{t('lines.hint')}</p>
          {linesError && (
            <p role="alert" className="text-danger-fg text-sm">
              {linesError}
            </p>
          )}
          <ol className="flex flex-col gap-3">
            {lines.fields.map((field, i) => (
              <li
                key={field.id}
                className="border-border grid items-start gap-3 rounded-md border p-3 sm:grid-cols-2 lg:grid-cols-[1.5rem_minmax(6rem,1.5fr)_minmax(4.5rem,0.75fr)_minmax(5.5rem,1fr)_minmax(5.5rem,0.75fr)_minmax(6rem,1fr)_auto]"
              >
                {/* Dưới lg số thứ tự nằm trọn một hàng đầu dòng, không chiếm một ô của lưới 2 cột. */}
                <span
                  aria-hidden
                  className="text-text-secondary col-span-full text-sm tabular-nums lg:col-span-1 lg:pt-8"
                >
                  {i + 1}
                </span>
                <Input
                  label={lineLabel('sku', i + 1)}
                  inputMode="numeric"
                  autoComplete="off"
                  error={errors.lines?.[i]?.sku?.message}
                  {...req}
                  {...form.register(`lines.${i}.sku`, {
                    onBlur: (e: { target: { value: string } }) => suggestPrice(i, e.target.value),
                  })}
                />
                <Input
                  label={lineLabel('quantity', i + 1)}
                  inputMode="numeric"
                  autoComplete="off"
                  error={errors.lines?.[i]?.quantity?.message}
                  {...req}
                  {...form.register(`lines.${i}.quantity`)}
                />
                <Input
                  label={lineLabel('unitPrice', i + 1)}
                  inputMode="decimal"
                  autoComplete="off"
                  error={errors.lines?.[i]?.unitPrice?.message}
                  {...req}
                  {...form.register(`lines.${i}.unitPrice`)}
                />
                <Controller
                  control={form.control}
                  name={`lines.${i}.taxRate`}
                  render={({ field: f2 }) => (
                    <Select
                      ref={f2.ref}
                      label={lineLabel('taxRate', i + 1)}
                      error={errors.lines?.[i]?.taxRate?.message}
                      value={f2.value}
                      onValueChange={f2.onChange}
                      options={TAX_RATES.map((r) => ({
                        value: String(r),
                        label: fmt.percent(r, 'percent'),
                      }))}
                      {...req}
                    />
                  )}
                />
                {/* Dưới lg thành tiền và nút xóa chung một hàng (nút không rơi một mình); ở lg trả về hai ô lưới. */}
                <div className="col-span-full flex items-center justify-between gap-3 lg:contents">
                  <div className="flex flex-col gap-1 text-sm">
                    <span className="text-text-secondary">{lineLabel('amount', i + 1)}</span>
                    <span className="text-text py-2 tabular-nums">{money(preview[i] ?? null)}</span>
                  </div>
                  <IconButton
                    className="lg:mt-6"
                    label={t('lines.remove', { n: i + 1 })}
                    icon={<Trash2 aria-hidden className="size-4" />}
                    disabled={lines.fields.length === 1}
                    onClick={() => {
                      lines.remove(i);
                      // A1: nút xóa biến mất cùng dòng; đưa focus sang mã SKU của dòng kế (hoặc dòng trước).
                      const next = Math.min(i, lines.fields.length - 2);
                      requestAnimationFrame(() => form.setFocus(`lines.${next}.sku`));
                    }}
                  />
                </div>
              </li>
            ))}
          </ol>
          <div className="ml-auto w-full max-w-xs text-sm">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
              <dt className="text-text-secondary">{t('totals.subtotal')}</dt>
              <dd className="text-right tabular-nums">{money(totals?.subtotal ?? null)}</dd>
              <dt className="text-text-secondary">{t('totals.tax')}</dt>
              <dd className="text-right tabular-nums">{money(totals?.taxTotal ?? null)}</dd>
              <dt className="text-text font-semibold">{t('totals.total')}</dt>
              <dd className="text-right font-semibold tabular-nums">
                {money(totals?.total ?? null)}
              </dd>
            </dl>
            <p role="status" className="sr-only">
              {announced && t('totals.announce', { total: announced })}
            </p>
            <p className="text-text-secondary mt-1 text-xs">{t('totals.previewNote')}</p>
          </div>
          <div>
            <Button
              variant="secondary"
              disabled={lines.fields.length >= MAX_LINES}
              onClick={() => {
                lines.append(emptyLine, { focusName: `lines.${lines.fields.length}.sku` });
              }}
            >
              <Plus aria-hidden className="size-4" />
              {t('lines.add')}
            </Button>
          </div>
        </fieldset>
      </fieldset>

      <div className="bg-surface border-border sticky bottom-0 -mx-5 -mb-5 flex flex-wrap items-center gap-2 rounded-b-lg border-t px-5 py-3">
        <Button
          type="submit"
          variant="primary"
          loading={f.phase === 'submitting'}
          loadingLabel={t('form.saving')}
          disabled={f.submitDisabled || (mode === 'edit' && !f.isDirty && f.phase !== 'conflict')}
        >
          {t('form.save')}
        </Button>
        <Link
          to={cancelTo}
          className={buttonClasses('secondary', 'md', false)}
          onClick={(e) => {
            e.preventDefault();
            confirmLeave(() => void navigate(cancelTo));
          }}
        >
          {t('form.cancel')}
        </Link>
      </div>
    </form>
  );
}
