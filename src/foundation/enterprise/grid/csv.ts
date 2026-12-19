import type { GridColumn } from './types';

// DG-17: UTF-8 có BOM (Excel tiếng Nhật đọc đúng), CRLF, chống CSV formula injection.
const NUMERIC = /^-?\d+(\.\d+)?$/;
const FORMULA = /^[=+\-@\t\r]/;

export function csvCell(v: unknown, type: GridColumn<unknown>['type']): string {
  if (v === null || v === undefined) return '';
  let s = String(v);
  // Số thật (kể cả âm) giữ nguyên; chuỗi bắt đầu bằng ký tự công thức được vô hiệu bằng dấu nháy đơn.
  if (!((type === 'number' || type === 'decimal') && NUMERIC.test(s)) && FORMULA.test(s)) {
    s = `'${s}`;
  }
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** `watermark` là dòng đầu file (AC-32: dữ liệu mock). */
export function toCsv<Row>(rows: Row[], columns: GridColumn<Row>[], watermark?: string): string {
  const lines = [
    ...(watermark ? [csvCell(watermark, 'text')] : []),
    columns.map((c) => csvCell(c.header, 'text')).join(','),
    ...rows.map((r) => columns.map((c) => csvCell(c.accessor(r), c.type)).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function downloadCsv(filename: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
