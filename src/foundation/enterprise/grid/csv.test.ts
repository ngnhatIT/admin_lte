import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from './csv';

describe('CSV (DG-17, AC-32)', () => {
  it('vô hiệu công thức, giữ số âm và mã số 0 đầu', () => {
    expect(csvCell('=HYPERLINK("x")', 'text')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('@cmd', 'text')).toBe("'@cmd");
    expect(csvCell('-5', 'number')).toBe('-5');
    expect(csvCell('-5.20', 'text')).toBe("'-5.20");
    expect(csvCell(null, 'text')).toBe('');
  });
  it('U7: mã số 0 đầu và decimal xuất dạng văn bản để Excel không đổi giá trị', () => {
    expect(csvCell('0000021813', 'code')).toBe('"=""0000021813"""');
    expect(csvCell('00123', 'text')).toBe('"=""00123"""');
    expect(csvCell('128.450', 'decimal')).toBe('"=""128.450"""');
    expect(csvCell('-5.20', 'decimal')).toBe('"=""-5.20"""');
    expect(csvCell('42', 'decimal')).toBe('42');
    // decimal không phải số (có dấu ") không được bọc ="…" làm hỏng chuỗi/công thức
    expect(csvCell('1."+cmd', 'decimal')).toBe('"1.""+cmd"');
    expect(csvCell('=1.5', 'decimal')).toBe("'=1.5");
    expect(csvCell('Z0012', 'code')).toBe('Z0012');
  });
  it('U7: exportValue thay accessor (nhãn đã dịch thay mã thô)', () => {
    const cols = [
      {
        id: 's',
        header: 'Trạng thái',
        type: 'enum' as const,
        accessor: (r: string) => r,
        exportValue: (r: string) => `Nhãn ${r}`,
      },
    ];
    expect(toCsv(['active'], cols)).toBe('\uFEFFTrạng thái\r\nNhãn active\r\n');
  });
  it('BOM, CRLF, watermark ở dòng đầu, dấu phẩy và xuống dòng được bọc nháy', () => {
    const cols = [{ id: 'n', header: 'Tên', type: 'text' as const, accessor: (r: string) => r }];
    expect(toCsv(['a,b', '山田\nX'], cols, '[MOCK]')).toBe(
      '\uFEFF[MOCK]\r\nTên\r\n"a,b"\r\n"山田\nX"\r\n',
    );
  });
});
