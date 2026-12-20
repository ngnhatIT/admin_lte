// Bước 10: AC-07, AC-08, AC-09 chạy bằng công tắc lỗi của lớp mock (Bước 04) qua API client thật.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http } from 'msw';
import { z } from 'zod';
import { formLocales } from '@/foundation/enterprise/form/locales';
import { ErrorSummary, FormOutcome, useEntityForm } from '@/foundation/enterprise/form';
import { apiConfig, setDefaultTimeoutMs } from '@/foundation/platform/api';
import { addModuleResources, i18n, initI18n } from '@/foundation/platform/i18n';
import { Button } from '@/foundation/ui/action/Button';
import { Input } from '@/foundation/ui/input/Input';
import { usersService, type User, type UserInput } from '@/modules/users';
import { mockSession } from '@/mocks/handlers/common';
import { resetUsers } from '@/mocks/handlers/users';
import { server } from '@/mocks/server';
import { resetSimulation, setSimulation } from '@/mocks/simulation';

const schema = z.object({
  code: z.string().regex(/^\d{4,12}$/, 'Code must be 4–12 digits'),
  name: z.string().min(1, 'Name is required'),
  email: z.string().regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'Email is invalid'),
});
type Values = z.infer<typeof schema>;
const EMPTY: Values = { code: '', name: '', email: '' };
const toInput = (v: Values): UserInput => ({
  ...v,
  role: 'viewer',
  status: 'active',
  department: null,
  creditLimit: null,
  birthDate: null,
});

function TestForm() {
  const f = useEntityForm({
    schema,
    defaultValues: EMPTY,
    submit: (v) => usersService.create(toInput(v)),
    toFormValues: (u: User) => ({ code: u.code, name: u.name, email: u.email }),
    verify: async (v) => {
      const page = await usersService.list({ search: v.code });
      return page.rows.find((u) => u.code === v.code) ?? null;
    },
  });
  const { register, formState } = f.form;
  return (
    <form onSubmit={f.onSubmit} noValidate data-phase={f.phase} data-dirty={f.isDirty}>
      <ErrorSummary
        items={f.summary}
        labels={{ code: 'Code', name: 'Name', email: 'Email' }}
        onSelect={(n) => f.form.setFocus(n as keyof Values)}
      />
      <FormOutcome
        phase={f.phase}
        failure={f.failure}
        onCheck={() => void f.check()}
        checking={f.checking}
        canCheck
        notSaved={f.notSaved}
        checkFailed={f.checkFailed}
      />
      <Input label="Code" error={formState.errors.code?.message} {...register('code')} />
      <Input label="Name" error={formState.errors.name?.message} {...register('name')} />
      <Input label="Email" error={formState.errors.email?.message} {...register('email')} />
      <Button type="submit" variant="primary" disabled={f.submitDisabled}>
        Save
      </Button>
    </form>
  );
}

