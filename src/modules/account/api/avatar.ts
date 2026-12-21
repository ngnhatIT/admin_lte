import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, isApiError } from '@/foundation/platform/api';

// Giả định hợp đồng (design §5.5): ảnh gửi dạng data URL; server kiểm chữ ký PNG/JPEG và ≤ 1 MB.
export const MAX_AVATAR_BYTES = 1024 * 1024;
export const AVATAR_TYPES = ['image/png', 'image/jpeg'] as const;
const KEY = ['account', 'avatar'] as const;

export const avatarService = {
  get: (signal?: AbortSignal) => api.get<{ url: string | null }>('/account/avatar', { signal }),
  put: (dataUrl: string) => api.post<{ url: string }>('/account/avatar', { dataUrl }),
  remove: () => api.delete('/account/avatar'),
};

/** Ảnh đại diện của người đăng nhập; header và Hồ sơ dùng chung một query. */
export function useMyAvatar(): string | undefined {
  const q = useQuery({
    queryKey: KEY,
    queryFn: ({ signal }) => avatarService.get(signal),
    staleTime: Infinity,
  });
  return q.data?.url ?? undefined;
}

/** Không tự retry (PC-25); thành công thì làm mới header và Hồ sơ. */
export function useAvatarMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dataUrl: string | null): Promise<void> => {
      await (dataUrl ? avatarService.put(dataUrl) : avatarService.remove());
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
    // Chưa rõ kết quả: đọc lại ảnh hiện tại (chỉ đọc) để người dùng thấy ảnh nào đang có, không tự gửi lại.
    onError: (e) => {
      if (isApiError(e) && e.outcome === 'unknown') void qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

/** Kiểm phía client trước khi gửi: loại, dung lượng, chữ ký file. Server vẫn kiểm lại. */
export async function readAvatarFile(file: File): Promise<string | 'type' | 'size'> {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) return 'type';
  if (file.size > MAX_AVATAR_BYTES) return 'size';
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const png = [0x89, 0x50, 0x4e, 0x47].every((b, i) => head[i] === b);
  const jpeg = [0xff, 0xd8, 0xff].every((b, i) => head[i] === b);
  if (!png && !jpeg) return 'type';
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error ?? new Error('read failed'));
    r.readAsDataURL(file);
  });
}
