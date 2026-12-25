// Tường và đồ gắn liền với phòng (bàn học, kệ sách, tủ, bồn rửa, giường...), nướng vào ảnh nền ở 48 điểm mỗi ô.
import { brush, hash } from './brush.js';
import { kit, book, BOOKS, grain, grainV, rust } from './furniture.js';

const store = new Map();
// Mỗi hình chỉ vẽ một lần cho mỗi biến thể rồi dùng lại
function stamp(g, key, w, h, X, Y, draw, edge = .24) {
  if (!store.has(key)) { const f = kit(w, h); draw(f, f.b); if (edge) f.b.outline(edge); store.set(key, f.b.canvas()); }
  g.drawImage(store.get(key), X, Y);
}

export function paintFixture(g, ch, x, y, at, name) {
  const X = x * 48, Y = y * 48, v = Math.floor(hash(x, y) * 6), L = at(x - 1, y) !== ch, R = at(x + 1, y) !== ch;
  if (ch === 'D') {
    const pupil = name === 'classroom' && y > 3;
    stamp(g, `D${v}${+L}${+R}${+pupil}`, 48, pupil ? 66 : 50, X, Y, ({ face, cube }, b) => {
      if (pupil) {   // ghế nhìn từ sau, đẩy sát bàn
        for (const cx of [14, 31]) face(cx, 42, 3, 18, '#4a301c', .4, grainV);
        face(11, 36, 26, 7, '#8a6038', .74, grain); face(12, 44, 24, 7, '#7e5832', .54, grain); face(12, 53, 24, 5, '#7e5832', .46, grain);
      }
      for (const cx of L ? [3] : []) face(cx, 34, 4, 14, '#4a301c', .42); for (const cx of R ? [41] : []) face(cx, 34, 4, 14, '#4a301c', .36);
      const x0 = L ? 1 : 0, w = 48 - x0 - (R ? 1 : 0);
      b.poly([[x0, 8], [x0 + w, 8], [x0 + w, 28], [x0, 28]], '#a4743f', (i, j) => .62 + grain(i + v * 40, j) - (j - 8) / 200 + (j < 10 ? .16 : 0) + (L && i < x0 + 1 ? .12 : 0));
      face(x0, 28, w, 9, '#74502e', .44, grain); b.line(x0, 28, x0 + w - 1, 28, '#c89a60');
      if (v === 0 || v === 3) { b.poly([[10, 12], [24, 11], [26, 23], [12, 24]], '#ece4cc', .68); for (const j of [14, 17, 20]) b.line(13, j, 22 - (j % 3), j - .6, '#8a8272'); b.limb(28, 14, .7, 34, 22, .6, '#2b5a8a'); }
      else if (v === 1) { for (let k = 0; k < 2; k++) { b.poly([[26 + k, 19 - k * 4], [39 + k, 18 - k * 4], [40 + k, 23 - k * 4], [27 + k, 24 - k * 4]], ['#8a2b2b', '#2b6a3a'][k], .62); b.line(27 + k, 23 - k * 4, 39 + k, 22 - k * 4, '#efe6d0'); } }
      else if (v === 2) { b.poly([[8, 13], [17, 12], [18, 21], [9, 22]], '#2b5a8a', .6); b.limb(20, 13, .7, 25, 20, .6, '#e8c04a'); b.ball(34, 16, 3.4, 2.6, '#d8d4cc', { base: .62 }); b.ball(34, 15.4, 2.2, 1.2, '#5a3a20', { base: .3 }); }
      else if (v === 4) for (let k = 0; k < 7; k++) b.line(12 + k * 3, 14 + (k % 2) * 3, 14 + k * 3, 17 - (k % 2) * 3, '#6a4626');   // vết khắc tên
    });
  } else if (ch === 'B') {
    stamp(g, `B${v}${+L}${+R}`, 48, 58, X, Y - 10, ({ face }, b) => {
      face(0, 0, 48, 11, '#7a4c2a', .72, grain); face(0, 10, 48, 48, '#3c2212', .4);
      for (let s = 0; s < 3; s++) {
        const top = 12 + s * 15; b.poly([[L ? 3 : 0, top], [R ? 45 : 48, top], [R ? 45 : 48, top + 12], [L ? 3 : 0, top + 12]], '#120a07', .16);
        for (let k = 0, bx = L ? 3 : 0; bx < (R ? 43 : 47); k++) { const w = 2.6 + hash(k, v * 7 + s) * 3, h = 8 + hash(k, v * 5 + s + 9) * 3.6, gap = hash(k, v + s * 3) > .88; if (!gap) book(b, bx, top + 12 - h, w, h, BOOKS[Math.floor(hash(k * 3 + s, v) * 7)], k); else if (hash(k, 1) > .5) b.poly([[bx, top + 12], [bx + 6, top + 4], [bx + 8, top + 5], [bx + 3, top + 12]], BOOKS[k % 7], .5); bx += gap ? 5 : w + .3; }
        face(0, top + 12, 48, 3, '#7a4c2a', .62, grain);
      }
      if (L) face(0, 10, 3, 48, '#6a4024', .6, grainV); if (R) face(45, 10, 3, 48, '#5a341c', .4, grainV);
    });
  } else if (ch === 'L') {
    stamp(g, `L${v}`, 48, 56, X, Y - 8, ({ face }, b) => {
      face(0, 0, 48, 9, '#8698a4', .72, rust); face(0, 8, 48, 48, '#5e7280', .5, rust); face(3, 11, 42, 42, '#6a8090', .54, rust);
      for (let k = 0; k < 4; k++) { b.line(13, 16 + k * 3, 34, 16 + k * 3, '#26323c'); b.line(13, 17 + k * 3, 34, 17 + k * 3, '#8ea4b2'); }
      b.box(20, 29, 9, 5, '#d8d4c4'); b.line(22, 31, 26, 31, '#3a3a3a'); face(35, 34, 5, 9, '#c8a24a', .6); b.box(37, 38, 1, 3, '#1a1408');
      if (v === 1) { b.poly([[9, 38], [19, 37], [20, 47], [10, 48]], '#e8d8b0', .62); b.line(12, 41, 17, 40.6, '#b8202c'); b.line(12, 44, 18, 43.6, '#6a6458'); }
      if (v === 2) for (let k = 0; k < 9; k++) b.shade(12 + k, 44 + Math.sin(k) * 2, .6);
      if (v === 4) { b.ball(15, 42, 3.4, 3.4, '#e8c04a'); b.dot(14, 41, '#1a1408'); b.dot(17, 41, '#1a1408'); b.line(14, 44, 17, 44, '#1a1408'); }
      for (let k = 0; k < 5; k++) b.shade(4 + hash(k, v) * 38, 50 + hash(k, v + 3) * 3, .62);
    });
  } else if (ch === 'N') {
    stamp(g, `N${v % 3}`, 48, 50, X, Y, ({ face }, b) => {
      for (const px of [5, 38]) face(px, 36, 4, 13, '#59646a', .4);
      face(0, 7, 48, 22, '#b4bec4', .74); face(0, 28, 48, 9, '#7c888e', .46); b.line(0, 28, 47, 28, '#e8eef2');
      b.ball(24, 19, 17, 8.4, '#f2f6f8', { n: 2.8, base: .62 }); b.ball(24, 20, 13.4, 6, '#a9c4d0', { n: 2.6, base: .5 }); b.ball(24, 22, 2, 1.2, '#3a4a54', { base: .2 });
      b.limb(24, 7, 1.8, 24, 14, 1.6, '#c8d0d6'); b.limb(20, 7.6, 1.2, 28, 7.6, 1.2, '#dfe6ea'); b.dot(24, 17, '#e8f8ff');
      if (v % 3 === 0) { b.rows(42, 5, Array(9).fill(2.4), '#e8a0b0', { curve: 1 }); b.box(41, 2, 2, 3, '#f0f0f0'); }
      if (v % 3 === 1) { b.poly([[2, 12], [10, 11], [11, 24], [3, 25]], '#7ab0b8', .58); }
      for (let k = 0; k < 6; k++) b.shade(24 + (k % 3) - 1, 30 + k, .78);
    });
  } else if (ch === 'S') {
    const front = at(x, y - 1) !== 'S', back = at(x, y + 1) !== 'S';
    stamp(g, `S${+front}${+back}${v % 3}`, 48, 48, X, Y, ({ face }, b) => {
      if (front) {
        face(0, 0, 48, 48, '#cfdadc', .56); b.poly([[6, 41], [42, 41], [42, 48], [6, 48]], '#1a2428', .16); face(6, 3, 36, 38, '#4d939c', .52, rust); face(10, 8, 28, 28, '#579ea8', .56);
        b.line(6, 3, 41, 3, '#a4d8de'); b.ball(35, 23, 2.6, 2.6, '#dfe6e8'); b.box(20, 12, 8, 5, '#e8eef0'); b.box(21, 13, 6, 3, v % 3 ? '#3aa04a' : '#c8282a');
        if (v % 3 === 2) for (const [i, j] of [[14, 26], [15, 27], [16, 26], [17, 28], [18, 26], [19, 27], [20, 25]]) b.dot(i, j, '#22444a');
        for (let k = 0; k < 8; k++) b.shade(8 + hash(k, v) * 32, 38 + hash(k, 5) * 3, .66);
      } else {
        face(0, 0, 48, 48, '#a9bfc3', .5); face(0, 0, 6, 48, '#d4dfe1', .62); for (const j of [16, 32]) for (let i = 6; i < 48; i++) b.shade(i, j, .86);
        if (!back) { face(17, 3, 22, 12, '#eef3f5', .68); b.box(26, 5, 4, 2, '#9aa6ac'); b.ball(28, 27, 11, 12.6, '#f4f8f9', { base: .6 }); b.ball(28, 29, 7.4, 8.4, '#b4ced8', { base: .5 }); b.ball(28, 31, 4.4, 4.6, '#5a7c8a', { base: .34 }); b.ball(28, 41, 7, 4, '#d8e2e6', { base: .42 }); }
        else { b.ball(28, 4, 9, 8, '#e4ecee', { base: .5 }); b.limb(28, 14, 1.4, 28, 36, 1.4, '#8d9aa0'); face(0, 38, 48, 10, '#56666c', .4); }
      }
    });
  } else if (ch === 'H') {
    if (at(x - 1, y) === 'H' || at(x, y - 1) === 'H') return;
    stamp(g, `H${v % 2}`, 162, 100, X, Y, ({ face }, b) => {
      for (const wx of [9, 86]) b.ball(wx, 94, 3, 3, '#2a2e34'); face(5, 3, 86, 89, '#96a2aa', .56); face(10, 9, 76, 78, '#eef2f4', .64);
      b.ball(48, 25, 28, 12.6, '#ffffff', { n: 3.2, base: .62, dith: .05 }); b.ball(48, 27, 12, 6, '#cdd8e0', { base: .56, flat: .6 });
      b.poly([[10, 44], [86, 44], [87, 88], [9, 88]], '#5fa6ba', (i, j) => .58 + Math.sin(i * .11 + j * .13) * .1 + Math.sin(i * .05 - j * .2) * .06 - (j - 44) / 260); face(9, 40, 78, 9, '#e8f2f5', .74); for (let i = 12; i < 84; i++) b.shade(i, 49, .7);
      if (v % 2) { b.ball(66, 66, 5, 3.4, '#8a1c22', { base: .34, tex: (i, j) => (hash(i, j) > .7 ? null : 0) }); b.line(62, 70, 60, 78, '#6a1418'); }
      face(4, 1, 88, 5, '#c8d2d8', .74); face(4, 88, 88, 5, '#c8d2d8', .6);
      b.limb(102, 14, 1.2, 102, 88, 1.2, '#7e8a92'); b.limb(95, 14, 1, 109, 14, 1, '#7e8a92'); b.poly([[93, 16], [101, 16], [101, 33], [93, 33]], '#d4ecf4', .66); b.poly([[93, 25], [101, 25], [101, 33], [93, 33]], '#d88a8a', .6); b.line(97, 33, 97, 46, '#d8b0b0'); b.line(97, 46, 88, 56, '#d8b0b0'); b.limb(96, 90, 1.2, 109, 90, 1.2, '#59646a');
      b.poly([[119, 4], [157, 4], [158, 92], [118, 92]], '#a6d2c0', (i, j) => .56 + Math.sin(i * .52 + Math.sin(j * .05) * .6) * .2 - j / 700); face(117, 0, 42, 5, '#6a7a80', .62);
      for (let i = 120; i < 157; i++) if (hash(i, 3) > .5) b.shade(i, 91, .7);
    });
  } else if (ch === 'C') {
    stamp(g, `C${v}${+L}${+R}`, 48, 54, X, Y - 6, ({ face }, b) => {
      face(0, 0, 48, 7, '#dbe3e6', .8); face(0, 6, 48, 48, '#c4d0d4', .56); b.poly([[4, 10], [44, 10], [44, 46], [4, 46]], '#33505e', (i, j) => .4 + ((i + j) % 30 < 5 ? .18 : 0));
      for (const s of [27, 45]) face(4, s, 40, 2, '#e4ecee', .7);
      for (let k = 0, bx = 6; bx < 40; k++) for (const s of [27, 45]) { const w = 4 + hash(k, s) * 3, h = 7 + hash(k, s + v) * 6; if (s === 45 ? hash(k, v + 2) > .12 : hash(k, v + 7) > .12) { b.rows(bx + w / 2, s - h, Array(Math.floor(h)).fill(w / 2 - .3), ['#a8603a', '#3a8a5a', '#d8dce0', '#c8282a', '#3a5ac8', '#e8c04a'][Math.floor(hash(k + s, v) * 6)], { curve: 1.1 }); b.box(bx + w / 2 - 1, s - h - 1.6, 2, 2, '#e8e8e8'); } if (s === 45) bx += w + 1.4; }
      if (!L && !R) { b.ball(24, 25, 8.4, 8.4, '#f4f6f6', { base: .66 }); b.box(22, 20, 5, 11, '#d0232c'); b.box(19, 23, 11, 5, '#d0232c'); }
      b.line(24, 10, 24, 18, '#e4ecee');
    });
  } else if (ch === 'T') {   // bàn bóng bàn xi măng, dài hai ô, lưới sắt ở giữa
    stamp(g, `T${+L}`, 48, 52, X, Y - 4, ({ face }, b) => {
      face(L ? 12 : 26, 32, 9, 17, '#7a7a76', .42); const x0 = L ? 3 : 0, x1 = R ? 45 : 48;
      b.poly([[x0, 8], [x1, 8], [x1, 30], [x0, 30]], '#3f7468', (i, j) => .56 - (j - 8) / 120 + (hash(i >> 2, j >> 2) > .93 ? -.14 : 0) + (hash(i, j) > .97 ? .12 : 0));
      for (const j of [9, 28]) b.line(x0 + 1, j, x1 - 2, j, '#d8ded0'); b.line(x0, 18.5, x1, 18.5, '#9ab8a8'); if (L) b.line(4, 9, 4, 28, '#d8ded0'); if (R) b.line(43, 9, 43, 28, '#d8ded0');
      face(x0, 30, x1 - x0, 6, '#8c8c86', .5);
      if (R) { face(0, 1, 2, 29, '#5a626c', .6); } else { face(46, 1, 2, 29, '#7a828c', .6); }
    });
  } else if (ch === 'Q') {
    stamp(g, 'Q', 48, 48, X, Y, ({ face }, b) => { for (const px of [9, 36]) { face(px, 34, 3, 12, '#5e676c', .5); face(px - 2, 44, 7, 2, '#5e676c', .6); } b.poly([[9, 6], [39, 6], [41, 25], [7, 25]], '#2f63bc', (i, j) => .62 - (j - 6) / 90 - (i - 9) / 160 + (j < 8 ? .16 : 0)); for (let i = 0; i < 3; i++) b.line(18 + i * 5, 11, 18 + i * 5, 19, '#1c3f80'); b.poly([[5, 25], [43, 25], [45, 34], [3, 34]], '#3a76d8', (i, j) => .76 - (j - 25) / 40); face(3, 34, 42, 4, '#234a90', .4); });
  }
}

