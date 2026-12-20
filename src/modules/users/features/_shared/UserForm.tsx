// Form Users dùng chung cho tạo / sửa / nhân bản (FM-03). Bám form core Bước 10.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Controller } from 'react-hook-form';
import {
  ErrorSummary,
  FormOutcome,
  useEntityForm,
  useSubmitHotkeys,
} from '@/foundation/enterprise/form';
import { Button } from '@/foundation/ui/action/Button';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { useAuthorization } from '@/foundation/platform/auth';
import { useDirtyGuard } from '@/foundation/shell';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { Input } from '@/foundation/ui/input/Input';
import { Select } from '@/foundation/ui/input/Select';
import type { User } from '../../api/types';
import { useRoles } from './useRoles';
import { departmentsService, usersService } from '../../api/users.service';
import {
  FIELDS,
  isPatchApplied,
  makeUserSchema,
  toForm,
  toRequest,
  toRequestPatch,
  type UserFormValues,
} from './userFormModel';
import { cardCls } from '@/foundation/ui/display/cardStyles';

export type UserFormMode = 'create' | 'edit' | 'duplicate';
const NONE = '__none';

interface Props {
  mode: UserFormMode;
  initial: UserFormValues;
  /** Bản ghi đang sửa (mode edit). */
  user?: User;
  /** Bản ghi gốc khi nhân bản. */
  source?: User;
  /** Dùng trong drawer: thay cho điều hướng mặc định sau khi lưu. */
  onSaved?: (saved: User) => void;
  /** Dùng trong drawer: nút Hủy gọi hàm này thay vì điều hướng. */
  onCancel?: () => void;
}

