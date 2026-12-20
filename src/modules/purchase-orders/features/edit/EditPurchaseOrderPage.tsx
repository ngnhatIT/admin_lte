import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useTabLabel } from '@/foundation/shell';
import { LoadState } from '@/foundation/templates';
import { purchaseOrdersService } from '../../api/purchaseOrders.service';
import { PurchaseOrderForm } from '../_shared/PurchaseOrderForm';
import { toForm } from '../_shared/poFormModel';

export default function EditPurchaseOrderPage() {
  const { t } = useTranslation('purchaseOrders');
  const { id = '' } = useParams();
  // Luôn lấy mới làm baseline cho form.
  const q = useQuery({
    queryKey: ['purchaseOrders', id],
    queryFn: ({ signal }) => purchaseOrdersService.get(id, signal),
    gcTime: 0,
    staleTime: 0,
  });
  useTabLabel(q.data && `${t('crumb.edit')} · ${q.data.code}`);
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.edit')}</h1>
      <LoadState
        ns="purchaseOrders"
        loading={q.isPending}
        error={q.error}
        onRetry={() => void q.refetch()}
      >
        {q.data && (
          <PurchaseOrderForm key={q.data.id} mode="edit" initial={toForm(q.data)} order={q.data} />
        )}
      </LoadState>
    </div>
  );
}
