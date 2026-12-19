import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from './csv';

describe('CSV (DG-17, AC-32)', () => {
  it('vô hiệu công thức, giữ số âm và mã số 0 đầu', () => {
    expect(csvCell('=HYPERLINK("x")', 'text')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('@cmd', 'text')).toBe("'@cmd");
    expect(csvCell('-5.20', 'decimal')).toBe('-5.20');
    expect(csvCell('-5.20', 'text')).toBe("'-5.20");
    expect(csvCell('00123', 'code')).toBe('00123');
    expect(csvCell(null, 'text')).toBe('');
  });
  it('BOM, CRLF, watermark ở dòng đầu, dấu phẩy và xuống dòng được bọc nháy', () => {
    const cols = [{ id: 'n', header: 'Tên', type: 'text' as const, accessor: (r: string) => r }];
    expect(toCsv(['a,b', '山田\nX'], cols, '[MOCK]')).toBe(
      '\uFEFF[MOCK]\r\nTên\r\n"a,b"\r\n"山田\nX"\r\n',
    );
  });
});
