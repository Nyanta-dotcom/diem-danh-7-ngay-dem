import { describe, it, expect } from 'vitest';
import { Story, Campus } from './load.js';

describe('bản đồ', () => {
  it('mỗi phòng 20 x 13 ô', () => {
    for (const [name, rows] of Object.entries(Story.MAPS)) {
      expect(rows, name).toHaveLength(13);
      for (const r of rows) expect(r, name).toHaveLength(20);
    }
  });
  it('khuôn viên trường 66 x 41 ô (tính cả đường và sông)', () => {
    const g = Campus.grid(Story.MAPS);
    expect(g).toHaveLength(41);
    for (const r of g) expect(r).toHaveLength(66);
  });
  // Đi từ ô [x, y], không bước vào các ô trong shut: tới được những khu nào
  const zonesFrom = (start, shut = []) => {
    const g = Campus.grid(Story.MAPS), closed = new Set(shut.map(String)), seen = new Set([String(start)]), queue = [start], out = new Set();
    while (queue.length) {
      const [x, y] = queue.shift();
      out.add(Campus.zoneAt(x, y));
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = String([x + dx, y + dy]);
        if (g[y + dy]?.[x + dx] === '.' && !closed.has(k) && !seen.has(k)) { seen.add(k); queue.push([x + dx, y + dy]); }
      }
    }
    return out;
  };
  const inYard = [Campus.ZONES.yard.ox + 9, Campus.ZONES.yard.oy + 8];
  const latches = Campus.SHORTCUTS.flatMap(sc => sc.cells);

  it('mỗi lối đi nối đúng hai khu, cửa vẽ nằm trên lối đi', () => {
    for (const [x1, y1, x2, y2] of Campus.PATHS) expect(Campus.zoneAt(x1, y1), `${x1},${y1}`).not.toBe(Campus.zoneAt(x2, y2));
    const g = Campus.grid(Story.MAPS);
    for (const [axis, x, y, len] of Campus.DOORWAYS) for (let i = 0; i < len; i++) expect(g[y + (axis === 'v' ? i : 0)][x + (axis === 'h' ? i : 0)], `${x},${y}`).toBe('.');
  });
  it('chưa mở lối tắt nào vẫn tới được cả chín khu', () => {
    expect([...zonesFrom(inYard, latches)].sort()).toEqual(Object.keys(Campus.ZONES).sort());
  });
  it('thư viện khóa thì không lọt vào được, kể cả khi mọi lối tắt đã mở', () => {
    expect(zonesFrom(inYard, Campus.GATES.library.map(([x, y]) => [x, y])).has('library')).toBe(false);
  });
  it('từ cổng trường đi thẳng một mạch tới sân sau', () => {
    const g = Campus.grid(Story.MAPS), { ox, oy } = Campus.ZONES.yard, end = Campus.ZONES.saubai.oy + 1;
    for (let y = oy + 1; y <= end; y++) for (const x of [ox + 9, ox + 10]) expect(g[y][x], `${x},${y}`).toBe('.');
  });
  it('mỗi lối tắt rút ngắn được đường vòng', () => {
    const g = Campus.grid(Story.MAPS);
    const steps = (a, b, shut) => { const closed = new Set(shut.map(String)), d = new Map([[String(a), 0]]), queue = [a]; while (queue.length) { const [x, y] = queue.shift(); if (x === b[0] && y === b[1]) return d.get(String(b)); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = String([x + dx, y + dy]); if (g[y + dy]?.[x + dx] === '.' && !closed.has(k) && !d.has(k)) { d.set(k, d.get(String([x, y])) + 1); queue.push([x + dx, y + dy]); } } } return Infinity; };
    for (const sc of Campus.SHORTCUTS) { const [x, y] = sc.cells[0]; expect(steps([x, y - 1], [x, y + 1], sc.cells), sc.id).toBeGreaterThan(20); }
  });
  it('lối tắt và chữ ẩn nằm trên sàn', () => {
    const g = Campus.grid(Story.MAPS);
    for (const sc of Campus.SHORTCUTS) for (const [x, y] of sc.cells) expect(g[y][x], sc.id).toBe('.');
    for (const [zone, x, y] of Campus.HIDDEN) {
      const z = Campus.ZONES[zone];
      expect(g[z.oy + y][z.ox + x], zone).toBe('.');
    }
  });
});

describe('lượt chơi mới', () => {
  it('bắt đầu đúng chỉ số', () => {
    const s = Story.newState();
    expect(s).toMatchObject({ hp: 100, battery: 50, saves: 2, savesUsed: 0, deaths: 0, trust: 5, mode: 'normal' });
    expect(s.items).toEqual({ med: 1, can: 1 });
  });

  it('mật mã mỗi lượt luôn hợp lệ', () => {
    for (let i = 0; i < 300; i++) {
      const c = Story.newState().codes;
      expect(c.staff).toMatch(/^07\d\d$/);
      expect(Number(c.staff.slice(2))).toBeGreaterThanOrEqual(11);
      expect([...c.seats].sort()).toEqual(['Duy Anh', 'Huy', 'Nhiên', 'Phú', 'Triết']);
      expect([...c.order].sort()).toEqual(['sw_g', 'sw_r', 'sw_y']);
      expect(['Phát', 'Lộc']).toContain(c.holder);
      expect(c.tune).toHaveLength(5);
      for (const n of c.tune) expect(n).toBeGreaterThanOrEqual(0), expect(n).toBeLessThan(7);
      expect(c.locker[0]).toBeGreaterThanOrEqual(1); expect(c.locker[0]).toBeLessThanOrEqual(6);
      expect(c.locker[1]).toBeGreaterThanOrEqual(10); expect(c.locker[1]).toBeLessThan(60);
      expect(c.latch).toBeGreaterThanOrEqual(0); expect(c.latch).toBeLessThan(4);
    }
  });

  it('mật mã đổi giữa các lượt', () => {
    const seen = new Set(Array.from({ length: 50 }, () => Story.newState().codes.staff));
    expect(seen.size).toBeGreaterThan(10);
  });
});

describe('nút debug nhảy đêm', () => {
  it('càng về sau càng có nhiều chứng cứ mang theo', () => {
    let before = -1;
    for (let n = 0; n < 7; n++) {
      const s = Story.debugState(n);
      expect(s.battery).toBe(100);
      expect(s.clues.length).toBeGreaterThanOrEqual(before);
      before = s.clues.length;
    }
  });
  it('bảng đáp án có đủ 7 đêm và phần bẫy', () => {
    const a = Story.answers(Story.newState());
    expect(a.map(r => r[0])).toEqual(['Đêm 1', 'Đêm 2', 'Đêm 3', 'Đêm 4', 'Đêm 5', 'Đêm 6', 'Đêm 7', 'Bẫy']);
  });
});

describe('kết thúc', () => {
  it('có 4 kết thúc', () => {
    expect(Object.keys(Story.ENDING_TITLES)).toEqual(['1', '2', '3', '4']);
  });
});
