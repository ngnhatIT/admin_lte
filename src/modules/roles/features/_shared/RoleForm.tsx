// Form tạo/sửa vai trò tự tạo. Cùng form core với Users/Products; vai trò hệ thống chỉ xem (readOnly).
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Controller } from 'react-hook-form';
import {
  ErrorSummary,
  FormOutcome,
  useEntityForm,
  useSubmitHotkeys,
} from '@/foundation/enterprise/form';
import { useAuthorization } from '@/foundation/platform/auth';
import { useDirtyGuard } from '@/foundation/shell';
import { Button } from '@/foundation/ui/action/Button';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { Input } from '@/foundation/ui/input/Input';
import { rolesService } from '../../api/roles.service';
import type { Role } from '../../api/types';
import { PermissionPicker } from './PermissionPicker';
import {
  FIELDS,
  isRoleApplied,
  makeRoleSchema,
  toForm,
  toRequest,
  type RoleFormValues,
} from './roleFormModel';
import { cardCls } from '@/foundation/ui/display/cardStyles';

interface Props {
  mode: 'create' | 'edit';
  initial: RoleFormValues;
  catalog: string[];
  role?: Role;
  /** Vai trò hệ thống hoặc không có quyền sửa: chỉ xem. */
  readOnly?: boolean;
}

export function RoleForm({ mode, initial, catalog, role, readOnly = false }: Props) {
  const { t } = useTranslation('roles');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { can } = useAuthorization();
  const schema = useMemo(() => makeRoleSchema(t), [t]);
  const [baseline, setBaseline] = useState(initial);
  const savedOk = useRef(false);
  const req = readOnly ? {} : { required: true, requiredMark: 'asterisk' as const };

  const f = useEntityForm({
    schema,
    defaultValues: initial,
    submit: (v) =>
      mode === 'edit' && role
        ? rolesService.update(role.id, toRequest(v))
        : rolesService.create(toRequest(v)),
    toFormValues: (saved: Role) => toForm(saved),
    // Chỉ đọc: hỏi lại xem vai trò đã được ghi chưa, không gửi lại mutation (UX-05, PC-25).
    verify: async (v) => {
      // Sửa: tìm theo id (tên có thể đang đổi); tạo: tìm theo tên. Rồi so name + mô tả + quyền.
      let id = role?.id;
      if (!id) {
        const m = await rolesService.matrix();
        id = m.roles.find((r) => !r.system && r.name === v.name.trim())?.id;
      }
      if (!id) return null;
      const cur = (await rolesService.get(id)).role;
      return isRoleApplied(cur, v) ? cur : null;
    },
    onSaved: (saved) => {
      setBaseline(toForm(saved));
      savedOk.current = true;
      void qc.invalidateQueries({ queryKey: ['roles'] });
      void navigate(`/roles/${encodeURIComponent(saved.id)}`, {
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
  const err = (n: keyof RoleFormValues) => form.formState.errors[n]?.message;
  const labels = Object.fromEntries(FIELDS.map((k) => [k, t(`form.${k}`)]));
  const cancelTo = role ? `/roles/${encodeURIComponent(role.id)}` : '/roles';

  return (
    <form
      ref={formRef}
      onSubmit={f.onSubmit}
      noValidate
      className={`${cardCls} flex flex-col gap-4 p-5`}
      aria-label={t(`form.title.${mode}`)}
    >
      {!readOnly && <p className="text-text-secondary text-sm">{t('form.requiredNote')}</p>}
      <ErrorSummary
        items={f.summary}
        labels={labels}
        onSelect={(n) => form.setFocus(n as keyof RoleFormValues)}
      />
      <FormOutcome
        phase={f.phase}
        failure={f.failure}
        onCheck={() => void f.check()}
        checking={f.checking}
        canCheck
        notSaved={f.notSaved}
        checkFailed={f.checkFailed}
      />

      <div className="grid max-w-3xl gap-4">
        <Input
          label={t('form.name')}
          autoComplete="off"
          readOnly={readOnly}
          error={err('name')}
          {...req}
          {...form.register('name')}
        />
        <Input
          label={t('form.description')}
          autoComplete="off"
          readOnly={readOnly}
          error={err('description')}
          {...form.register('description')}
        />
      </div>

      <section aria-labelledby="perm-h" className="flex flex-col gap-2">
        <h2 id="perm-h" className="text-text text-base font-semibold">
          {t('form.permissions')}
        </h2>
        <p className="text-text-secondary text-sm">{t('form.permissionsHelp')}</p>
        <Controller
          control={form.control}
          name="permissions"
          render={({ field }) => (
            <PermissionPicker
              catalog={catalog}
              value={field.value}
              onChange={field.onChange}
              disabled={readOnly}
              own={catalog.filter(can)}
              error={err('permissions')}
            />
          )}
        />
      </section>

      {!readOnly && (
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
      )}
    </form>
  );
}
