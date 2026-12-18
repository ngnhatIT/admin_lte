// PC-15: lỗi thì fail an toàn (buildRegistry không đăng ký gì khi còn lỗi).
import type { ManifestError, ManifestNavItem, ModuleManifest } from './types';

const MAX_NAV_DEPTH = 3;

const depth = (item: ManifestNavItem): number =>
  1 + Math.max(0, ...(item.children ?? []).map(depth));

const normalize = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

export function validateManifests(manifests: readonly ModuleManifest[]): ManifestError[] {
  const errors: ManifestError[] = [];
  const err = (code: ManifestError['code'], moduleId: string, message: string) =>
    errors.push({ code, moduleId, message });

  const ids = new Set<string>();
  for (const m of manifests) {
    if (ids.has(m.id)) err('duplicate-id', m.id, `ID module trùng: ${m.id}`);
    ids.add(m.id);
  }

  const paths = new Map<string, string>();
  for (const m of manifests) {
    for (const r of m.routes) {
      const p = normalize(r.path);
      const owner = paths.get(p);
      if (owner !== undefined) {
        err('duplicate-route', m.id, `Route ${p} trùng giữa ${owner} và ${m.id}`);
      }
      paths.set(p, m.id);
    }
    for (const n of m.navigation) {
      if (depth(n) > MAX_NAV_DEPTH) {
        err('nav-too-deep', m.id, `Menu "${n.id}" vượt ${MAX_NAV_DEPTH} cấp`);
      }
    }
    for (const d of m.dependencies ?? []) {
      if (!ids.has(d)) err('missing-dependency', m.id, `${m.id} cần module ${d} chưa đăng ký`);
    }
  }

  // Vòng phụ thuộc: DFS ba màu; mỗi vòng báo một lần tại module phát hiện.
  const deps = new Map(manifests.map((m) => [m.id, m.dependencies ?? []]));
  const state = new Map<string, 1 | 2>();
  const visit = (id: string, trail: string[]): void => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) {
      err(
        'dependency-cycle',
        id,
        `Vòng phụ thuộc: ${[...trail.slice(trail.indexOf(id)), id].join(' → ')}`,
      );
      return;
    }
    state.set(id, 1);
    for (const d of deps.get(id) ?? []) if (deps.has(d)) visit(d, [...trail, id]);
    state.set(id, 2);
  };
  for (const id of deps.keys()) visit(id, []);

  return errors;
}
