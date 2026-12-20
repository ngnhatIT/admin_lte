import type { GridColumn } from './types';

// DG-17: UTF-8 có BOM (Excel tiếng Nhật đọc đúng), CRLF, chống CSV formula injection.
const NUMERIC = /^-?\d+(\.\d+)?$/;
const FORMULA = /^[=+\-@\t\r]/;
// U7: Excel bỏ số 0 đầu và đổi số dài sang dạng khoa học; mã toàn chữ số được xuất dạng ="…" (văn bản).
const DIGIT_CODE = /^(0\d+|\d{12,})$/;

/** UX-15: dòng đầu file export khi chạy mock. */
export const MOCK_WATERMARK = 'MOCK DATA — không dùng cho nghiệp vụ';

const quote = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);

export function csvCell(v: unknown, type: GridColumn<unknown>['type']): string {
  if (v === null || v === undefined) return '';
  let s = String(v);
  // Decimal giữ nguyên chuỗi (không mất độ chính xác) nhưng xuất dạng văn bản để Excel vùng vi-VN
  // không đọc `128.450` thành 128450; số nguyên và số âm giữ dạng số.
  if (
    (type === 'decimal' && NUMERIC.test(s) && s.includes('.')) ||
    ((type === 'code' || type === 'text') && DIGIT_CODE.test(s))
  ) {
    return quote(`="${s}"`);
  }
  // Số thật (kể cả âm) giữ nguyên; chuỗi bắt đầu bằng ký tự công thức được vô hiệu bằng dấu nháy đơn.
  if (!((type === 'number' || type === 'decimal') && NUMERIC.test(s)) && FORMULA.test(s)) {
    s = `'${s}`;
  }
  return quote(s);
}

/** `watermark` là dòng đầu file (AC-32: dữ liệu mock). */
export function toCsv<Row>(rows: Row[], columns: GridColumn<Row>[], watermark?: string): string {
  const lines = [
    ...(watermark ? [csvCell(watermark, 'text')] : []),
    columns.map((c) => csvCell(c.header, 'text')).join(','),
    ...rows.map((r) =>
      columns.map((c) => csvCell((c.exportValue ?? c.accessor)(r), c.type)).join(','),
    ),
  ];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function downloadCsv(filename: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
