// Chậu cây và bụi cây để trốn: tán lá xếp lớp cùng kiểu với cây ngoài sân
import { hash } from './brush.js';

export function foliage(kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d'), p = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const bush = kind === 'hide_bush', R = bush ? 22 : 15, cx = 24, cy = bush ? 26 : 19;
  g.fillStyle = 'rgba(4,8,8,.45)'; g.beginPath(); g.ellipse(26, 44, bush ? 22 : 13, 4, 0, 0, 7); g.fill();
  if (!bush) {
    p(15, 30, 18, 14, '#8c4c2c'); p(15, 30, 18, 1, '#d08a60'); p(13, 27, 22, 5, '#a85e38'); p(13, 27, 22, 1, '#dc9a70'); p(13, 31, 22, 1, '#5c3018');
    p(16, 32, 3, 11, '#b06c46'); p(28, 32, 5, 12, '#6e3a20');
  }
  const dabs = [];
  for (let i = 0; i < (bush ? 130 : 80); i++) {
    const a = hash(i, 1) * 6.283, r = Math.sqrt(hash(i, 2)) * R, dx = Math.cos(a) * r, dy = Math.sin(a) * r * (bush ? .8 : .95);
    dabs.push([dx, dy, Math.max(0, Math.min(1, .5 - (dx * .5 + dy * .85) / R * .55 - r / R * .12 + (hash(i, 3) - .5) * .28))]);
  }
  for (const [dx, dy] of dabs) p(cx + dx - 5, cy + dy - 4, 10, 8, '#0b1510');
  dabs.sort((a, b) => a[2] - b[2]);
  const tone = k => `rgb(${Math.round(20 + 64 * k)},${Math.round(42 + 108 * k)},${Math.round(22 + 42 * k)})`;
  for (const [dx, dy, k] of dabs) { p(cx + dx - 3, cy + dy - 2, 6, 4, tone(k)); p(cx + dx - 2, cy + dy - 3, 4, 1, tone(Math.min(1, k + .18))); }
  if (bush) {   // hốc tối đủ một người chui vào
    g.fillStyle = '#050a07'; g.beginPath(); g.ellipse(24, 34, 11, 8, 0, 0, 7); g.fill();
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; p(24 + Math.cos(a) * 11 - 2, 34 + Math.sin(a) * 8 - 2, 5, 3, tone(.12 + .3 * hash(i, 9))); }
  }
  return c;
}
