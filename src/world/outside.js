// Phần nằm ngoài các phòng trên bản đồ trường: sông Hàn, hai con đường, mái nhà, mặt sau tòa nhà, khung cửa, cổng phụ.
// Tất cả nướng sẵn vào ảnh nền ở 48 điểm mỗi ô.
import { brush, hash } from './brush.js';
import { kit, grain, grainV, rust } from './furniture.js';

const S = 48, store = new Map();
const once = (key, make) => { if (!store.has(key)) store.set(key, make()); return store.get(key); };
const full = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
function text(g, str, x, y, size, color = '#ffffff') {
  g.font = `bold ${size}px "Segoe UI", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color; g.fillText(str, x, y); g.textBaseline = 'alphabetic';
}
// Biển tên phòng: nền xanh, viền trắng
export function plate(g, str, cx, cy, size = 11) {
  g.font = `bold ${size}px "Segoe UI", Arial, sans-serif`;
  const w = Math.ceil(g.measureText(str).width) + 12, h = size + 6, x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  g.fillStyle = 'rgba(3,4,10,.45)'; g.fillRect(x + 1, y + 2, w, h);
  g.fillStyle = '#e8eef4'; g.fillRect(x, y, w, h); g.fillStyle = '#1f4f94'; g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 1, y + 1, w - 2, 1);
  text(g, str, cx, cy + .5, size);
}

// ---------- Sông và đường ----------
const asphalt = () => once('asphalt', () => { const b = brush(96, 96); b.poly(full(96, 96), '#4a4d55', (x, y) => .44 + (hash(x, y) > .9 ? .12 : hash(x + 9, y) > .92 ? -.14 : 0) + (hash(x >> 4, y >> 4) - .5) * .07); return b.canvas(); });
const paving = () => once('paving', () => { const b = brush(48, 48); b.poly(full(48, 48), '#8d8a84', (x, y) => (x % 12 === 0 || y % 12 === 0 ? .34 : .54) + (hash((x / 12 | 0) * 7, (y / 12 | 0) + 3) - .5) * .13 + ((x % 12) + (y % 12) === 2 ? .08 : 0)); return b.canvas(); });
const water = () => once('water', () => {
  const h = 336, b = brush(3 * S, h), turn = Math.PI * 2 / h;
  b.poly(full(3 * S, h), '#1f4068', (x, y) => .33 + Math.sin(y * turn * 24 + Math.sin(x * .06 + y * turn * 3) * 1.8) * .1 + Math.sin(y * turn * 9 + x * .04) * .05 + (hash(x >> 4, y) > .93 ? .22 : 0) + (hash((x + 5) >> 3, y) > .95 ? -.16 : 0), 0);
  return b.canvas();
});
const tiled = (g, img, x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let j = y; j < y + h; j += img.height) for (let i = x; i < x + w; i += img.width) g.drawImage(img, i, j); g.restore(); };

// lamps: chân cột đèn (theo ô), để vẽ vệt sáng soi xuống mặt sông
export function paintStreets(g, W, H, lamps) {
  const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const h = H * S, w = W * S;
  // Mặt sông: gợn ngang, ánh đèn thành phố bên kia bờ rớt xuống thành vệt đứt đoạn
  tiled(g, water(), 0, 0, 3 * S, h);
  for (let k = 0; k < 34; k++) {
    const y = hash(k, 1) * h, c = ['255,206,120', '255,120,150', '110,214,226', '255,236,190'][k % 4];
    for (let i = 0; i < 9; i++) p(4 + hash(k, 2) * 60 - i * .6 + hash(k, i) * 8, y + i * 5, 10 + hash(i, k) * 26, 1.6, `rgba(${c},${.34 * (1 - i / 9)})`);
  }
  for (const [lx, ly] of lamps) if (lx < 5) for (let i = 0; i < 16; i++) p(3 * S - 12 - i * 7 + hash(i, ly) * 5, ly * S + 12 + (hash(i, 3) - .5) * 26, 16 - i * .5, 2, `rgba(255,196,110,${.42 * (1 - i / 16)})`);
  // Kè đá, lan can, vỉa hè ven sông
  tiled(g, paving(), 3 * S - 6, 0, 40, h); p(3 * S - 12, 0, 7, h, '#3a3d44'); p(3 * S - 6, 0, 2, h, '#b8b4aa');
  tiled(g, asphalt(), 3 * S + 34, 0, 6 * S - 24 - (3 * S + 34), h); tiled(g, paving(), 6 * S - 24, 2 * S, 24, h - 2 * S);
  for (const x of [3 * S + 32, 6 * S - 26]) { p(x, x > 5 * S ? 2 * S : 0, 3, h, '#c2beb2'); p(x + 3, 0, 1, h, 'rgba(0,0,0,.4)'); }
  // Đường Hoa Phượng chạy ngang phía trên, gặp đường Bến Sông ở góc
  tiled(g, asphalt(), 3 * S + 34, 0, w, 2 * S - 20); tiled(g, paving(), 6 * S - 24, 2 * S - 20, w, 20);
  p(6 * S - 26, 2 * S - 22, w, 3, '#c2beb2'); p(6 * S - 26, 2 * S - 19, w, 1, 'rgba(0,0,0,.4)');
  const mid = 4 * S + 24, dash = (x, y, a, b) => { for (let k = 0; k < Math.max(a, b); k += 4) if (hash(x + k, y) > .13) p(x + (a > b ? k : 0), y + (b > a ? k : 0), a > b ? 4 : a, b > a ? 4 : b, 'rgba(226,220,196,.62)'); };
  for (let y = 3 * S; y < h; y += 84) dash(mid, y, 4, 44);
  for (let x = 7 * S; x < w; x += 84) if (x < 34 * S - 40 || x > 37.6 * S) dash(x, 36, 44, 4);
  for (let k = 0; k < 7; k++) dash(35 * S - 34 + k * 25, 4, 13, 68);   // vạch qua đường trước cổng
  // Vũng nước mưa và nắp cống
  for (let k = 0; k < 46; k++) {
    const side = k % 3 === 0, x = side ? 3 * S + 60 + hash(k, 5) * 54 : 6 * S + hash(k, 5) * (w - 7 * S), y = side ? 2 * S + hash(k, 6) * (h - 3 * S) : 8 + hash(k, 6) * 52, r = 9 + hash(k, 7) * 15;
    g.fillStyle = 'rgba(30,44,74,.6)'; g.beginPath(); g.ellipse(x, y, side ? r * .8 : r * 1.7, r * .5, 0, 0, 7); g.fill(); p(x - r * .5, y - r * .2, r * .9, 1, 'rgba(190,212,248,.6)');
  }
  for (const [x, y] of [[4.35, 9], [4.35, 26], [24, .5], [52, .5]]) { g.fillStyle = '#24262c'; g.beginPath(); g.ellipse(x * S, y * S, 13, 9, 0, 0, 7); g.fill(); g.strokeStyle = '#6a6e78'; g.lineWidth = 1; g.stroke(); for (let i = -2; i < 3; i++) p(x * S - 8, y * S + i * 3, 16, 1, '#4a4e58'); }
  // Lan can: trụ và hai thanh ngang nhìn dọc
  for (let y = 0; y < h; y += 26) { p(3 * S - 3, y + 3, 9, 14, 'rgba(3,4,10,.4)'); p(3 * S - 5, y - 6, 7, 20, '#7c848e'); p(3 * S - 5, y - 6, 2, 20, '#c0c8d0'); p(3 * S - 6, y - 8, 9, 3, '#d8dee4'); }
  p(3 * S - 3, 0, 3, h, '#a4acb6'); p(3 * S - 3, 0, 1, h, '#e4eaf0');
}
// Biển tên đường cạnh cổng
export function streetSign(g, X, Y, str) {
  g.fillStyle = 'rgba(3,4,10,.45)'; g.fillRect(X - 3, Y + 40, 12, 4); g.fillStyle = '#5a626c'; g.fillRect(X, Y, 4, 42); g.fillStyle = '#a8b0ba'; g.fillRect(X, Y, 1, 42);
  plate(g, str, X + 2, Y, 11);
}

// ---------- Mái ngói ----------
// slope: 'n' mái phía sân trước (khuất sáng), 's' mái phía sân sau. ridge: có nóc. eave: 'top' / 'bottom' có máng nước
export function paintRoof(g, x, y, slope, ridge, eave) {
  const v = Math.floor(hash(x, y) * 5);
  g.drawImage(once(`roof|${v}|${slope}|${ridge}|${eave}`, () => {
    const { b, face } = kit();
    b.poly(full(48, 48), '#8c4a3a', (i, j) => {
      const row = Math.floor(j / 8), a = i + (row % 2) * 6, u = (a % 12) / 12, jj = j % 8;
      return (slope === 'n' ? .4 : .5) + Math.sin(u * Math.PI) * .15 - (jj === 7 ? .24 : 0) + (jj === 0 ? .1 : 0) - (a % 12 === 0 ? .16 : 0) + (hash(Math.floor(a / 12) + v * 9, row + v * 5) - .5) * .17 + (hash((i >> 2) + v * 31, (j >> 2) + v * 17) > .95 ? -.12 : 0);
    });
    for (let k = 0; k < 5; k++) { const mx = hash(k, v) * 44, my = hash(k + 4, v) * 44; if (hash(k, v + 8) > .5) for (let i = 0; i < 9; i++) b.dot(mx + hash(i, k) * 8, my + hash(i, k + 1) * 4, i % 2 ? '#4e5c34' : '#66743e'); }   // rêu
    if (ridge) { for (let i = 0; i < 48; i += 16) face(i, 0, 16, 9, '#a4584a', .62); for (let i = 0; i < 48; i++) { b.shade(i, 9, .5); b.shade(i, 10, .7); } }
    if (eave === 'top') { face(0, 0, 48, 6, '#7a828c', .62); b.line(0, 6, 47, 6, '#2a2228'); }
    if (eave === 'bottom') { for (let i = 0; i < 48; i++) b.shade(i, 40, .8); face(0, 42, 48, 6, '#7a828c', .56); }
    return b.canvas();
  }), x * S, y * S);
}
const ROOFTOP = {
  // bồn nước inox nằm ngang trên giá sắt
  tank: ({ b, face }) => { for (const x of [9, 36]) face(x, 26, 4, 16, '#565d66', .5); face(7, 38, 35, 3, '#565d66', .6); b.limb(12, 19, 12, 37, 19, 12, '#c2ccd6'); for (const x of [15, 25, 34]) { b.line(x, 8, x, 30, '#8a949e'); b.line(x + 1, 8, x + 1, 30, '#eef4f8'); } b.ball(25, 7.4, 4, 2, '#9aa4ae', { base: .6 }); b.limb(43, 26, 1.2, 43, 44, 1.2, '#7a828c'); },
  // cục nóng máy lạnh
  ac: ({ b, face, cube }) => { cube(8, 10, 33, 28, 7, '#c8cdd0', rust); b.ball(20, 27, 9, 9, '#50585e', { base: .42 }); b.ball(20, 27, 2.4, 2.4, '#a8b0b6'); for (let k = 0; k < 4; k++) b.line(13, 21 + k * 4, 27, 21 + k * 4, '#8a949a'); for (let k = 0; k < 5; k++) b.line(32, 20 + k * 3, 38, 20 + k * 3, '#7a848a'); face(9, 38, 5, 4, '#4a5056', .5); face(35, 38, 5, 4, '#4a5056', .5); },
  // ống thông hơi
  vent: ({ b }) => { b.limb(24, 42, 5, 24, 22, 5, '#8a9098', { tex: rust }); b.ball(24, 16, 10, 7, '#a4abb4', { base: .56 }); for (let k = -3; k <= 3; k++) b.line(24 + k * 2.6, 11, 24 + k * 3, 21, '#5a626c'); },
};
export const rooftop = (g, kind, x, y) => {
  g.fillStyle = 'rgba(3,4,10,.42)'; g.beginPath(); g.ellipse(x * S + 28, y * S + 42, 21, 5, 0, 0, 7); g.fill();
  g.drawImage(once('top|' + kind, () => { const f = kit(); ROOFTOP[kind](f); f.b.outline(.24); return f.b.canvas(); }), x * S, y * S);
};

// Mặt sau tòa nhà nhìn từ sân sau: tường trắng sọc xanh, cửa sổ chớp. lit: phòng còn sáng đèn
export const windowLit = x => hash(x, 5) > .45 && Math.floor(hash(x, 77) * 4) !== 3;
export function paintFacade(g, X, Y, x, lit) {
  const v = Math.floor(hash(x, 77) * 4), on = lit && windowLit(x);
  g.drawImage(once(`facade|${v}|${on}`, () => {
    const { b, face } = kit();
    b.poly(full(48, 48), '#dfe4ea', (i, j) => .64 - j / 190 + (hash(Math.floor(i / 1.6) + v * 40, 4) > .86 && j > 34 - hash(i, 6) * 16 ? -.1 : 0));
    face(0, 0, 48, 8, '#2f5ea8', .56); face(0, 40, 48, 8, '#2f5ea8', .42);
    if (v === 3) { face(9, 11, 30, 26, '#8d969e', .56); for (let k = 0; k < 6; k++) b.line(12, 15 + k * 3.6, 36, 15 + k * 3.6, '#58626c'); }   // lam gió
    else {
      face(8, 10, 32, 27, '#f0f3f6', .66); b.poly([[11, 13], [37, 13], [37, 34], [11, 34]], on ? '#e8b85c' : '#1c2c46', (i, j) => (on ? .74 - Math.hypot(i - 24, j - 14) / 70 : .42) + (!on && (i + j) % 19 < 3 ? .2 : 0));
      face(23, 12, 3, 23, '#f0f3f6', .6); if (on && v === 1) { b.ball(16, 27, 3, 3.4, '#2a1c18', { base: .2 }); b.rows(16, 30, Array(5).fill(4), '#2a1c18', { curve: 0, base: .2 }); }   // có bóng người
      b.line(8, 38, 40, 38, '#8a96a4');
    }
    return b.canvas();
  }), X, Y);
}

// ---------- Khung cửa ----------
const FRAME = { indoor: ['#6a4628', '#7a5232', '#5c3a20'], entry: ['#d6dbe2', '#2f5ea8', '#7fa6c8'], porch: ['#dfe4ea', '#2f5ea8', '#7fa6c8'], gate: ['#8a4a34', '#4a525c', '#9aa0a8'] };
export function paintDoorway(g, [axis, x, y, len, style, label, shift = 0]) {
  const X = x * S, Y = y * S, L = len * S, [post, top, leaf] = FRAME[style];
  if (axis === 'h') {
    g.drawImage(once(`h|${len}|${style}`, () => {
      const w = L + 20, f = kit(w, 62), { b, face } = f;
      for (const px of [0, w - 10]) face(px, 6, 10, 56, post, .56, style === 'indoor' ? grainV : undefined);
      if (style === 'porch') { for (const px of [0, w - 10]) { face(px - 1, 4, 12, 6, '#f4f6f8', .74); face(px - 1, 54, 12, 8, '#b8bec6', .5); } }
      else {
        // hai cánh mở sát vào tường, nhìn thấy cạnh
        for (const [px, k] of [[10, .5], [w - 17, .4]]) { face(px, 14, 7, 46, leaf, k, style === 'indoor' ? grainV : undefined); b.box(px + (px < 20 ? 4 : 1), 36, 2, 4, '#e8c060'); }
        face(0, 0, w, 13, top, .62, style === 'indoor' ? grain : undefined); for (let i = 10; i < w - 10; i++) { b.shade(i, 14, .5); b.put(i, 13, [14, 12, 20]); }
      }
      return b.canvas();
    }), X - 10, Y - 12);
    if (label) plate(g, label, X + L / 2, Y - 5, len > 1 ? 11 : 9);
    return;
  }
  // Cửa ở tường dọc: thấy bậu cửa và hai đầu trụ
  g.fillStyle = 'rgba(3,4,10,.34)'; g.fillRect(X - 5, Y, 10, L); g.fillStyle = top; g.fillRect(X - 2, Y, 4, L); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(X - 2, Y, 1, L);
  const cap = once(`v|${style}`, () => { const f = kit(style === 'gate' ? 24 : 18, style === 'gate' ? 40 : 26), { b, face } = f, w = b.w, h = b.h; face(0, 8, w, h - 8, post, .5, style === 'gate' ? (i, j) => (j % 6 === 0 || (i + (j / 6 | 0) % 2 * 5) % 10 === 0 ? -.14 : 0) : undefined); face(0, 0, w, 9, style === 'gate' ? '#c8c0b0' : top, .74); return b.canvas(); });
  g.drawImage(cap, X - cap.width / 2, Y - cap.height + 6); g.drawImage(cap, X - cap.width / 2, Y + L - 8);
  if (style === 'gate') for (const [lx, dir] of [[X + 12, 1], [X - 12, -1]]) for (let k = 0; k < 5; k++) { g.fillStyle = '#2c3138'; g.fillRect(lx + dir * k * 7 - 1, Y - 24, 3, 26); g.fillStyle = '#a4acb6'; g.fillRect(lx + dir * k * 7 - 1, Y - 24, 1, 26); if (k < 4) { g.fillStyle = '#5a626c'; g.fillRect(lx + dir * k * 7 + (dir > 0 ? 0 : -7), Y - 19, 7, 2); g.fillRect(lx + dir * k * 7 + (dir > 0 ? 0 : -7), Y - 4, 7, 2); } }   // cánh sắt mở nép tường
  if (label) plate(g, label, X + shift * 44, Y - 27, 11);
}

// Cổng phụ ở tường trái nhà xe, mở ra đường Bến Sông. (X, Y): góc trên trái của hai ô cổng
export function paintSideGate(g, X, Y) {
  tiled(g, asphalt(), X - 24, Y + 4, 72, 88);
  g.drawImage(once('cong phu', () => {
    const f = kit(48, 132), { b, face } = f;
    const brick = (i, j) => (j % 6 === 0 || (i + (j / 6 | 0) % 2 * 6) % 12 === 0 ? -.16 : 0);
    // Cánh lùa bằng sắt nhìn dọc: hai ray, song đứng xếp chồng
    for (let y = 36; y < 104; y += 7) { b.limb(24, y, 1.7, 24, y + 15, 1.7, '#9aa4b0'); b.dot(24, y - 1, '#ffe288'); }
    b.box(19, 30, 2, 82, '#4a525c'); b.box(28, 32, 2, 82, '#5a626c'); b.line(19, 30, 19, 112, '#a4aeba');
    for (let k = 0; k < 9; k++) b.dot(22 + (k % 2) * 3, 66 + k, k % 2 ? '#e8ecf0' : '#8a929c'); face(18, 72, 12, 11, '#c8a24a', .62); b.box(23, 76, 2, 4, '#1a1408');   // xích, ổ khóa
    for (const y of [0, 98]) { face(12, y + 6, 24, 28, '#8a4a34', .5, brick); face(10, y, 28, 8, '#c8c0b0', .74); }
    b.outline(.24);
    return b.canvas();
  }), X, Y - 22);
}
