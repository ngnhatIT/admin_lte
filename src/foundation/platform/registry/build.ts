import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { resolveAvailability, resolveDenied } from './availability';
import {
  NAV_GROUPS,
  type AvailabilityContext,
  type ManifestError,
  type ManifestNavItem,
  type ModuleManifest,
  type NavNode,
  type NavSection,
  type FixedTab,
  type QuickActionNode,
  type RouteHandle,
} from './types';
import { validateManifests } from './validate';

export interface Registry {
  errors: ManifestError[];
  navigation: NavSection[];
  /** Route con để đặt dưới layout AppShell. Route của module không khả dụng không có ở đây. */
  routes: RouteObject[];
  quickActions: QuickActionNode[];
  fixedTabs: FixedTab[];
}

const toNode = (namespace: string, item: ManifestNavItem): NavNode => ({
  id: item.id,
  namespace,
  labelKey: item.labelKey,
  to: item.to,
  icon: item.icon,
  children: (item.children ?? []).map((c) => toNode(namespace, c)),
});

export interface BuildOptions {
  /**
   * Trang hiển thị khi vào thẳng URL thiếu quyền (PC-10). Không truyền hoặc `concealForbidden`
   * → route không tồn tại (404), để không tiết lộ tài nguyên có hay không.
   */
  forbidden?: ComponentType;
  concealForbidden?: boolean;
}

export function buildRegistry(
  manifests: readonly ModuleManifest[],
  ctx: AvailabilityContext,
  options: BuildOptions = {},
): Registry {
  const errors = validateManifests(manifests);
  if (errors.length > 0)
    return { errors, navigation: [], routes: [], quickActions: [], fixedTabs: [] };

  const available = resolveAvailability(manifests, ctx);

  const routes = available.flatMap((m) =>
    m.routes.map((r): RouteObject => {
      const handle: RouteHandle = {
        breadcrumb: { namespace: m.namespace, key: r.breadcrumbKey ?? m.labelKey },
        ...(r.tab ? { tab: { ...r.tab, resource: m.id } } : null),
      };
      return {
        path: r.path,
        handle,
        lazy: async () => ({ Component: (await r.lazy()).default }),
      };
    }),
  );

  if (options.forbidden && !options.concealForbidden) {
    for (const { route: r } of resolveDenied(manifests, ctx)) {
      routes.push({
        path: r.path,
        handle: {
          breadcrumb: { namespace: 'shell', key: 'forbidden.crumb' },
        } satisfies RouteHandle,
        Component: options.forbidden,
      });
    }
  }

  const navigation = NAV_GROUPS.map((group) => ({
    group,
    items: available.flatMap((m) =>
      m.navigation.filter((n) => n.group === group).map((n) => toNode(m.namespace, n)),
    ),
  })).filter((s) => s.items.length > 0);

  const quickActions = available.flatMap((m) =>
    (m.quickActions ?? [])
      .filter((a) => !a.permission || ctx.can(a.permission))
      .map((a) => ({
        id: `${m.id}.${a.id}`,
        namespace: m.namespace,
        labelKey: a.labelKey,
        to: a.to,
      })),
  );

  const fixedTabs = available.flatMap((m) =>
    m.routes
      .filter((r) => r.tab?.fixed)
      .map((r) => ({
        identity: `${m.id}:${r.tab!.kind}`,
        to: r.path,
        breadcrumb: { namespace: m.namespace, key: r.breadcrumbKey ?? m.labelKey },
      })),
  );

  return { errors, navigation, routes, quickActions, fixedTabs };
}
