import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '../platform/api';
import { Button } from '../ui/action/Button';
import { Alert } from '../ui/feedback/Alert';
import { Input } from '../ui/input/Input';
import { Dialog } from '../ui/overlay/Dialog';

export interface ReauthDialogProps {
  /** Danh tính cố định: reauth chỉ khôi phục đúng tài khoản đang có draft (FM-20). */
  email: string;
  onSubmit: (password: string) => Promise<void>;
  onSignOut: () => void;
}

/** PC-05, FM-20: hết phiên khi đang sửa → nhập lại mật khẩu ngay tại trang, draft giữ nguyên phía sau. */
export function ReauthDialog({ email, onSubmit, onSignOut }: ReauthDialogProps) {
  const { t } = useTranslation('auth');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!password) return setError(t('login.passwordRequired'));
    setError(null);
    setBusy(true);
    try {
      await onSubmit(password);
    } catch (err) {
      const invalid = isApiError(err) && (err.category === 'auth' || err.category === 'validation');
      setError(invalid ? t('login.invalid') : t('login.system'));
      setPassword('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      dismissible={false}
      beforeClose={() => false}
      title={t('reauth.title')}
      description={t('reauth.description', { email })}
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {error && <Alert tone="danger">{error}</Alert>}
        <Input
          label={t('login.password')}
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onSignOut}>
            {t('reauth.signOut')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={busy}
            loadingLabel={t('login.submitting')}
          >
            {t('reauth.submit')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
