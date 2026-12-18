// UX-13, PC-24, DG-10: định dạng theo locale bằng Intl. Hàm thuần, locale truyền rõ ràng.
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Locale } from '../preferences';

export const EMPTY = '—';
/** D-11 (đề xuất): mặc định theo timezone tenant. */
export const DEFAULT_TIME_ZONE = 'Asia/Ho_Chi_Minh';

export interface Separators {
  thousands: string;
  decimal: string;
}
export interface NumberOptions {
  maximumFractionDigits?: number;
  separators?: Separators;
}
export interface DateTimeOptions {
  timeZone?: string;
  /** Tiêm được để test; mặc định timezone trình duyệt. */
  browserTimeZone?: string;
}

const NUM_LOCALE: Record<Locale, string> = { vi: 'vi-VN', ja: 'ja-JP', en: 'en-US' };
// en-GB cho ngày dạng "18 Dec 2026" (tránh MM/dd).
const DATE_LOCALE: Record<Locale, string> = { vi: 'vi-VN', ja: 'ja-JP', en: 'en-GB' };
const CURRENCY_DIGITS: Record<string, number> = { VND: 0, JPY: 0, USD: 2 };

const isEmpty = (v: unknown): v is null | undefined => v === null || v === undefined || v === '';

function dateFields(locale: Locale): Intl.DateTimeFormatOptions {
  return locale === 'en'
    ? { day: 'numeric', month: 'short', year: 'numeric' }
    : { day: '2-digit', month: '2-digit', year: 'numeric' };
}

/** Date-only "YYYY-MM-DD": không đổi timezone. */
export function formatDate(value: string | null | undefined, locale: Locale): string {
  const m = isEmpty(value) ? null : /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return EMPTY;
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!));
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], {
    ...dateFields(locale),
    timeZone: 'UTC',
  }).format(d);
}

const offsetOf = (d: Date, tz: string): string =>
  new Intl.DateTimeFormat('en', { timeZone: tz, timeZoneName: 'longOffset' })
    .formatToParts(d)
    .find((p) => p.type === 'timeZoneName')?.value ?? '';

/** Datetime ISO; hiện múi giờ chỉ khi offset khác trình duyệt (UX-13, PC-24). */
export function formatDateTime(
  iso: string | null | undefined,
  locale: Locale,
  { timeZone = DEFAULT_TIME_ZONE, browserTimeZone }: DateTimeOptions = {},
): string {
  const d = isEmpty(iso) ? null : new Date(iso);
  if (!d || Number.isNaN(d.getTime())) return EMPTY;
  const browserTz = browserTimeZone ?? new Intl.DateTimeFormat().resolvedOptions().timeZone;
  const showZone = offsetOf(d, timeZone) !== offsetOf(d, browserTz);
  const loc = DATE_LOCALE[locale];
  const date = new Intl.DateTimeFormat(loc, { ...dateFields(locale), timeZone }).format(d);
  const time = new Intl.DateTimeFormat(loc, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(d);
  const zone = new Intl.DateTimeFormat(loc, { timeZone, timeZoneName: 'short' })
    .formatToParts(d)
    .find((p) => p.type === 'timeZoneName')?.value;
  const text = `${date}${locale === 'en' ? ', ' : ' '}${time}`;
  return showZone && zone ? `${text} (${zone})` : text;
}

function applySeparators(fmt: Intl.NumberFormat, value: string | number, sep?: Separators): string {
  // Intl nhận chuỗi decimal chính xác (không ép về Number); typings chưa có.
  const parts = fmt.formatToParts(value as number);
  if (!sep) return parts.map((p) => p.value).join('');
  return parts
    .map((p) => (p.type === 'group' ? sep.thousands : p.type === 'decimal' ? sep.decimal : p.value))
    .join('');
}

const NUMERIC = /^-?\d+(\.\d+)?$/;
const valid = (v: string | number): boolean =>
  typeof v === 'number' ? Number.isFinite(v) : NUMERIC.test(v.trim());

export function formatNumber(
  value: string | number | null | undefined,
  locale: Locale,
  { maximumFractionDigits, separators }: NumberOptions = {},
): string {
  if (isEmpty(value) || !valid(value)) return EMPTY;
  const v = typeof value === 'string' ? value.trim() : value;
  // Chuỗi decimal giữ nguyên số chữ số thập phân ("128.450" -> "128,450").
  const keep = typeof v === 'string' ? (v.split('.')[1]?.length ?? 0) : undefined;
  const fmt = new Intl.NumberFormat(
    NUM_LOCALE[locale],
    maximumFractionDigits !== undefined
      ? { maximumFractionDigits }
      : keep !== undefined
        ? { minimumFractionDigits: keep, maximumFractionDigits: keep }
        : { maximumFractionDigits: 20 },
  );
  return applySeparators(fmt, v, separators);
}

/** Precision theo mã tiền tệ, không theo locale. */
export function formatCurrency(
  value: string | number | null | undefined,
  currency: string,
  locale: Locale,
  { separators }: Pick<NumberOptions, 'separators'> = {},
): string {
  if (isEmpty(value) || !valid(value)) return EMPTY;
  const digits = CURRENCY_DIGITS[currency];
  const fmt = new Intl.NumberFormat(NUM_LOCALE[locale], {
    style: 'currency',
    currency,
    ...(digits === undefined
      ? {}
      : { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  });
  return applySeparators(fmt, typeof value === 'string' ? value.trim() : value, separators);
}

/** scale: 'fraction' = 0–1 (0.125), 'percent' = 0–100 (12.5). */
export function formatPercent(
  value: string | number | null | undefined,
  scale: 'fraction' | 'percent',
  locale: Locale,
  { maximumFractionDigits = 2 }: Pick<NumberOptions, 'maximumFractionDigits'> = {},
): string {
  if (isEmpty(value) || !valid(value)) return EMPTY;
  const n = Number(value) / (scale === 'percent' ? 100 : 1);
  return new Intl.NumberFormat(NUM_LOCALE[locale], {
    style: 'percent',
    maximumFractionDigits,
  }).format(n);
}

export interface FormatDefaults {
  separators?: Separators;
  timeZone?: string;
}

/** Hook cho component: render lại khi đổi ngôn ngữ; tenant truyền separators/timeZone. */
export function useFormat(defaults: FormatDefaults = {}) {
  const { i18n } = useTranslation();
  const locale: Locale = i18n.language === 'ja' || i18n.language === 'en' ? i18n.language : 'vi';
  const { separators, timeZone } = defaults;
  return useMemo(
    () => ({
      locale,
      date: (v: string | null | undefined) => formatDate(v, locale),
      dateTime: (v: string | null | undefined, o?: DateTimeOptions) =>
        formatDateTime(v, locale, { timeZone, ...o }),
      number: (v: string | number | null | undefined, o?: NumberOptions) =>
        formatNumber(v, locale, { separators, ...o }),
      currency: (v: string | number | null | undefined, currency: string) =>
        formatCurrency(v, currency, locale, { separators }),
      percent: (v: string | number | null | undefined, scale: 'fraction' | 'percent') =>
        formatPercent(v, scale, locale),
    }),
    [locale, separators, timeZone],
  );
}
