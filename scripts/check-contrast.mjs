// DS-14: kiểm contrast WCAG 2.x cho các cặp trong tokens.json, cả light và dark.
import { MODES, tokens } from './lib.mjs';

const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (hex) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

let fail = 0;
for (const mode of MODES) {
  for (const [fg, bg, min] of tokens.contrast) {
    const r = ratio(tokens.color[fg][mode], tokens.color[bg][mode]);
    if (r < min) {
      fail++;
      console.error(`FAIL ${mode}: ${fg} / ${bg} = ${r.toFixed(2)} < ${min}`);
    }
  }
}
console.log(`contrast: ${tokens.contrast.length * MODES.length} cặp, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
