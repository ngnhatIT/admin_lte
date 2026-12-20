import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { rolesLookupService } from '../../api/users.service';

/** Danh sách vai trò để gán/lọc; nhãn vai trò hệ thống theo bản dịch, vai trò tự tạo theo tên do người dùng đặt. */
export function useRoles() {
  const { t } = useTranslation('users');
  const q = useQuery({
    queryKey: ['roles', 'options'],
    queryFn: ({ signal }) => rolesLookupService.list(signal),
    staleTime: 60_000,
  });
  const items = q.data?.items ?? [];
  const label = (id: string) =>
    t(`role.${id}`, { defaultValue: items.find((r) => r.id === id)?.name ?? id });
  const options = items.map((r) => ({ value: r.id, label: label(r.id) }));
  // Ô Vai trò trong form: vai trò ngoài quyền của người gán bị khóa (P0-1).
  const assignable = items.map((r) => ({
    value: r.id,
    label: label(r.id),
    disabled: !r.grantable,
  }));
  return { options, assignable, label };
}
