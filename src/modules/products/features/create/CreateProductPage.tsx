import { useTranslation } from 'react-i18next';
import { ProductForm } from '../_shared/ProductForm';
import { emptyProductForm } from '../_shared/productFormModel';

export default function CreateProductPage() {
  const { t } = useTranslation('products');
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('form.title.create')}</h1>
      <ProductForm mode="create" initial={emptyProductForm} />
    </div>
  );
}
