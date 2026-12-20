import { useEffect, useState } from 'react';
import type { FormPhase } from './useEntityForm';

/** Khi form vào phase `conflict`, đọc bản mới nhất từ server (chỉ đọc) để người dùng chọn cách lưu. */
export function useLatestOnConflict<T>(
  phase: FormPhase,
  load: (() => Promise<T>) | null,
  key: string | undefined,
) {
  const [latest, setLatest] = useState<T | null>(null);
  useEffect(() => {
    if (phase !== 'conflict' || !load) return;
    let dead = false;
    load().then(
      (v) => !dead && setLatest(v),
      (e) => {
        // Không đọc được: vẫn hiện banner xung đột chung, draft còn nguyên; để lại dấu vết cho hỗ trợ.
        console.warn(
          '[conflict] không đọc được bản mới nhất',
          (e as { correlationId?: string })?.correlationId ?? e,
        );
      },
    );
    return () => {
      dead = true;
    };
    // `load` đổi theo mỗi lần render; chỉ phase/key quyết định có đọc lại không.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, key]);
  return [latest, setLatest] as const;
}
