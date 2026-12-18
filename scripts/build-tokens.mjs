// Sinh CSS variables + Tailwind theme từ tokens.json. Không sửa tay file đầu ra.
import { writeFileSync } from 'node:fs';
import { MODES, tokens } from './lib.mjs';

const names = Object.keys(tokens.color);
const vars = (mode) => names.map((n) => `  --${n}: ${tokens.color[n][mode]};`).join('\n');

const css = `/* GENERATED từ docs/design-system/tokens.json bởi scripts/build-tokens.mjs. Không sửa tay. */
:root,
:root[data-theme='light'] {
  color-scheme: light;
${vars('light')}
}

:root[data-theme='dark'] {
  color-scheme: dark;
${vars('dark')}
}

/* Trước khi JS áp data-theme: theo hệ điều hành */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
    color-scheme: dark;
${vars('dark').replaceAll('\n', '\n  ')}
  }
}

/* Chỉ token ngữ nghĩa; bỏ palette mặc định của Tailwind (DS-01) */
@theme inline {
  --color-*: initial;
${names.map((n) => `  --color-${n}: var(--${n});`).join('\n')}
}
`;
writeFileSync(
  new URL('../src/foundation/design-system/tokens.generated.css', import.meta.url),
  css,
);
console.log(`tokens: ${names.length} token x ${MODES.length} theme`);
