import { afterEach, expect, test, vi } from 'vitest';
import { api } from './client';

afterEach(() => vi.unstubAllGlobals());
const stub = (res: Response) => vi.stubGlobal('fetch', vi.fn(async () => res));

test('S5: 2xx thân rỗng (201 không body) là thành công, không phải unknown outcome', async () => {
  stub(new Response('', { status: 201 }));
  await expect(api.post('/x', {})).resolves.toBeUndefined();
});

test('U10: không hiện nguyên message của server (UX-12)', async () => {
  stub(
    new Response(JSON.stringify({ code: 'E1', message: 'SQLSTATE 23505 duplicate key' }), {
      status: 500,
    }),
  );
  await expect(api.post('/x', {})).rejects.toMatchObject({
    code: 'E1',
    safeMessage: expect.not.stringContaining('SQLSTATE'),
  });
});

test('U9: mutation gửi header CSRF do adapter cookie đăng ký; GET thì không', async () => {
  const { authHooks } = await import('./client');
  authHooks.csrfHeaders = () => ({ 'X-CSRF-Token': 't' });
  const f = vi.fn(async () => new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', f);
  await api.post('/x', {});
  await api.get('/x');
  const sent = (i: number) => (f.mock.calls[i] as unknown as [string, RequestInit])[1].headers;
  expect(sent(0)).toMatchObject({ 'X-CSRF-Token': 't' });
  expect(sent(1)).not.toHaveProperty('X-CSRF-Token');
  authHooks.csrfHeaders = undefined;
});
