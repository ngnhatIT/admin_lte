import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { FieldList, LoadState } from '@/foundation/templates';
import { EmptyState } from '@/foundation/ui/display/EmptyState';
import { rolesService } from '../../api/roles.service';

const ORDER = ['read', 'create', 'update', 'delete', 'lock', 'assign-role', 'export'];
const rank = (a: string) => (ORDER.includes(a) ? ORDER.indexOf(a) : 99);

/** Quyền của một vai trò, gom theo đối tượng (tab Quyền ở chi tiết Người dùng). Cần `roles.read`. */
export function RolePermissionList({ roleId }: { roleId: string }) {
  const { t } = useTranslation('roles');
  const q = useQuery({
    queryKey: ['roles', 'detail', roleId],
    queryFn: ({ signal }) => rolesService.get(roleId, signal),
  });
  const byResource = new Map<string, string[]>();
  for (const p of q.data?.role.permissions ?? []) {
    const [res = p, act = ''] = p.split('.');
    byResource.set(res, [...(byResource.get(res) ?? []), act]);
  }
  return (
    <LoadState ns="roles" loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
      {byResource.size === 0 ? (
        <EmptyState variant="empty" title={t('permissionsEmpty')} />
      ) : (
        <FieldList
          rows={[...byResource].map(([res, acts]) => ({
            label: t(`resource.${res}`, { defaultValue: res }),
            value: [...acts]
              .sort((a, b) => rank(a) - rank(b))
              .map((a) => t(`action.${a}`, { defaultValue: a }))
              .join(', '),
          }))}
        />
      )}
    </LoadState>
  );
}
