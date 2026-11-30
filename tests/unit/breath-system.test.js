import { describe, it, expect, vi } from 'vitest';

// Phần tiếng cần trình duyệt: thay bằng đồ giả
vi.mock('../../src/audio/audio.js', () => ({ SOUNDS: { knock() {}, bad() {}, blip() {} }, tone() {} }));

const { createBreath } = await import('../../src/systems/breath.js');

// Bộ máy giả vừa đủ cho một lượt nín thở khi nó đã thấy bạn chui vào chỗ trốn
function game() {
  const api = {
    held: new Set(), holding: null, hidden: true, hurtUntil: 5, breathAfter: 0,
    stalker: { sawHide: true }, tier: () => 'normal', nightNo: () => 1,
    backOff: vi.fn(), hurt: vi.fn(), toast: () => {},
  };
  return { api, breath: createBreath(api) };
}
// Trò mũi tên: dãy phím biết trước nên thắng, thua theo ý được
function play(api, breath, right) {
  breath.startBreath('arrows');
  breath.breathTick(api.holding.wait + 1);
  while (api.holding) {
    const want = api.holding.keys[api.holding.done];
    breath.breathArrow(right ? want : ['ArrowUp', 'ArrowDown'].find(k => k !== want));
  }
}

describe('sau trò nín thở', () => {
  it('thắng: nó lùi đi và quên là đã thấy bạn chui vào', () => {
    const { api, breath } = game();
    play(api, breath, true);
    expect(api.backOff).toHaveBeenCalledOnce();
    expect(api.stalker.sawHide).toBe(false);
    expect(api.hidden).toBe(true);
    expect(api.breathAfter).toBeGreaterThan(performance.now() + 6000);
  });
  it('thua: bị lôi ra và ăn đòn', () => {
    const { api, breath } = game();
    play(api, breath, false);
    expect(api.hidden).toBe(false);
    expect(api.hurt).toHaveBeenCalledOnce();
    expect(api.backOff).not.toHaveBeenCalled();
  });
});
