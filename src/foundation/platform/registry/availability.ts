// PC-17: availability = module enabled ∧ feature enabled ∧ permission granted.
import type { AvailabilityContext, ManifestNavItem, ManifestRoute, ModuleManifest } from './types';

function pruneNav<T extends ManifestNavItem>(items: T[], ctx: AvailabilityContext): T[] {
  const out: T[] = [];
  for (const item of items) {
    if (item.permission && !ctx.can(item.permission)) continue;
    if (!item.children) {
      out.push(item);
      continue;
    }
    const children = pruneNav(item.children, ctx);
    // Mục cha chỉ làm nhóm mà hết con thì bỏ; có `to` riêng thì giữ.
    if (children.length > 0 || item.to) out.push({ ...item, children });
  }
  return out;
}

/** Module bật ∧ feature bật ∧ phụ thuộc đều khả dụng (chưa xét quyền). */
function liveModules(
  manifests: readonly ModuleManifest[],
  ctx: AvailabilityContext,
): ModuleManifest[] {
  const disabled = new Set(ctx.disabledModules);
  let live = manifests.filter(
    (m) => !disabled.has(m.id) && (m.features ?? []).every((f) => ctx.isFeatureEnabled(f)),
  );
  // Module phụ thuộc vào module không khả dụng cũng không khả dụng; lặp đến khi ổn định.
  for (let changed = true; changed;) {
    const ids = new Set(live.map((m) => m.id));
    const next = live.filter((m) => (m.dependencies ?? []).every((d) => ids.has(d)));
    changed = next.length !== live.length;
    live = next;
  }
  return live;
}

const routeOk = (r: ManifestRoute, ctx: AvailabilityContext) =>
  !r.permission || ctx.can(r.permission);

/**
 * Route của module khả dụng nhưng người dùng thiếu quyền (PC-10: truy cập trực tiếp → Forbidden).
 * Route của module bị tắt/thiếu feature không nằm ở đây (không tồn tại với người dùng).
 */
export function resolveDenied(
  manifests: readonly ModuleManifest[],
  ctx: AvailabilityContext,
): { module: ModuleManifest; route: ManifestRoute }[] {
  return liveModules(manifests, ctx).flatMap((m) =>
    m.routes.filter((r) => !routeOk(r, ctx)).map((route) => ({ module: m, route })),
  );
}

/** Trả các module khả dụng, với route/menu đã lọc theo quyền. Không đổi manifest gốc. */
export function resolveAvailability(
  manifests: readonly ModuleManifest[],
  ctx: AvailabilityContext,
): ModuleManifest[] {
  return liveModules(manifests, ctx).map((m) => ({
    ...m,
    routes: m.routes.filter((r) => routeOk(r, ctx)),
    navigation: pruneNav(m.navigation, ctx),
  }));
}
