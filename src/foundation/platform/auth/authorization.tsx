// PC-10: không có permission → ẩn; có permission nhưng chưa đủ điều kiện nghiệp vụ → disable kèm lý do;
// chỉ có quyền đọc → read-only. Frontend chỉ phản ánh; backend mới là nơi enforce (PC-11).
import { useId, type ReactNode } from 'react';
import { useSession } from './session';

export interface Eligibility {
  ok: boolean;
  /** Đã dịch, hiển thị cho người dùng khi `ok` là false. */
  reason?: string;
}

export type ActionState =
  { kind: 'hidden' } | { kind: 'disabled'; reason: string } | { kind: 'enabled' };

export function actionState(
  can: (permission: string) => boolean,
  permission: string,
  eligibility: Eligibility = { ok: true },
): ActionState {
  if (!can(permission)) return { kind: 'hidden' };
  if (!eligibility.ok) return { kind: 'disabled', reason: eligibility.reason ?? '' };
  return { kind: 'enabled' };
}

export type AccessMode = 'none' | 'read-only' | 'edit';

/** Quyền đọc `<resource>.read`, ghi `<resource>.update` (có thể đổi qua tham số). */
export function accessMode(
  can: (permission: string) => boolean,
  resource: string,
  verbs: { read?: string; write?: string } = {},
): AccessMode {
  if (!can(`${resource}.${verbs.read ?? 'read'}`)) return 'none';
  return can(`${resource}.${verbs.write ?? 'update'}`) ? 'edit' : 'read-only';
}

export function useAuthorization() {
  const { can } = useSession();
  return {
    can,
    actionState: (permission: string, eligibility?: Eligibility) =>
      actionState(can, permission, eligibility),
    accessMode: (resource: string, verbs?: { read?: string; write?: string }) =>
      accessMode(can, resource, verbs),
  };
}

export interface AuthorizedRenderProps {
  disabled: boolean;
  /** Gắn vào `aria-describedby` của control khi bị disable để screen reader đọc lý do. */
  describedBy?: string;
  reason?: string;
}

/**
 * Bọc một hành động: không có quyền → render null; chưa đủ điều kiện → `disabled` kèm lý do.
 * Lý do luôn có trong DOM (sr-only) để control được mô tả, không chỉ qua tooltip.
 */
export function Authorized({
  permission,
  eligibility,
  children,
}: {
  permission: string;
  eligibility?: Eligibility;
  children: (p: AuthorizedRenderProps) => ReactNode;
}) {
  const { can } = useSession();
  const id = useId();
  const s = actionState(can, permission, eligibility);
  if (s.kind === 'hidden') return null;
  if (s.kind === 'enabled') return <>{children({ disabled: false })}</>;
  return (
    <>
      {children({ disabled: true, describedBy: id, reason: s.reason })}
      <span id={id} className="sr-only">
        {s.reason}
      </span>
    </>
  );
}
