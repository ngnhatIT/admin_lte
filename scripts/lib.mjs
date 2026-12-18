import { readFileSync } from 'node:fs';

export const tokens = JSON.parse(
  readFileSync(new URL('../docs/design-system/tokens.json', import.meta.url), 'utf8'),
);
export const MODES = ['light', 'dark'];
