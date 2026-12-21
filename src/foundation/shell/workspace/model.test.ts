import { describe, expect, it } from 'vitest';
import { close, currentTab, initialState, persistable, reconcile, type Tab } from './model';

const bc = { namespace: 'users', key: 'title' };
const m = (kind: string, params = {}, extra = {}) => ({
  params,
  handle: { breadcrumb: bc, tab: { resource: 'users', kind, ...extra } },
});
const tab = (identity: string, url = '/x'): Tab => ({ identity, url, title: bc });
const home = [{ identity: 'overview:main', to: '/', breadcrumb: bc }];

describe('identity (spec §2.3)', () => {
  it('list / create / detail / edit', () => {
    expect(currentTab([m('list')], '')?.identity).toBe('users:list');
    expect(currentTab([m('create')], '')?.identity).toBe('users:create');
    expect(currentTab([m('detail', { id: 'u1' }, { idParam: 'id' })], '')?.identity).toBe(
      'users:detail:u1',
    );
    expect(currentTab([m('edit', { id: 'u1' }, { idParam: 'id' })], '')?.identity).toBe(
      'users:edit:u1',
    );
  });
  it('duplicate theo ?from, query filter không tạo identity mới (WS-02)', () => {
    const dup = m('create', {}, { duplicateFrom: 'from' });
    expect(currentTab([dup], '?from=u7')?.identity).toBe('users:duplicate:u7');
    expect(currentTab([m('list')], '?status=locked&page=3')?.identity).toBe('users:list');
  });
  it('route không phải tab → null', () => {
    expect(currentTab([{ params: {}, handle: { breadcrumb: bc } }], '')).toBeNull();
  });
});

describe('reconcile (WS-03, WS-04)', () => {
  it('deep link vào identity có sẵn: không tạo tab trùng, url mới thắng, giữ vị trí', () => {
    let s = initialState(home);
    s = reconcile(s, tab('users:list', '/users?a=1'), 12);
    s = reconcile(s, tab('products:list', '/products'), 12);
    s = reconcile(s, tab('users:list', '/users?a=2'), 12);
    expect(s.tabs.map((t) => t.identity)).toEqual(['overview:main', 'users:list', 'products:list']);
    expect(s.tabs[1]?.url).toBe('/users?a=2');
  });
  it('đầy 12 tab (không tính Overview) → overflow, không evict', () => {
    let s = initialState(home);
    for (let i = 0; i < 12; i++) s = reconcile(s, tab(`users:detail:${i}`), 12);
    expect(s.tabs).toHaveLength(13);
    const full = reconcile(s, tab('users:detail:99'), 12);
    expect(full.tabs).toHaveLength(13);
    expect(full.overflow?.identity).toBe('users:detail:99');
    // tab đã có vẫn activate được khi đầy
    expect(reconcile(s, tab('users:detail:3', '/y'), 12).overflow).toBeNull();
  });
});

describe('close (WS-05)', () => {
  const s = reconcile(reconcile(initialState(home), tab('a', '/a'), 12), tab('b', '/b'), 12);
  it('đóng tab active → tab bên trái', () => {
    expect(close(s, 'b', 'b').goto).toBe('/a');
    expect(close(s, 'a', 'a').goto).toBe('/');
  });
  it('đóng tab không active không điều hướng; Overview không đóng được', () => {
    expect(close(s, 'a', 'b').goto).toBeNull();
    expect(close(s, 'overview:main', 'b').state).toBe(s);
  });
});

describe('retire (điều hướng replace)', () => {
  it('tab bị thay thế biến mất, tab cố định thì không', () => {
    let s = reconcile(initialState(home), tab('users:create', '/users/new'), 12);
    s = reconcile(s, tab('users:detail:u9', '/users/u9'), 12, 'users:create');
    expect(s.tabs.map((t) => t.identity)).toEqual(['overview:main', 'users:detail:u9']);
    expect(reconcile(s, tab('x'), 12, 'overview:main').tabs[0]?.identity).toBe('overview:main');
  });
});

describe('persistable (WS-11)', () => {
  it('chỉ giữ tham số allowlist; q (chữ tự gõ) không lưu', () => {
    expect(persistable('/users?token=abc&f.status=locked&q=a&sort=name:asc')).toBe(
      '/users?f.status=locked&sort=name%3Aasc',
    );
    expect(persistable('/users/u1?secret=1')).toBe('/users/u1');
  });
});
