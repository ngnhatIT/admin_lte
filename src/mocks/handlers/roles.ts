import { http } from 'msw';
import type { Role, RoleInput } from '@/modules/roles';
import { record } from './auditLog';
import { currentAccount, fail, guard, maybeNoReply, respond } from './common';
import { canGrant, catalog, rolesDb } from './rolesDb';
import { userCountByRole } from './users';

const withCount = (r: Role): Role => ({ ...r, userCount: userCountByRole(r.id) });

/** Validate phía server: tên, danh mục quyền, ràng buộc `<resource>.read` (giả định mock). */
function validate(input: Partial<RoleInput>, self?: Role) {
  const e: Record<string, string> = {};
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) e.name = 'Vui lòng nhập tên vai trò.';
    else if (name.length > 60) e.name = 'Tên tối đa 60 ký tự.';
    else if (rolesDb.some((r) => r.id !== self?.id && r.name.toLowerCase() === name.toLowerCase()))
      e.name = 'Tên vai trò này đã tồn tại.';
  }
  if (input.permissions !== undefined) {
    const known = catalog();
    const perms = input.permissions;
    if (perms.length === 0) e.permissions = 'Chọn ít nhất một quyền.';
    else if (perms.some((p) => !known.includes(p))) e.permissions = 'Có quyền không hợp lệ.';
    else {
      const need = perms.find(
        (p) =>
          !p.endsWith('.read') &&
          known.includes(`${p.split('.')[0]}.read`) &&
          !perms.includes(`${p.split('.')[0]}.read`),
      );
      if (need) e.permissions = `Quyền ${need} cần kèm quyền xem của cùng đối tượng.`;
    }
  }
  return e;
}

/** R1: chỉ được thêm quyền nằm trong quyền của chính người gọi. */
const ungrantable = (added: string[]) => {
  const own = currentAccount()?.permissions ?? [];
  return canGrant(added, own) ? null : added.filter((p) => !own.includes(p));
};

export const rolesHandlers = [
  http.get('*/api/roles', async ({ request }) => {
    const sim = await guard(request, 'roles.read');
    if (sim) return sim;
    return respond(request, {
      permissions: catalog(),
      roles: rolesDb.map(({ id, name, system, permissions }) => ({
        id,
        name,
        system,
        permissions,
      })),
    });
  }),

  // Danh sách tối thiểu để gán vai trò cho người dùng: ai có users.read/users.update đều cần, nên chỉ cần đăng nhập.
  http.get('*/api/roles/options', async ({ request }) => {
    const sim = await guard(request);
    if (sim) return sim;
    const own = currentAccount()?.permissions ?? [];
    return respond(request, {
      // `grantable`: người gọi được phép gán vai trò này (tập quyền ⊆ quyền của họ) — P0-1.
      items: rolesDb.map(({ id, name, system, permissions }) => ({
        id,
        name,
        system,
        grantable: canGrant(permissions, own),
      })),
    });
  }),

  http.get('*/api/roles/:id', async ({ request, params }) => {
    const sim = await guard(request, 'roles.read');
    if (sim) return sim;
    const r = rolesDb.find((x) => x.id === params.id);
    return r
      ? respond(request, { role: withCount(r), catalog: catalog() })
      : fail(request, 404, 'NOT_FOUND');
  }),

  http.post('*/api/roles', async ({ request }) => {
    const sim = await guard(request, 'roles.create');
    if (sim) return sim;
    const input = (await request.json()) as RoleInput;
    const errors = validate(input);
    if (input.name === undefined && !errors.name) errors.name = 'Trường này là bắt buộc.';
    if (input.permissions === undefined && !errors.permissions)
      errors.permissions = 'Chọn ít nhất một quyền.';
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    if (ungrantable(input.permissions))
      return fail(request, 403, 'PERMISSION_NOT_GRANTABLE', {
        permissions: 'Bạn không thể cấp quyền mà chính bạn không có.',
      });
    const now = new Date().toISOString();
    const n = Math.max(0, ...rolesDb.map((r) => Number(/^custom-(\d+)$/.exec(r.id)?.[1] ?? 0))) + 1;
    const role: Role = {
      id: `custom-${n}`,
      name: input.name.trim(),
      system: false,
      description: input.description?.trim() || null,
      permissions: [...input.permissions],
      userCount: 0,
      createdAt: now,
      updatedAt: now,
      version: '1',
    };
    rolesDb.push(role);
    record('create', 'roles', role.name);
    await maybeNoReply();
    return respond(request, role, { status: 201 });
  }),

  http.patch('*/api/roles/:id', async ({ request, params }) => {
    const sim = await guard(request, 'roles.update');
    if (sim) return sim;
    const r = rolesDb.find((x) => x.id === params.id);
    if (!r) return fail(request, 404, 'NOT_FOUND');
    if (r.system) return fail(request, 409, 'ROLE_SYSTEM');
    // U1: lệch hoặc thiếu version → 412.
    if (request.headers.get('If-Match') !== r.version) return fail(request, 412, 'CONFLICT');
    const input = (await request.json()) as Partial<RoleInput>;
    const errors = validate(input, r);
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    const added = input.permissions?.filter((p) => !r.permissions.includes(p)) ?? [];
    const removed = input.permissions
      ? r.permissions.filter((p) => !input.permissions!.includes(p))
      : [];
    if (ungrantable(added))
      return fail(request, 403, 'PERMISSION_NOT_GRANTABLE', {
        permissions: 'Bạn không thể cấp quyền mà chính bạn không có.',
      });
    Object.assign(r, {
      ...(input.name !== undefined && { name: input.name.trim() }),
      ...(input.description !== undefined && { description: input.description?.trim() || null }),
      ...(input.permissions !== undefined && { permissions: [...input.permissions] }),
      version: String(Number(r.version) + 1),
      updatedAt: new Date().toISOString(),
    });
    record('update', 'roles', r.name, {
      change:
        added.length || removed.length
          ? {
              field: 'permissions',
              from: '',
              to: [...added.map((p) => `+${p}`), ...removed.map((p) => `-${p}`)].join(', '),
            }
          : null,
    });
    await maybeNoReply();
    return respond(request, withCount(r));
  }),

  http.delete('*/api/roles/:id', async ({ request, params }) => {
    const sim = await guard(request, 'roles.delete');
    if (sim) return sim;
    const i = rolesDb.findIndex((x) => x.id === params.id);
    if (i < 0) return fail(request, 404, 'NOT_FOUND');
    const r = rolesDb[i]!;
    if (r.system) return fail(request, 409, 'ROLE_SYSTEM');
    if (userCountByRole(r.id) > 0) return fail(request, 409, 'ROLE_IN_USE');
    record('delete', 'roles', r.name);
    rolesDb.splice(i, 1);
    await maybeNoReply();
    return respond(request, null, { status: 204 });
  }),
];
