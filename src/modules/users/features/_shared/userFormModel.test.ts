import { describe, expect, it } from 'vitest';
import type { User } from '../../api/types';
import {
  isPatchApplied,
  makeUserSchema,
  toDuplicate,
  toForm,
  toRequest,
  toRequestPatch,
} from './userFormModel';

const user: User = {
  id: 'u1',
  code: '0000021813',
  name: '山田 太郎',
  email: 'a@b.vn',
  role: 'manager',
  status: 'locked',
  department: null,
  creditLimit: '128.450',
  birthDate: '1990-01-02',
  createdAt: '2026-01-01T00:00:00+07:00',
  updatedAt: '2026-01-01T00:00:00+07:00',
  version: '4',
};
const schema = makeUserSchema((k) => k);

describe('view model Users (FM-25, AC-06)', () => {
  it('round-trip giữ mã số 0 đầu và decimal dạng chuỗi', () => {
    const req = toRequest(toForm(user));
    expect(req.code).toBe('0000021813');
    expect(req.creditLimit).toBe('128.450');
    expect(req).not.toHaveProperty('id');
    expect(req).not.toHaveProperty('version');
  });

  it('chuỗi rỗng → null chỉ ở creditLimit/birthDate; department null giữ null', () => {
    const req = toRequest({ ...toForm(user), creditLimit: '', birthDate: '', department: null });
    expect(req).toMatchObject({ creditLimit: null, birthDate: null, department: null });
  });

  it('FM-03: nhân bản loại bỏ mã, email, ngày sinh, trạng thái khóa và audit', () => {
    const d = toDuplicate(user);
    expect(d).toMatchObject({ code: '', email: '', birthDate: '', status: 'active' });
    expect(d.name).toBe(user.name);
    expect(d.creditLimit).toBe('128.450');
  });

  it('patch chỉ gồm field đổi; xóa hạn mức gửi null (khác omitted)', () => {
    const base = toForm(user);
    expect(toRequestPatch(base, { ...base, name: 'X' })).toEqual({ name: 'X' });
    expect(toRequestPatch(base, { ...base, creditLimit: '' })).toEqual({ creditLimit: null });
    expect(toRequestPatch(base, base)).toEqual({});
  });

  it('schema: không trim toàn cục, tên toàn khoảng trắng bị từ chối, decimal tối đa 3 chữ số', () => {
    const ok = toForm(user);
    expect(schema.safeParse({ ...ok, name: ' a ' }).success).toBe(true);
    expect(schema.safeParse({ ...ok, name: '   ' }).success).toBe(false);
    expect(schema.safeParse({ ...ok, creditLimit: '1.2345' }).success).toBe(false);
    expect(schema.safeParse({ ...ok, creditLimit: '' }).success).toBe(true);
    expect(schema.safeParse({ ...ok, code: '123' }).success).toBe(false);
  });

  // P0-3: "Kiểm tra lại" không được báo đã lưu chỉ vì version đổi.
  it('isPatchApplied: so field đã gửi với bản server, không so version', () => {
    const base = toForm(user);
    const sent = { ...base, email: 'moi@b.vn' };
    // Người khác sửa tên (version đổi) nhưng email của tôi chưa được ghi.
    expect(isPatchApplied(base, sent, { ...user, name: 'Người khác', version: '5' })).toBe(false);
    // Email đã được ghi (người khác sửa thêm field khác cũng không sao).
    expect(
      isPatchApplied(base, sent, { ...user, email: 'moi@b.vn', name: 'X', version: '6' }),
    ).toBe(true);
    // Xóa hạn mức: null phải khớp với creditLimit null.
    expect(isPatchApplied(base, { ...base, creditLimit: '' }, { ...user, creditLimit: null })).toBe(
      true,
    );
  });
});
