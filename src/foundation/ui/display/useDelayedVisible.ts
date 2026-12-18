import { useEffect, useRef, useState } from 'react';

/** UX-08: chỉ hiện sau delayMs; đã hiện thì giữ tối thiểu minVisibleMs. */
export function useDelayedVisible(
  loading: boolean,
  { delayMs = 300, minVisibleMs = 500 }: { delayMs?: number; minVisibleMs?: number } = {},
): boolean {
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (loading) {
      if (visible) return;
      const t = setTimeout(() => {
        shownAt.current = Date.now();
        setVisible(true);
      }, delayMs);
      return () => clearTimeout(t);
    }
    if (!visible) return;
    const t = setTimeout(
      () => setVisible(false),
      Math.max(0, minVisibleMs - (Date.now() - shownAt.current)),
    );
    return () => clearTimeout(t);
  }, [loading, visible, delayMs, minVisibleMs]);

  return visible;
}
