// Nhân vật vẽ ở 60 x 60 điểm: khối đầu, tóc từng lọn, áo có cổ và nếp, tay chân co duỗi theo bước.
// pose: { step: 0 đứng, 1-8 tám khung bước; run, tired, breath, blink }. Chân chạm đất ở hàng 54.
import { brush, hash } from './brush.js';

const SKIN = '#eebf98', TAU = Math.PI * 2;
const wave = (x, period, amp) => Math.abs((((x / period) % 1) + 1) % 1 * 2 - 1) * amp;   // răng cưa tam giác

export function paintPerson(L, dir, pose = { step: 0 }) {
  const side = dir === 'left' || dir === 'right', back = dir === 'up', b = brush(60, 60, dir === 'left');
  const skin = L.skin || SKIN, hair = L.hair || '#241c1a', wear = L.wear || 'tee', fat = L.chubby ? 1.6 : 0;
  const step = pose.step || 0, run = !!pose.run, tired = !!pose.tired, ph = step ? (step - 1) / 8 * TAU : 0;
  const s = step ? Math.sin(ph) : 0, c = step ? Math.cos(ph) : 0;
  const shoe = L.shoe || (wear === 'uniform' || wear === 'tee' || wear === 'hoodie' ? '#d8dade' : '#2a2422');
  const sleeve = wear === 'tee' || wear === 'nurse' ? .45 : 1;   // tay áo ngắn thì lộ cẳng tay
  const cloth = (x, y, u, v) => {   // nếp gấp chảy từ vai xuống, sẫm dần về gấu áo
    const fold = Math.sin(x * .9 + v * 3 + Math.sin(y * .5)) > .82 && v > .3 ? -.14 : 0;
    return fold - v * .1;
  };
  let lift = 0;

  if (side) {
    // ---------- Nhìn nghiêng ----------
    const reach = run ? .92 : .58, hip = [29, 39];
    const legAt = (q, moving) => {   // góc đùi và gối theo pha bước
      const a = Math.sin(q) * reach, bend = moving ? Math.max(0, Math.cos(q)) * (run ? 1.35 : .85) + (run ? .18 : .05) : 0;
      const knee = [hip[0] + Math.sin(a) * 7, hip[1] + Math.cos(a) * 7], ankle = [knee[0] + Math.sin(a - bend) * 6.6, knee[1] + Math.cos(a - bend) * 6.6];
      return { knee, ankle, bend };
    };
    const near = legAt(ph, step), far = legAt(ph + Math.PI, step);
    if (!step) { near.knee[0] += .6; near.ankle[0] += .8; far.knee[0] -= 1; far.ankle[0] -= 1.4; }
    lift = 52.2 - Math.max(near.ankle[1], far.ankle[1]);
    if (tired) lift += 1;
    const drawLeg = (l, dim) => {
      const y = lift;
      b.limb(hip[0], hip[1] + y, 3.7 + fat * .4, l.knee[0], l.knee[1] + y, 3, L.pants, { base: .5 - dim });
      b.limb(l.knee[0], l.knee[1] + y, 3, l.ankle[0], l.ankle[1] + y, 2.5, L.pants, { base: .48 - dim });
      const tilt = l.bend > .4 ? 1.4 : 0;
      b.ball(l.ankle[0] + 1.6, l.ankle[1] + 1 + y, 4.3, 2.1, shoe, { base: .6 - dim });
      b.box(l.ankle[0] - 2, l.ankle[1] + 2.6 + y - tilt * .3, 7, 1, dim ? '#6a6c74' : '#f2f2f2');
    };
    const lean = run ? 2.4 : tired ? 2 : 0, top = lift + (pose.breath ? -.6 : 0), hx = lean * 1.3, hy = top + (tired ? 1.4 : 0);
    const arm = (q, dim) => {
      const a = -Math.sin(q) * (run ? 1.05 : .6) + (step ? 0 : .06), bend = run ? 1.25 : .22 + Math.max(0, -Math.sin(q)) * .3;
      const S = [28.5 + lean, 26.5 + top], E = [S[0] + Math.sin(a) * 6, S[1] + Math.cos(a) * 6], H = [E[0] + Math.sin(a + bend) * 5.6, E[1] + Math.cos(a + bend) * 5.6];
      b.limb(...S, 3.1, ...E, 2.6, L.shirt, { base: .5 - dim });
      b.limb(...E, 2.5, ...H, 2.1, sleeve < 1 ? skin : L.shirt, { base: .5 - dim });
      b.ball(H[0], H[1] + .6, 2.1, 2.2, skin, { base: .55 - dim });
      return H;
    };
    if (L.pack) b.ball(20.5 + lean * .7, 31.5 + top, 5.6, 8.2, L.pack, { n: 2.8, tex: (x, y) => (Math.round(y - top) === 33 ? -.25 : 0) });
    arm(ph + Math.PI, .2);
    drawLeg(far, .2); drawLeg(near, 0);
    const half = [4, 5.4, 6.2, 6.6, 6.7, 6.7, 6.6, 6.5, 6.4, 6.3, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8].map(v => v + fat);
    half.forEach((r, j) => b.rows(29 + lean * (1 - j / 16), 24 + j + top, [r], L.shirt, { tex: (x, y, u) => cloth(x, y, u, j / 16) - (j > 14 ? .12 : 0) }));
    if (L.pack) b.limb(26.5 + lean, 25 + top, 1.2, 25 + lean * .6, 34 + top, 1.1, L.pack);
    if (wear === 'uniform' || wear === 'shirt') { b.limb(32 + lean, 24.5 + top, 1.3, 34.6 + lean, 27 + top, .9, wear === 'uniform' ? '#ece8e0' : L.shirt, { base: .72 }); if (L.collar) b.limb(35 + lean, 27 + top, 1, 35.2 + lean, 32 + top, 1.1, L.collar); }
    if (L.keys) { b.ball(31, 38.5 + top, 1.6, 1.6, '#e8c04a'); b.line(31, 40 + top, 31, 42 + top, '#c89a2a'); }
    b.limb(30 + lean, 22 + top, 2.6, 30 + lean, 24.5 + top, 2.7, skin, { base: .34 });
    head(31 + hx, 14.6 + hy, 'side');
    const H = arm(ph, 0);
    prop(H, null, top, hx, hy);
  } else {
    // ---------- Nhìn thẳng, sau lưng ----------
    const up = run ? 5 : 3.2, l1 = Math.max(0, s) * up, l2 = Math.max(0, -s) * up;
    lift = step ? -Math.abs(s) * (run ? 1.8 : 1.2) : 0;
    if (tired) lift += 1;
    const sway = c * (step ? .7 : 0), top = lift + (pose.breath ? -.6 : 0), hy = top + (tired ? 1.2 : 0);
    const leg = (x, u, sgn) => {
      b.limb(30 + sgn * (4 + fat * .3) + sway * .4, 39 + lift, 3.7 + fat * .3, x, 50.4 - u, 2.9, L.pants, { base: .5 - u * .035, tex: (px, py, t) => -t * .08 });
      b.ball(x + sgn * .4, 52.2 - u, 3.6, 2.4, shoe, { n: 2.4, base: .58 - u * .03 });
      b.box(x + sgn * .4 - 3, 54 - u, 6.6, 1, '#f2f2f2');
      if (u > 1.5 && back) b.box(x - 2, 52 - u, 5, 2, '#6a6660');
    };
    leg(26, back ? l2 : l1, -1); leg(34, back ? l1 : l2, 1);
    for (let y = 40; y < 47; y++) b.shade(30, y + lift, .6);
    if (!back && L.style === 'long') hairBack(30 + sway * .4, 15 + hy);
    const arm = (sgn, q) => {
      const x = 30 + sgn * (9.6 + fat) + sway * .4, S = [x, 27.4 + top], E = [x + sgn * (1.7 + (run ? .8 : 0)), 32.6 + top - Math.max(0, q) * (run ? 1.8 : .8)], H = [x + sgn * (run ? -.6 : 1.4), 37.6 + top - q * (run ? 4 : 2) - (run ? 2 : 0)];
      const dim = back ? Math.max(0, q) * .12 : Math.max(0, -q) * .12;
      b.limb(...S, 3.1, ...E, 2.6, L.shirt, { base: .48 - dim });
      b.limb(...E, 2.5, ...H, 2.2, sleeve < 1 ? skin : L.shirt, { base: .5 - dim });
      b.ball(H[0], H[1] + 1, 2.2, 2.3, skin, { base: .54 - dim });
      if (sleeve === 1) for (const i of [-2, -1, 0, 1, 2]) b.shade(H[0] + i, H[1] - .8, .62);   // gấu tay áo
      return H;
    };
    const swing = back ? s : -s, hands = [arm(-1, -swing), arm(1, swing)];
    const half = [4.6, 7.4, 9, 9.8, 10, 10, 9.8, 9.6, 9.3, 9.1, 9, 9, 9.1, 9.2, 9.4, 9.5].map(v => v + fat);
    b.rows(30 + sway * .4, 24 + top, half, L.shirt, { tex: (x, y, u, v) => cloth(x, y, u, v) - (v > .9 ? .14 : 0) + (v < .12 ? .08 : 0) });
    const cx = 30 + sway * .4;
    if (back) {
      if (L.pack) {
        b.ball(cx, 32 + top, 8.4, 8.6, L.pack, { n: 3 });
        b.line(cx - 7, 29 + top, cx + 7, 29 + top, '#4a1218'); b.ball(cx, 35 + top, 5.2, 4, L.pack, { n: 3.4, base: .62 }); b.line(cx - 4, 33 + top, cx + 4, 33 + top, '#4a1218'); b.box(cx + 3, 33 + top, 1, 2, '#e8c04a');
      } else for (let y = 27; y < 39; y++) b.shade(cx + Math.sin(y * .4) * .8, y + top, .84);
    } else {
      // Bóng cằm đổ lên ngực, rồi cổ áo theo loại
      for (let x = 23; x <= 37; x++) for (let y = 24; y < 27; y++) b.shade(x, y + top, .78);
      b.limb(cx, 22 + top, 2.8, cx, 24.6 + top, 3, skin, { base: .3 });
      if (wear === 'uniform') {
        b.poly([[cx - 3.4, 24 + top], [cx + 3.6, 24 + top], [cx + .2, 32 + top]], '#ece8e0', .62);
        b.limb(cx, 26 + top, 1.3, cx, 27 + top, 1.3, L.collar); b.poly([[cx - 1, 27 + top], [cx + 1.4, 27 + top], [cx + 2, 33 + top], [cx + .2, 35 + top], [cx - 1.6, 33 + top]], L.collar, (x, y) => .62 - (y - 27 - top) * .035 + (x < cx ? .08 : 0));
        b.poly([[cx - 6, 24 + top], [cx - 3, 23.6 + top], [cx - .4, 32 + top], [cx - 3.4, 30 + top]], L.shirt, .74); b.poly([[cx + 6, 24 + top], [cx + 3.4, 23.6 + top], [cx + .8, 32 + top], [cx + 3.6, 30 + top]], L.shirt, .6);
        for (const y of [35.5, 38]) b.dot(cx + .4, y + top, '#e8c86a');
        b.line(cx, 33 + top, cx, 39 + top, '#0e1428'); b.box(cx + 4, 30 + top, 4, 1, '#e8e4da');
      } else if (wear === 'shirt' || wear === 'guard') {
        b.poly([[cx - 2, 24 + top], [cx + 2.4, 24 + top], [cx + .2, 28 + top]], skin, .42);
        b.poly([[cx - 5, 23.4 + top], [cx - 2, 23.4 + top], [cx, 27.6 + top], [cx - 3.6, 28 + top]], L.collar || L.shirt, .82); b.poly([[cx + 5.4, 23.4 + top], [cx + 2.4, 23.4 + top], [cx + .4, 27.6 + top], [cx + 4, 28 + top]], L.collar || L.shirt, .68);
        for (let y = 28; y < 40; y++) b.shade(cx + .4, y + top, .7);
        for (const y of [30, 33, 36]) b.dot(cx - .6, y + top, '#f0ead8');
        for (const i of [0, 1, 2, 3]) b.shade(cx + 4 + i, 30 + top, .62);
        if (wear === 'guard') { b.box(cx - 8, 25 + top, 3, 1, '#e8c04a'); b.box(cx + 6, 25 + top, 3, 1, '#e8c04a'); b.box(cx - 8, 38 + top, 17, 2, '#16140f'); b.box(cx - 1, 38 + top, 3, 2, '#e8c04a'); b.ball(cx - 5.5, 30.5 + top, 1.6, 1.9, '#e8c04a'); }
      } else if (wear === 'hoodie') {
        b.limb(cx - 5, 25 + top, 1.8, cx, 27.4 + top, 1.8, L.shirt, { base: .68 }); b.limb(cx + 5, 25 + top, 1.8, cx, 27.4 + top, 1.8, L.shirt, { base: .58 });
        b.line(cx - 2, 28 + top, cx - 2, 32 + top, '#f2ece0'); b.line(cx + 2, 28 + top, cx + 2, 33 + top, '#f2ece0');
        for (let x = -6; x <= 6; x++) b.shade(cx + x, 34 + top, .68);
        for (let y = 35; y < 39; y++) { b.shade(cx - 6 - (y - 34) * .3, y + top, .7); b.shade(cx + 6 + (y - 34) * .3, y + top, .7); }
      } else if (wear === 'nurse') {
        b.poly([[cx - 2.4, 24 + top], [cx + 2.8, 24 + top], [cx + .2, 29 + top]], skin, .46);
        for (let y = 29; y < 40; y++) b.shade(cx + .4, y + top, .82);
        b.box(cx - 7, 29 + top, 4, 1, '#c8323a'); b.box(cx - 5.5, 27.6 + top, 1, 4, '#c8323a');
      } else {
        b.limb(cx - 2.6, 24.4 + top, .9, cx, 25.8 + top, .9, L.shirt, { base: .74 }); b.limb(cx + 2.8, 24.4 + top, .9, cx, 25.8 + top, .9, L.shirt, { base: .62 });
        if (L.print) { b.box(cx - 4, 30 + top, 9, 2, L.print); b.box(cx - 3, 33 + top, 6, 1, L.print); }
      }
      if (L.pack) for (const sgn of [-1, 1]) { b.limb(cx + sgn * 6.4, 24.6 + top, 1.4, cx + sgn * 6.8, 34 + top, 1.3, L.pack); b.box(cx + sgn * 6.8 - 1, 31 + top, 3, 1, '#d8d2c4'); }
      if (L.keys) { b.ball(cx + 7, 38.5 + top, 1.7, 1.7, '#e8c04a'); b.line(cx + 6, 40 + top, cx + 6, 42.6 + top, '#c89a2a'); b.line(cx + 8, 40 + top, cx + 8, 43.4 + top, '#f0d880'); }
    }
    head(cx, 14.6 + hy, back ? 'up' : 'down');
    if (back && L.style === 'long') hairBack(cx, 15 + hy, true);
    if (!back) prop(hands[1], hands[0], top, cx - 30, hy);
  }

  // ---------- Đầu ----------
  function hairBack(cx, cy, over) {   // tóc dài xõa qua vai
    b.rows(cx, cy - 2, Array.from({ length: over ? 23 : 21 }, (_, j) => 10.6 + Math.min(1.4, j * .12) - Math.max(0, j - 17) * .7), hair, { base: over ? .5 : .3, tex: strand });
  }
  function strand(x, y) { const n = hash(Math.floor(x / 2) + 3, 5); return (n - .5) * .3 + (hash(x, 9) > .82 ? .1 : 0) + (wave(x + y * .15, 3, 1) > .8 ? -.12 : 0); }
  function head(cx, cy, view) {
    const w = 9.6 + fat * .5, vol = L.style === 'messy' ? 1.6 : L.style === 'bowl' || L.style === 'long' ? 1.4 : .9, bare = L.hat === 'hood';
    if (L.hat === 'hood') { b.ball(cx - (view === 'side' ? 1.5 : 0), cy + .8, 13, 13.4, L.hatColor, { n: 2.3 }); if (view === 'up') { b.limb(cx, cy - 9, .8, cx, cy + 9, .8, L.hatColor, { base: .28 }); return; } b.ball(cx + (view === 'side' ? 2.6 : 0), cy + 1, 10.4, 10.8, L.hatColor, { base: .12, flat: .8 }); }
    // Mặt
    if (view === 'side') { b.ball(cx, cy, 9.2, 10, skin, { n: 2.3, flat: .55, base: .56, dith: .04, tex: (x, y, u, v) => (v > .7 ? -.14 : 0) + (u > .55 ? .06 : 0) }); b.ball(cx + 9, cy + 2.4, 1.5, 1.4, skin, { base: .66 }); }
    else b.ball(cx, cy, w, 10.2, skin, { n: 2.4, flat: .3, base: .53, dith: .05, tex: (x, y, u, v) => (v > .72 ? -.12 : 0) + (view === 'down' && v > -.2 && v < .5 ? .05 : 0) });
    if (view === 'down') {
      for (const sgn of [-1, 1]) if (!bare) { b.ball(cx + sgn * w, cy + 1.6, 1.7, 2.6, skin, { base: sgn < 0 ? .56 : .42 }); b.shade(cx + sgn * w, cy + 2, .72); }
      const ink = L.eye || '#3b2418';
      for (const sgn of [-1, 1]) {
        const ex = Math.round(cx + sgn * 4.4 - (sgn > 0 ? 1 : 2)), ey = Math.round(cy) + 1;
        b.line(ex - .4, ey - 5 + (tired ? (sgn < 0 ? 1 : 1) : 0), ex + 3, ey - 5 + (tired && sgn > 0 ? -1 : 0), hair);   // chân mày
        if (pose.blink) { b.line(ex, ey + 1, ex + 3, ey + 1, '#6a3c2c'); continue; }
        b.box(ex, ey - 1, 4, 4, '#f6f2ec'); b.box(ex, ey - 2, 4, 1, '#1c1214');
        b.box(ex + (sgn < 0 ? 1 : 0), ey - 1, 3, 4, ink); b.box(ex + (sgn < 0 ? 2 : 1), ey, 1, 2, '#0c0708'); b.dot(ex + (sgn < 0 ? 1 : 0), ey - 1, '#ffffff'); b.dot(ex + (sgn < 0 ? 3 : 2), ey + 2, '#8a5a40');
        b.dot(ex + (sgn < 0 ? 0 : 3), ey + 2, '#d8b498');
      }
      b.shade(cx, cy + 4, .84); b.shade(cx + 1, cy + 4.6, .74);
      for (const sgn of [-1, 1]) for (const i of [0, 1, 2]) { const x = Math.round(cx + sgn * 6.4) + i - 1, y = Math.round(cy) + 5, i2 = y * 60 + x; if (b.px[i2]) b.px[i2] = [b.px[i2][0] * 1.02, b.px[i2][1] * .84, b.px[i2][2] * .82]; }
      if (tired) { b.box(cx - 1, cy + 6.6, 3, 2, '#5a1c1c'); b.dot(cx + 8, cy - 3, '#a8dcf4'); b.dot(cx + 8, cy - 2, '#d8f0fa'); } else b.line(cx - 1, cy + 7, cx + 2, cy + 7, '#a4604c');
      if (L.beard) for (let x = -5; x <= 5; x++) for (let y = 6; y < 10; y++) if ((x + y) & 1) b.shade(cx + x, cy + y, .8);
      if (L.old) { b.shade(cx - 6, cy + 5, .7); b.shade(cx + 7, cy + 5, .7); b.line(cx - 2, cy + 5.6, cx + 3, cy + 5.6, hair); }
      if (L.glasses) for (const sgn of [-1, 1]) {
        const gx = Math.round(cx + sgn * 4.4) - 3, gy = Math.round(cy) - 2;
        b.line(gx, gy, gx + 6, gy, L.glasses); b.line(gx, gy + 6, gx + 6, gy + 6, L.glasses); b.line(gx, gy, gx, gy + 6, L.glasses); b.line(gx + 6, gy, gx + 6, gy + 6, L.glasses);
        b.dot(gx + 1, gy + 2, '#e8f6ff'); b.dot(gx + 2, gy + 1, '#ffffff'); b.dot(gx + 5, gy + 5, '#b8d8ea');
      }
    } else if (view === 'side') {
      const ex = Math.round(cx + 4), ey = Math.round(cy) + 1;
      b.line(ex, ey - 5, ex + 3, ey - 5 + (tired ? 1 : 0), hair);
      if (pose.blink) b.line(ex, ey + 1, ex + 3, ey + 1, '#6a3c2c');
      else { b.box(ex, ey - 1, 3, 4, '#f6f2ec'); b.box(ex, ey - 2, 4, 1, '#1c1214'); b.box(ex + 1, ey - 1, 2, 4, L.eye || '#3b2418'); b.dot(ex + 1, ey - 1, '#ffffff'); b.box(ex + 2, ey, 1, 2, '#0c0708'); }
      b.line(cx + 5, cy + 7, cx + 7, cy + 7, tired ? '#5a1c1c' : '#a4604c');
      if (L.old) b.line(cx + 5, cy + 5.6, cx + 9, cy + 5.6, hair);
      if (!bare) { b.ball(cx - 1.6, cy + 2, 1.9, 2.7, skin, { base: .5 }); b.shade(cx - 1.4, cy + 2.4, .7); }
      if (L.glasses) { const gx = ex - 1, gy = ey - 3; b.line(gx, gy, gx + 5, gy, L.glasses); b.line(gx, gy + 6, gx + 5, gy + 6, L.glasses); b.line(gx, gy, gx, gy + 6, L.glasses); b.line(gx + 5, gy, gx + 5, gy + 6, L.glasses); b.line(gx - 5, gy + 2, gx, gy + 2, L.glasses); b.dot(gx + 4, gy + 1, '#ffffff'); }
    }
    // Tóc: chỏm đầu trừ phần mặt, mái theo kiểu
    if (!bare || view === 'down') {
      const st = L.style || 'short', R = [w + 1.5 + vol * .5, 11 + vol];
      const fringe = x => {
        const u = (x - cx) / w, a = Math.abs(u);
        if (view === 'up') return st === 'long' ? 99 : 8.4 - a * a * 2.4 + wave(x, 4, 1.6);
        if (view === 'side') {
          if (x < cx - 3.4) return st === 'bowl' ? 8 : 6 + wave(x, 3, 1.4) - Math.max(0, cx - 7 - x) * .6;
          if (x < cx + .6) return st === 'bowl' || st === 'long' ? 5 : -1.6 + wave(x, 3, 1);
          return (st === 'bowl' ? -3 : st === 'messy' ? -4 : -5) + wave(x + 1, 4, st === 'messy' ? 3 : 1.6);
        }
        if (a > .84) return st === 'bowl' ? 5 : st === 'long' ? 9 : 1.4;
        if (st === 'bowl') return -2.6 - (a > .7 ? -1.4 : 0);
        if (st === 'swept') return -2.4 - (u + 1) * 2.4 + wave(x, 5, 1.2);
        if (st === 'long') return -4.6 + a * 3.4;
        if (st === 'messy') return -5.6 + wave(x + 1.4, 5, 4.4);
        return -6 + wave(x, 4, 1.8) + a * 1.4;
      };
      b.ball(cx - (view === 'side' ? .8 : 0), cy - .8, R[0], R[1], hair, { n: 2.2, base: .42, dith: .03, tex: (x, y, u, v) => {
        if (y - cy > fringe(x)) return null;
        const arc = Math.abs(y - (cy - 6.4 + u * u * 4)), lock = hash(Math.floor((x + y * .2) / 2.4), 7);
        return strand(x, y) + (arc < 1.4 && lock > .34 ? .26 : 0) - (y - cy > fringe(x) - 1.2 ? .16 : 0);
      } });
      if (st === 'messy' && !L.hat) for (const [dx, h, k] of [[-7, 2.4, -1.6], [-2.6, 3, -.8], [2.2, 3.4, 1], [6.8, 2.2, 2]]) b.limb(cx + dx, cy - 10, 1.8, cx + dx + k, cy - 11 - h, .4, hair, { base: .52 });
      // Bóng mái tóc lên trán
      if (view === 'down') for (let x = Math.round(cx - w + 2); x <= cx + w - 2; x++) { const y = Math.floor(cy + fringe(x)) + 1; if (y < cy - 2) b.shade(x, y, .82); }
    }
    // Mũ
    const hc = L.hatColor;
    if (L.hat === 'bucket') {
      b.ball(cx - (view === 'side' ? 1 : 0), cy - 7, 10.6, 6.6, hc, { n: 2.8, tex: (x, y, u, v) => (v > .5 ? -.12 : 0) });
      b.ball(cx - (view === 'side' ? .6 : 0), cy - 3.4, 15, 3.4, hc, { base: .56, tex: (x, y, u, v) => (v > .4 ? -.26 : 0) + ((x + 100) % 4 < 1 && v > 0 ? -.05 : 0) });
    } else if (L.hat === 'cap') {
      b.ball(cx - (view === 'side' ? 1 : 0), cy - 5.6, 11, 7.4, hc, { n: 2.4, tex: (x, y, u) => (y > cy - 3 ? null : Math.abs(u) < .06 && view !== 'side' ? -.14 : 0) });
      if (view === 'down') { b.ball(cx, cy - 2.8, 10.4, 2.3, hc, { base: .34 }); b.ball(cx, cy - 7, 2, 2, L.badge || '#e8c04a'); }
      else if (view === 'side') { b.limb(cx + 7, cy - 3.4, 1.7, cx + 15, cy - 2.4, 1.1, hc, { base: .36 }); }
      else b.ball(cx, cy - 3, 4, 1.4, hc, { base: .24 });
    } else if (L.hat === 'nurse') {
      b.ball(cx - (view === 'side' ? 2 : 0), cy - 9.4, 7.6, 4, hc, { n: 4, base: .62 });
      if (view !== 'up') { const x = Math.round(cx) - (view === 'side' ? 1 : 0); b.box(x, cy - 12, 2, 5, '#d0232c'); b.box(x - 1.6, cy - 10.4, 5, 2, '#d0232c'); }
    } else if (L.hat === 'cone') {   // nón lá
      b.poly([[cx, cy - 15], [cx - 17, cy - 3], [cx - 14, cy - .6], [cx + 14, cy - .6], [cx + 17, cy - 3]], '#dcc07a', (x, y) => .62 - (x - cx) / 40 - ((y - Math.round(cy)) % 3 === 0 ? .1 : 0) - (y > cy - 2 ? .24 : 0));
    }
    // Món gắn trên đầu
    const it = L.item;
    if (it === 'headphones' && view !== 'up') { for (let a = 0; a <= 20; a++) { const q = Math.PI + a / 20 * Math.PI; b.ball(cx + Math.cos(q) * 11.6, cy - 1 + Math.sin(q) * 12, 1.1, 1.1, '#f0f0f0'); } for (const sgn of view === 'side' ? [-.1] : [-1, 1]) b.ball(cx + sgn * 11.4, cy + 2, 2.4, 3.8, '#e8a030'); }
    if (it === 'band' && view !== 'up') { b.box(cx - 10, cy - 6, 21, 3, '#f0eee8'); for (let x = -10; x < 11; x++) b.shade(cx + x, cy - 4, .86); if (view === 'down') b.ball(cx + 5, cy - 5, 2, 1.6, '#c0282d'); }
    if (it === 'flower') { const fx = cx + (view === 'side' ? -4 : 9), fy = cy - 7; for (const [i, j] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) b.ball(fx + i, fy + j, 1.7, 1.7, '#ff8ac0'); b.ball(fx, fy, 1.2, 1.2, '#fff2a0'); }
    if (it === 'earphone' && view !== 'up') b.line(cx + (view === 'side' ? -1 : -9), cy + 4, cx - 4, cy + 13, '#f4f4f4');
  }
  // Món cầm tay của từng người. R: tay bên phải hình, l: tay bên trái hình
  function prop(R, l, top) {
    const it = L.item, [x, y] = R, [x2, y2] = l || R;
    if (it === 'torch') { b.limb(x, y, 1.4, x + 1, y + 5, 1.6, '#24262c'); b.ball(x + 1, y + 6, 2.2, 1.4, '#fff6b0', { base: .8 }); }
    else if (it === 'book') { b.poly([[x - 9, y - 9], [x + 1, y - 10], [x + 2, y + 1], [x - 8, y + 2]], '#2b5a8a', (i, j) => .6 - (j - y + 9) * .02); b.box(x - 6, y - 6, 5, 1, '#e8e4d8'); b.box(x - 6, y - 4, 3, 1, '#e8e4d8'); b.ball(x - 1, y + .6, 2, 1.8, skin); }
    else if (it === 'broom') { b.limb(x + 1, y - 26, .9, x + 1.6, y + 9, .9, '#9a7442'); b.poly([[x, y + 8], [x + 3.4, y + 8], [x + 6, y + 16], [x - 3, y + 16]], '#e0b84a', (i, j) => .6 + ((i & 1) ? -.2 : 0)); b.ball(x, y + 1, 2.1, 2.1, skin); }
    else if (it === 'notebook') { b.poly([[x2 - 5, y2 - 6], [x2 + 4, y2 - 7], [x2 + 5, y2 + 3], [x2 - 4, y2 + 4]], '#f0ead8', .6); for (const j of [-3, -1, 1]) b.line(x2 - 2, y2 + j, x2 + 3, y2 + j - .4, '#8a8478'); b.ball(x2, y2 + 1.4, 1.9, 1.6, skin); }
    else if (it === 'tie') { b.poly([[29, 27 + top], [31.6, 27 + top], [32.4, 35 + top], [30.4, 38 + top], [28.2, 35 + top]], '#8a1828', (i, j) => .6 - (j - 27 - top) * .02); b.limb(x, y + 1, .8, x + 2.4, y + 4, .7, '#ffffff', { base: .8 }); }
    else if (it === 'phone') { b.limb(x, y, 2, x, y - 6, 2, L.shirt); b.box(x - 4, y - 15, 9, 13, '#101116'); b.box(x - 3, y - 14, 7, 10, '#2f5a80'); b.box(x - 3, y - 14, 3, 3, '#6aa0c8'); b.box(x + 2, y - 13, 2, 2, '#ff3a3a'); b.ball(x, y - 2, 2.2, 2, skin); }
    else if (it === 'cash') { b.poly([[x2 - 6, y2 - 3], [x2 + 4, y2 - 5], [x2 + 5, y2 + 1], [x2 - 5, y2 + 3]], '#5ab860', .62); b.line(x2 - 5, y2 + 2, x2 + 5, y2, '#2a6a34'); b.ball(x2 - .4, y2 - 1, 1.8, 1.6, '#a8e0a0'); b.ball(x2 + 2, y2 + 2, 1.8, 1.6, skin); }
    else if (it === 'keyring' || it === 'keytag') { for (let a = 0; a < 12; a++) b.dot(x + 1 + Math.cos(a / 12 * TAU) * 3, y + 4 + Math.sin(a / 12 * TAU) * 3, a < 6 ? '#b88a2a' : '#f4d878'); b.line(x, y + 7, x - 1, y + 12, '#e8c04a'); b.line(x + 3, y + 7, x + 4, y + 11, '#f4d878'); b.dot(x + 5, y + 10, '#f4d878'); if (it === 'keytag') { b.box(x - 1, y + 9, 7, 5, '#c0282d'); b.box(x, y + 11, 5, 1, '#f4e8e0'); } }
    else if (it === 'stones') { b.ball(x2, y2 + 1, 3, 2.4, '#8a847a'); b.ball(x2 - 3, y2 + 2.4, 2.4, 1.9, '#a8a098'); b.ball(x2 + 2.4, y2 + 3, 2, 1.7, '#6e6860'); }
    else if (it === 'card') { b.poly([[x - 1, y - 5], [x + 7, y - 6], [x + 8, y], [x, y + 1]], '#d8d8e8', .68); b.line(x, y - 3, x + 7, y - 4, '#2a4a8a'); b.box(x + 1, y - 2, 2, 1, '#e8c04a'); }
    else if (it === 'gold') for (const [i, j] of l ? [R, l] : [R]) b.line(i - 2, j - 1, i + 2, j - 1, '#f4d040');
  }
  b.outline();
  return b;
}
