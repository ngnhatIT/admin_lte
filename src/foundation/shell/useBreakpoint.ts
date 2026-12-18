import { useSyncExternalStore } from 'react';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

// Spec §2.1: desktop ≥1280, tablet 768–1279, mobile <768.
const DESKTOP = '(min-width: 1280px)';
const TABLET = '(min-width: 768px)';

function subscribe(cb: () => void) {
  const lists = [DESKTOP, TABLET].map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener('change', cb));
  return () => lists.forEach((l) => l.removeEventListener('change', cb));
}

const snapshot = (): Breakpoint =>
  window.matchMedia(DESKTOP).matches
    ? 'desktop'
    : window.matchMedia(TABLET).matches
      ? 'tablet'
      : 'mobile';

export const useBreakpoint = () => useSyncExternalStore(subscribe, snapshot);
