import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/audio/audio.js', () => ({ SOUNDS: {}, EVENTS: {}, tone() {}, noise() {}, voice() {}, setMood() {}, wantedMood: () => 'night', soundReady: () => false }));

const { createProps } = await import('../../src/systems/props.js');

// Hai lối đi ngang, nối ở hai đầu
const grid = [
  '#########',
  '#.......#',
  '#.#####.#',
  '#.......#',
  '#########',
];
const { pathStep } = createProps({ grid, ents: [], safeAt: () => false });
const from = { x: 3, y: 1 }, to = { x: 6, y: 1 }, player = { x: 4, y: 1 };

describe('đường đi tuần', () => {
  it('đường ngắn nhất xuyên qua ô người chơi', () => {
    expect(pathStep(from, to, true)).toEqual([4, 1]);
  });
  it('có ô phải tránh thì đi vòng', () => {
    expect(pathStep(from, to, true, player)).toEqual([2, 1]);
  });
  it('không còn đường vòng thì không đi', () => {
    expect(pathStep({ x: 3, y: 1 }, { x: 5, y: 1 }, true, { x: 5, y: 1 })).toBeNull();
  });
});
