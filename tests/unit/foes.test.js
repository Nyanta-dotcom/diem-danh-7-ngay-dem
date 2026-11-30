import { describe, it, expect } from 'vitest';
import { stepDelay, hpAfterHit, guardSees, sawHiding } from '../../src/logic/foes.js';
import balance from '../../src/data/balance.json' with { type: 'json' };

const T = balance.tiers;

describe('nhịp bước của phản diện', () => {
  it('đang đuổi: theo loại phản diện, không nhân hệ số đêm', () => {
    expect(stepDelay(T.normal, 'ke', true, .84)).toBe(T.normal.ke);
    expect(stepDelay(T.normal, 'mirror', true)).toBe(T.normal.mirror);
  });
  it('đi tuần: chậm hơn lúc đuổi, nhanh dần theo đêm', () => {
    const d1 = stepDelay(T.normal, 'ke', false, balance.nightSpeed[0]), d7 = stepDelay(T.normal, 'ke', false, balance.nightSpeed[6]);
    expect(d1).toBeGreaterThan(T.normal.ke);
    expect(d7).toBeLessThan(d1);
  });
});

describe('đòn đánh', () => {
  it('mức Vừa: 100 → 66 → 32 → gục (AC7)', () => {
    let hp = 100;
    hp = hpAfterHit(hp, T.normal.dmg, true); expect(hp).toBe(66);
    hp = hpAfterHit(hp, T.normal.dmg, true); expect(hp).toBe(32);
    hp = hpAfterHit(hp, T.normal.dmg, true); expect(hp).toBe(0);
  });
  it('chỗ không được chết thì còn 1 máu', () => {
    expect(hpAfterHit(20, 50, false)).toBe(1);
    expect(hpAfterHit(80, 50, false)).toBe(30);
  });
});

describe('phản diện có thấy bạn chui vào không', () => {
  const near = { type: 'ke', hunting: false, dazed: false, dist: 3, sight: 6, clear: true };
  it('trong tầm mắt, không bị che: thấy, dù nó chưa kịp đuổi', () => {
    expect(sawHiding(near)).toBe(true);
    expect(sawHiding({ ...near, dist: 6 })).toBe(true);
  });
  it('xa quá tầm nhìn hoặc bị tường che: không thấy', () => {
    expect(sawHiding({ ...near, dist: 7 })).toBe(false);
    expect(sawHiding({ ...near, clear: false })).toBe(false);
  });
  it('bị đèn pin làm lóa hoặc đang theo lon: không thấy', () => {
    expect(sawHiding({ ...near, dazed: true })).toBe(false);
  });
  it('Tiếng gõ không có mắt: chỉ biết khi đang đuổi', () => {
    expect(sawHiding({ ...near, type: 'blind' })).toBe(false);
    expect(sawHiding({ ...near, type: 'blind', hunting: true })).toBe(true);
  });
  it('đang đuổi thì luôn biết', () => {
    expect(sawHiding({ ...near, hunting: true, clear: false, dist: 20 })).toBe(true);
  });
});

describe('người đi tuần nhìn thấy', () => {
  const hall = ['##########', '#........#', '#...L....#', '##########'];
  const guard = { x: 1, y: 1, dir: [1, 0] };
  it('thấy người đứng thẳng trước mặt trong tầm đèn', () => {
    expect(guardSees(hall, guard, { x: 5, y: 1 }, 5)).toBe(true);
  });
  it('ngoài tầm đèn thì không thấy', () => {
    expect(guardSees(hall, guard, { x: 7, y: 1 }, 5)).toBe(false);
  });
  it('sau lưng không thấy, nhưng sát một ô thì thấy', () => {
    expect(guardSees(hall, { x: 5, y: 1, dir: [1, 0] }, { x: 3, y: 1 }, 5)).toBe(false);
    expect(guardSees(hall, { x: 5, y: 1, dir: [1, 0] }, { x: 4, y: 1 }, 5)).toBe(true);
  });
  it('tủ chắn tầm nhìn', () => {
    expect(guardSees(hall, { x: 1, y: 2, dir: [1, 0] }, { x: 6, y: 2 }, 6)).toBe(false);
  });
});
