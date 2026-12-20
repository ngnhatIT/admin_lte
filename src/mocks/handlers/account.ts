// Ảnh đại diện (Hồ sơ v2): chỉ giữ trong bộ nhớ của mock DB, mất khi tải lại trang (design §5.5).
import { http } from 'msw';
import { currentAccount, fail, guard, respond } from './common';

export const MAX_AVATAR_BYTES = 1024 * 1024;
const avatars = new Map<string, string>();
export const resetAvatars = () => avatars.clear();

const PREFIX = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+=*)$/;
const MAGIC: Record<string, number[]> = { png: [0x89, 0x50, 0x4e, 0x47], jpeg: [0xff, 0xd8, 0xff] };

/** Kiểm ở server: đúng PNG/JPEG theo chữ ký file (không tin MIME khai báo) và ≤ 1 MB. */
export function checkAvatar(dataUrl: unknown): 'ok' | 'type' | 'size' {
  const m = typeof dataUrl === 'string' ? PREFIX.exec(dataUrl) : null;
  if (!m) return 'type';
  const kind = m[1]!;
  const b64 = m[2]!;
  const bytes =
    Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);
  if (bytes > MAX_AVATAR_BYTES) return 'size';
  const head = atob(b64.slice(0, 8));
  return MAGIC[kind]!.every((b, i) => head.charCodeAt(i) === b) ? 'ok' : 'type';
}

export const accountHandlers = [
  http.get('*/api/account/avatar', async ({ request }) => {
    const sim = await guard(request);
    if (sim) return sim;
    return respond(request, { url: avatars.get(currentAccount()!.id) ?? null });
  }),
  http.post('*/api/account/avatar', async ({ request }) => {
    const sim = await guard(request);
    if (sim) return sim;
    const { dataUrl } = (await request.json()) as { dataUrl?: unknown };
    const check = checkAvatar(dataUrl);
    if (check !== 'ok')
      return fail(request, 400, 'INVALID_AVATAR', {
        avatar: check === 'size' ? 'AVATAR_TOO_LARGE' : 'AVATAR_TYPE',
      });
    avatars.set(currentAccount()!.id, dataUrl as string);
    return respond(request, { url: dataUrl });
  }),
  http.delete('*/api/account/avatar', async ({ request }) => {
    const sim = await guard(request);
    if (sim) return sim;
    avatars.delete(currentAccount()!.id);
    return respond(request, null, { status: 204 });
  }),
];
