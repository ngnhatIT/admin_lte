import { expect, test } from 'vitest';
import { splitMatch } from './splitMatch';

test('có dấu: từ khóa không dấu, chữ thường vẫn khớp phần có dấu và giữ nguyên chữ gốc', () => {
  expect(splitMatch('Nguyễn Văn An', 'nguyen')).toEqual([
    { text: 'Nguyễn', match: true },
    { text: ' Văn An', match: false },
  ]);
  expect(splitMatch('Đỗ Đức', 'do')).toEqual([
    { text: 'Đỗ', match: true },
    { text: ' Đức', match: false },
  ]);
});

test('không khớp hoặc từ khóa rỗng: một phần duy nhất, không tô', () => {
  expect(splitMatch('Trần Thị B', 'xyz')).toEqual([{ text: 'Trần Thị B', match: false }]);
  expect(splitMatch('Trần Thị B', '  ')).toEqual([{ text: 'Trần Thị B', match: false }]);
});

test('khớp nhiều lần', () => {
  expect(splitMatch('Lan Anh Lan', 'lan')).toEqual([
    { text: 'Lan', match: true },
    { text: ' Anh ', match: false },
    { text: 'Lan', match: true },
  ]);
});

test('ký tự Nhật', () => {
  expect(splitMatch('山田 太郎', '太郎')).toEqual([
    { text: '山田 ', match: false },
    { text: '太郎', match: true },
  ]);
});

test('chuỗi gốc ở dạng tách dấu (NFD): dấu đi cùng chữ cái được tô, không bị cắt rời', () => {
  expect(splitMatch('a\u0301b', 'a')).toEqual([
    { text: 'a\u0301', match: true },
    { text: 'b', match: false },
  ]);
});
