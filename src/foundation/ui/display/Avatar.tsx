import clsx from 'clsx';
import { SOLID_TONES, solidCls } from './solidTones';

export interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const CJK = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const first = (w: string) => seg.segment(w)[Symbol.iterator]().next().value?.segment ?? '';

/** Chữ cái đầu của từ đầu và từ cuối; tên CJK chỉ một ký tự. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const a = first(words[0]!);
  if (CJK.test(a) || words.length === 1) return a.toUpperCase();
  return (a + first(words[words.length - 1]!)).toUpperCase();
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7);
const sizeCls = { sm: 'size-7 text-xs', md: 'size-9 text-sm', lg: 'size-16 text-xl' };

/** Ảnh đại diện; thường đứng cạnh tên nên phần chữ cái là aria-hidden. */
export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const cls = clsx('shrink-0 rounded-full', sizeCls[size], className);
  if (src) return <img data-avatar src={src} alt="" className={clsx(cls, 'object-cover')} />;
  const tone = SOLID_TONES[hash(name) % SOLID_TONES.length]!;
  return (
    <span
      data-avatar
      aria-hidden
      className={clsx(cls, solidCls[tone], 'inline-grid place-items-center font-semibold')}
    >
      {initials(name)}
    </span>
  );
}
