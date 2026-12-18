import { addModuleResources, commonLocales } from '@/foundation/platform/i18n';
import { formLocales } from '@/foundation/enterprise/form/locales';
import { gridLocales } from '@/foundation/enterprise/grid/locales';
import { shellLocales } from '@/foundation/shell';
import { authLocales } from '@/foundation/templates';
import { manifests } from './modules';

export function registerLocales() {
  addModuleResources('common', commonLocales);
  addModuleResources('shell', shellLocales);
  addModuleResources('auth', authLocales);
  addModuleResources('grid', gridLocales);
  addModuleResources('form', formLocales);
  for (const m of manifests) if (m.locales) addModuleResources(m.namespace, m.locales);
}
