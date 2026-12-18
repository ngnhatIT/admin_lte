import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LoadState } from '../_shared/LoadState';
import { UserForm } from '../_shared/UserForm';
import { emptyUserForm, toDuplicate } from '../_shared/userFormModel';
import { useUser } from '../_shared/useUser';

/** `/users/new` và `/users/new?from=:id` (nhân bản). */
export default function CreateUserPage() {
  const { t } = useTranslation('users');
  const from = useSearchParams()[0].get('from');
  if (from) return <Duplicate from={from} />;
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.create')}</h1>
      <UserForm mode="create" initial={emptyUserForm} />
    </div>
  );
}

function Duplicate({ from }: { from: string }) {
  const { t } = useTranslation('users');
  const q = useUser(from);
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.duplicate')}</h1>
      <LoadState loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
        {q.data && <UserForm mode="duplicate" initial={toDuplicate(q.data)} source={q.data} />}
      </LoadState>
    </div>
  );
}
