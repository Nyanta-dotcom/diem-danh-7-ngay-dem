// Lớp chi tiết phủ lên nền phòng ở độ phân giải 48 điểm mỗi ô: cây, xe, ghế, bóng khối, vết bẩn, vũng nước, cột đèn.
// Nướng một lần vào ảnh nền nên không tốn gì lúc chơi. Vết trang trí phải nhỏ và nhạt hơn manh mối (manh mối có lấp lánh).
import { FIXTURES } from './lights.js';

const S = 48;
// Lối lát đá trong vườn: từ sân trước vào đài phun nước rồi xuống cửa sau thư viện
export const gardenWalk = (x, y) => (y >= 4 && y <= 5 && x <= 10) || (x >= 9 && x <= 10 && y >= 4) || (x >= 8 && x <= 11 && y >= 3 && y <= 6);

// Cột đèn đường: chân, thân, chụp đèn
export function lampPost(g, X, Y) {
  const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  p(X - 6, Y + 26, 13, 5, 'rgba(4,4,10,.5)'); p(X - 5, Y + 21, 10, 7, '#23272e'); p(X - 5, Y + 21, 10, 1, '#4a525e');
  p(X - 2, Y - 14, 4, 36, '#2e333c'); p(X - 2, Y - 14, 1, 36, '#5a6472');
  p(X - 9, Y - 19, 18, 5, '#1c2026'); p(X - 9, Y - 19, 18, 1, '#525c6a'); p(X - 7, Y - 14, 14, 5, '#fff0c2'); p(X - 5, Y - 9, 10, 2, '#ffd98a');
}

const SOLID = new Set(['#', 'W', 'E', 'L', 'B', 'S', 'C']);

