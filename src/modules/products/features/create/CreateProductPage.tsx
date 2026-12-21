import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LoadState } from '@/foundation/templates';
import { productsService } from '../../api/products.service';
import { ProductForm } from '../_shared/ProductForm';
import { emptyProductForm, toDuplicate } from '../_shared/productFormModel';

/** `/products/new` và `/products/new?from=:id` (nhân bản, FM-03). */
export default function CreateProductPage() {
  const { t } = useTranslation('products');
  const from = useSearchParams()[0].get('from');
  if (from) return <Duplicate from={from} />;
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.create')}</h1>
      <ProductForm mode="create" initial={emptyProductForm} />
    </div>
  );
}

function Duplicate({ from }: { from: string }) {
  const { t } = useTranslation('products');
  // Luôn lấy mới bản nguồn (không dùng cache cũ làm giá trị ban đầu của form).
  const q = useQuery({
    queryKey: ['products', from],
    queryFn: ({ signal }) => productsService.get(from, signal),
    gcTime: 0,
    staleTime: 0,
  });
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.duplicate')}</h1>
      <LoadState
        ns="products"
        loading={q.isPending}
        error={q.error}
        onRetry={() => void q.refetch()}
      >
        {q.data && (
          <ProductForm
            key={q.data.id}
            mode="duplicate"
            initial={toDuplicate(q.data)}
            source={q.data}
          />
        )}
      </LoadState>
    </div>
  );
}
