import { describe, it, expect } from 'vitest';
import * as B from '../../src/logic/breath.js';
import { makeRng } from '../../src/logic/rng.js';
import balance from '../../src/data/balance.json' with { type: 'json' };

const rule = balance.breath.normal;
const round = (kind, need = rule.need) => { const h = B.newRound(kind, rule, need); B.nextStage(h, makeRng(1)); return h; };
const skipReady = h => B.tick(h, h.wait + 1);

describe('nín thở: chuẩn bị', () => {
  it('lúc chuẩn bị bấm không tính, đồng hồ chưa chạy', () => {
    const h = round('bar');
    expect(B.press(h)).toBeNull();
    B.tick(h, 100);
    expect(h.t).toBe(0);
  });
});

describe('thanh lực', () => {
  it('lần đầu vùng xanh ở giữa: vạch ở giữa là trúng, ở mép là trượt', () => {
    const h = round('bar'); skipReady(h);
    h.phase = .5; expect(B.press(h)).toBe(true);
    h.phase = 0; expect(B.press(h)).toBe(false);
  });
  it('vạch chạy qua lại đều 0..1..0', () => {
    const h = round('bar');
    for (const [p, x] of [[0, 0], [.5, .5], [1, 1], [1.5, .5], [1.9, .1]]) { h.phase = p; expect(B.barPos(h)).toBeCloseTo(x); }
  });
  it('trúng thì vùng xanh nhỏ lại và lệch khỏi giữa', () => {
    const h = round('bar'); const first = h.half;
    expect(B.result(h, true)).toBe('next');
    B.nextStage(h, makeRng(2));
    expect(h.half).toBeLessThan(first);
    expect(h.mid).not.toBe(.5);
    expect(h.mid - h.half).toBeGreaterThan(0);
    expect(h.mid + h.half).toBeLessThan(1);
  });
  it('lần cuối dùng đúng cỡ nhỏ nhất trong balance.json', () => {
    const h = round('bar');
    h.hits = h.need - 1;
    B.nextStage(h, makeRng(3));
    expect(h.half).toBeCloseTo(rule.bar.half[1]);
  });
});

describe('vòng củ hành', () => {
  it('khoảng cách góc tính vòng qua 0 đúng', () => {
    const h = round('rings');
    h.mid = .05; h.angle = Math.PI * 2 - .05;
    expect(B.ringGap(h)).toBeCloseTo(.1);
  });
  it('trúng thì vòng trong quay ngược chiều', () => {
    const h = round('rings'); skipReady(h);
    const a = h.angle; B.tick(h, 100); const cw = h.angle - a;
    B.result(h, true); B.nextStage(h, makeRng(4));
    const b = h.angle; B.tick(h, 100);
    expect(Math.sign(h.angle - b)).toBe(-Math.sign(cw));
  });
});

describe('mũi tên', () => {
  it('mỗi lượt dài thêm một mũi tên, theo balance.json', () => {
    const h = round('arrows');
    expect(h.keys).toHaveLength(rule.arrows.len[0]);
    B.result(h, true); B.nextStage(h, makeRng(5));
    expect(h.keys).toHaveLength(rule.arrows.len[1]);
  });
  it('bấm đúng hết dãy là xong, sai một phím là trượt', () => {
    const h = round('arrows'); skipReady(h);
    for (let i = 0; i < h.keys.length - 1; i++) expect(B.arrow(h, h.keys[i])).toBe('step');
    expect(B.arrow(h, h.keys.at(-1))).toBe('done');
    const g = round('arrows'); skipReady(g);
    const wrong = B.ARROWS.find(k => k !== g.keys[0]);
    expect(B.arrow(g, wrong)).toBe('wrong');
  });
  it('hết giờ một lượt thì tính là trượt', () => {
    const h = round('arrows'); skipReady(h);
    expect(B.tick(h, h.left + 1)).toBe('miss');
  });
});

describe('thắng thua', () => {
  it('đủ số lần trúng là thoát', () => {
    const h = round('bar');
    for (let i = 0; i < h.need - 1; i++) expect(B.result(h, true)).toBe('next');
    expect(B.result(h, true)).toBe('win');
  });
  it('sai quá số lần cho phép là bị lôi ra', () => {
    const h = round('bar');
    for (let i = 0; i < rule.spare; i++) expect(B.result(h, false)).toBe('again');
    expect(B.result(h, false)).toBe('lose');
  });
  it('quá giờ cả trò là thua', () => {
    const h = round('rings'); skipReady(h);
    expect(B.tick(h, rule.limit + 1)).toBe('timeout');
  });
});
