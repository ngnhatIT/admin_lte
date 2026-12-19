import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useTabLabel } from '@/foundation/shell';
import { LoadState } from '@/foundation/templates';
import { productsService } from '../../api/products.service';
import { ProductForm } from '../_shared/ProductForm';
import { toForm } from '../_shared/productFormModel';

export default function EditProductPage() {
  const { t } = useTranslation('products');
  const { id = '' } = useParams();
  // Luôn lấy mới khi vào màn (không dùng cache cũ làm baseline cho form).
  const q = useQuery({
    queryKey: ['products', id],
    queryFn: ({ signal }) => productsService.get(id, signal),
    gcTime: 0,
    staleTime: 0,
  });
  useTabLabel(q.data && `${t('crumb.edit')} · ${q.data.name}`);
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.edit')}</h1>
      <LoadState
        ns="products"
        loading={q.isPending}
        error={q.error}
        onRetry={() => void q.refetch()}
      >
        {q.data && (
          <ProductForm key={q.data.id} mode="edit" initial={toForm(q.data)} product={q.data} />
        )}
      </LoadState>
    </div>
  );
}
