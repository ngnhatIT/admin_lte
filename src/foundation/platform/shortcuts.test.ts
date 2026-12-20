import { expect, test } from 'vitest';
import { MAX_SHORTCUTS, parseShortcuts, pushFront, type ShortcutRef } from './shortcuts';

const u = (id: string): ShortcutRef => ({ type: 'users', id });

test('parseShortcuts: hỏng, sai version, null → rỗng', () => {
  for (const raw of [null, '{', '[]', JSON.stringify({ v: 2, favorites: [u('u1')] })])
    expect(parseShortcuts(raw)).toEqual({ favorites: [], recent: [] });
});

test('parseShortcuts: chỉ giữ {type, id} hợp lệ, bỏ trường thừa (không lưu tên) và loại lạ', () => {
  const raw = JSON.stringify({
    v: 1,
    favorites: [
      { type: 'users', id: 'u1', name: 'Nguyễn Văn A' },
      { type: 'orders', id: 'o1' },
    ],
    recent: [{ type: 'products', id: '' }, { type: 'roles', id: 'a,b' }, 'x'],
  });
  expect(parseShortcuts(raw)).toEqual({ favorites: [u('u1')], recent: [] });
});

test('pushFront: đưa lên đầu, bỏ trùng, tối đa 10', () => {
  let list: ShortcutRef[] = [];
  for (let i = 0; i < 12; i++) list = pushFront(list, u(`u${i}`));
  expect(list).toHaveLength(MAX_SHORTCUTS);
  expect(list[0]).toEqual(u('u11'));
  list = pushFront(list, u('u5'));
  expect(list[0]).toEqual(u('u5'));
  expect(list.filter((r) => r.id === 'u5')).toHaveLength(1);
});