export function UserForm({ mode, initial, user, source, onSaved, onCancel }: Props) {
  const { t, i18n } = useTranslation('users');
  const roles = useRoles();
  const { can } = useAuthorization();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const schema = useMemo(() => makeUserSchema(t), [t]);
  const [baseline, setBaseline] = useState(initial);
  const version = useRef(user?.version ?? '');
  const savedOk = useRef(false);
  const ja = i18n.language === 'ja';
  const req = {
    required: true,
    requiredMark: ja ? ('badge' as const) : ('asterisk' as const),
    requiredBadgeText: '必須',
  };

  const depts = useQuery({
    queryKey: ['departments'],
    queryFn: ({ signal }) => departmentsService.list(signal),
  });

  const f = useEntityForm({
    schema,
    defaultValues: initial,
    submit: (v) =>
      mode === 'edit' && user
        ? usersService.update(user.id, toRequestPatch(baseline, v), version.current)
        : usersService.create(toRequest(v)),
    toFormValues: (saved: User) => toForm(saved),
    verify: async (v) => {
      if (mode === 'edit' && user) {
        const cur = await usersService.get(user.id);
        return isPatchApplied(baseline, v, cur) ? cur : null;
      }
      const page = await usersService.list({ search: v.code });
      return page.rows.find((u) => u.code === v.code) ?? null;
    },
    onSaved: (saved) => {
      setBaseline(toForm(saved));
      version.current = saved.version;
      savedOk.current = true;
      // Các tab khác (đang giữ mounted) có thể đang hiển thị bản ghi này: buộc tải lại.
      void qc.invalidateQueries({ queryKey: ['users'] });
      if (onSaved) return onSaved(saved);
      void navigate(`/users/${encodeURIComponent(saved.id)}`, {
        replace: true,
        state: { notice: mode === 'edit' ? 'updated' : 'created' },
      });
    },
  });
  const { form } = f;
  const formRef = useRef<HTMLFormElement>(null);
  useSubmitHotkeys(formRef);
  // FM-19, WS-09: đăng ký dirty/pending cho tab (hoặc drawer) chứa form này.
  const { confirmLeave } = useDirtyGuard({
    dirty: f.isDirty,
    pending: f.phase === 'submitting' || f.phase === 'unknown',
    discard: () => f.resetTo(baseline),
    // "Lưu và đóng": chỉ coi là xong khi server xác nhận thành công.
    save: async () => {
      savedOk.current = false;
      if (!(await form.trigger())) return false;
      await f.onSubmit();
      return savedOk.current;
    },
  });
  const err = (n: keyof UserFormValues) => form.formState.errors[n]?.message;
  const labels = Object.fromEntries(FIELDS.map((k) => [k, t(`columns.${k}`)]));

  // Conflict (412): lấy bản mới nhất để người dùng chọn rõ ràng, không mặc định last-write-wins.
  const [latest, setLatest] = useState<User | null>(null);
  const id = user?.id;
  useEffect(() => {
    if (f.phase !== 'conflict' || !id) return;
    let dead = false;
    usersService.get(id).then(
      (u) => !dead && setLatest(u),
      () => undefined,
    );
    return () => {
      dead = true;
    };
  }, [f.phase, id]);

  const stored = initial.department;
  const deptOptions = [
    { value: NONE, label: t('form.departmentNone') },
    ...(depts.data?.items ?? []).map((d) => ({ value: d, label: d })),
  ];
  // FM-13: giá trị đã lưu không còn trong options → vẫn hiển thị, kèm cảnh báo; không để trống, không tự thay.
  const missingDept =
    mode === 'edit' && stored && depts.data && !depts.data.items.includes(stored) ? stored : null;
  if (missingDept) deptOptions.push({ value: missingDept, label: missingDept });

  const cancelTo = user ? `/users/${encodeURIComponent(user.id)}` : '/users';
  const values = form.watch();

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
        <Alert tone="info">{t('form.duplicateNote', { code: source.code })}</Alert>
      )}
      <ErrorSummary
        items={f.summary}
        labels={labels}
        onSelect={(n) => form.setFocus(n as keyof UserFormValues)}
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

      {f.phase === 'conflict' && latest && user && (
        <Alert tone="warning" title={t('conflict.title')}>
          <table className="my-2 w-full text-left">
            <thead>
              <tr>
                <th scope="col">{t('conflict.field')}</th>
                <th scope="col">{t('conflict.original')}</th>
                <th scope="col">{t('conflict.mine')}</th>
                <th scope="col">{t('conflict.latest')}</th>
              </tr>
            </thead>
            <tbody>
              {FIELDS.filter(
                (k) => baseline[k] !== values[k] || baseline[k] !== toForm(latest)[k],
              ).map((k) => (
                <tr key={k}>
                  <th scope="row">{labels[k]}</th>
                  <td>{String(baseline[k] ?? '') || '—'}</td>
                  <td>{String(values[k] ?? '') || '—'}</td>
                  <td>{String(toForm(latest)[k] ?? '') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => {
                setBaseline(toForm(latest));
                version.current = latest.version;
                f.resetTo(toForm(latest));
                setLatest(null);
              }}
            >
              {t('conflict.useLatest')}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                // Người dùng chủ động ghi đè: dùng version mới nhất nhưng giữ baseline gốc,
                // nên chỉ gửi field TÔI đã đổi và không đè thay đổi của người kia ở field khác.
                version.current = latest.version;
                setLatest(null);
                void f.onSubmit();
              }}
            >
              {t('conflict.overwrite')}
            </Button>
          </div>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={t('columns.code')}
          inputMode="numeric"
          autoComplete="off"
          error={err('code')}
          {...req}
          {...form.register('code')}
        />
        <Input
          label={t('columns.name')}
          autoComplete="off"
          error={err('name')}
          {...req}
          {...form.register('name')}
        />
        <Input
          label={t('columns.email')}
          type="email"
          autoComplete="off"
          error={err('email')}
          {...req}
          {...form.register('email')}
        />
        <Controller
          control={form.control}
          name="role"
          render={({ field }) => (
            <Select
              label={t('columns.role')}
              value={field.value}
              onValueChange={field.onChange}
              options={roles.assignable}
              // P0-1: đổi vai trò cần users.assign-role; tạo mới chỉ chọn trong vai trò gán được.
              disabled={mode === 'edit' && !can('users.assign-role')}
              {...req}
            />
          )}
        />
        {/* P0-2: đổi trạng thái cần users.lock, không có thì ẩn ô (PC-10). */}
        {can('users.lock') && (
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <Select
                label={t('columns.status')}
                value={field.value}
                onValueChange={field.onChange}
                options={(['active', 'locked'] as const).map((s) => ({
                  value: s,
                  label: t(`status.${s}`),
                }))}
                {...req}
              />
            )}
          />
        )}
        <Controller
          control={form.control}
          name="department"
          render={({ field }) => (
            <Select
              label={t('columns.department')}
              value={field.value ?? NONE}
              onValueChange={(v) => field.onChange(v === NONE ? null : v)}
              options={deptOptions}
              disabled={depts.isPending && !stored}
              helper={missingDept ? t('form.departmentMissing', { value: missingDept }) : undefined}
            />
          )}
        />
        <Input
          label={t('columns.creditLimit')}
          inputMode="decimal"
          autoComplete="off"
          helper={t('form.creditLimitHelp')}
          error={err('creditLimit')}
          {...form.register('creditLimit')}
        />
        <Input
          label={t('columns.birthDate')}
          type="date"
          error={err('birthDate')}
          {...form.register('birthDate')}
        />
      </div>

      {/* FM-02: footer sticky */}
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
            confirmLeave(onCancel ?? (() => void navigate(cancelTo)));
          }}
        >
          {t('form.cancel')}
        </Link>
      </div>
    </form>
  );
}
