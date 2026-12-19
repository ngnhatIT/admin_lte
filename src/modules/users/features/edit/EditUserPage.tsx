import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useTabLabel } from '@/foundation/shell';
import { LoadState } from '../_shared/LoadState';
import { UserForm } from '../_shared/UserForm';
import { toForm } from '../_shared/userFormModel';
import { useUser } from '../_shared/useUser';

export default function EditUserPage() {
  const { t } = useTranslation('users');
  const { id = '' } = useParams();
  const q = useUser(id);
  useTabLabel(q.data && `${t('crumb.edit')} · ${q.data.name}`);
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.edit')}</h1>
      <LoadState loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
        {q.data && <UserForm key={q.data.id} mode="edit" initial={toForm(q.data)} user={q.data} />}
      </LoadState>
    </div>
  );
}
