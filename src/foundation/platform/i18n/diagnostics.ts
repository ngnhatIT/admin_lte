// PC-21: chẩn đoán key thiếu (dev/test). Thiếu bản dịch -> hiển thị fallback EN đã cấu hình.
export interface MissingKey {
  lng: string;
  ns: string;
  key: string;
}

const missing = new Map<string, MissingKey>();

export const getMissingKeys = (): MissingKey[] => [...missing.values()];
export const clearMissingKeys = (): void => missing.clear();

/** Dùng làm `missingKeyHandler` của i18next; warn một lần mỗi key. */
export function recordMissingKey(lngs: readonly string[], ns: string, key: string): void {
  for (const lng of lngs) {
    const id = `${lng}|${ns}|${key}`;
    if (missing.has(id)) continue;
    missing.set(id, { lng, ns, key });
    console.warn(`[i18n] thiếu key: ${lng}/${ns}:${key}`);
  }
}

const flatten = (o: Record<string, unknown>, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flatten(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`],
  );

/** Key có ở EN nhưng thiếu ở locale khác: UI đang hiện fallback EN (i18next không gọi handler ở ca này). */
export function auditFallbacks(
  bundles: Partial<Record<string, Record<string, unknown>>>,
  ns: string,
): MissingKey[] {
  const en = flatten(bundles.en ?? {});
  return Object.entries(bundles)
    .filter(([lng]) => lng !== 'en')
    .flatMap(([lng, res]) => {
      const have = new Set(flatten(res ?? {}));
      return en.filter((key) => !have.has(key)).map((key) => ({ lng, ns, key }));
    });
}
