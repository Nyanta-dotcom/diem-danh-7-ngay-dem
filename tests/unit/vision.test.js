import { describe, it, expect } from 'vitest';
import { opaque, castRay, canSee, castCone, stepAimAngle } from '../../src/logic/vision.js';

const room = [
  '#########',
  '#.......#',
  '#...L...#',
  '#.......#',
  '#########',
];

describe('vật chắn ánh sáng', () => {
  it('tường, tủ chắn; sàn không; ngoài bản đồ tính là chắn', () => {
    expect(opaque(room, 0, 0)).toBe(true);
    expect(opaque(room, 4, 2)).toBe(true);
    expect(opaque(room, 2, 2)).toBe(false);
    expect(opaque(room, -1, 2)).toBe(true);
    expect(opaque(room, 2, 99)).toBe(true);
  });
});

describe('đường nhìn', () => {
  it('cùng phòng không vướng gì thì thấy', () => {
    expect(canSee(room, { x: 1, y: 1 }, { x: 7, y: 1 })).toBe(true);
  });
  it('tủ ở giữa thì không thấy', () => {
    expect(canSee(room, { x: 2, y: 2 }, { x: 6, y: 2 })).toBe(false);
  });
  it('nhìn thấy mặt tường chắn', () => {
    expect(canSee(room, { x: 1, y: 1 }, { x: 4, y: 2 })).toBe(true);
  });
  it('hai chiều như nhau', () => {
    for (const [a, b] of [[{ x: 1, y: 1 }, { x: 7, y: 3 }], [{ x: 2, y: 2 }, { x: 6, y: 2 }], [{ x: 1, y: 3 }, { x: 7, y: 1 }]])
      expect(canSee(room, a, b)).toBe(canSee(room, b, a));
  });
});

describe('tia sáng', () => {
  it('dừng ở tường, lấn vào mặt tường một chút', () => {
    const d = castRay(room, 1.5, 1.5, 0, 20);   // sang phải: tường ở x = 8
    expect(d).toBeGreaterThan(6.5);
    expect(d).toBeLessThan(8);
  });
  it('không vượt quá tầm', () => {
    expect(castRay(room, 1.5, 1.5, 0, 3)).toBe(3);
  });
});

describe('nón đèn pin và góc xoay mượt', () => {
  it('castCone trả về đủ số tia nằm trong góc rọi và bị tủ chặn', () => {
    const rays = castCone(room, 1.5, 2.5, 0, 0.4, 8, 9);
    expect(rays).toHaveLength(9);
    // Tia chính giữa (góc 0) bị tủ 'L' ở (4, 2) chặn trước 4 ô
    const center = rays[4];
    expect(center.angle).toBeCloseTo(0, 5);
    expect(center.dist).toBeLessThan(3.5);
  });
  it('stepAimAngle xoay theo cung ngắn nhất qua biên PI/-PI', () => {
    const next = stepAimAngle(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
    // Khoảng cách ngắn nhất là +0.2 rad -> tiến 0.1 rad -> ~PI (hoặc -PI)
    expect(Math.abs(Math.abs(next) - Math.PI)).toBeLessThan(0.05);
  });
});
