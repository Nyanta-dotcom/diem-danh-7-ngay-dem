// Ràng buộc cân bằng: sửa balance.json sai luật thì test báo ngay.
import { describe, it, expect } from 'vitest';
import balance from '../../src/data/balance.json' with { type: 'json' };
import { rankScore, rankOf } from '../../src/logic/rank.js';

const LEVELS = ['easy', 'normal', 'nightmare'];
const { player: P, tiers: T, breath: B } = balance;
const hitsToDown = dmg => Math.ceil(balance.newRun.hp / dmg);

describe('tốc độ', () => {
  // Hệ số theo đêm (nightSpeed) chỉ áp vào lúc đi tuần, không áp vào lúc đuổi
  it('chạy thoát được phản diện đang đuổi, đi bộ thì không (AC8), ở mọi mức', () => {
    for (const lv of LEVELS) for (const who of ['ke', 'blind', 'mirror']) {
      expect(T[lv][who], lv).toBeGreaterThan(P.runMs);
      expect(T[lv][who], lv).toBeLessThan(P.walkMs);
    }
  });
  it('đêm sau không chậm hơn đêm trước', () => {
    const s = balance.nightSpeed;
    expect(s).toHaveLength(7);
    for (let i = 1; i < s.length; i++) expect(s[i]).toBeLessThanOrEqual(s[i - 1]);
  });
});

describe('máu', () => {
  it('mức Vừa gục sau đúng 3 đòn (AC7); Dễ 4, Ác mộng 2', () => {
    expect(hitsToDown(T.easy.dmg)).toBe(4);
    expect(hitsToDown(T.normal.dmg)).toBe(3);
    expect(hitsToDown(T.nightmare.dmg)).toBe(2);
  });
});

describe('mức khó hơn không dễ hơn ở chỉ số nào', () => {
  const pairs = [['easy', 'normal'], ['normal', 'nightmare']];
  it('phản diện', () => {
    for (const [a, b] of pairs) {
      for (const k of ['dmg', 'sight', 'memory', 'snuff', 'eye']) expect(T[b][k], `${b}.${k}`).toBeGreaterThanOrEqual(T[a][k]);
      for (const k of ['ke', 'blind', 'mirror', 'patrol', 'delay', 'snuffEvery', 'guard']) expect(T[b][k], `${b}.${k}`).toBeLessThanOrEqual(T[a][k]);
    }
  });
  it('nín thở', () => {
    for (const [a, b] of pairs) {
      expect(B[b].need).toBeGreaterThanOrEqual(B[a].need);
      expect(B[b].spare).toBeLessThanOrEqual(B[a].spare);
      expect(B[b].limit).toBeLessThanOrEqual(B[a].limit);
      expect(B[b].arrows.each).toBeLessThanOrEqual(B[a].arrows.each);
      for (const g of ['bar', 'rings']) {
        expect(B[b][g].half[0]).toBeLessThanOrEqual(B[a][g].half[0]);
        expect(B[b][g].ms[0]).toBeLessThanOrEqual(B[a][g].ms[0]);
      }
    }
  });
  it('giờ giải đố trong đêm', () => {
    const s = balance.puzzleSeconds;
    expect(s.normal).toBeLessThanOrEqual(s.easy);
    expect(s.nightmare).toBeLessThanOrEqual(s.normal);
  });
});

describe('nín thở tự nó hợp lý', () => {
  it('lần sau khó hơn lần đầu, vùng xanh không âm', () => {
    for (const lv of LEVELS) for (const g of ['bar', 'rings']) {
      const { half, ms } = B[lv][g];
      expect(half[1]).toBeLessThanOrEqual(half[0]);
      expect(ms[1]).toBeLessThanOrEqual(ms[0]);
      expect(half[1]).toBeGreaterThan(0);
    }
  });
  it('mũi tên dài dần, đủ lượt cho số lần cần trúng', () => {
    for (const lv of LEVELS) {
      const { len } = B[lv].arrows;
      for (let i = 1; i < len.length; i++) expect(len[i]).toBeGreaterThan(len[i - 1]);
      expect(len.length).toBeGreaterThanOrEqual(B[lv].need);
    }
  });
});

describe('xếp hạng', () => {
  it('lượt chơi sạch, kết thật, có phòng bí mật được S', () => {
    expect(rankOf(rankScore({ ending: 1, secret: true, docs: 0, mins: 50 }))).toBe('S');
  });
  it('mỗi lần chết, lần lưu, phút chơi quá giờ đều trừ điểm', () => {
    const base = rankScore({ ending: 2, mins: 30 });
    expect(rankScore({ ending: 2, mins: 30, deaths: 1 })).toBeLessThan(base);
    expect(rankScore({ ending: 2, mins: 30, saves: 1 })).toBeLessThan(base);
    expect(rankScore({ ending: 2, mins: 120 })).toBeLessThan(base);
  });
  it('ngưỡng hạng', () => {
    expect([100, 99, 85, 84, 70, 69].map(rankOf)).toEqual(['S', 'A', 'A', 'B', 'B', 'C']);
  });
  it('giống hệt công thức cũ trước khi tách ra', () => {
    const old = ({ deaths, saves, docs, ending, secret, mins, nightmare }) => {
      let s = (secret ? 10 : 0) + 100 - 5 * deaths - 3 * saves + 4 * docs + (ending === 1 ? 10 : 0) - Math.max(0, Math.floor((mins - 60) / 2));
      return nightmare ? s + 15 : s;
    };
    for (let i = 0; i < 300; i++) {
      const c = { deaths: i % 7, saves: i % 5, docs: i % 9, ending: 1 + i % 4, secret: i % 3 === 0, mins: (i * 7) % 180, nightmare: i % 2 === 0 };
      expect(rankScore(c)).toBe(old(c));
    }
  });
});
