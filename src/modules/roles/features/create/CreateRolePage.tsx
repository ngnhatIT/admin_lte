import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { LoadState } from '@/foundation/templates';
import { rolesService } from '../../api/roles.service';
import { RoleForm } from '../_shared/RoleForm';
import { emptyRoleForm } from '../_shared/roleFormModel';

export default function CreateRolePage() {
  const { t } = useTranslation('roles');
  const q = useQuery({ queryKey: ['roles'], queryFn: ({ signal }) => rolesService.matrix(signal) });
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.create')}</h1>
      <LoadState ns="roles" loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
        {q.data && <RoleForm mode="create" initial={emptyRoleForm} catalog={q.data.permissions} />}
      </LoadState>
    </div>
  );
}
