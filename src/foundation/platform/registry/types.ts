// PC-14: manifest module. Chỉ code tĩnh/lazy import (PC-16), không thực thi metadata từ xa.
import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { Locale } from '../preferences';

export type NavGroup = 'workspace' | 'business' | 'administration';
export const NAV_GROUPS: readonly NavGroup[] = ['workspace', 'business', 'administration'];

export interface ManifestNavItem {
  id: string;
  /** Khóa trong namespace i18n của module. */
  labelKey: string;
  to?: string;
  icon?: LucideIcon;
  children?: ManifestNavItem[];
  permission?: string;
}

export interface ManifestRoute {
  path: string;
  lazy: () => Promise<{ default: ComponentType }>;
  /** Khóa trong namespace của module; mặc định dùng `labelKey` của module. */
  breadcrumbKey?: string;
  permission?: string;
  /** Có khai báo thì route này mở thành workspace tab (WS-02). */
  tab?: TabSpec;
}

/** Identity tab = `<module.id>:<kind>[:<id>]` (spec §2.3). */
export interface TabSpec {
  kind: string;
  /** Tên param trong path chứa resource ID. */
  idParam?: string;
  /** Nếu URL có query này thì identity thành `duplicate:<giá trị>` (vd. `from`). */
  duplicateFrom?: string;
  /** Tab cố định (Overview): luôn có, không đóng được, không tính vào giới hạn (WS-04). */
  fixed?: boolean;
}

export interface ModuleManifest {
  id: string;
  version: string;
  namespace: string;
  labelKey: string;
  routes: ManifestRoute[];
  /** Cây tối đa 3 cấp; `group` chỉ khai báo ở cấp 1. */
  navigation: (ManifestNavItem & { group: NavGroup })[];
  /** Quyền mà module khai báo. */
  permissions: string[];
  dependencies?: string[];
  /** Feature flag bắt buộc bật. */
  features?: string[];
  locales?: Partial<Record<Locale, Record<string, unknown>>>;
  quickActions?: { id: string; labelKey: string; to: string; permission?: string }[];
  /** Khai báo kiểu, chưa dùng (Bước workspace). */
  workspacePolicy?: { openAsTab: boolean; singleton?: boolean };
}

/** Hành động nhanh của module khả dụng và đủ quyền; Overview chỉ cần hiển thị. */
export interface QuickActionNode {
  id: string;
  namespace: string;
  labelKey: string;
  to: string;
}

export interface AvailabilityContext {
  can(permission: string): boolean;
  isFeatureEnabled(feature: string): boolean;
  disabledModules?: string[];
}

export type ManifestErrorCode =
  'duplicate-id' | 'duplicate-route' | 'missing-dependency' | 'dependency-cycle' | 'nav-too-deep';

export interface ManifestError {
  code: ManifestErrorCode;
  moduleId: string;
  message: string;
}

/** Mục điều hướng đã lọc, shell chỉ cần dịch `labelKey` trong `namespace`. */
export interface NavNode {
  id: string;
  namespace: string;
  labelKey: string;
  to?: string;
  icon?: LucideIcon;
  children: NavNode[];
}

export interface NavSection {
  group: NavGroup;
  items: NavNode[];
}

export interface BreadcrumbHandle {
  namespace: string;
  key: string;
}

/** `handle` của mỗi route do registry sinh ra. */
export interface RouteHandle {
  breadcrumb: BreadcrumbHandle;
  tab?: TabSpec & { resource: string };
}

/** Tab cố định đã lọc theo quyền; shell luôn hiển thị. */
export interface FixedTab {
  identity: string;
  to: string;
  breadcrumb: BreadcrumbHandle;
}
