import { describe, it, expect } from 'vitest';
import { makeRng, seed, rand, currentSeed, seedFromUrl } from '../../src/logic/rng.js';
import { Story } from './load.js';

describe('random có seed', () => {
  it('cùng seed ra cùng dãy, khác seed ra dãy khác', () => {
    const a = makeRng(42), b = makeRng(42), c = makeRng(43);
    const xs = Array.from({ length: 20 }, a), ys = Array.from({ length: 20 }, b), zs = Array.from({ length: 20 }, c);
    expect(xs).toEqual(ys);
    expect(xs).not.toEqual(zs);
  });
  it('luôn nằm trong [0, 1) và chia đều', () => {
    const r = makeRng(7), buckets = Array(10).fill(0);
    for (let i = 0; i < 20000; i++) { const x = r(); expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); buckets[x * 10 | 0]++; }
    for (const n of buckets) expect(n).toBeGreaterThan(1700), expect(n).toBeLessThan(2300);
  });
  it('đặt lại seed thì dãy chạy lại từ đầu', () => {
    seed(123); const first = [rand(), rand(), rand()];
    seed(123); expect([rand(), rand(), rand()]).toEqual(first);
    expect(currentSeed()).toBe(123);
  });
  it('đọc ?seed= trên địa chỉ', () => {
    expect(seedFromUrl('?seed=987')).toBe(987);
    expect(seedFromUrl('?touch&seed=5')).toBe(5);
    expect(seedFromUrl('?touch')).toBeNull();
    expect(seedFromUrl('?seed=abc')).toBeNull();
  });
});

describe('lượt chơi theo seed', () => {
  it('cùng seed thì cùng mật mã, dù dãy chạy chung đang ở đâu', () => {
    const a = Story.newState(2024);
    rand(); rand();
    const b = Story.newState(2024);
    expect(b.codes).toEqual(a.codes);
    expect(a.seed).toBe(2024);
  });
  it('khác seed thì mật mã khác', () => {
    const codes = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(Story.newState(i + 1).codes)));
    expect(codes.size).toBe(30);
  });
});