// Mặt tường: chỉ ô có sàn ngay bên dưới mới thấy mặt trước, còn lại là nóc tường tối
export function paintWall(g, x, y, at, name) {
  const X = x * 48, Y = y * 48, front = !'#W'.includes(at(x, y + 1)) && y < 12, r = hash(x * 3 + 1, y + name.length * 5), inner = x > 0 && x < 19;
  if (!front) {
    const edge = ['#', undefined].includes(at(x, y + 1)) ? 0 : 1;
    stamp(g, `top|${name === 'ham'}|${Math.floor(r * 5)}|${edge}`, 48, 48, X, Y, (f, b) => b.poly([[0, 0], [48, 0], [48, 48], [0, 48]], name === 'ham' ? '#17151b' : '#1d1a27', (i, j) => .42 + (hash(i >> 2, (j >> 2) + r * 90) > .9 ? .1 : 0) + (hash(i >> 1, (j >> 1) + r * 50) > .95 ? -.12 : 0) + (j % 16 === 0 || (i + (j >> 4) % 2 * 12) % 24 === 0 ? -.1 : 0)), 0);
    return;
  }
  const kind = name === 'wc' ? (at(x, y + 1) === 'N' ? 'guong' : y > 0 ? 'gach' : x === 15 ? 'bien' : 'gach')
    : name === 'hall' ? (y !== 3 ? 'tron' : x === 4 || x === 14 ? 'cua' : r < .4 ? 'giay' : 'tron')
    : name === 'classroom' || name === 'yard' || name === 'backyard' ? (inner && y === 0 && r < .4 && name === 'classroom' ? 'giay' : 'tron')
    : name === 'room' ? (x === 4 || x === 8 ? 'cuaso' : x === 15 ? 'thap' : x === 12 ? 'bang' : 'tron')
      : name === 'ham' ? (r < .4 ? 'ong' : 'tron') : inner && r < .3 ? 'cuaso' : inner && r < .44 ? 'giay' : 'tron';
  stamp(g, `w|${name}|${kind}|${Math.floor(r * 7)}`, 48, 48, X, Y, ({ face }, b) => {
    const base = { wc: '#cfdcdf', room: '#dde8e2', hall: '#c9cfd6', library: '#5c3a34', ham: '#34303a', classroom: '#b3a27c', nhaxe: '#6a6872', yard: '#cdb780', backyard: '#cdb780' }[name] || '#8a7f8a';
    const low = { wc: '#2f7a8a', room: '#7fbaa2', hall: '#2f5ea8', library: '#3e2420', ham: '#26232b', classroom: '#4c6a5a', nhaxe: '#4a4854', yard: '#8c6a48', backyard: '#8c6a48' }[name] || '#4a4458';
    const dirt = (i, j) => (hash(Math.floor(i / 1.6) + r * 200, 4) > .84 && j < 14 + hash(i, 6) * 22 ? -.09 : 0) + (hash((i >> 2) + r * 70, j >> 2) > .95 ? -.08 : 0);
    b.poly([[0, 0], [48, 0], [48, 48], [0, 48]], base, (i, j) => .6 - j / 260 + dirt(i, j) + (name === 'wc' && (j % 12 === 0 || (i + (j / 12 | 0) % 2 * 8) % 16 === 0) ? -.14 : 0) + (name === 'ham' && (j % 12 === 0 || (i + (j / 12 | 0) % 2 * 12) % 24 === 0) ? -.12 : 0));
    b.poly([[0, 32], [48, 32], [48, 44], [0, 44]], low, (i, j) => .54 - (j - 32) / 90 + (name === 'library' || name === 'classroom' ? (i % 16 === 0 ? -.2 : i % 16 === 1 ? .16 : 0) : 0) + dirt(i, j));
    face(0, 30, 48, 3, name === 'library' ? '#8a5a34' : name === 'ham' ? '#4a4452' : '#e4e8ea', .66); face(0, 43, 48, 5, '#2a2632', .5);
    if (name === 'hall') { b.box(0, 9, 48, 3, '#2f5ea8'); b.line(0, 9, 47, 9, '#6a92d0'); }
    face(0, 0, 48, 4, '#17151e', .4); for (let i = 0; i < 48; i++) for (const j of [4, 5, 6]) b.shade(i, j, .62 + (j - 4) * .13);
    if (kind === 'cuaso') {   // cửa sổ kính, ngoài trời mưa
      face(7, 6, 35, 25, name === 'room' ? '#8a989e' : '#6a5a46', .6); b.poly([[10, 9], [39, 9], [39, 28], [10, 28]], '#1c2c50', (i, j) => .5 - (j - 9) / 90 + (hash(i, j >> 2) > .93 ? .3 : 0) + ((i + j) % 21 < 3 ? .14 : 0)); b.box(24, 9, 2, 19, name === 'room' ? '#8a989e' : '#6a5a46'); b.line(10, 18, 38, 18, name === 'room' ? '#8a989e' : '#5a4a3a'); face(5, 30, 39, 3, '#b8b0a0', .7);
      if (name === 'room') for (const [a, c] of [[9, 16], [34, 41]]) b.poly([[a, 6], [c, 6], [c - 1, 30], [a + 1, 30]], '#e0d2ba', (i) => .6 + Math.sin(i * 1.3) * .16);
    } else if (kind === 'cua') {   // phòng học khác, đã khóa
      face(6, 7, 37, 41, '#d6dbe2', .6); face(9, 10, 31, 38, '#3f6a9a', .5, rust); for (const cx of [11, 26]) { b.poly([[cx, 13], [cx + 12, 13], [cx + 12, 27], [cx, 27]], '#141c2c', (i, j) => .36 + ((i + j) % 17 < 3 ? .2 : 0)); face(cx, 31, 12, 14, '#355a86', .5); } b.line(24, 10, 24, 47, '#223a5a'); b.box(21, 30, 7, 3, '#c8ccd2'); face(22, 32, 5, 6, '#c8a24a', .62);
    } else if (kind === 'giay') { b.poly([[14, 11], [30, 10], [31, 27], [15, 28]], '#e6dcc0', .66); b.line(17, 14, 27, 13.6, '#a8202c'); for (const j of [17, 20, 23]) b.line(17, j, 28 - j % 4, j - .4, '#7a7466'); b.dot(22, 11, '#d8343a'); b.poly([[34, 14], [42, 13], [43, 23], [35, 24]], '#c8d4e0', .6); b.line(36, 17, 41, 16.6, '#4a5a78'); }
    else if (kind === 'guong') { face(5, 6, 38, 36, '#7e8a92', .6); b.poly([[8, 9], [40, 9], [40, 39], [8, 39]], '#7fa4b8', (i, j) => .52 + ((i + j) % 27 < 5 ? .22 : (i + j) % 27 < 8 ? .09 : 0) - j / 220); if (r > .66) { let i = 30, j = 10; for (let k = 0; k < 26; k++) { b.dot(i, j, k % 4 ? '#e4f4fc' : '#33505e'); j++; i += hash(k, x) > .5 ? 1 : -1; } } }
    else if (kind === 'bien') { face(4, 8, 40, 22, '#1f5a8a', .6); for (const [a, c, d, e] of [[8, 13, 11, 24], [11, 24, 14, 16], [14, 16, 17, 24], [17, 24, 20, 13]]) b.limb(a, c, 1, d, e, 1, '#ffffff'); b.limb(30, 13, 1, 26, 16, 1, '#ffffff'); b.limb(26, 16, 1, 26, 21, 1, '#ffffff'); b.limb(26, 21, 1, 32, 24, 1, '#ffffff'); b.limb(30, 13, 1, 34, 13, 1, '#ffffff'); }
    else if (kind === 'thap') { face(6, 6, 36, 25, '#f6f8f8', .7); b.box(20, 9, 8, 19, '#d0232c'); b.box(14, 14, 20, 8, '#d0232c'); b.line(20, 9, 27, 9, '#f07a78'); }
    else if (kind === 'bang') { face(9, 7, 31, 23, '#e4eef2', .7); b.line(12, 11, 34, 11, '#d0232c'); for (const j of [15, 18, 21, 24]) b.line(12, j, 24 + j % 5, j, '#7a8a94'); b.poly([[30, 15], [37, 15], [37, 26], [30, 26]], '#7fbaa2', .6); }
    else if (kind === 'ong') { b.limb(-2, 18, 3.4, 50, 18, 3.4, '#6a5240', { tex: rust }); b.box(12, 14, 3, 8, '#4a3a30'); b.box(36, 14, 3, 8, '#4a3a30'); if (r < .16) for (let k = 0; k < 16; k++) b.dot(26, 22 + k, k % 5 ? '#5a4030' : '#7ab0c8'); }
  }, 0);
}

