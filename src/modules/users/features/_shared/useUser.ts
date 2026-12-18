import { useQuery } from '@tanstack/react-query';
import { usersService } from '../../api/users.service';

/** Luôn lấy mới khi vào màn (không dùng cache cũ làm baseline cho form). */
export const useUser = (id: string) =>
  useQuery({
    queryKey: ['users', id],
    queryFn: ({ signal }) => usersService.get(id, signal),
    gcTime: 0,
    staleTime: 0,
  });
