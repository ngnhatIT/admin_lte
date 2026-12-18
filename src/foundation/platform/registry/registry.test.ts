import { describe, expect, it } from 'vitest';
import { buildRegistry, resolveAvailability, validateManifests } from '.';
import type { AvailabilityContext, ModuleManifest } from '.';

const page = () => Promise.resolve({ default: () => null });

function mod(id: string, over: Partial<ModuleManifest> = {}): ModuleManifest {
  return {
    id,
    version: '1.0.0',
    namespace: id,
    labelKey: 'title',
    routes: [{ path: `/${id}`, lazy: page }],
    navigation: [{ id, labelKey: 'title', to: `/${id}`, group: 'business' }],
    permissions: [],
    ...over,
  };
}

const allow: AvailabilityContext = { can: () => true, isFeatureEnabled: () => true };

describe('validateManifests (PC-15)', () => {
  it('hợp lệ thì không lỗi', () => {
    expect(validateManifests([mod('a'), mod('b', { dependencies: ['a'] })])).toEqual([]);
  });
  it('ID trùng', () => {
    const e = validateManifests([mod('a'), mod('a', { routes: [] })]);
    expect(e.map((x) => x.code)).toEqual(['duplicate-id']);
  });
  it('route trùng (kể cả dấu / cuối)', () => {
    const e = validateManifests([mod('a'), mod('b', { routes: [{ path: '/a/', lazy: page }] })]);
    expect(e.map((x) => x.code)).toEqual(['duplicate-route']);
  });
  it('dependency thiếu', () => {
    const e = validateManifests([mod('a', { dependencies: ['x'] })]);
    expect(e).toMatchObject([{ code: 'missing-dependency', moduleId: 'a' }]);
  });
  it('vòng phụ thuộc, kể cả tự phụ thuộc', () => {
    const e = validateManifests([
      mod('a', { dependencies: ['b'] }),
      mod('b', { dependencies: ['a'] }),
      mod('c', { dependencies: ['c'] }),
    ]);
    expect(e.map((x) => x.code)).toEqual(['dependency-cycle', 'dependency-cycle']);
  });
  it('menu quá 3 cấp; đúng 3 cấp thì được', () => {
    const leaf = { id: 'l', labelKey: 'l', to: '/l' };
    const three = {
      id: 'a',
      labelKey: 'a',
      group: 'business' as const,
      children: [{ id: 'b', labelKey: 'b', children: [leaf] }],
    };
    expect(validateManifests([mod('m', { navigation: [three] })])).toEqual([]);
    const four = {
      ...three,
      children: [
        { id: 'b', labelKey: 'b', children: [{ id: 'c', labelKey: 'c', children: [leaf] }] },
      ],
    };
    expect(validateManifests([mod('m', { navigation: [four] })]).map((x) => x.code)).toEqual([
      'nav-too-deep',
    ]);
  });
});

describe('resolveAvailability (PC-17)', () => {
  const ids = (ms: ModuleManifest[]) => ms.map((m) => m.id);
  it('module bị tắt', () => {
    expect(
      ids(resolveAvailability([mod('a'), mod('b')], { ...allow, disabledModules: ['a'] })),
    ).toEqual(['b']);
  });
  it('feature chưa bật', () => {
    const ctx = { ...allow, isFeatureEnabled: (f: string) => f !== 'beta' };
    expect(ids(resolveAvailability([mod('a', { features: ['beta'] }), mod('b')], ctx))).toEqual([
      'b',
    ]);
  });
  it('lọc route và menu theo quyền; cha hết con thì bỏ', () => {
    const m = mod('a', {
      routes: [
        { path: '/a', lazy: page },
        { path: '/a/secret', lazy: page, permission: 'a.secret' },
      ],
      navigation: [
        {
          id: 'g',
          labelKey: 'g',
          group: 'business',
          children: [{ id: 'x', labelKey: 'x', to: '/a/secret', permission: 'a.secret' }],
        },
        { id: 'open', labelKey: 'o', to: '/a', group: 'business' },
      ],
    });
    const [r] = resolveAvailability([m], { ...allow, can: () => false });
    expect(r?.routes.map((x) => x.path)).toEqual(['/a']);
    expect(r?.navigation.map((n) => n.id)).toEqual(['open']);
    expect(m.routes).toHaveLength(2);
  });
  it('phụ thuộc vào module không khả dụng thì cũng không khả dụng (lan truyền)', () => {
    const ms = [mod('a'), mod('b', { dependencies: ['a'] }), mod('c', { dependencies: ['b'] })];
    expect(ids(resolveAvailability(ms, { ...allow, disabledModules: ['a'] }))).toEqual([]);
  });
});

describe('buildRegistry', () => {
  it('lỗi thì fail an toàn: không route, không menu', () => {
    const r = buildRegistry([mod('a'), mod('a')], allow);
    expect(r.errors.length).toBeGreaterThan(0);
    expect(r.routes).toEqual([]);
    expect(r.navigation).toEqual([]);
  });
  it('nhóm menu theo thứ tự cố định và bỏ nhóm rỗng', () => {
    const r = buildRegistry(
      [
        mod('adm', {
          navigation: [{ id: 'adm', labelKey: 't', to: '/adm', group: 'administration' }],
        }),
        mod('ws', { navigation: [{ id: 'ws', labelKey: 't', to: '/ws', group: 'workspace' }] }),
      ],
      allow,
    );
    expect(r.navigation.map((s) => s.group)).toEqual(['workspace', 'administration']);
    expect(r.navigation[0]?.items[0]).toMatchObject({ id: 'ws', namespace: 'ws', children: [] });
  });
  it('route của module không khả dụng không được đăng ký; handle có breadcrumb', () => {
    const r = buildRegistry([mod('a', { labelKey: 'lbl' }), mod('b')], {
      ...allow,
      disabledModules: ['b'],
    });
    expect(r.routes.map((x) => x.path)).toEqual(['/a']);
    expect(r.routes[0]?.handle).toEqual({ breadcrumb: { namespace: 'a', key: 'lbl' } });
    expect(r.navigation.flatMap((s) => s.items.map((i) => i.id))).toEqual(['a']);
  });
});

describe('quickActions (Bước 12)', () => {
  const qa = { id: 'create', labelKey: 'create', to: '/a/new', permission: 'a.create' };
  it('chỉ gồm hành động của module khả dụng và đủ quyền', () => {
    const mods = [
      mod('a', { quickActions: [qa] }),
      mod('b', { quickActions: [{ ...qa, id: 'x', to: '/b/x' }], features: ['beta'] }),
    ];
    const r = buildRegistry(mods, { can: (p) => p === 'a.create', isFeatureEnabled: () => false });
    expect(r.quickActions).toEqual([
      { id: 'a.create', namespace: 'a', labelKey: 'create', to: '/a/new' },
    ]);
  });
  it('thiếu quyền thì không có', () => {
    const r = buildRegistry([mod('a', { quickActions: [qa] })], {
      can: () => false,
      isFeatureEnabled: () => true,
    });
    expect(r.quickActions).toEqual([]);
  });
});
