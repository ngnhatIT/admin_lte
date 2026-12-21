// Form tạo/sửa vai trò tự tạo. Cùng form core với Users/Products; vai trò hệ thống chỉ xem (readOnly).
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { useAuthorization } from '@/foundation/platform/auth';
import { useDirtyGuard } from '@/foundation/shell';
import { Button } from '@/foundation/ui/action/Button';
import { Alert } from '@/foundation/ui/feedback/Alert';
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
  const { t, i18n } = useTranslation('roles');
  const { t: tf } = useTranslation('form');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { can } = useAuthorization();
  const schema = useMemo(() => makeRoleSchema(t), [t]);
  const [baseline, setBaseline] = useState(initial);
  const version = useRef(role?.version ?? '');
  /** Bản đang làm nền (state để so với bản mới refetch về, U6). */
  const [seen, setSeen] = useState(role?.version ?? '');
  const savedOk = useRef(false);
  // UX-10: dấu * cho vi/en, badge 必須 cho ja (cùng khối với ProductForm).
  const req = readOnly
    ? {}
    : {
        required: true,
        requiredMark: i18n.language === 'ja' ? ('badge' as const) : ('asterisk' as const),
        requiredBadgeText: '必須',
      };

  const f = useEntityForm({
    schema,
    defaultValues: initial,
    editing: mode === 'edit',
    submit: (v) =>
      mode === 'edit' && role
        ? rolesService.update(role.id, toRequest(v), version.current)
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
      version.current = saved.version;
      setSeen(saved.version);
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
  // Conflict (412): lấy bản mới nhất để người dùng chọn rõ ràng, không mặc định last-write-wins.
  const [latest, setLatest] = useLatestOnConflict(
    f.phase,
    role ? async () => (await rolesService.get(role.id)).role : null,
    role?.id,
  );
  const values = form.watch();
  // U6: bản mới hơn về từ refetch. Form sạch thì nạp luôn; đang sửa dở thì giữ draft và báo (không remount).
  const newer = !!role && Number(role.version) > Number(seen);
  const { resetTo } = f;
  const idle = !f.isDirty && f.phase !== 'submitting' && f.phase !== 'unknown';
  useEffect(() => {
    if (!role || !newer || !idle) return;
    // Nạp bản mới từ server vào form (React Hook Form là hệ ngoài React), baseline phải đổi cùng lúc.
    /* eslint-disable react-hooks/set-state-in-effect */
    setBaseline(toForm(role));
    version.current = role.version;
    setSeen(role.version);
    /* eslint-enable react-hooks/set-state-in-effect */
    resetTo(toForm(role));
  }, [role, newer, idle, resetTo]);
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
      {newer && !idle && f.phase !== 'conflict' && <Alert tone="info">{tf('newerVersion')}</Alert>}
      <ErrorSummary
        items={f.summary}
        labels={labels}
        onSelect={(n) => form.setFocus(n as keyof RoleFormValues)}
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

      {f.phase === 'conflict' && latest && role && (
        <ConflictResolver
          rows={FIELDS.filter(
            (k) =>
              String(baseline[k]) !== String(values[k]) ||
              String(baseline[k]) !== String(toForm(latest)[k]),
          ).map((k) => ({
            key: k,
            label: labels[k]!,
            original: String(baseline[k]),
            mine: String(values[k]),
            latest: String(toForm(latest)[k]),
          }))}
          onUseLatest={() => {
            setBaseline(toForm(latest));
            version.current = latest.version;
            setSeen(latest.version);
            f.resetTo(toForm(latest));
            setLatest(null);
          }}
          onOverwrite={() => {
            version.current = latest.version;
            setSeen(latest.version);
            setLatest(null);
            void f.onSubmit();
          }}
        />
      )}

      <fieldset
        disabled={f.phase === 'unknown'}
        className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0"
      >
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
                ref={field.ref}
                labelledBy="perm-h"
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
      </fieldset>

      {!readOnly && (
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
              // P2: form sửa nằm ngay trang chi tiết (cancelTo là chính URL này) nên Hủy = bỏ draft.
              confirmLeave(() => (mode === 'edit' ? f.resetTo(baseline) : void navigate(cancelTo)));
            }}
          >
            {t('form.cancel')}
          </Link>
        </div>
      )}
    </form>
  );
}
