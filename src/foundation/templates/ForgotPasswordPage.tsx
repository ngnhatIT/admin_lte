import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { isApiError } from '../platform/api';
import { Button } from '../ui/action/Button';
import { Alert } from '../ui/feedback/Alert';
import { Input } from '../ui/input/Input';
import { AuthLayout } from './AuthLayout';

export interface ForgotPasswordPageProps {
  onSubmit: (email: string) => Promise<void>;
  showMockBadge?: boolean;
}

/** Quên mật khẩu: luôn cùng một thông báo sau khi gửi, không cho biết email có tồn tại (PC-08). */
export function ForgotPasswordPage({ onSubmit, showMockBadge }: ForgotPasswordPageProps) {
  const { t } = useTranslation('auth');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<{ reference?: string } | null>(null);
  // Form biến mất sau khi gửi: đưa focus tới link quay lại để bàn phím và screen reader không rơi về <body>.
  const backRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (sent) backRef.current?.focus();
  }, [sent]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setFailure(null);
    if (!email.trim()) {
      setError(t('forgot.emailRequired'));
      e.currentTarget.querySelector<HTMLInputElement>('input[type=email]')?.focus();
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await onSubmit(email.trim());
      setSent(true);
    } catch (err) {
      setFailure({ reference: isApiError(err) ? err.correlationId : undefined });
    } finally {
      setBusy(false);
    }
  }

  const back = (
    <Link ref={backRef} to="/" className="text-primary-text self-center text-sm hover:underline">
      {t('forgot.back')}
    </Link>
  );

  return (
    <AuthLayout showMockBadge={showMockBadge}>
      <div className="flex flex-col gap-4">
        <h1 id="forgot-title" className="text-text text-2xl font-semibold">
          {t('forgot.title')}
        </h1>
        {sent ? (
          <>
            <Alert tone="success">{t('forgot.sent')}</Alert>
            {back}
          </>
        ) : (
          <form
            onSubmit={submit}
            noValidate
            aria-labelledby="forgot-title"
            className="flex flex-col gap-4"
          >
            <p className="text-text-secondary text-sm">{t('forgot.intro')}</p>
            {failure && (
              <Alert tone="danger">
                {t('forgot.system')}
                {failure.reference && (
                  <span className="block">
                    {t('login.reference')}: {failure.reference}
                  </span>
                )}
              </Alert>
            )}
            <Input
              label={t('forgot.email')}
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={error}
              required
            />
            <Button
              type="submit"
              variant="primary"
              loading={busy}
              loadingLabel={t('forgot.submitting')}
            >
              {t('forgot.submit')}
            </Button>
            {back}
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
