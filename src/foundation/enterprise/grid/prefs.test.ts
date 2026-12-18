import { beforeEach, describe, expect, it } from 'vitest';
import { readGridPrefs, resetGridPrefs, writeGridPrefs } from './prefs';

const IDS = ['a', 'b', 'c'];
beforeEach(() => localStorage.clear());

describe('grid prefs (DG-08)', () => {
  it('mặc định khi chưa có', () => {
    expect(readGridPrefs('g', IDS, ['a'], ['c'])).toEqual({ hidden: ['c'], density: null });
  });
  it('bỏ column ID không còn tồn tại và cột required', () => {
    writeGridPrefs('g', { hidden: ['b', 'gone', 'a'], density: 'compact' });
    expect(readGridPrefs('g', IDS, ['a'], [])).toEqual({ hidden: ['b'], density: 'compact' });
  });
  it('sai version hoặc JSON hỏng → mặc định', () => {
    localStorage.setItem('eaf.grid.g', JSON.stringify({ v: 99, hidden: ['b'] }));
    expect(readGridPrefs('g', IDS, [], []).hidden).toEqual([]);
    localStorage.setItem('eaf.grid.g', '{oops');
    expect(readGridPrefs('g', IDS, [], []).density).toBeNull();
  });
  it('reset xóa preference', () => {
    writeGridPrefs('g', { hidden: ['b'], density: 'comfortable' });
    resetGridPrefs('g');
    expect(readGridPrefs('g', IDS, [], [])).toEqual({ hidden: [], density: null });
  });
});
