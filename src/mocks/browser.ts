import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';
import { initSimulationFromUrl } from './simulation';

/** Chạy MSW trong trình duyệt và đặt tiền tố [MOCK] cho tiêu đề (UX-15). */
export async function startMocking() {
  initSimulationFromUrl();
  await setupWorker(...handlers).start({ onUnhandledFrame: 'bypass', quiet: true });
  // Lần tải đầu: chờ service worker kiểm soát trang, nếu không request đầu tiên đi thẳng ra mạng.
  if (!navigator.serviceWorker.controller) {
    await new Promise<void>((done) => {
      navigator.serviceWorker.addEventListener('controllerchange', () => done(), { once: true });
      setTimeout(done, 3000);
    });
  }
  if (!document.title.startsWith('[MOCK]')) document.title = `[MOCK] ${document.title}`;
}
