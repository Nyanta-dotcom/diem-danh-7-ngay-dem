// Ba thứ đi tìm người vắng mặt, vẽ ở 3 điểm mỗi đơn vị cũ (kích thước w, h và chỗ mắt giữ nguyên cho engine).
// ke: Kẻ Điểm Danh, áo choàng sũng nước, mặt nạ sứ, tay cầm sổ. blind: Tiếng gõ, da bợt, mí khâu, miệng toác.
// mirror: Bóng trong gương, thân ghép bằng mảnh kính. Trả về { b: cọ vẽ, eyes, head } theo đơn vị cũ.
import { brush, hash } from './brush.js';

const SIZE = { easy: [20, 24], normal: [22, 38], nightmare: [30, 40] };
const TAU = Math.PI * 2;

export function paintMonster(type, tier, frame) {
  const [w, h] = SIZE[tier] || SIZE.normal, W = w * 3, H = h * 3, b = brush(W, H), eyes = [];
  const q = frame / 4 * TAU, sway = Math.sin(q), breathe = Math.cos(q) * .6;
  const eye = (x, y, n = 1) => eyes.push([(x - 1) / 3, (y - 1) / 3, n]);   // x, y theo điểm; engine vẽ khối 3 điểm
  let head;
  ({ ke, blind, mirror }[type] || ke)();
  b.outline(.3);
  return { b, w, h, eyes, head };

  // Mặt nạ sứ nứt, hai hốc đen có vệt mực chảy. grin: miệng toác đầy răng
  function mask(cx, cy, rx, ry, grin) {
    b.ball(cx, cy, rx + 3.4, ry + 4, '#1a1420', { n: 2.2, base: .3 });
    b.ball(cx, cy, rx, ry, '#ddd6ca', { n: 2.3, base: .6, dith: .06, tex: (x, y, u, v) => (v > .6 ? -.14 : 0) + (hash(x >> 1, y >> 1) > .94 ? -.12 : 0) });
    for (const sgn of [-1, 1]) {
      const ex = cx + sgn * rx * .44, ey = cy - ry * .12;
      b.ball(ex, ey, rx * .3, ry * .27, '#0c0508', { base: .1, flat: 1 });
      b.line(ex + sgn * .4, ey + ry * .2, ex + sgn * .8, ey + ry * .62, '#2a0a10'); b.line(ex - sgn * .8, ey + ry * .2, ex - sgn * .6, ey + ry * .42, '#4a1018');
      b.line(ex - rx * .26, ey - ry * .36 + (sgn < 0 ? 0 : 1), ex + rx * .26, ey - ry * .36 + (sgn < 0 ? 1 : 0), '#9a9084');
      eye(ex, ey + .4);
    }
    // Vết nứt từ trán xuống
    let x = cx + rx * .22, y = cy - ry; for (let i = 0; i < ry * 1.1; i++) { b.dot(x, y + i, i % 3 ? '#4a3a40' : '#7a6a66'); x += hash(i, 4) > .6 ? 1 : hash(i, 4) < .3 ? -1 : 0; }
    if (grin) {
      const my = cy + ry * .5;
      b.ball(cx, my, rx * .72, ry * .34, '#2a0308', { base: .2, flat: .8 });
      for (let i = -3; i <= 3; i++) { const tx = cx + i * rx * .2, k = 1 - Math.abs(i) * .16; b.poly([[tx - rx * .1, my - ry * .3 * k], [tx + rx * .1, my - ry * .3 * k], [tx, my]], '#efe6d2', .72); b.poly([[tx - rx * .02, my + ry * .28 * k], [tx + rx * .18, my + ry * .28 * k], [tx + rx * .08, my + ry * .04]], '#cfc4ac', .5); }
    } else { b.line(cx - rx * .4, cy + ry * .56, cx + rx * .4, cy + ry * .56, '#3a1016'); b.line(cx - rx * .3, cy + ry * .56 + 1, cx + rx * .24, cy + ry * .56 + 1, '#7a4a48'); }
    head = [(cx - rx - 3) / 3, (cy - ry - 3) / 3, (rx * 2 + 6) / 3, (ry * 2 + 6) / 3];
  }
  // Bàn tay xương: ngón dài cong, móng sẫm
  function claw(x, y, sgn, len, hex, n = 4) {
    b.ball(x, y, 2.4, 2.6, hex);
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * .34 + sgn * .12, mx = x + Math.sin(a) * len * .55, my = y + Math.cos(a) * len * .55, ex = mx + Math.sin(a * .4 - sgn * .1) * len * .55, ey = my + len * .5;
      b.limb(x, y, 1, mx, my, .9, hex, { base: .52 }); b.limb(mx, my, .9, ex, ey, .4, hex, { base: .42 });
      b.dot(ex, ey, '#1c1216');
    }
  }
  // Tay áo hoặc cánh tay hai khúc
  function arm(x, y, ex, ey, hx, hy, r, hex, o) { b.limb(x, y, r, ex, ey, r * .78, hex, o); b.limb(ex, ey, r * .76, hx, hy, r * .5, hex, o); }
  // Vải choàng: sợi dọc, sũng nước, gấu rách theo cột
  function robe(cx, y0, y1, top, bottom, hex) {
    const n = y1 - y0;
    b.rows(cx, y0, Array.from({ length: n }, (_, j) => top + (bottom - top) * (j / n) ** 1.5 + Math.sin(j * .16 + q) * .8), hex, { base: .44, curve: .55, tex: (x, y, u, v) => {
      const tear = hash(Math.floor((x + Math.sin(y * .2 + q) * .6) / 2.4), 3) * 13 * (tier === 'easy' ? .7 : 1);
      if (y1 - y < tear) return null;
      const fold = Math.sin(u * 9 + Math.sin(v * 4 + q * .5) * .8);
      return fold * .13 - v * .06 + (hash(x, y >> 3) > .93 ? .2 : 0);   // giọt nước bắt sáng
    } });
  }

  function ke() {
    const cloth = '#25203a';
    if (tier === 'easy') {   // co ro dưới sàn, mặt nạ nghiêng thò ra
      robe(30, 22, 70, 13, 25, cloth);
      b.ball(30, 22 + breathe, 15, 17, cloth, { base: .42, tex: (x, y, u, v) => Math.sin(u * 8 + v * 2) * .1 });
      mask(30 + sway, 23 + breathe, 8, 10, false);
      claw(12, 52, -1, 11, '#8d8494'); claw(48, 53, 1, 11, '#8d8494');
      for (let i = 0; i < 6; i++) b.limb(10 + i * 8, 64, 1.6, 8 + i * 8.4 + sway * 2, 71, .5, cloth, { base: .3 });
      return;
    }
    if (tier === 'normal') {
      const lean = sway * 1.2;
      arm(20 + lean, 40, 11, 62, 9 + sway, 84, 4.6, cloth);
      robe(33, 34, 112, 9, 15.5, cloth);
      b.rows(33 + lean * .6, 34, [5, 8, 11, 13, 14, 14.4, 14.2, 13.8, 13.2, 12.6], cloth, { base: .5, tex: (x, y, u) => Math.sin(u * 10) * .1 });   // vai áo
      for (let y = 46; y < 104; y += 1) if (hash(y, 2) > .5) b.shade(33, y, .7);
      mask(33 + lean, 20 + breathe, 9, 12.5, false);
      claw(9 + sway, 86, -1, 16, '#a39aa8');
      // Tay phải giơ sổ điểm danh trước ngực
      const by = 58 + breathe * 2;
      arm(46 + lean, 40, 56, 56, 47, by + 6, 4.4, cloth);
      b.poly([[34, by - 9], [50, by - 12], [53, by + 8], [37, by + 11]], '#dccfa6', (x, y) => .62 - (x - 34) / 70); b.poly([[34, by - 9], [36, by - 9.4], [39, by + 10.6], [37, by + 11]], '#7e1a22', .5);
      for (let i = 0; i < 5; i++) b.line(39 + i * .5, by - 6 + i * 3, 48 + i * .5, by - 7.8 + i * 3, i === 3 ? '#b8202c' : '#6a5c48');
      for (let i = 0; i < 4; i++) b.limb(48, by + 6 + i * 1.4, .9, 41 + i * .6, by + 5 + i * 2, .7, '#a39aa8');
      return;
    }
    // Ác mộng: lưng gù, bốn tay, giấy điểm danh dính khắp người
    for (let i = 0; i < 7; i++) { let x = 45 + (i - 3) * 7, y = 44; for (let j = 0; j < 9; j++) { const nx = x + Math.sin(q + i * 1.3 + j * .8) * 3 + (i - 3) * .9, ny = y + 6; b.limb(x, y, 2.2 - j * .2, nx, ny, 2 - j * .2, '#1b162c', { base: .36 }); x = nx; y = ny; } }
    arm(26, 44, 12, 62, 7 + sway, 88, 5.4, cloth, { base: .42 }); arm(64, 44, 78, 62, 83 - sway, 88, 5.4, cloth, { base: .42 });
    robe(45, 34, 116, 20, 26, cloth);
    b.ball(45, 40, 24, 15, cloth, { n: 2.2, base: .46, tex: (x, y, u) => Math.sin(u * 12) * .1 });
    claw(7 + sway, 90, -1, 19, '#a39aa8', 5); claw(83 - sway, 90, 1, 19, '#a39aa8', 5);
    [[27, 58, -.2], [57, 62, .16], [38, 82, .1], [62, 88, -.24], [24, 92, .2]].forEach(([x, y, a], i) => {
      const c = Math.cos(a + sway * .06), s = Math.sin(a + sway * .06), P = (u, v) => [x + u * c - v * s, y + u * s + v * c];
      b.poly([P(-5, -7), P(5, -7), P(5, 7), P(-5, 7)], '#cdbf98', .58 - i * .03);
      for (const k of [-4, -1, 2]) b.line(...P(-3, k), ...P(3, k), '#6a5c48'); if (i % 2 === 0) { b.line(...P(-3, 0), ...P(3, 5), '#b8202c'); b.line(...P(3, 0), ...P(-3, 5), '#b8202c'); }
    });
    arm(30, 48, 22, 66, 36, 74 + breathe, 4, cloth, { base: .54 }); arm(60, 48, 70, 64, 56, 72 - breathe, 4, cloth, { base: .5 });
    claw(36, 75 + breathe, 1, 11, '#a39aa8'); claw(56, 73 - breathe, -1, 11, '#a39aa8');
    [[33, 44], [58, 46], [47, 58], [68, 56]].forEach(([x, y], i) => { b.ball(x, y, 3, 2, '#3a0a14', { base: .3 }); if ((frame + i) % 4) { b.ball(x, y, 2, 1.3, '#e8dcd0', { base: .7 }); b.dot(x, y, '#2a0006'); eye(x, y); } });
    eyes.reverse(); const extra = eyes.splice(0);
    mask(45 + sway, 19 + breathe, 11.5, 15, true); eyes.push(...extra);
  }

  function blind() {
    const skin = '#b7aca0', ribs = (cx, y0, n, r) => { for (let i = 0; i < n; i++) for (let k = -r; k <= r; k++) { const y = y0 + i * 4.4 + Math.abs(k) * .42; if (Math.abs(k) < 2) continue; b.shade(cx + k, y, .62); b.shade(cx + k, y + 1, .82); } for (let y = y0 - 2; y < y0 + n * 4.4; y++) b.shade(cx, y, .72); };
    const veins = (x, y) => (Math.abs(Math.sin(x * .5 + Math.sin(y * .17) * 2.6)) < .09 && hash(x >> 2, y >> 3) > .5 ? -.2 : 0) + (hash(x >> 3, y >> 3) > .82 ? -.1 : 0);
    // Đầu nhẵn, hai mí khâu kín, tai rách to, miệng dọc
    const skull = (cx, cy, rx, ry, gape) => {
      for (const sgn of [-1, 1]) { b.poly([[cx + sgn * (rx - 2), cy - ry * .4], [cx + sgn * (rx + 7), cy - ry * .75], [cx + sgn * (rx + 5), cy + ry * .1], [cx + sgn * (rx - 1), cy + ry * .34]], skin, .46); b.line(cx + sgn * (rx + 1), cy - ry * .2, cx + sgn * (rx + 5), cy - ry * .5, '#5a2a2c'); }
      b.ball(cx, cy, rx, ry, skin, { n: 2.2, base: .54, tex: (x, y, u, v) => veins(x, y) + (v > .6 ? -.1 : 0) });
      for (const sgn of [-1, 1]) { const ex = cx + sgn * rx * .46, ey = cy - ry * .22; b.ball(ex, ey, rx * .34, ry * .17, '#7a5a58', { base: .38 }); b.line(ex - rx * .32, ey, ex + rx * .32, ey, '#2a0c10'); for (let i = -1; i <= 1; i++) b.line(ex + i * rx * .2, ey - 1.6, ex + i * rx * .2, ey + 1.6, '#1a0a0c'); b.line(ex, ey + 2, ex + sgn, ey + ry * .3, '#6a1018'); }
      const my = cy + ry * .5; b.ball(cx, my, rx * .5, ry * .42 * gape, '#4a0a10', { base: .34, flat: .4 }); b.ball(cx, my + 1, rx * .32, ry * .3 * gape, '#160206', { base: .1, flat: 1 });
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, tx = cx + Math.cos(a) * rx * .42, ty = my + Math.sin(a) * ry * .36 * gape; b.limb(tx, ty, 1, cx + Math.cos(a) * rx * .2, my + Math.sin(a) * ry * .18 * gape, .4, '#e8dcc0', { base: .66 }); }
      head = [(cx - rx - 2) / 3, (cy - ry - 2) / 3, (rx * 2 + 4) / 3, (ry * 2 + 4) / 3];
    };
    if (tier === 'easy') {   // bò sát sàn
      b.ball(30, 44, 17, 17, skin, { base: .46, tex: veins }); for (let y = 32; y < 60; y += 4) { b.ball(30, y, 2, 1.4, skin, { base: .7 }); b.shade(30, y + 2, .6); }
      arm(17, 44, 7, 50, 8 + sway, 64, 4, skin); arm(43, 44, 53, 50, 52 - sway, 64, 4, skin); claw(8 + sway, 64, -1, 8, skin); claw(52 - sway, 64, 1, 8, skin);
      skull(30 + sway, 22 + breathe, 10.5, 13, 1.1);
      return;
    }
    if (tier === 'normal') {
      for (const sgn of [-1, 1]) { b.limb(33 + sgn * 4, 76, 4.6, 33 + sgn * 6, 94, 3, skin, { tex: veins, base: .46 }); b.limb(33 + sgn * 6, 94, 3.1, 33 + sgn * 5.4, 110, 2.2, skin, { base: .44 }); b.ball(33 + sgn * 6.6, 111, 4.6, 2, skin, { base: .42 }); }
      b.rows(33, 36, Array.from({ length: 42 }, (_, j) => (j < 4 ? 8 + j * 1.6 : j < 20 ? 13 - (j - 4) * .16 : j < 30 ? 10.4 - (j - 20) * .32 : 7.4 + (j - 30) * .12)), skin, { base: .5, tex: veins });
      ribs(33, 44, 5, 10); rag(33, 72, 9, 20);
      for (const sgn of [-1, 1]) { const o = sgn * sway * 2; arm(33 + sgn * 13, 40, 33 + sgn * 20, 62, 33 + sgn * 22 + o * .3, 84 + o, 3.8, skin, { tex: veins }); b.ball(33 + sgn * 20, 62, 3.4, 3.4, skin, { base: .6 }); claw(33 + sgn * 22 + o * .3, 86 + o, sgn, 17, skin); }
      b.limb(33, 30, 4, 33, 38, 4.6, skin, { base: .38 });
      skull(33 + sway, 19 + breathe, 10, 14, 1);
      return;
    }
    for (const sgn of [-1, 1]) { b.limb(45 + sgn * 8, 84, 7, 45 + sgn * 12, 100, 4.6, skin, { tex: veins, base: .44 }); b.limb(45 + sgn * 12, 100, 4.6, 45 + sgn * 10, 116, 3.2, skin, { base: .42 }); b.ball(45 + sgn * 12, 117, 6, 2.4, skin, { base: .42 }); }
    for (const sgn of [-1, 1]) { const o = sgn * sway * 2; arm(45 + sgn * 20, 46, 45 + sgn * 35, 58, 45 + sgn * 37, 78 - o, 4.4, skin, { tex: veins, base: .4 }); claw(45 + sgn * 37, 80 - o, sgn, 15, skin, 5); }
    b.rows(45, 36, Array.from({ length: 52 }, (_, j) => (j < 5 ? 14 + j * 2 : j < 26 ? 23 - (j - 5) * .22 : j < 40 ? 18.4 - (j - 26) * .4 : 13 + (j - 40) * .16)), skin, { base: .5, tex: veins });
    ribs(45, 48, 6, 17);
    rag(45, 80, 15, 24);
    b.ball(45, 66, 9, 5.4, '#4a0a10', { base: .3 }); b.ball(45, 66, 6.4, 3.2, '#160206', { base: .1, flat: 1 });   // miệng thứ hai ở bụng
    for (let i = 0; i < 7; i++) { const x = 38 + i * 2.3, k = 1 - Math.abs(i - 3) * .16; b.limb(x, 66 - 4.8 * k, 1, x + .4, 66 - .6, .3, '#e8dcc0', { base: .66 }); b.limb(x + 1, 66 + 4.8 * k, 1, x + .6, 66 + .8, .3, '#cfc0a0', { base: .56 }); }
    for (const sgn of [-1, 1]) { const o = sgn * sway * 2; arm(45 + sgn * 22, 44, 45 + sgn * 31, 68, 45 + sgn * 33, 94 + o, 5.6, skin, { tex: veins }); b.ball(45 + sgn * 31, 68, 4.8, 4.8, skin, { base: .62 }); claw(45 + sgn * 33, 96 + o, sgn, 19, skin, 5); }
    skull(45 + sway, 20 + breathe, 12.5, 16, 1.25);
  }

  // Mảnh áo bệnh nhân rách quấn ngang hông
  function rag(cx, y0, half, n) {
    b.rows(cx, y0, Array.from({ length: n }, (_, j) => half + Math.min(3, j * .5) + Math.sin(j * .3 + q) * .5), '#5a5e5c', { base: .42, tex: (x, y, u, v) => (n - v * n < hash(Math.floor(x / 2.2), 6) * 11 ? null : Math.sin(u * 8) * .12 + (hash(x >> 2, y >> 2) > .86 ? -.2 : 0)) });
    for (let i = -half; i <= half; i++) b.shade(cx + i, y0 + 1, .6);
  }
  function mirror() {
    // Thân ghép bằng mảnh kính: mỗi mảnh một độ sáng, mép sáng, khe tối
    const tint = ['#7fa6c4', '#9cc4dc', '#5d86aa', '#b8dcec', '#486c92'];
    const shard = (cx, cy, r, a0, i, sides = 5) => {
      const pts = Array.from({ length: sides }, (_, k) => { const a = a0 + k / sides * TAU, rr = r * (.7 + hash(i * 7 + k, 2) * .6); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.15]; });
      const g0 = hash(i, 9);
      b.poly(pts, tint[i % 5], (x, y) => { const s = ((x * .8 + y + i * 13 + frame * 3) % 26 + 26) % 26; return .3 + g0 * .28 + (s < 3 ? .5 : s < 5 ? .22 : 0) - (y - cy) / r * .1; });
      pts.forEach(([x, y], k) => { const [x2, y2] = pts[(k + 1) % sides]; b.line(x, y, x2, y2, (y2 < y ? '#e8f8ff' : '#24405e')); });
    };
    const body = (list, r) => list.forEach(([x, y, k = 1], i) => shard(x + Math.sin(q + i) * .7, y, r * k, i * 1.7, i + 1, 4 + i % 3));
    const limbS = (x1, y1, x2, y2, r, seed) => { const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / (r * 1.35))); for (let i = 0; i <= n; i++) shard(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, r * (1 - i / n * .3), i + seed, seed + i, 4); };
    // Đầu là tấm gương bầu dục khung bạc, trong gương có mặt người vỡ
    const glass = (cx, cy, rx, ry) => {
      b.ball(cx, cy, rx + 3, ry + 3, '#a8a4a0', { base: .5, tex: (x, y) => (hash(Math.floor(Math.atan2(y - cy, x - cx) * 5), 1) - .5) * .3 });
      b.ball(cx, cy, rx, ry, '#a6cfe4', { base: .52, flat: .7, tex: (x, y) => { const s = ((x + y * .7 + frame * 4) % 30 + 30) % 30; return s < 4 ? .3 : s < 7 ? .12 : 0; } });
      for (const sgn of [-1, 1]) { b.ball(cx + sgn * rx * .42, cy - ry * .14, rx * .24, ry * .22, '#0a1420', { base: .1, flat: 1 }); eye(cx + sgn * rx * .42, cy - ry * .12); }
      b.ball(cx, cy + ry * .48, rx * .34, ry * .2, '#0e1a28', { base: .14, flat: .9 });
      const ox = cx + rx * .3, oy = cy - ry * .5;
      for (let i = 0; i < 7; i++) { let x = ox, y = oy; const a = i / 7 * TAU + .4; for (let j = 0; j < rx * 1.5; j++) { x += Math.cos(a + (hash(i, j >> 1) - .5) * .9); y += Math.sin(a + (hash(i, j >> 1) - .5) * .9); if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) break; b.dot(x, y, j % 3 ? '#f4fcff' : '#2a4a68'); } }
      head = [(cx - rx - 3) / 3, (cy - ry - 3) / 3, (rx * 2 + 6) / 3, (ry * 2 + 6) / 3];
    };
    if (tier === 'easy') {
      body([[30, 44, 1.2], [20, 50], [41, 50], [26, 60], [37, 60], [30, 52, 1.1], [15, 62, .7], [46, 62, .7], [30, 66, .8]], 9);
      glass(30 + sway * .6, 23 + breathe, 11, 14);
      return;
    }
    if (tier === 'normal') {
      limbS(28, 78, 25, 108, 4.6, 3); limbS(39, 78, 42, 108, 4.6, 9);
      body([[33, 44, 1.2], [25, 42], [42, 42], [28, 54], [39, 54], [33, 62, 1.05], [29, 72, .9], [38, 72, .9], [33, 50, 1.1]], 8.6);
      limbS(21, 42, 11, 64, 4, 14); limbS(11, 64, 9 + sway, 88, 3.4, 20); limbS(46, 42, 55, 64, 4, 26); limbS(55, 64, 57 - sway, 88, 3.4, 31);
      for (const [x, sgn] of [[9 + sway, -1], [57 - sway, 1]]) for (let i = -1; i <= 1; i++) b.poly([[x + i * 3 - 1, 88], [x + i * 3 + 1.4, 88], [x + i * 4 + sgn, 103 - Math.abs(i) * 3]], '#b8dcec', .6 + i * .1);
      glass(33 + sway * .6, 19 + breathe, 10, 14);
      return;
    }
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (.08 + i / 8 * .84), r0 = 22, r1 = 37 + (i % 2) * 7 + sway; b.poly([[45 + Math.cos(a - .07) * r0, 48 + Math.sin(a - .07) * r0], [45 + Math.cos(a + .07) * r0, 48 + Math.sin(a + .07) * r0], [45 + Math.cos(a) * r1, 48 + Math.sin(a) * r1]], tint[i % 5], .42 + (i % 3) * .14); }   // vành gai kính sau lưng
    limbS(36, 88, 31, 115, 6, 3); limbS(54, 88, 59, 115, 6, 9);
    body([[45, 46, 1.2], [32, 44, 1.1], [58, 44, 1.1], [36, 58], [54, 58], [45, 66, 1.15], [38, 78], [52, 78], [45, 86, .9], [27, 54, .8], [63, 54, .8]], 11);
    limbS(26, 46, 12, 66, 5.4, 14); limbS(12, 66, 8 + sway, 94, 4.4, 20); limbS(64, 46, 78, 66, 5.4, 26); limbS(78, 66, 82 - sway, 94, 4.4, 31);
    for (const [x, sgn] of [[8 + sway, -1], [82 - sway, 1]]) for (let i = -2; i <= 2; i++) b.poly([[x + i * 3 - 1.2, 94], [x + i * 3 + 1.4, 94], [x + i * 3.4 + sgn, 115 - Math.abs(i) * 4]], '#b8dcec', .56 + i * .07);
    [[37, 56], [55, 60], [44, 74]].forEach(([x, y], i) => { b.ball(x, y, 3.4, 2.4, '#0a1420', { base: .1, flat: 1 }); if ((frame + i) % 4) eye(x, y); });
    const extra = eyes.splice(0);
    glass(45 + sway * .6, 20 + breathe, 12.5, 16.5); eyes.push(...extra);
  }
}
