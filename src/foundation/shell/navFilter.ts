import type { NavNode, NavSection } from '../platform/registry';

/** So khớp không dấu: bỏ dấu của chữ Latin, đ→d, chữ thường. Chữ Nhật giữ nguyên (cả dakuten). */
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .replace(/đ/gi, 'd')
    .toLowerCase();

/** Mục lá (có đường dẫn) trong một nhánh, theo thứ tự hiển thị. */
export const leaves = (n: NavNode): NavNode[] => [
  ...(n.to ? [n] : []),
  ...n.children.flatMap(leaves),
];

/** Giữ mục có nhãn khớp (kèm cả nhánh) hoặc có con khớp; bỏ section rỗng. */
export function filterNav(
  sections: NavSection[],
  query: string,
  label: (n: NavNode) => string,
): NavSection[] {
  const q = normalize(query.trim());
  if (!q) return sections;
  const keep = (n: NavNode): NavNode | null => {
    if (normalize(label(n)).includes(q)) return n;
    const children = n.children.map(keep).filter((c): c is NavNode => c !== null);
    return children.length ? { ...n, children } : null;
  };
  return sections
    .map((s) => ({ ...s, items: s.items.map(keep).filter((n): n is NavNode => n !== null) }))
    .filter((s) => s.items.length > 0);
}
