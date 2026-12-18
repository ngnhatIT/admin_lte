export { buildRegistry, type BuildOptions, type Registry } from './build';
export { resolveAvailability, resolveDenied } from './availability';
export { validateManifests } from './validate';
export { QuickActionsProvider, useQuickActions } from './quickActions';
export { NAV_GROUPS } from './types';
export type {
  AvailabilityContext,
  BreadcrumbHandle,
  FixedTab,
  ManifestError,
  ManifestNavItem,
  ManifestRoute,
  ModuleManifest,
  NavGroup,
  NavNode,
  NavSection,
  QuickActionNode,
  RouteHandle,
  TabSpec,
} from './types';
