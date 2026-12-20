import { useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/foundation/platform/api';
import { Button } from '@/foundation/ui/action/Button';
import { Avatar } from '@/foundation/ui/display/Avatar';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { readAvatarFile, useAvatarMutation, useMyAvatar } from '../../api/avatar';

/** Ảnh đại diện: PNG/JPEG ≤ 1 MB, kiểm ở client rồi server kiểm lại (design §5.5). */
export function AvatarField({ name }: { name: string }) {
  const { t } = useTranslation('account');
  const url = useMyAvatar();
  const save = useAvatarMutation();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // chọn lại cùng file vẫn kích hoạt onChange
    if (!file) return;
    setError(null);
    const r = await readAvatarFile(file).catch(() => 'read' as const);
    if (r === 'type' || r === 'size' || r === 'read') return setError(t(`avatar.error.${r}`));
    save.mutate(r);
  };

  const failure = save.error;
  const fieldCode = isApiError(failure) ? failure.fieldErrors?.avatar : undefined;

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar name={name} src={url} size="lg" />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => void pick(e)}
          />
          <Button
            variant="secondary"
            loading={save.isPending}
            onClick={() => input.current?.click()}
            aria-describedby="avatar-hint"
          >
            {t(url ? 'avatar.change' : 'avatar.upload')}
          </Button>
          {url && (
            <Button variant="secondary" disabled={save.isPending} onClick={() => save.mutate(null)}>
              {t('avatar.remove')}
            </Button>
          )}
        </div>
        <p id="avatar-hint" className="text-text-secondary text-xs">
          {t('avatar.hint')}
        </p>
        {error && <Alert tone="danger">{error}</Alert>}
        {failure && isApiError(failure) && failure.outcome === 'unknown' && (
          <Alert tone="info">
            {t('avatar.error.unknown')}
            <span className="block">
              {t('avatar.reference')}: <code className="font-mono">{failure.correlationId}</code>
            </span>
          </Alert>
        )}
        {failure && !(isApiError(failure) && failure.outcome === 'unknown') && (
          <Alert tone="danger">
            {fieldCode === 'AVATAR_TOO_LARGE'
              ? t('avatar.error.size')
              : fieldCode
                ? t('avatar.error.type')
                : t('avatar.error.system')}
            {isApiError(failure) && !fieldCode && (
              <span className="block">
                {t('avatar.reference')}: <code className="font-mono">{failure.correlationId}</code>
              </span>
            )}
          </Alert>
        )}
      </div>
    </div>
  );
}