export function applyDetail(g, name, at, rnd) {
  const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const pick = list => list[rnd() * list.length | 0];
  const each = fn => { for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) fn(at(x, y), x, y); };
  const floorAt = (x, y) => at(x, y) === '.';
  const spot = () => { for (let i = 0; i < 60; i++) { const x = rnd() * 20 | 0, y = rnd() * 13 | 0; if (floorAt(x, y) && !(name === 'garden' && gardenWalk(x, y))) return [x, y]; } return null; };

  // ---------- Mảng sáng tối lớn: phá cái đều tăm tắp của gạch lát ----------
  function blotches(n, color, lo, hi, a) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * 960, y = rnd() * 624, r = lo + rnd() * (hi - lo), s = g.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(0, `rgba(${color},${a})`); s.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // Vệt nứt: đường gãy khúc mảnh
  function crack(x, y, n, color) {
    for (let i = 0, dir = rnd() < .5 ? 1 : -1; i < n; i++) {
      const w = 3 + rnd() * 7;
      p(x, y, w, 1, color); if (rnd() < .3) p(x, y + 1, 2, 1, color);
      x += dir * w * (dir > 0 ? 1 : .6); y += rnd() < .6 ? 1 + rnd() * 3 : -1;
    }
  }
  // Vũng nước mép răng cưa, ăn màu trời đêm, có ánh hắt
  function puddle(x, y, w, h, [deep, lit, rim] = ['38,54,84,.78', '176,204,244,.55', '24,26,34,.4']) {
    const rows = Math.max(3, Math.round(h / 3));
    for (let i = 0; i < rows; i++) {
      const k = Math.sin((i + .5) / rows * Math.PI), rw = w * (.45 + .55 * k) * (.88 + rnd() * .2), rx = x + (w - rw) / 2 + (rnd() - .5) * 8;
      p(rx - 2, y + i * 3, rw + 4, 3, `rgba(${rim})`);
      p(rx, y + i * 3, rw, 3, `rgba(${deep})`);
      if (i > 0 && i < rows - 1 && rnd() < .8) p(rx + rw * (.15 + rnd() * .5), y + i * 3 + 1, 6 + rnd() * rw * .25, 1, `rgba(${lit})`);
      if (i === 0) p(rx + 3, y, rw - 6, 1, 'rgba(190,214,248,.5)');
    }
  }
  const leaf = (x, y) => { const c = pick(['#8a5a2a', '#a8742e', '#6a4a24', '#7a3a22', '#5c6a2e']); p(x, y, 5, 3, c); p(x + 1, y - 1, 3, 1, c); p(x + 4, y + 1, 2, 1, '#3a2614'); };

  // ---------- Cây ----------
  // Tán lá xếp từ trong ra ngoài, tối tới sáng, sáng về phía trên bên trái. tall: cây to hơn ô
  function tree(X, Y, R) {
    const cx = X + S / 2, cy = Y + S / 2 - 3;
    g.fillStyle = 'rgba(4,8,8,.45)'; g.beginPath(); g.ellipse(cx + 5, cy + R * .78, R * .98, R * .42, 0, 0, 7); g.fill();
    const tint = rnd() * 14 - 7;
    const tone = k => `rgb(${Math.round(18 + 62 * k + tint)},${Math.round(36 + 104 * k)},${Math.round(20 + 40 * k)})`;
    const dabs = [];
    for (let i = 0; i < 150; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * R, dx = Math.cos(a) * r, dy = Math.sin(a) * r * .88;
      const lit = .5 - (dx * .5 + dy * .85) / R * .55 - r / R * .12 + (rnd() - .5) * .26;
      dabs.push([dx, dy, Math.max(0, Math.min(1, lit))]);
    }
    for (const [dx, dy] of dabs) p(cx + dx - 5, cy + dy - 4, 11, 9, '#0c1610');
    dabs.sort((u, v) => u[2] - v[2]);
    for (const [dx, dy, k] of dabs) {
      const w = 5 + rnd() * 3;
      p(cx + dx - w / 2, cy + dy - 2, w, 4, tone(k * .8)); p(cx + dx - w / 2 + 1, cy + dy - 3, w - 2, 1, tone(Math.min(1, k * .8 + .16)));
    }
  }
  // Cây cau: thân đốt, tàu lá xòe
  function palm(X, Y) {
    g.fillStyle = 'rgba(4,8,8,.4)'; g.beginPath(); g.ellipse(X + 28, Y + 43, 19, 6, 0, 0, 7); g.fill();
    for (let i = 0; i < 9; i++) { p(X + 21 + (i % 2 ? .5 : 0), Y + 6 + i * 4, 7, 4, i % 2 ? '#7c6248' : '#8c7054'); p(X + 21, Y + 9 + i * 4, 7, 1, '#4e3c2a'); p(X + 21, Y + 6 + i * 4, 2, 3, '#a88a68'); }
    p(X + 20, Y - 1, 9, 8, '#5c7a3a');
    for (const [dx, dy, len] of [[-1, -.55, 25], [1, -.55, 25], [-1, -.05, 27], [1, -.05, 27], [-.75, .5, 20], [.75, .5, 20], [-.3, -1, 19], [.35, -1, 19]])
      for (let i = 0; i < len; i += 2) {
        const k = i / len, x = X + 24 + dx * i, y = Y + 1 + dy * i + k * k * 15, w = 7 * (1 - k * .55);
        p(x - 1, y, 3, 2, '#2c4a20');
        p(x - 1, y - w * .55, 2, w * .55, dy < 0 ? '#5a8a3c' : '#47722f'); p(x - 1, y + 2, 2, w * .75, '#2b4c22');
      }
  }
  // Xe máy dựng chân chống, nhìn nghiêng
  function bike(X, Y) {
    const [body, hi] = pick([['#9a2228', '#d8565a'], ['#27437c', '#5f86cc'], ['#26262c', '#5a5a66'], ['#b8bcc2', '#f2f4f6'], ['#2f5e38', '#5f9a68'], ['#c08a2a', '#ecc060']]);
    g.fillStyle = 'rgba(4,4,10,.45)'; g.beginPath(); g.ellipse(X + 25, Y + 42, 23, 5, 0, 0, 7); g.fill();
    const wheel = (x, y) => {
      g.fillStyle = '#101014'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
      g.fillStyle = '#6e7278'; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill();
      g.fillStyle = '#1c1c22'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); p(x - 1, y - 1, 2, 2, '#c8ccd2');
    };
    wheel(X + 10, Y + 34); wheel(X + 39, Y + 34);
    p(X + 15, Y + 31, 19, 5, '#34363c'); p(X + 17, Y + 33, 8, 5, '#8a8f96'); p(X + 4, Y + 32, 12, 2, '#a8adb4');   // máy, ống bô
    p(X + 5, Y + 21, 20, 5, '#15151a'); p(X + 6, Y + 20, 17, 2, '#2e2e36');                                       // yên
    p(X + 7, Y + 25, 17, 6, body); p(X + 8, Y + 25, 14, 1, hi); p(X + 2, Y + 24, 5, 3, '#c0282d');                 // đuôi, đèn hậu
    p(X + 22, Y + 28, 12, 4, body); p(X + 31, Y + 17, 7, 14, body); p(X + 32, Y + 17, 2, 12, hi);                  // yếm
    p(X + 36, Y + 25, 3, 9, '#7c8188'); p(X + 31, Y + 13, 9, 4, '#202026'); p(X + 28, Y + 12, 6, 2, '#0e0e12');     // phuộc, tay lái
    p(X + 38, Y + 17, 4, 5, '#f4ecc8'); p(X + 34, Y + 27, 11, 3, body); p(X + 28, Y + 8, 3, 4, '#8a9098');           // đèn pha, dè trước, gương
  }
  // ---------- Theo từng phòng ----------
  if (name === 'classroom') {
    blotches(7, '30,16,8', 90, 210, .16); blotches(4, '255,214,150', 80, 170, .05);
    for (const y of [5, 7, 9]) for (let i = 0; i < 26; i++) p(60 + rnd() * 820, y * S + 8 + rnd() * 32, 18 + rnd() * 40, 1, 'rgba(255,226,180,.07)');   // lối đi mòn bóng
    for (let i = 0; i < 90; i++) p(6 * S + rnd() * 8 * S, 50 + rnd() * rnd() * 60, 2, 2, `rgba(236,240,232,${.05 + rnd() * .13})`);                     // bụi phấn dưới bảng
    // Dãy cửa sổ bên trái ngó ra đường Bến Sông và sông Hàn: ghế số 1 ngồi cạnh đây
    for (const y of [2, 3, 6, 7, 9, 10]) if (at(0, y) === '#') { p(16, y * S + 3, 16, 42, '#8a7452'); p(18, y * S + 5, 12, 38, '#3c5a86'); p(20, y * S + 5, 3, 38, '#86aee0'); p(16, y * S + 23, 16, 2, '#8a7452'); for (let i = 0; i < 7; i++) p(S + i * 11, y * S + 4 + i * 2, 11, 40, `rgba(126,164,226,${.13 * (1 - i / 7)})`); }
    for (let i = 0; i < 5; i++) { const s = spot(); if (s) { const x = s[0] * S + rnd() * 34, y = s[1] * S + rnd() * 34; p(x, y + 5, 8, 2, 'rgba(0,0,0,.25)'); p(x, y, 7, 5, '#b8b2a2'); p(x + 1, y, 3, 2, '#d8d2c2'); } }   // giấy vo
  } else if (name === 'hall') {
    blotches(8, '34,40,36', 70, 170, .17); blotches(4, '255,255,240', 90, 160, .06);
    for (let i = 0; i < 40; i++) p(rnd() * 960, 5 * S + 20 + rnd() * 2 * S, 20 + rnd() * 60, 1, 'rgba(255,255,255,.06)');
    for (let i = 0; i < 6; i++) crack(60 + rnd() * 820, 5 * S + 12 + rnd() * 110, 5, 'rgba(40,46,42,.5)');
    for (let i = 0; i < 9; i++) p(50 + rnd() * 850, 5 * S + 20 + rnd() * 105, 12 + rnd() * 22, 2, 'rgba(30,34,34,.13)');   // vệt đế giày
  } else if (name === 'wc') {
    blotches(9, '40,62,58', 60, 150, .17);
    for (let x = 3; x < 10; x++) for (let i = 0; i < 3; i++) p(x * S + 6 + rnd() * 36, 2 * S + rnd() * 14, 2, 8 + rnd() * 22, 'rgba(120,84,44,.16)');   // gỉ sét dưới bồn
    for (const [x, y, w, h] of [[3.2, 3.4, 70, 18], [11.4, 4.3, 96, 24], [6.1, 7.2, 60, 15], [15.2, 7.6, 78, 21], [2.2, 8.3, 52, 15]]) puddle(x * S, y * S, w, h, ['108,152,170,.5', '236,250,255,.8', '70,104,114,.18']);
  } else if (name === 'room') {
    blotches(6, '70,96,84', 90, 190, .12);
    g.strokeStyle = 'rgba(60,76,70,.2)'; g.lineWidth = 2;
    for (const d of [0, 14]) { g.beginPath(); g.moveTo(1.5 * S, 6.2 * S + d); g.bezierCurveTo(6 * S, 5.6 * S + d, 10 * S, 8.6 * S + d, 18.8 * S, 8 * S + d); g.stroke(); }   // vệt bánh băng ca
  } else if (name === 'library') {
    g.strokeStyle = 'rgba(196,146,78,.34)'; g.lineWidth = 3; g.strokeRect(1.42 * S, 2.42 * S, 17.16 * S, 9.16 * S);
    g.strokeStyle = 'rgba(196,146,78,.2)'; g.lineWidth = 1; g.strokeRect(1.56 * S, 2.56 * S, 16.88 * S, 8.88 * S);
    blotches(8, '18,4,10', 80, 190, .24); blotches(5, '230,150,120', 60, 130, .05);
    for (let i = 0; i < 160; i++) p(60 + rnd() * 850, 110 + rnd() * 460, 3, 1, rnd() < .5 ? 'rgba(20,6,10,.25)' : 'rgba(220,150,140,.09)');
  } else if (name === 'nhaxe') {
    blotches(9, '14,14,20', 70, 180, .26);
    for (let i = 0; i < 9; i++) { const s = spot(); if (s) { const x = s[0] * S + 24, y = s[1] * S + 24, r = 10 + rnd() * 16; g.fillStyle = 'rgba(10,10,16,.4)'; g.beginPath(); g.ellipse(x, y, r * 1.3, r * .6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(96,84,130,.2)'; g.beginPath(); g.ellipse(x - 3, y - 2, r * .7, r * .3, 0, 0, 7); g.fill(); } }
    each((c, x, y) => {   // vạch chia chỗ đậu, sơn đã tróc
      if (c !== 'M') return;
      const line = (lx, ly, w, h) => { for (let k = 0; k < Math.max(w, h); k += 6) if (rnd() < .82) p(lx + (w > h ? k : 0), ly + (h > w ? k : 0), w > h ? 6 : 3, h > w ? 6 : 3, 'rgba(214,206,170,.5)'); };
      line(x * S - 2, y * S - 4, 3, 54); if (at(x + 1, y) !== 'M') line(x * S + 47, y * S - 4, 3, 54);
      line(x * S, y * S - 5, 48, 3);
    });
    each((c, x, y) => { if (c === 'M') bike(x * S, y * S); });
  } else if (name === 'yard') {
    blotches(10, '20,18,24', 80, 200, .22); blotches(4, '90,110,70', 60, 120, .1);
    for (const [x, y, w, h] of [[3.2, 4.4, 92, 27], [11.1, 3.5, 74, 21], [15, 8.6, 88, 27], [6.2, 9.4, 116, 33], [8.7, 6.7, 52, 15], [1.4, 9.7, 58, 18], [12.2, 10.4, 66, 18]]) puddle(x * S, y * S, w, h);
    for (let i = 0; i < 34; i++) { const near = rnd() < .6, x = near ? rnd() * 19 * S : 50 + rnd() * 860, y = near ? 2 * S + rnd() * 70 : 100 + rnd() * 460; if (at(x / S | 0, y / S | 0) === '.') leaf(x, y); }
    for (const [x, y] of [[9.05, 9.9], [4.6, 5.3]]) { p(x * S, y * S, 32, 20, '#1e2026'); for (let k = 3; k < 30; k += 6) p(x * S + k, y * S + 3, 3, 14, '#4a4e58'); p(x * S, y * S, 32, 1, '#6c727e'); }   // nắp cống
    for (let x = 1; x < 19; x++) if (rnd() < .7 && at(x, 1) === 'G') for (let i = 0; i < 5; i++) p(x * S + rnd() * 44, 2 * S + rnd() * 9, 3, 2, 'rgba(74,100,56,.6)');   // rêu chân hàng cây
    each((c, x, y) => {   // vỉa hè ngoài cổng
      if (c !== 'R') return;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = 124 + rnd() * 26; p(x * S + i * 12, y * S + j * 12, 11, 11, `rgb(${k | 0},${k - 3 | 0},${k - 9 | 0})`); }
      if (x > 8 && x < 11) p(x * S, y * S, S, S, 'rgba(30,30,38,.28)');
    });
  } else if (name === 'backyard') {
    // Sân bóng kẻ vạch sơn đã phai, đất ẩm dưới mái, rác lá
    blotches(10, '16,18,22', 80, 190, .24);
    const X0 = 6 * S + 14, Y0 = 3 * S + 10, X1 = 14 * S - 14, Y1 = 11 * S + 20, my = (Y0 + Y1) / 2, mx = (X0 + X1) / 2;
    p(X0, Y0, X1 - X0, Y1 - Y0, 'rgba(58,104,82,.3)');
    const worn = (x, y, w, h) => { for (let k = 0; k < Math.max(w, h); k += 5) if (rnd() < .84) p(x + (w > h ? k : 0), y + (h > w ? k : 0), w > h ? 5 : 4, h > w ? 5 : 4, 'rgba(226,224,204,.6)'); };
    worn(X0, Y0, X1 - X0, 4); worn(X0, Y1, X1 - X0, 4); worn(X0, Y0, 4, Y1 - Y0); worn(X1, Y0, 4, Y1 - Y0); worn(X0, my, X1 - X0, 4);
    for (let a = 0; a < 6.283; a += .07) if (rnd() < .84) p(mx + Math.cos(a) * 58, my + Math.sin(a) * 50, 5, 4, 'rgba(226,224,204,.6)');
    for (const [y, dir] of [[Y0, 1], [Y1, -1]]) for (let a = 0; a <= 3.15; a += .06) if (rnd() < .84) p(mx + Math.cos(a) * 74, y + dir * Math.sin(a) * 66, 5, 4, 'rgba(226,224,204,.5)');
    for (const [x, y, w, h] of [[2.2, 4.6, 84, 24], [14.6, 5.4, 96, 27], [7.1, 8.8, 104, 27], [11.5, 1.3, 70, 18], [3.4, 10.3, 66, 18], [15.8, 10.6, 60, 18]]) puddle(x * S, y * S, w, h);
    for (let i = 0; i < 7; i++) { const s = spot(); if (s) crack(s[0] * S + 6, s[1] * S + 10 + rnd() * 24, 6, 'rgba(40,42,40,.6)'); }
    for (let i = 0; i < 26; i++) { const s = [1 + rnd() * 18, rnd() < .6 ? 10.4 + rnd() * 1.3 : 1.2 + rnd() * 9]; if (floorAt(s[0] | 0, s[1] | 0)) leaf(s[0] * S, s[1] * S); }
  } else if (name === 'garden') {
    blotches(12, '8,20,12', 70, 190, .3); blotches(6, '150,180,90', 60, 130, .08);
    for (let i = 0; i < 260; i++) {   // túm cỏ cao thấp
      const s = spot(); if (!s) break;
      const x = s[0] * S + rnd() * 44, y = s[1] * S + rnd() * 40, c = pick(['#4f7a3c', '#3c6430', '#6a9248']);
      p(x, y, 1, 7, c); p(x + 2, y - 3, 1, 10, c); p(x + 4, y + 1, 1, 6, c); p(x, y + 7, 6, 1, 'rgba(8,20,10,.35)');
    }
    for (let i = 0; i < 24; i++) { const s = spot(); if (s) leaf(s[0] * S + rnd() * 40, s[1] * S + rnd() * 40); }
    for (const [x, y, w, h] of [[8.4, 10.1, 80, 21], [2.1, 6.6, 58, 15]]) puddle(x * S, y * S, w, h);
  } else if (name === 'ham' || name === 'kho' || name === 'secret') {
    blotches(9, '6,6,10', 70, 170, .3);
    for (let i = 0; i < 8; i++) { const s = spot(); if (s) crack(s[0] * S + 6, s[1] * S + 10 + rnd() * 24, 6, 'rgba(8,8,12,.6)'); }
    if (name === 'ham') for (let i = 0; i < 4; i++) { const s = spot(); if (s) puddle(s[0] * S + 2, s[1] * S + 10, 40 + rnd() * 26, 15); }
  }

  if (name === 'yard' || name === 'garden' || name === 'backyard') { each((c, x, y) => { if (c === 'P') palm(x * S, y * S); }); each((c, x, y) => { if (c === 'G') tree(x * S, y * S, 23 + rnd() * 4); }); }

  // Cột cờ: vẽ sau tán cây để lá cờ không bị che
  each((c, x, y) => {
    if (c !== 'F') return;
    const X = x * S, Y = y * S;
    g.fillStyle = 'rgba(4,8,8,.4)'; g.beginPath(); g.ellipse(X + 28, Y + 42, 18, 5, 0, 0, 7); g.fill();
    p(X + 13, Y + 35, 22, 8, '#6e7076'); p(X + 13, Y + 35, 22, 2, '#a4a6ac'); p(X + 17, Y + 29, 14, 6, '#84868c'); p(X + 17, Y + 29, 14, 1, '#b8bac0');
    p(X + 22, Y - 38, 4, 68, '#b4b8be'); p(X + 22, Y - 38, 1, 68, '#e8ecf0'); p(X + 25, Y - 38, 1, 68, '#74787e'); p(X + 21, Y - 41, 6, 4, '#e3b84b');
    for (let i = 0; i < 36; i += 3) { const dy = Math.round(Math.sin(i / 6) * 2 + i * .22); p(X + 26 + i, Y - 36 + dy, 3, 24, i % 12 < 6 ? '#c01d27' : '#a01620'); }   // cờ ướt, rủ nhẹ
    for (const [a, b, w, h] of [[8, 8, 2, 8], [5, 10, 8, 3], [6, 13, 6, 2]]) p(X + 33 + a, Y - 34 + b, w, h, '#f4cf3a');
  });

  // ---------- Bóng khối: chân tường, góc phòng, dưới đồ đạc ----------
  const solid = (x, y) => SOLID.has(at(x, y));
  each((c, x, y) => {
    if (SOLID.has(c)) return;
    const X = x * S, Y = y * S;
    if (solid(x, y - 1)) for (let i = 0; i < 9; i++) p(X, Y + i * 3, S, 3, `rgba(3,4,10,${.5 * (1 - i / 9) ** 1.6})`);
    if (solid(x - 1, y)) for (let i = 0; i < 6; i++) p(X + i * 3, Y, 3, S, `rgba(3,4,10,${.34 * (1 - i / 6) ** 1.5})`);
    if (solid(x + 1, y)) for (let i = 0; i < 5; i++) p(X + S - 3 - i * 3, Y, 3, S, `rgba(3,4,10,${.24 * (1 - i / 5) ** 1.5})`);
    if (solid(x, y + 1)) for (let i = 0; i < 3; i++) p(X, Y + S - 3 - i * 3, S, 3, `rgba(3,4,10,${.22 * (1 - i / 3)})`);
  });
  each((c, x, y) => {   // gầm bàn đổ bóng xuống sàn phía trước
    if (c !== 'D' && c !== 'B' && c !== 'T') return;
    if (at(x, y + 1) === '.') for (let i = 0; i < 4; i++) p(x * S + 2, (y + 1) * S - (c === 'D' ? 6 : 0) + i * 3, S - 4, 3, `rgba(3,4,10,${.3 * (1 - i / 4)})`);
  });

  if (FIXTURES[name] && FIXTURES[name].post) for (const [x, y] of FIXTURES[name].lamps) lampPost(g, x * S, y * S);
}
