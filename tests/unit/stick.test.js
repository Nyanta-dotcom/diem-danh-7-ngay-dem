import { describe, it, expect } from 'vitest';
import { readStick, REACH, DEAD } from '../../src/logic/stick.js';

describe('cần gạt cảm ứng', () => {
  it('kéo ít thì chưa đi', () => {
    expect(readStick(5, 5).code).toBeNull();
    expect(readStick(DEAD - 1, 0).code).toBeNull();
  });
  it('đi theo trục kéo nhiều hơn', () => {
    expect(readStick(30, 10).code).toBe('ArrowRight');
    expect(readStick(-30, 10).code).toBe('ArrowLeft');
    expect(readStick(10, 30).code).toBe('ArrowDown');
    expect(readStick(10, -30).code).toBe('ArrowUp');
  });
  it('kéo quá 1,2 lần tầm núm là chạy', () => {
    expect(readStick(REACH, 0).run).toBe(false);
    expect(readStick(REACH * 1.3, 0).run).toBe(true);
  });
  it('núm không ra khỏi vòng', () => {
    const [x, y] = readStick(300, 400).knob;
    expect(Math.hypot(x, y)).toBeCloseTo(REACH);
    expect(readStick(20, 0).knob).toEqual([20, 0]);
  });
});