let posts = 0;
beforeAll(async () => {
  apiConfig.baseUrl = 'http://localhost/api';
  server.listen({ onUnhandledFrame: 'error' });
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && request.url.endsWith('/users')) posts++;
  });
  initI18n();
  addModuleResources('form', formLocales);
  await i18n.changeLanguage('en');
});
beforeEach(() => {
  resetUsers();
  resetSimulation();
  mockSession.set('a1');
  setDefaultTimeoutMs(10_000);
  posts = 0;
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const fill = async (u: ReturnType<typeof userEvent.setup>, code: string) => {
  await u.clear(screen.getByLabelText('Code'));
  await u.type(screen.getByLabelText('Code'), code);
  await u.clear(screen.getByLabelText('Name'));
  await u.type(screen.getByLabelText('Name'), '山田 Test');
  await u.clear(screen.getByLabelText('Email'));
  await u.type(screen.getByLabelText('Email'), 'a@b.vn');
};
const form = () => document.querySelector('form')!;

describe('form lifecycle trên mock', () => {
  test('FM-09: mở form không báo required; blur mới báo', async () => {
    const u = userEvent.setup();
    render(<TestForm />);
    expect(screen.queryByText('Name is required')).toBeNull();
    await u.click(screen.getByLabelText('Name'));
    await u.tab();
    expect(await screen.findByText('Name is required')).toBeInTheDocument();
  });

  test('AC-07: invalid → lỗi server ánh xạ đúng field, giữ draft, sửa và gửi lại được', async () => {
    const u = userEvent.setup();
    render(<TestForm />);
    await u.click(screen.getByRole('button', { name: 'Save' }));
    const summary = await screen.findByRole('alert');
    expect(summary).toHaveTextContent('3 fields need attention');
    expect(posts).toBe(0); // chưa gửi khi client invalid
    expect(screen.getByLabelText('Code')).toHaveFocus(); // focus field lỗi đầu tiên (FM-11)

    await fill(u, '0000021813'); // mã đã tồn tại → server 422
    await u.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(form()).toHaveAttribute('data-phase', 'failed'));
    expect(screen.getByLabelText('Code')).toHaveAccessibleDescription('Mã đã tồn tại.');
    expect(screen.getByLabelText('Name')).toHaveValue('山田 Test'); // FM-15: draft còn nguyên
    expect(screen.getByLabelText('Code')).toHaveValue('0000021813');
    expect(posts).toBe(1);

    await u.clear(screen.getByLabelText('Code'));
    await u.type(screen.getByLabelText('Code'), '0000777778');
    await u.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(form()).toHaveAttribute('data-phase', 'saved'));
    expect(form()).toHaveAttribute('data-dirty', 'false'); // FM-17: baseline từ response server
    expect(posts).toBe(2);
  });

  test('lỗi server không ánh xạ được field → hiện ở mức form kèm mã tham chiếu', async () => {
    const u = userEvent.setup();
    setSimulation({ error: 500, errorOn: 'write' });
    render(<TestForm />);
    await fill(u, '0000777779');
    await u.click(screen.getByRole('button', { name: 'Save' }));
    const alert = await screen.findByText('Could not save');
    expect(within(alert.closest('[role=alert]')!).getByText(/Reference code/)).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('山田 Test');
    expect(form()).toHaveAttribute('data-phase', 'failed');
  });

  test('AC-08: double click Lưu chỉ gửi một lần', async () => {
    const u = userEvent.setup();
    setSimulation({ latencyMs: 300 });
    render(<TestForm />);
    await fill(u, '0000777780');
    await u.dblClick(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(form()).toHaveAttribute('data-phase', 'saved'));
    expect(posts).toBe(1);
  });

  test('AC-09: timeout sau commit → unknown outcome, không gửi lại, "Check again" xác định đúng kết quả', async () => {
    const u = userEvent.setup();
    setSimulation({ unknown: true, timeoutMs: 200 });
    render(<TestForm />);
    await fill(u, '0000777781');
    await u.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Outcome unknown', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(form()).toHaveAttribute('data-phase', 'unknown');
    expect(screen.queryByRole('button', { name: /resend|retry|submit again/i })).toBeNull();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(posts).toBe(1);

    setSimulation({ unknown: false });
    await u.click(screen.getByRole('button', { name: 'Check again' }));
    await waitFor(() => expect(form()).toHaveAttribute('data-phase', 'saved'));
    expect(posts).toBe(1); // kiểm tra chỉ đọc, không tạo bản ghi thứ hai
    const page = await usersService.list({ search: '0000777781' });
    expect(page.pageInfo.totalCount).toBe(1);
  });

  // U4: "Kiểm tra lại" phải luôn để lại thông báo, không im lặng.
  test('U4: kiểm tra xong mà bản ghi chưa lưu → hiện thông báo "chưa được lưu", cho lưu lại', async () => {
    const u = userEvent.setup();
    setDefaultTimeoutMs(200);
    // Máy chủ không phản hồi và không commit: unknown nhưng thực tế chưa lưu.
    server.use(http.post('*/api/users', () => delay('infinite')));
    render(<TestForm />);
    await fill(u, '0000777782');
    await u.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Outcome unknown', {}, { timeout: 3000 })).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Check again' }));
    expect(await screen.findByText(/the record was not saved/i)).toBeInTheDocument();
    expect(form()).toHaveAttribute('data-phase', 'ready');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  test('U4: kiểm tra thất bại → giữ unknown và báo không kiểm tra được (không nuốt lỗi)', async () => {
    const u = userEvent.setup();
    setDefaultTimeoutMs(200);
    server.use(http.post('*/api/users', () => delay('infinite')));
    render(<TestForm />);
    await fill(u, '0000777783');
    await u.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Outcome unknown', {}, { timeout: 3000 })).toBeInTheDocument();
    setSimulation({ error: 500, errorOn: 'read' });
    await u.click(screen.getByRole('button', { name: 'Check again' }));
    expect(
      await screen.findByText(/could not check/i, {}, { timeout: 15_000 }),
    ).toBeInTheDocument();
    expect(form()).toHaveAttribute('data-phase', 'unknown');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  }, 20_000);
});
