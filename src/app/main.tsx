import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initTheme } from '@/foundation/design-system/theme';
import { initI18n } from '@/foundation/platform/i18n';
import { App } from './App';
import { registerLocales } from './locales';
import { isMockMode } from './mode';
import './index.css';

initTheme();
initI18n();
registerLocales();
if (isMockMode) await (await import('@/mocks/browser')).startMocking();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
