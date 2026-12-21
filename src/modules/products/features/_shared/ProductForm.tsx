// Form Products dùng chung cho tạo / sửa / nhân bản (FM-03). Cùng form core với Users; sửa gửi If-Match, lệch version → 412 (U1).
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Controller } from 'react-hook-form';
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
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { Input } from '@/foundation/ui/input/Input';
import { Select } from '@/foundation/ui/input/Select';
import { Textarea } from '@/foundation/ui/input/Textarea';
import { productsService } from '../../api/products.service';
import { PRODUCT_CATEGORIES, type Product } from '../../api/types';
import {
  FIELDS,
  isPatchApplied,
  makeProductSchema,
  toForm,
  toRequest,
  toRequestPatch,
  type ProductFormValues,
} from './productFormModel';
import { cardCls } from '@/foundation/ui/display/cardStyles';

interface Props {
  mode: 'create' | 'edit' | 'duplicate';
  initial: ProductFormValues;
  /** Bản ghi đang sửa (mode edit). */
  product?: Product;
  /** Bản ghi gốc khi nhân bản. */
  source?: Product;
}

export function ProductForm({ mode, initial, product, source }: Props) {
  const { t, i18n } = useTranslation('products');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const schema = useMemo(() => makeProductSchema(t), [t]);
  const [baseline, setBaseline] = useState(initial);
  const version = useRef(product?.version ?? '');
  const savedOk = useRef(false);
  const ja = i18n.language === 'ja';
  const req = {
    required: true,
    requiredMark: ja ? ('badge' as const) : ('asterisk' as const),
    requiredBadgeText: '必須',
  };

  const f = useEntityForm({
    schema,
    defaultValues: initial,
    editing: mode === 'edit',
    submit: (v) =>
      mode === 'edit' && product
        ? productsService.update(product.id, toRequestPatch(baseline, v), version.current)
        : productsService.create(toRequest(v)),
    toFormValues: (saved: Product) => toForm(saved),
    // Chỉ đọc: hỏi lại xem SKU đã được ghi chưa, không gửi lại mutation (UX-05, PC-25).
    verify: async (v) => {
      if (mode === 'edit' && product) {
        const cur = await productsService.get(product.id);
        return isPatchApplied(baseline, v, cur) ? cur : null;
      }
      const page = await productsService.list({ search: v.sku });
      return page.rows.find((p) => p.sku === v.sku) ?? null;
    },
    onSaved: (saved) => {
      setBaseline(toForm(saved));
      version.current = saved.version;
      savedOk.current = true;
      void qc.invalidateQueries({ queryKey: ['products'] });
      void navigate(`/products/${encodeURIComponent(saved.id)}`, {
        replace: true,
        state: { notice: mode === 'edit' ? 'updated' : 'created' },
      });
    },
  });
  const { form } = f;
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
  // Conflict (412): lấy bản mới nhất để người dùng chọn rõ ràng, không mặc định last-write-wins.
  const [latest, setLatest] = useLatestOnConflict(
    f.phase,
    product ? () => productsService.get(product.id) : null,
    product?.id,
  );
  const values = form.watch();
  const err = (n: keyof ProductFormValues) => form.formState.errors[n]?.message;
  const labels = Object.fromEntries(FIELDS.map((k) => [k, t(`columns.${k}`)]));
  const cancelTo = product ? `/products/${encodeURIComponent(product.id)}` : '/products';

  return (
    <form
      ref={formRef}
      onSubmit={f.onSubmit}
      noValidate
      className={`${cardCls} flex flex-col gap-4 p-5`}
      aria-label={t(`form.title.${mode}`)}
    >
      <p className="text-text-secondary text-sm">{t('form.requiredNote')}</p>
      {mode === 'duplicate' && source && (
        <Alert tone="info">{t('form.duplicateNote', { sku: source.sku })}</Alert>
      )}
      <ErrorSummary
        items={f.summary}
        labels={labels}
        onSelect={(n) => form.setFocus(n as keyof ProductFormValues)}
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

      {f.phase === 'conflict' && latest && product && (
        <ConflictResolver
          rows={FIELDS.filter(
            (k) => baseline[k] !== values[k] || baseline[k] !== toForm(latest)[k],
          ).map((k) => ({
            key: k,
            label: labels[k]!,
            original: baseline[k],
            mine: values[k],
            latest: toForm(latest)[k],
          }))}
          onUseLatest={() => {
            setBaseline(toForm(latest));
            version.current = latest.version;
            f.resetTo(toForm(latest));
            setLatest(null);
          }}
          onOverwrite={() => {
            // Chủ động ghi đè: dùng version mới nhất, giữ baseline gốc nên chỉ gửi field TÔI đã đổi.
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
            label={t('columns.sku')}
            inputMode="numeric"
            autoComplete="off"
            error={err('sku')}
            {...req}
            {...form.register('sku')}
          />
          <Input
            label={t('columns.name')}
            autoComplete="off"
            error={err('name')}
            {...req}
            {...form.register('name')}
          />
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <Select
                ref={field.ref}
                label={t('columns.category')}
                error={err('category')}
                value={field.value}
                onValueChange={field.onChange}
                options={PRODUCT_CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`) }))}
                {...req}
              />
            )}
          />
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <Select
                ref={field.ref}
                label={t('columns.status')}
                error={err('status')}
                value={field.value}
                onValueChange={field.onChange}
                options={(['active', 'discontinued'] as const).map((s) => ({
                  value: s,
                  label: t(`status.${s}`),
                }))}
                {...req}
              />
            )}
          />
          <Input
            label={t('columns.price')}
            inputMode="decimal"
            autoComplete="off"
            helper={t('form.priceHelp')}
            error={err('price')}
            {...req}
            {...form.register('price')}
          />
          <Input
            label={t('columns.stock')}
            inputMode="numeric"
            autoComplete="off"
            helper={t('form.stockHelp')}
            error={err('stock')}
            {...form.register('stock')}
          />
          <Input
            label={t('columns.unit')}
            autoComplete="off"
            error={err('unit')}
            {...req}
            {...form.register('unit')}
          />
        </div>
        <Textarea
          label={t('columns.description')}
          rows={3}
          error={err('description')}
          {...form.register('description')}
        />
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
