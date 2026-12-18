// Quick view / quick edit trong drawer (UX-01): không lồng drawer, đóng qua dirty guard (UX-02, FM-19).
import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Authorized } from '@/foundation/platform/auth';
import { EMPTY } from '@/foundation/platform/i18n';
import { useConfirmLeave, useScopeDirty } from '@/foundation/shell';
import { Button } from '@/foundation/ui/action/Button';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { Drawer } from '@/foundation/ui/overlay/Drawer';
import { LoadState } from '../_shared/LoadState';
import { UserForm } from '../_shared/UserForm';
import { toForm } from '../_shared/userFormModel';
import { useUser } from '../_shared/useUser';

interface Props {
  /** null: đóng. */
  id: string | null;
  onClose: () => void;
  /** Đã lưu từ drawer: danh sách cần tải lại. */
  onSaved: () => void;
  /** Nút đã mở drawer, để trả focus về (UX-01). */
  returnFocusTo?: () => HTMLElement | null;
}

export function UserQuickDrawer({ id, onClose, onSaved, returnFocusTo }: Props) {
  const { t } = useTranslation('users');
  const dirty = useScopeDirty();
  const confirmLeave = useConfirmLeave();
  const [editing, setEditing] = useState(false);
  const close = () => {
    setEditing(false);
    onClose();
  };
  return (
    <Drawer
      open={id !== null}
      onOpenChange={(o) => !o && close()}
      // Escape, click ngoài, nút X đều đi qua đây; dirty thì hỏi, rồi mới đóng.
      beforeClose={() => {
        if (!dirty) return true;
        confirmLeave(close);
        return false;
      }}
      title={editing ? t('quick.editTitle') : t('quick.title')}
      size={editing ? 'md' : 'sm'}
      closeLabel={t('quick.close')}
      returnFocusTo={returnFocusTo}
    >
      {id !== null && (
        <Body key={id} id={id} editing={editing} setEditing={setEditing} onSaved={onSaved} />
      )}
    </Drawer>
  );
}

function Body({
  id,
  editing,
  setEditing,
  onSaved,
}: {
  id: string;
  editing: boolean;
  setEditing: (v: boolean) => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation('users');
  const q = useUser(id);
  const u = q.data;
  return (
    <LoadState loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
      {u && editing ? (
        <UserForm
          mode="edit"
          initial={toForm(u)}
          user={u}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            void q.refetch();
            onSaved();
          }}
        />
      ) : (
        u && (
          <div className="flex flex-col gap-4">
            <dl className="flex flex-col">
              {(
                [
                  ['code', u.code],
                  ['name', u.name],
                  ['email', u.email],
                  ['role', t(`role.${u.role}`)],
                  ['status', t(`status.${u.status}`)],
                  ['department', u.department],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="border-border grid gap-1 border-b py-3">
                  <dt className="text-text-secondary text-sm">{t(`columns.${k}`)}</dt>
                  <dd className="text-text text-sm break-words">{v || EMPTY}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-2">
              <Authorized permission="users.update">
                {() => <Button onClick={() => setEditing(true)}>{t('quick.edit')}</Button>}
              </Authorized>
              <Link
                to={`/users/${encodeURIComponent(u.id)}`}
                className={buttonClasses('secondary', 'md', false)}
              >
                {t('quick.full')}
              </Link>
            </div>
          </div>
        )
      )}
    </LoadState>
  );
}
