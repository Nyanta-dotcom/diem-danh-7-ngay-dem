import { describe, it, expect } from 'vitest';
import { mergeClear } from '../../src/core/save.js';

describe('ghi nhận phá đảo', () => {
  it('lần đầu: tạo hồ sơ mới', () => {
    expect(mergeClear({}, { ending: 2, rank: 'B', pages: [1, 3], docs: ['a'] }))
      .toEqual({ endings: [2], pages: [1, 3], docs: ['a'], best: 'B' });
  });
  it('gộp không trùng, kết thúc xếp tăng dần', () => {
    const c = mergeClear({ endings: [3], pages: [1], docs: ['a'], best: 'C' }, { ending: 1, rank: 'A', pages: [1, 2], docs: ['a', 'b'] });
    expect(c).toEqual({ endings: [1, 3], pages: [1, 2], docs: ['a', 'b'], best: 'A' });
  });
  it('giữ hạng cao nhất, không tụt khi lần sau kém hơn', () => {
    expect(mergeClear({ best: 'S', endings: [1] }, { ending: 2, rank: 'C' }).best).toBe('S');
  });
  it('không sửa hồ sơ cũ truyền vào', () => {
    const old = { endings: [1], pages: [], docs: [], best: 'B' };
    mergeClear(old, { ending: 4, rank: 'A' });
    expect(old).toEqual({ endings: [1], pages: [], docs: [], best: 'B' });
  });
});
