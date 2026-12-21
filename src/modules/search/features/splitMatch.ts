// Cùng quy tắc với backend mock (`norm` ở src/mocks/handlers/search.ts): bỏ dấu, đ → d, không phân biệt hoa thường.
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

export interface MatchPart {
  text: string;
  match: boolean;
}

/** Tách `text` thành các phần khớp / không khớp từ khóa `q` để tô sáng; chữ gốc giữ nguyên. */
export function splitMatch(text: string, q: string): MatchPart[] {
  const needle = norm(q.trim());
  if (!needle) return [{ text, match: false }];
  // Chuẩn hóa từng ký tự và nhớ vị trí gốc của nó, vì bỏ dấu làm lệch chỉ số.
  let hay = '';
  const at: number[] = [];
  let i = 0;
  for (const ch of text) {
    const n = norm(ch);
    for (let k = 0; k < n.length; k++) at.push(i);
    hay += n;
    i += ch.length;
  }
  const parts: MatchPart[] = [];
  let done = 0;
  let from = 0;
  for (;;) {
    const hit = hay.indexOf(needle, from);
    if (hit < 0) break;
    // Kết thúc ở ranh giới ký tự gốc (một ký tự gốc có thể chuẩn hóa thành nhiều đơn vị).
    let end = hit + needle.length;
    while (end < at.length && at[end] === at[end - 1]) end++;
    const start = at[hit]!;
    const stop = end < at.length ? at[end]! : text.length;
    if (start > done) parts.push({ text: text.slice(done, start), match: false });
    parts.push({ text: text.slice(start, stop), match: true });
    done = stop;
    from = end;
  }
  if (done < text.length) parts.push({ text: text.slice(done), match: false });
  return parts;
}
