import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/audio/audio.js', () => ({ SOUNDS: { knock() {}, bad() {}, step() {}, scare() {} }, voice() {}, soundReady: () => false, setMood() {} }));

const { createFoes } = await import('../../src/systems/foes.js');

// Một hành lang dài, người chơi núp ở đầu trái, phản diện đứng sát bên
function game() {
  const grid = ['#'.repeat(30), `#${'.'.repeat(28)}#`, '#'.repeat(30)];
  const stalker = { x: 4, y: 1, hunting: false, memory: 999, lunge: {}, sawHide: true, stunned: 0, goal: [3, 1] };
  const api = {
    grid, stalker, twin: null, player: { x: 2, y: 1 }, hidden: true, searched: 0,
    campusMode: false, safeAt: () => false, ents: [], setMood() {}, toast() {},
    walkable: (x, y) => grid[y] && grid[y][x] === '.',
  };
  return { api, foes: createFoes(api) };
}

describe('lục hụt chỗ núp', () => {
  it('đứng yên tại chỗ nghe ngóng, không bị dời đi', () => {
    const { api, foes } = game();
    foes.passBy();
    expect([api.stalker.x, api.stalker.y]).toEqual([4, 1]);
    expect(api.stalker.stunned).toBeGreaterThan(performance.now() + 1500);
    expect(api.stalker).toMatchObject({ hunting: false, memory: 0, lunge: null, sawHide: false });
    expect(api.searched).toBeGreaterThan(performance.now() + 29_000);
    expect(api.searched).toBeLessThanOrEqual(performance.now() + 30_000);
  });
  it('rồi đi tuần ra xa chỗ núp ít nhất 8 ô', () => {
    for (let i = 0; i < 50; i++) {
      const { api, foes } = game();
      foes.passBy();
      const [x, y] = api.stalker.goal;
      expect(Math.abs(x - api.player.x) + Math.abs(y - api.player.y)).toBeGreaterThanOrEqual(8);
    }
  });
});
