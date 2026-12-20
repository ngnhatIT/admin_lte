import { useTranslation } from 'react-i18next';
import { PurchaseOrderForm } from '../_shared/PurchaseOrderForm';
import { emptyPoForm } from '../_shared/poFormModel';

export default function CreatePurchaseOrderPage() {
  const { t } = useTranslation('purchaseOrders');
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.create')}</h1>
      <PurchaseOrderForm mode="create" initial={emptyPoForm} />
    </div>
  );
}