// Bảng đen: chữ phấn còn lại từ buổi điểm danh, khay phấn, khăn lau
export function paintBlackboard(g, X, Y) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 18;
  const s = c.getContext('2d'); s.font = 'italic 13px "Segoe Print", "Comic Sans MS", cursive'; s.fillStyle = '#fff'; s.fillText('14 / 11   Vắng: 1', 3, 14);
  const ink = s.getImageData(0, 0, 128, 18).data, W = 384, H = 45, f = kit(W, H), { b, face } = f;
  face(0, 0, W, H, '#6a4628', .56, grain);
  b.poly([[6, 5], [W - 6, 5], [W - 6, 37], [6, 37]], '#21443a', (i, j) => .5 + (hash(i >> 4, j >> 3) - .5) * .1 + (Math.sin(i * .02 + j * .09) > .7 ? .1 : 0) + (hash(i, j) > .97 ? .12 : 0));
  for (let j = 0; j < 18; j++) for (let i = 0; i < 128; i++) if (ink[(j * 128 + i) * 4 + 3] > 90 && hash(i, j) > .12) { b.dot(150 + i, 12 + j, hash(i, j + 3) > .4 ? '#e8ece4' : '#a8b8b0'); }
  for (let r = 0; r < 4; r++) { b.line(24, 11 + r * 6, 74 - hash(r, 2) * 22, 11 + r * 6, '#8fa89c'); b.line(82, 11 + r * 6, 87, 11 + r * 6, r === 3 ? '#e85a5a' : '#8fa89c'); }
  b.line(20, 32, 92, 26, '#d84a4a');
  for (const [i, col] of [[300, '#f0f0e8'], [312, '#f0f0e8'], [318, '#e8b0b0'], [330, '#d8d870']]) b.box(i, 38, 7, 2, col);
  face(340, 34, 18, 6, '#8a5a3a', .66); face(2, 40, W - 4, 4, '#8a6038', .74, grain);
  g.drawImage(b.canvas(), X, Y);
}
// Sàn gỗ: ván dài lệch mạch, có mắt gỗ và đinh
export function paintPlanks(g, w, H) {
  const h = 156, b = brush(w, h);   // vẽ 13 hàng ván rồi xếp lặp, mỗi lượt lệch sang ngang
  b.poly([[0, 0], [w, 0], [w, h], [0, h]], '#7d5b3e', (x, y) => {
    const row = Math.floor(y / 12), off = hash(row, 1) * 150, plank = Math.floor((x + off) / 150), u = (x + off) % 150, v = y % 12, t = hash(plank * 7, row);
    if (v === 11) return .2; if (u < 1) return .24;
    const grainLine = Math.sin(y * 1.9 + Math.sin(x * .021 + t * 9) * 3.2 + t * 20) * .05, knot = Math.hypot((u - 20 - t * 110) / 1.8, v - 6) < 2.4 && t > .7 ? -.18 : 0;
    return .5 + (t - .5) * .2 + grainLine + knot + (v === 0 ? .09 : 0) + ((u > 3 && u < 5 || u > 146) && (v === 3 || v === 8) ? -.2 : 0) + (hash(x >> 3, y) > .965 ? -.08 : 0);
  });
  const c = b.canvas();
  for (let y = 0, i = 0; y < H; y += h, i++) for (const dx of [0, w]) g.drawImage(c, dx - (i * 370) % w, y);
}
