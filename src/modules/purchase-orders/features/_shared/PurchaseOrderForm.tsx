// Form master-detail: đầu đơn + dòng hàng (SKU, số lượng). Chưa có thành tiền vì thuế/làm tròn chưa chốt (D-09).
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useFieldArray } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import {
  ErrorSummary,
  FormOutcome,
  useEntityForm,
  useSubmitHotkeys,
} from '@/foundation/enterprise/form';
import { useDirtyGuard } from '@/foundation/shell';
import { Button } from '@/foundation/ui/action/Button';
import { IconButton } from '@/foundation/ui/action/IconButton';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { cardCls } from '@/foundation/ui/display/cardStyles';
import { Input } from '@/foundation/ui/input/Input';
import { Textarea } from '@/foundation/ui/input/Textarea';
import { purchaseOrdersService } from '../../api/purchaseOrders.service';
import { MAX_LINES, type PurchaseOrder } from '../../api/types';
import { emptyLine, makePoSchema, toForm, toRequest, type PoFormValues } from './poFormModel';

interface Props {
  mode: 'create' | 'edit';
  initial: PoFormValues;
  order?: PurchaseOrder;
}

export function PurchaseOrderForm({ mode, initial, order }: Props) {
  const { t, i18n } = useTranslation('purchaseOrders');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const schema = useMemo(() => makePoSchema(t), [t]);
  const [baseline, setBaseline] = useState(initial);
  const savedOk = useRef(false);
  const req = {
    required: true,
    requiredMark: i18n.language === 'ja' ? ('badge' as const) : ('asterisk' as const),
    requiredBadgeText: '必須',
  };

  const f = useEntityForm({
    schema,
    defaultValues: initial,
    submit: (v) =>
      mode === 'edit' && order
        ? purchaseOrdersService.update(order.id, toRequest(v))
        : purchaseOrdersService.create(toRequest(v)),
    toFormValues: (saved: PurchaseOrder) => toForm(saved),
    // Chỉ sửa mới kiểm lại được (so bản trên server với bản đã gửi). Tạo mới không có khóa tự nhiên
    // nên không kiểm được; form vẫn khóa gửi lại (UX-05, PC-25).
    verify:
      mode === 'edit' && order
        ? async (v) => {
            const cur = await purchaseOrdersService.get(order.id);
            return JSON.stringify(toRequest(toForm(cur))) === JSON.stringify(toRequest(v))
              ? cur
              : null;
          }
        : undefined,
    onSaved: (saved) => {
      setBaseline(toForm(saved));
      savedOk.current = true;
      void qc.invalidateQueries({ queryKey: ['purchaseOrders'] });
      void navigate(`/purchase-orders/${encodeURIComponent(saved.id)}`, {
        replace: true,
        state: { notice: mode === 'edit' ? 'updated' : 'created' },
      });
    },
  });
  const { form } = f;
  const lines = useFieldArray({ control: form.control, name: 'lines' });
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
  });
  const linesError = errors.lines?.message ?? errors.lines?.root?.message;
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
      <ErrorSummary
        items={f.summary}
        labels={labels}
        onSelect={(n) => form.setFocus(n as 'supplier')}
      />
      <FormOutcome
        phase={f.phase}
        failure={f.failure}
        onCheck={() => void f.check()}
        checking={f.checking}
        canCheck={mode === 'edit'}
      />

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
              className="border-border grid items-start gap-3 rounded-md border p-3 sm:grid-cols-[2rem_1fr_10rem_auto]"
            >
              <span aria-hidden className="text-text-secondary pt-8 text-sm tabular-nums">
                {i + 1}
              </span>
              <Input
                label={t('lines.skuOf', { n: i + 1 })}
                inputMode="numeric"
                autoComplete="off"
                error={errors.lines?.[i]?.sku?.message}
                {...req}
                {...form.register(`lines.${i}.sku`)}
              />
              <Input
                label={t('lines.quantityOf', { n: i + 1 })}
                inputMode="numeric"
                autoComplete="off"
                error={errors.lines?.[i]?.quantity?.message}
                {...req}
                {...form.register(`lines.${i}.quantity`)}
              />
              <IconButton
                className="sm:mt-6"
                label={t('lines.remove', { n: i + 1 })}
                icon={<Trash2 aria-hidden className="size-4" />}
                disabled={lines.fields.length === 1}
                onClick={() => lines.remove(i)}
              />
            </li>
          ))}
        </ol>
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

      <div className="bg-surface border-border sticky bottom-0 -mx-5 -mb-5 flex flex-wrap items-center gap-2 rounded-b-lg border-t px-5 py-3">
        <Button
          type="submit"
          variant="primary"
          loading={f.phase === 'submitting'}
          loadingLabel={t('form.saving')}
          disabled={f.submitDisabled || (mode === 'edit' && !f.isDirty)}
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
