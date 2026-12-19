import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '../platform/api';
import type { Credentials } from '../platform/auth';
import { Button } from '../ui/action/Button';
import { Alert } from '../ui/feedback/Alert';
import { MockBadge } from '../ui/display/MockBadge';
import { Input } from '../ui/input/Input';

export interface LoginPageProps {
  onSubmit: (c: Credentials) => Promise<void>;
  /** UX-15: môi trường mock phải được gắn nhãn kể cả ở trang đăng nhập. */
  showMockBadge?: boolean;
  /** Thông báo trạng thái trước khi đăng nhập, vd. đã đăng xuất ở cửa sổ khác (WS-15). */
  notice?: string;
}

/** PC-08: branding, chỉ phương thức đã cấu hình, thông báo lỗi chung chung và an toàn. */
export function LoginPage({ onSubmit, showMockBadge, notice }: LoginPageProps) {
  const { t } = useTranslation('auth');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [failure, setFailure] = useState<{ kind: 'invalid' | 'system'; reference?: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const next = {
      email: email.trim() ? undefined : t('login.emailRequired'),
      password: password ? undefined : t('login.passwordRequired'),
    };
    setErrors(next);
    setFailure(null);
    if (next.email || next.password) {
      // Đưa focus tới ô lỗi đầu tiên để bàn phím và screen reader không phải tự dò.
      e.currentTarget
        .querySelector<HTMLInputElement>(next.email ? 'input[type=email]' : 'input[type=password]')
        ?.focus();
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ email: email.trim(), password });
    } catch (err) {
      // Sai thông tin → thông điệp chung, không lộ email hay mật khẩu sai (PC-08).
      const invalid = isApiError(err) && (err.category === 'auth' || err.category === 'validation');
      setFailure({
        kind: invalid ? 'invalid' : 'system',
        reference: isApiError(err) ? err.correlationId : undefined,
      });
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-[100dvh] place-items-center p-6">
      <div className="w-full max-w-sm">
        <form
          onSubmit={submit}
          noValidate
          aria-labelledby="login-title"
          className="border-border bg-surface flex w-full flex-col gap-4 rounded-md border p-7"
        >
          <div>
            {showMockBadge && <MockBadge />}
            <p className="text-text-secondary text-sm">{t('brand')}</p>
            <h1 id="login-title" className="text-text text-[28px] leading-9 font-semibold">
              {t('login.title')}
            </h1>
          </div>
          {notice && <Alert tone="info">{notice}</Alert>}
          {failure && (
            <Alert tone="danger">
              {failure.kind === 'invalid' ? t('login.invalid') : t('login.system')}
              {failure.kind === 'system' && failure.reference && (
                <span className="block">
                  {t('login.reference')}: {failure.reference}
                </span>
              )}
            </Alert>
          )}
          <Input
            label={t('login.email')}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
          />
          <Input
            label={t('login.password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            required
          />
          <Button
            type="submit"
            variant="primary"
            loading={busy}
            loadingLabel={t('login.submitting')}
          >
            {t('login.submit')}
          </Button>
        </form>
      </div>
    </main>
  );
}
