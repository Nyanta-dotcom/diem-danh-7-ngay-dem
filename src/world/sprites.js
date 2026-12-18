// Hình pixel: nhân vật, đồ vật và nền bản đồ.
// Mỗi ô rộng 16 x 16 điểm, khi vẽ ra màn hình được phóng to 3 lần.
import { Campus } from './campus.js';

export const Sprites = (() => {
  const SKIN = '#ecc4a0';
  const NAVY = '#1f2d5a', RED = '#b8262c', DARK = '#202530';

  // Ngoại hình lấy theo ảnh trong file dàn nhân vật: kiểu tóc, kính, mũ, màu áo.
  // style: short (ngắn), messy (rối), bowl (tóc nấm), swept (mái lệch), long (dài), receding (hói)
  const CAST = {
    nhien:  { style: 'short', hat: 'bucket', hatColor: '#ececf0', shirt: '#f0f0f0', pants: '#2d3a55' },
    phu:    { style: 'short', shirt: '#d9d6a6', pants: '#3b3b46' },
    phat:   { style: 'messy', glasses: '#1a1a1a', chubby: true, shirt: '#e2e2e2', pants: '#26262c' },
    dung:   { style: 'bowl', shirt: '#2c2f3a', pants: '#1f2a3a' },
    loc:    { style: 'short', glasses: '#3a2a2a', chubby: true, shirt: RED, pants: '#26262c' },
    sy:     { style: 'swept', shirt: '#c43a3a', pants: '#2b2b33' },
    huy:    { style: 'messy', shirt: NAVY, collar: RED, pants: DARK },
    nguyen: { style: 'short', hat: 'cap', hatColor: '#e6e0cf', shirt: RED, pants: DARK },
    duyanh: { style: 'bowl', glasses: '#2a2a2a', shirt: '#a8242a', pants: DARK },
    thay:   { style: 'short', shirt: '#6a8a7a', pants: '#2f3a44', skin: '#e2b28c', hair: '#1f1a18' },
    triet:  { style: 'messy', hair: '#4a3020', shirt: '#2a3a6a', pants: DARK },
    long:   { style: 'messy', glasses: '#1a1a1a', shirt: '#3a2a3a', pants: DARK },
    an:     { style: 'swept', hair: '#8a5a32', shirt: '#dfe6f0', pants: '#3a4a6a' },
    pho:    { style: 'short', glasses: '#5a3a2a', shirt: '#7a6a8a', pants: '#2f2f38', skin: '#e2b28c', hair: '#8a8480' },
    nam:    { style: 'messy', glasses: '#c8c8c8', shirt: '#9e2a30', pants: DARK },
    phuc:   { style: 'swept', shirt: '#5a5e66', pants: DARK, skin: '#d6a47e' },
    vy:     { style: 'long', hat: 'hood', hatColor: '#c8262a', shirt: '#c8262a', pants: '#2a2a33' },
    tdung:  { style: 'short', shirt: NAVY, collar: RED, pants: DARK },
    hung:   { style: 'swept', hair: '#3a2a20', shirt: NAVY, collar: RED, pants: DARK },
    thaylong: { style: 'short', shirt: '#c8b48a', pants: '#44443c', skin: '#e2b28c', hair: '#241c18' },
    thinh:  { style: 'short', hair: '#8a8480', shirt: '#4e5a44', pants: '#33352c', skin: '#d6a47e', keys: true },
    laocong: { style: 'short', hat: 'cap', hatColor: '#7a9ac8', shirt: '#5a7aa8', pants: '#33384a', skin: '#d9a882' },
    baove:  { style: 'short', hat: 'cap', hatColor: '#2a3a2a', shirt: '#4a5a8a', collar: '#e8e8e8', pants: '#1f2430', skin: '#d6a47e' },
    sv1:    { style: 'bowl', shirt: '#4a8a6a', pants: '#2a2a33' },
    thuthu: { style: 'long', glasses: '#5a3a2a', shirt: '#8a5a7a', pants: '#33303a' },
    yta:    { style: 'short', hat: 'cap', hatColor: '#f4f4f4', shirt: '#f0f4f8', pants: '#c8d0da' },
    ke:     { shadow: true },
    blind:  { shadow: 'blind' },   // Tiếng gõ: không có mắt
    mirror: { shadow: 'mirror' },  // Bóng trong gương                                                   // Kẻ Điểm Danh
    kehuy:  { style: 'messy', shirt: NAVY, collar: RED, pants: DARK, dark: true },  // Kẻ Điểm Danh mang mặt Huy
  };

  function shade(hex, f) {
    const n = parseInt(hex.slice(1, 7), 16);
    return rgb([n >> 16, (n >> 8) & 255, n & 255], f);
  }
  function rgb(c, f) {
    return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join('');
  }
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  const pen = g => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // Nâng cấp hình khối 16x16 lên pixel HD 3x: vát góc 1px, đổ bóng/highlight từng cạnh và viền mảnh 1px
  function hdPixel(src, s = 3, outline = null) {
    const w = src.width, h = src.height;
    const d = src.getContext('2d').getImageData(0, 0, w, h).data;
    const dst = canvas(w * s, h * s), g = dst.getContext('2d');
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 20;
    const px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y)) {
        if (!outline) continue;
        g.fillStyle = outline;
        const u = solid(x, y - 1), dn = solid(x, y + 1), l = solid(x - 1, y), r = solid(x + 1, y);
        if (r) g.fillRect(x * s + s - 1, y * s, 1, s);
        if (l) g.fillRect(x * s, y * s, 1, s);
        if (dn) g.fillRect(x * s, y * s + s - 1, s, 1);
        if (u) g.fillRect(x * s, y * s, s, 1);
        if (!r && !dn && solid(x + 1, y + 1)) g.fillRect(x * s + s - 1, y * s + s - 1, 1, 1);
        if (!l && !dn && solid(x - 1, y + 1)) g.fillRect(x * s, y * s + s - 1, 1, 1);
        if (!r && !u && solid(x + 1, y - 1)) g.fillRect(x * s + s - 1, y * s, 1, 1);
        if (!l && !u && solid(x - 1, y - 1)) g.fillRect(x * s, y * s, 1, 1);
        continue;
      }
      const [r0, g0, b0, a0] = px(x, y), ox = x * s, oy = y * s;
      g.fillStyle = `rgba(${r0},${g0},${b0},${(a0 / 255).toFixed(3)})`;
      g.fillRect(ox, oy, s, s);
      if (a0 > 200) {
        const u = solid(x, y - 1), dn = solid(x, y + 1), l = solid(x - 1, y), rt = solid(x + 1, y);
        if (!u) { g.fillStyle = 'rgba(255,255,255,.11)'; g.fillRect(ox, oy, s, 1); }
        if (!dn) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(ox, oy + s - 1, s, 1); }
        if (!l) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(ox, oy, 1, s); }
        if (!rt) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(ox + s - 1, oy, 1, s); }
        const trim = (cx, cy) => {
          g.clearRect(cx, cy, 1, 1);
          if (outline) { g.fillStyle = outline; g.fillRect(cx, cy, 1, 1); }
        };
        if (!u && !l && dn && rt) trim(ox, oy);
        if (!u && !rt && dn && l) trim(ox + s - 1, oy);
        if (!dn && !l && u && rt) trim(ox, oy + s - 1);
        if (!dn && !rt && u && l) trim(ox + s - 1, oy + s - 1);
      }
    }
    return dst;
  }

  // Tóc theo hướng nhìn: down (trước mặt), up (sau lưng), side (nghiêng sang phải)
  const HAIR = {
    short: {
      down: [[4, 1, 8, 2], [3, 2, 1, 4], [12, 2, 1, 4], [4, 3, 8, 1]],
      up: [[4, 1, 8, 7], [3, 2, 1, 5], [12, 2, 1, 5]],
      side: [[4, 1, 7, 2], [4, 3, 3, 4], [10, 3, 2, 1]],
    },
    messy: {
      down: [[4, 1, 8, 2], [3, 2, 1, 4], [12, 2, 1, 4], [4, 3, 8, 1], [4, 0, 1, 1], [7, 0, 2, 1], [11, 0, 1, 1], [5, 4, 1, 1], [10, 4, 1, 1]],
      up: [[4, 1, 8, 7], [3, 2, 1, 5], [12, 2, 1, 5], [4, 0, 1, 1], [7, 0, 2, 1], [11, 0, 1, 1]],
      side: [[4, 1, 7, 2], [4, 3, 3, 4], [9, 3, 3, 1], [5, 0, 1, 1], [8, 0, 1, 1], [3, 3, 1, 2]],
    },
    bowl: {
      down: [[3, 1, 10, 3], [3, 4, 1, 3], [12, 4, 1, 3], [4, 4, 8, 1]],
      up: [[3, 1, 10, 7]],
      side: [[4, 1, 8, 3], [4, 4, 4, 3], [11, 4, 1, 1]],
    },
    swept: {
      down: [[4, 1, 8, 2], [3, 2, 1, 4], [12, 2, 1, 4], [4, 3, 6, 1], [4, 4, 2, 1]],
      up: [[4, 1, 8, 7], [3, 2, 1, 5], [12, 2, 1, 5]],
      side: [[4, 1, 7, 2], [4, 3, 3, 4], [9, 3, 3, 1]],
    },
    long: {
      down: [[3, 1, 10, 3], [2, 3, 2, 8], [12, 3, 2, 8], [4, 3, 8, 1]],
      up: [[3, 1, 10, 11], [2, 3, 1, 8], [13, 3, 1, 8]],
      side: [[4, 1, 7, 2], [3, 3, 4, 9], [10, 3, 2, 1]],
    },
    receding: {
      down: [[3, 3, 1, 3], [12, 3, 1, 3], [5, 1, 6, 1]],
      up: [[4, 3, 8, 4], [3, 3, 1, 3], [12, 3, 1, 3]],
      side: [[4, 3, 3, 4], [5, 1, 3, 1]],
    },
  };

  // pose (khi đi trên bản đồ): { step: 0 đứng, 1-4 bốn khung bước; run, tired, breath, blink }
  // Không có pose thì vẽ dáng đứng thẳng (chân dung, phòng ảnh).
  function paint(g, L, dir, frame, pose) {
    const p = pen(g);
    const skin = L.skin || SKIN, hair = L.hair || '#1b1612', shirt = L.shirt, pants = L.pants;
    const side = dir === 'side', wide = L.chubby ? 1 : 0;

    const step = pose ? pose.step : 0, run = !!(pose && pose.run), tired = !!(pose && pose.tired);
    const stride = step === 1 || step === 3, pass = step === 2 || step === 4;
    const swing = step === 1 ? 1 : step === 3 ? -1 : 0;
    // Người nhún khi bước, đổ về trước khi chạy, khom xuống khi hết hơi
    const bob = tired ? 1 : run ? (stride ? 1 : pass ? -1 : 0) : pass ? -1 : 0;
    const lean = side && (run || tired) ? 1 : 0;
    const breath = pose && pose.breath ? 1 : 0;

    // Chân và giày
    const leg = ([x, up], color) => { p(x, 12, 2, 3 - up, color); p(x, 15 - up, 2, 1, '#26262e'); };
    if (side) {
      const far = shade(pants, .7), reach = run ? 1 : 0;
      const [front, back] = [          // [chân gần, chân xa], mỗi chân [x, độ nhấc]
        [[8, 0], [6, 0]],
        [[9 + reach, 0], [5 - reach, reach]],
        [[8, 0], [7, 1]],
        [[5 - reach, reach], [9 + reach, 0]],
        [[7, 1], [8, 0]],
      ][step];
      leg(back, far); leg(front, pants);
    } else {
      leg([5, step === 1 ? (run ? 2 : 1) : 0], pants);
      leg([9, step === 3 ? (run ? 2 : 1) : 0], pants);
    }

    g.save();
    g.translate(lean, bob);

    // Thân áo
    const bx = side ? 5 : 4 - wide, bw = side ? 6 + wide : 8 + wide * 2;
    p(bx, 8, bw, 5, shirt);
    p(bx, 12, bw, 1, shade(shirt, .72));
    p(bx, 8, 1, 4, shade(shirt, 1.12));
    if (L.stripes) for (let x = bx + 1; x < bx + bw; x += 2) p(x, 9, 1, 3, L.stripes);
    if (L.keys) { p(side ? 9 : bx + bw - 3, 11, 2, 2, '#d8b03a'); p(side ? 10 : bx + bw - 2, 13, 1, 1, '#f0d060'); }
    if (dir === 'down') {
      if (L.collar) { p(6, 8, 1, 2, L.collar); p(9, 8, 1, 2, L.collar); p(7, 8, 2, 1, skin); }
      else p(7, 8, 2, 1, shade(skin, .9));
    }
    // Tay vung ngược với chân
    if (side) {
      const ax = 7 - swing * (run ? 3 : 2);
      p(ax, 9, 2, 3, shade(shirt, .82)); p(ax, 12, 2, 1, skin);
    } else {
      const arm = (x, dy) => { p(x, 9 + dy, 1, 3, shade(shirt, .85)); p(x, 12 + dy, 1, 1, skin); };
      arm(bx - 1, -swing); arm(bx + bw, swing);
    }
    g.restore();

    // Đầu
    const hx = lean * 2, hy = bob + breath;
    g.save();
    g.translate(hx, hy);
    if (side) { p(5, 2, 7, 6, skin); p(12, 5, 1, 1, skin); }
    else {
      p(4, 2, 8, 6, skin);
      if (L.chubby) { p(3, 4, 1, 3, skin); p(12, 4, 1, 3, skin); }
      p(4, 7, 8, 1, shade(skin, .9));
    }
    // Tóc
    const hairRects = HAIR[L.style || 'short'][dir];
    for (const [x, y, w, h] of hairRects) p(x, y, w, h, hair);
    if (dir !== 'up' && L.style !== 'receding') p(side ? 6 : 6, 1, 3, 1, shade(hair, 1.9));

    // Mặt
    const eye = pose && pose.blink ? shade(skin, .7) : '#1a1414';
    if (dir === 'down') {
      p(6, 5, 1, 1, eye); p(9, 5, 1, 1, eye);
      p(7, 7, 2, 1, shade(skin, .75));
      if (L.glasses) for (const lx of [5, 8]) {
        p(lx, 4, 3, 1, L.glasses);
        p(lx, 5, 1, 1, '#bcd8ec'); p(lx + 2, 5, 1, 1, '#9cb8cc');
      }
    } else if (side) {
      p(10, 5, 1, 1, eye);
      p(10, 7, 2, 1, shade(skin, .75));
      if (L.glasses) { p(7, 4, 5, 1, L.glasses); p(9, 5, 1, 1, '#9cb8cc'); p(11, 5, 1, 1, '#bcd8ec'); }
    }

    // Mũ
    const hc = L.hatColor;
    if (L.hat === 'bucket') {
      if (side) { p(4, 0, 7, 2, hc); p(2, 2, 12, 1, shade(hc, .85)); }
      else { p(4, 0, 8, 2, hc); p(2, 2, 12, 1, shade(hc, .85)); p(4, 1, 8, 1, shade(hc, .93)); }
    } else if (L.hat === 'cap') {
      if (side) { p(4, 0, 7, 2, hc); p(2, 2, 3, 1, shade(hc, .8)); }
      else if (dir === 'up') { p(4, 0, 8, 2, hc); p(5, 2, 6, 2, shade(hc, .8)); }
      else { p(4, 0, 8, 2, hc); p(4, 2, 8, 1, shade(hc, .85)); p(7, 1, 2, 1, shade(hc, .6)); }
    } else if (L.hat === 'hood') {
      if (side) { p(3, 0, 9, 3, hc); p(3, 3, 4, 9, hc); p(6, 2, 5, 1, shade(hc, .65)); }
      else if (dir === 'up') { p(2, 0, 12, 12, hc); p(7, 1, 2, 10, shade(hc, .8)); }
      else { p(2, 0, 12, 3, hc); p(2, 3, 2, 9, hc); p(12, 3, 2, 9, hc); p(4, 2, 8, 1, shade(hc, .65)); }
    }
    g.restore();
    return [hx, hy];
  }

  function paintShadow(g, dir, kind) {
    const p = pen(g);
    if (kind === 'blind') {
      p(5, 0, 6, 15, '#b8b2a6'); p(4, 2, 8, 7, '#cfc9be'); p(3, 6, 1, 10, '#a8a296'); p(12, 6, 1, 10, '#a8a296');
      p(5, 15, 2, 1, '#2a2622'); p(9, 15, 2, 1, '#2a2622');
      if (dir !== 'up') { p(5, 4, 2, 1, '#5a0a0a'); p(9, 4, 2, 1, '#5a0a0a'); p(6, 7, 4, 1, '#3a0000'); p(7, 6, 1, 3, '#3a0000'); }
      return;
    }
    if (kind === 'mirror') {
      p(4, 1, 8, 15, '#9ab8d0'); p(4, 1, 8, 7, '#d8ecf8'); p(3, 8, 10, 5, '#b8d4e8');
      p(6, 2, 1, 6, '#6a8aa8'); p(9, 9, 1, 5, '#6a8aa8'); p(7, 11, 3, 1, '#6a8aa8');
      if (dir !== 'up') { p(5, 3, 2, 3, '#000'); p(9, 3, 2, 3, '#000'); p(7, 6, 2, 3, '#0a0a14'); p(6, 6, 1, 1, '#000'); p(9, 6, 1, 1, '#000'); }
      return;
    }
    p(4, 0, 8, 16, '#07040c'); p(3, 3, 10, 11, '#07040c');
    p(2, 12, 1, 4, '#07040c'); p(13, 11, 1, 5, '#07040c'); p(5, 15, 1, 1, '#000'); p(10, 15, 1, 1, '#000');
    p(5, 1, 6, 1, '#140c1c');
    if (dir === 'down') { p(6, 4, 1, 1, '#ff2a2a'); p(9, 4, 1, 1, '#ff2a2a'); p(7, 7, 2, 1, '#2a0008'); }
    if (dir === 'side') p(10, 4, 1, 1, '#ff2a2a');
  }

  const cache = new Map();
  function addEyeShine(dst, L, dir, head, pose, off) {
    if (L.shadow || L.dark || (pose && pose.blink)) return;
    const g = dst.getContext('2d'), [hx, hy] = head;
    g.fillStyle = 'rgba(255,255,255,.85)';
    if (dir === 'down') {
      g.fillRect((off + 6 + hx) * 3, (off + 5 + hy) * 3, 1, 1);
      g.fillRect((off + 9 + hx) * 3, (off + 5 + hy) * 3, 1, 1);
    } else if (dir === 'right') {
      g.fillRect((off + 10 + hx) * 3, (off + 5 + hy) * 3, 1, 1);
    } else if (dir === 'left') {
      const mx = (off === 0 ? 15 : 19) - (off + 10 + hx);
      g.fillRect(mx * 3 + 2, (off + 5 + hy) * 3, 1, 1);
    }
  }
  function person(look, dir, frame = 0) {
    const key = `${look}|${dir}|${frame}`;
    if (cache.has(key)) return cache.get(key);
    const c = canvas(16, 16), g = c.getContext('2d');
    const L = CAST[look] || CAST.huy;
    const d = dir === 'left' || dir === 'right' ? 'side' : dir;
    if (dir === 'left') { g.translate(16, 0); g.scale(-1, 1); }
    if (L.shadow) paintShadow(g, d, L.shadow);
    else paint(g, L, d, frame);
    if (L.dark) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = '#05030ad0'; g.fillRect(0, 0, 16, 16);
      g.globalCompositeOperation = 'source-over';
      if (d === 'down') { g.fillStyle = '#ff2a2a'; g.fillRect(6, 5, 1, 1); g.fillRect(9, 5, 1, 1); }
    }
    const out = hdPixel(c, 3, '#0b0810');
    addEyeShine(out, L, dir, [0, 0], null, 0);
    cache.set(key, out);
    return out;
  }

  // Nhân vật trên bản đồ: HD 60 x 60 (viền mảnh 1px, mắt có ánh sáng, nếp áo).
  function actor(look, dir, pose) {
    const key = `a|${look}|${dir}|${pose.step}|${+!!pose.run}|${+!!pose.tired}|${+!!pose.breath}|${+!!pose.blink}`;
    if (cache.has(key)) return cache.get(key);
    const L = CAST[look] || CAST.huy;
    const d = dir === 'left' || dir === 'right' ? 'side' : dir;
    const body = canvas(20, 20), g = body.getContext('2d');
    if (dir === 'left') { g.translate(20, 0); g.scale(-1, 1); }
    g.translate(2, 2);
    let head = [0, 0];
    if (L.shadow) {
      head = [0, pose.step % 2 ? -1 : 0];
      g.translate(0, head[1]); paintShadow(g, d, L.shadow); g.translate(0, -head[1]);
    } else head = paint(g, L, d, 0, pose);
    if (L.dark) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = '#05030ad0'; g.fillRect(-2, -2, 20, 20);
      g.globalCompositeOperation = 'source-over';
      if (d === 'down') { g.fillStyle = '#ff2a2a'; g.fillRect(6 + head[0], 5 + head[1], 1, 1); g.fillRect(9 + head[0], 5 + head[1], 1, 1); }
    }
    const out = hdPixel(body, 3, '#0c0810');
    addEyeShine(out, L, dir, head, pose, 2);
    cache.set(key, out);
    return out;
  }

  // ---------- Phản diện, ba dạng theo độ khó ----------
  // 'easy': bóng loang; 'normal': kẻ cao gầy đeo mặt nạ; 'nightmare': thân to, xúc tu, nhiều mắt.
  // type: 'ke' (Kẻ Điểm Danh), 'blind' (Tiếng gõ, không mắt), 'mirror' (Bóng trong gương). frame 0-3.
  // Trả về { c: hình, w, h, eyes: [[x, y, rộng]], eyeColor, head: [x, y, rộng, cao] }
  const SKINS = {
    ke: { body: '#0b0710', deep: '#07040c', mask: '#d8d2c8', hole: '#0a0408', eye: '#ff3a3a', mouth: '#2a0008', crack: '#6a5a56' },
    blind: { body: '#8f887c', deep: '#5f594f', mask: '#d6cec0', hole: null, eye: null, mouth: '#3a0000', crack: '#5a0a0a' },
    mirror: { body: '#6f90aa', deep: '#3a5a78', mask: '#d8ecf8', hole: '#05070c', eye: '#9ae8ff', mouth: '#0a0a14', crack: '#3a5a78' },
  };
  const MONSTER_SIZE = { easy: [20, 24], normal: [22, 38], nightmare: [30, 40] };
  function monster(type, tier, frame = 0) {
    const key = `m|${type}|${tier}|${frame}`;
    if (cache.has(key)) return cache.get(key);
    const k = SKINS[type] || SKINS.ke, [w, h] = MONSTER_SIZE[tier] || MONSTER_SIZE.normal;
    const c = canvas(w, h), p = pen(c.getContext('2d'));
    const sway = [0, 1, 0, -1][frame], eyes = [];
    let head;
    // Mặt nạ nứt, dùng cho hai dạng sau
    const face = (mx, my, wide) => {
      p(mx - 1, my - 1, 10, 12, k.body);
      p(mx + 1, my, 6, 9, k.mask); p(mx, my + 1, 8, 6, k.mask);
      if (k.hole) { p(mx + 1, my + 2, 2, 3, k.hole); p(mx + 5, my + 2, 2, 3, k.hole); }
      if (k.eye) eyes.push([mx + 2, my + 3, 1], [mx + 5, my + 3, 1]);
      p(mx + 3, my, 1, 2, k.crack); p(mx + 2, my + 1, 1, 2, k.crack); p(mx + 4, my + 7, 1, 3, k.crack);
      if (wide) {   // miệng toác đầy răng
        p(mx + 1, my + 7, 6, 3, k.mouth);
        for (const x of [2, 4, 6]) p(mx + x, my + 7, 1, 1, k.mask);
        p(mx + 3, my + 9, 1, 1, k.mask); p(mx + 5, my + 9, 1, 1, k.mask);
      } else if (!k.hole) {   // không mắt: chỉ có cái miệng há
        p(mx + 2, my + 4, 4, 5, k.mouth); p(mx + 3, my + 4, 1, 1, k.mask); p(mx + 5, my + 8, 1, 1, k.mask);
      } else p(mx + 2, my + 7, 4, 1, k.mouth);
      head = [mx - 1, my - 1, 10, 12];
    };
    if (tier === 'easy') {
      const wob = frame % 2;
      p(6, 2, 8, 3, k.body); p(4, 4, 12, 8, k.body); p(3, 10, 14, 10, k.body); p(2, 15, 16, 5, k.body);
      p(3, 19, 2, 3 + wob, k.deep); p(9, 19, 2, 4 - wob, k.deep); p(15, 19, 2, 3 + wob, k.deep);
      if (k.hole) { p(6, 7, 3, 2, k.hole); p(11, 7, 3, 2, k.hole); }
      if (k.eye) eyes.push([7, 7, 2], [11, 7, 2]);
      if (k.hole) p(8, 12, 5, 1, k.mouth);
      else { p(8, 7, 4, 7, k.mouth); p(9, 8, 1, 1, k.mask); p(10, 12, 1, 1, k.mask); }
      head = [3, 2, 14, 14];
    } else if (tier === 'normal') {
      p(8, 26, 2, 10, k.body); p(12, 26, 2, 10, k.body); p(6, 36, 4, 1, k.body); p(12, 36, 4, 1, k.body);
      p(8, 13, 6, 14, k.body); p(5, 13, 12, 2, k.body);
      for (const side of [-1, 1]) {   // tay dài chạm đất
        const ax = side < 0 ? 4 : 16, o = side * sway;
        p(ax, 14, 2, 10, k.body); p(ax + side, 23, 2, 9 + o, k.body);
        for (let f = -1; f <= 1; f++) p(ax + side + f + (side > 0 ? 1 : 0), 32 + o, 1, f ? 3 : 4, k.deep);
      }
      face(7 + (frame === 3 ? 1 : 0), 3, false);
    } else {
      for (let i = 0; i < 6; i++) {   // xúc tu sau lưng
        const x0 = 15 + (i - 2.5) * 4;
        for (let j = 0; j < 9; j++) p(Math.max(0, Math.min(29, Math.round(x0 + Math.sin(frame * 1.57 + i + j * .7) * 2 + (i - 2.5) * j * .4))), 13 + j * 2, 1, 3, k.deep);
      }
      p(8, 12, 14, 17, k.body); p(10, 28, 10, 3, k.body);
      p(11, 29, 3, 9, k.body); p(17, 29, 3, 9, k.body); p(9, 38, 5, 1, k.body); p(17, 38, 5, 1, k.body);
      for (const side of [-1, 1]) {
        const ax = side < 0 ? 5 : 23, o = side * sway;
        p(ax, 13, 2, 11, k.body); p(ax + side, 23, 2, 10 + o, k.body);
        for (let f = -1; f <= 1; f++) p(ax + side + f * 2, 33 + o, 1, f ? 4 : 5, k.deep);
      }
      face(11 + (frame === 3 ? 1 : 0), 2, true);
      [[10, 19], [18, 22], [13, 26], [19, 16]].forEach(([x, y], i) => {   // mắt mọc trên thân, chớp lệch nhau
        if ((frame + i) % 4 === 0) return;
        p(x, y, 2, 1, k.mouth);
        if (k.eye) eyes.push([x, y, 1]);
      });
    }
    const hd = hdPixel(c, 3, '#050208');
    // Chi tiết mảnh 1px cho quái: tà rách, vết nứt mặt nạ và hốc mắt đỏ sẫm
    const mg = hd.getContext('2d');
    if (tier !== 'easy') {
      const [hx, hy, hw, hh] = head;
      mg.fillStyle = k.crack;
      mg.fillRect((hx + 3) * 3 + 1, (hy + 1) * 3, 1, 7);
      mg.fillRect((hx + 6) * 3, (hy + 6) * 3, 1, 6);
      if (type === 'ke' && k.eye) {
        mg.fillStyle = 'rgba(130,8,16,.75)';
        for (const [ex, ey] of eyes.slice(0, 2)) {
          mg.fillRect(ex * 3 + 1, (ey + 1) * 3, 1, 5);
          mg.fillRect(ex * 3 + 2, (ey + 2) * 3, 1, 3);
        }
      }
    }
    const out = { c: hd, w, h, eyes, eyeColor: k.eye, head };
    cache.set(key, out);
    return out;
  }

  // Cầu dao: hộp xám, vạch màu, cần gạt lên (bật) hoặc xuống (tắt)
  function breaker(p, color, on) {
    p(3, 1, 10, 14, '#3a3e46'); p(4, 2, 8, 12, '#c4c8ce'); p(4, 2, 8, 3, color);
    p(7, 6, 2, 7, '#2a2a30');
    p(5, on ? 6 : 10, 6, 3, '#1a1a1e'); p(6, on ? 6 : 10, 4, 1, '#6a6a74');
    p(10, 3, 1, 1, on ? '#d8ffd8' : '#401010');
  }
  // Đồ vật trong cảnh
  const OBJ = {
    // Bàn trong lớp: bàn thường không vẽ gì thêm, chỉ bàn "lệch" mới có dấu khác
    desk_plain: () => {},

    desk_rotated: p => { p(3, 0, 10, 16, '#5a3c22'); p(4, 0, 8, 14, '#8a5f38'); p(4, 0, 1, 14, '#a8784a'); p(5, 15, 1, 1, '#3a2616'); p(10, 15, 1, 1, '#3a2616'); },
    desk_scratch: p => { for (let i = 0; i < 5; i++) { p(4 + i, 4 + i, 1, 1, '#e8cfa8'); p(7 + i, 4 + i, 1, 1, '#e8cfa8'); } },
    desk_wet: p => { p(3, 5, 10, 5, '#5a86b8c0'); p(5, 4, 5, 1, '#5a86b8a0'); p(5, 6, 4, 1, '#cfe6ff'); p(11, 11, 2, 3, '#5a86b8a0'); },
    desk_chair: p => { p(5, 9, 7, 3, '#4a3220'); p(11, 6, 2, 8, '#6a4a2a'); p(5, 12, 1, 3, '#4a3220'); p(8, 13, 4, 1, '#4a3220'); },
    desk_chalk: p => { for (const [x, y] of [[6, 4], [7, 4], [8, 4], [9, 4], [5, 5], [10, 5], [4, 6], [11, 6], [4, 7], [11, 7], [5, 8], [10, 8], [6, 9], [7, 9], [8, 9], [9, 9]]) p(x, y, 1, 1, '#f4f4ec'); },
    organ: p => { p(0, 14, 16, 2, '#00000050'); p(1, 4, 14, 7, '#4a2c18'); p(1, 4, 14, 2, '#6a4428'); p(2, 7, 12, 3, '#f0ece0'); for (const x of [4, 6, 9, 11]) p(x, 7, 1, 2, '#16181c'); p(2, 11, 1, 4, '#2a180c'); p(13, 11, 1, 4, '#2a180c'); },
    torch: p => { p(3, 13, 11, 1, '#00000050'); p(3, 9, 8, 3, '#8a929a'); p(3, 9, 8, 1, '#c0c6ce'); p(11, 8, 2, 5, '#4a5058'); p(13, 9, 1, 3, '#16181c'); p(5, 10, 2, 1, '#c0282d'); },
    phone: p => { p(6, 4, 5, 9, '#111'); p(7, 5, 3, 6, '#7fd4ff'); p(7, 5, 3, 1, '#c8f0ff'); p(8, 12, 1, 1, '#444'); },
    drum: p => { p(2, 14, 12, 2, '#00000070'); p(3, 2, 10, 13, '#5a6470'); p(3, 2, 10, 2, '#8a96a2'); p(3, 6, 10, 1, '#3a424c'); p(3, 11, 10, 1, '#3a424c'); p(5, 3, 3, 11, '#6e7a86'); p(9, 8, 3, 2, '#8a4a2a'); },
    shard: p => { for (const [x, y, w, h] of [[2, 10, 4, 2], [3, 9, 2, 1], [8, 5, 2, 3], [9, 4, 1, 1], [11, 11, 3, 2], [6, 12, 2, 1], [12, 6, 2, 2]]) p(x, y, w, h, '#b8d8e8'); for (const [x, y] of [[3, 10], [8, 5], [12, 11], [12, 6]]) p(x, y, 1, 1, '#ffffff'); },
    nook: p => { p(2, 12, 12, 3, '#00000060'); p(3, 6, 6, 8, '#6a5a40'); p(4, 5, 4, 2, '#8a7a58'); p(9, 8, 5, 6, '#57492f'); p(10, 7, 3, 2, '#77683f'); p(5, 9, 2, 1, '#3a3020'); },
    stairs: p => { for (let i = 0; i < 5; i++) { p(1 + i * 2, 12 - i * 3, 14 - i * 2, 3, '#6a6a72'); p(1 + i * 2, 12 - i * 3, 14 - i * 2, 1, '#9a9aa4'); } },
    can: p => { p(4, 13, 9, 1, '#00000050'); p(5, 5, 6, 8, '#b8c0c8'); p(5, 7, 6, 4, '#b8302c'); p(6, 4, 4, 1, '#e8eef4'); p(6, 5, 1, 8, '#ffffff70'); },
    wall: p => { p(2, 3, 12, 10, '#5a5660'); p(4, 5, 1, 5, '#d8d4cc'); p(6, 5, 1, 5, '#d8d4cc'); p(5, 7, 1, 1, '#d8d4cc'); p(9, 6, 1, 4, '#d8d4cc'); p(11, 6, 1, 4, '#d8d4cc'); },
    vent: p => { p(2, 3, 12, 10, '#8a8f99'); p(3, 4, 10, 8, '#15151a'); for (let i = 0; i < 4; i++) p(3, 5 + i * 2, 10, 1, '#6a707a'); },
    paper: p => { p(4, 4, 8, 9, '#e8e0c8'); p(5, 6, 6, 1, '#777'); p(5, 8, 5, 1, '#777'); p(5, 10, 6, 1, '#777'); p(10, 4, 2, 2, '#c9bfa5'); },
    chair: p => { p(2, 13, 12, 2, '#5c8fc080'); p(4, 2, 8, 6, '#6a4a2a'); p(4, 2, 8, 1, '#8a6a42'); p(3, 8, 10, 3, '#7a5532'); p(4, 11, 1, 4, '#4a3220'); p(11, 11, 1, 4, '#4a3220'); p(5, 9, 2, 1, '#9ac4ec'); },
    bag: p => { p(3, 14, 10, 1, '#00000040'); p(3, 5, 10, 9, '#35506a'); p(3, 5, 10, 2, '#46688a'); p(6, 2, 4, 3, '#243747'); p(5, 9, 6, 3, '#2b4258'); p(7, 8, 2, 1, '#c8a24a'); },
    // Cửa nhìn nghiêng (nằm trên tường dọc), cổng sắt nghiêng và cổng sắt nhìn thẳng
    door_side: p => { p(5, 0, 6, 16, '#3a2414'); p(6, 0, 4, 16, '#6a4428'); p(7, 0, 1, 16, '#8a5f38'); p(4, 0, 8, 2, '#2a180c'); p(4, 14, 8, 2, '#2a180c'); p(5, 8, 1, 2, '#d8b25a'); },
    gate_side: p => { p(6, 0, 1, 16, '#c0c6ce'); p(9, 0, 1, 16, '#7a828c'); for (const y of [1, 7, 13]) p(5, y, 6, 2, '#3a4048'); p(10, 6, 2, 4, '#d8b25a'); },
    door_gate: p => { p(0, 1, 2, 15, '#2a2e34'); p(14, 1, 2, 15, '#2a2e34'); for (let x = 3; x < 13; x += 3) { p(x, 3, 1, 13, '#9aa0a8'); p(x, 2, 1, 1, '#d8b25a'); } p(2, 5, 12, 1, '#5a626c'); p(2, 12, 12, 1, '#5a626c'); p(7, 8, 2, 2, '#d8b25a'); },
    door: p => { p(3, 0, 10, 16, '#3a2414'); p(4, 1, 8, 15, '#6a4428'); p(5, 2, 6, 5, '#5a381f'); p(5, 9, 6, 5, '#5a381f'); p(10, 8, 1, 2, '#d8b25a'); },
    mirror: p => { p(2, 1, 12, 14, '#8a8f99'); p(3, 2, 10, 12, '#a9c4d6'); p(4, 3, 3, 1, '#e8f4ff'); p(4, 4, 1, 3, '#e8f4ff'); p(9, 9, 3, 1, '#7a95a8'); p(6, 10, 1, 4, '#7a1010'); },
    clock: p => { p(3, 3, 10, 10, '#3a3a3a'); p(4, 4, 8, 8, '#e8e4d8'); p(8, 5, 1, 3, '#222'); p(5, 8, 3, 1, '#222'); p(10, 10, 1, 1, '#a33'); p(5, 4, 2, 1, '#fff'); },
    box: p => { p(2, 14, 12, 1, '#00000040'); p(2, 5, 12, 9, '#8a6a3a'); p(2, 5, 12, 2, '#a8844c'); p(2, 9, 12, 1, '#5a4424'); p(7, 5, 2, 9, '#c8b48a'); },
    med: p => { p(3, 13, 10, 1, '#00000050'); p(3, 5, 10, 8, '#ececec'); p(3, 5, 10, 2, '#c8c8c8'); p(7, 6, 2, 6, '#c0282d'); p(5, 8, 6, 2, '#c0282d'); },
    battery: p => { p(5, 14, 6, 1, '#00000050'); p(7, 3, 2, 1, '#9a9a9a'); p(5, 4, 6, 10, '#2a2a2a'); p(6, 5, 4, 8, '#d8b03a'); p(6, 8, 4, 1, '#2a2a2a'); p(7, 6, 1, 1, '#fff4c0'); },
    umbrella: p => { p(7, 1, 2, 1, '#222'); p(4, 2, 8, 3, '#15151a'); p(3, 5, 10, 1, '#0a0a0e'); p(7, 6, 1, 8, '#444'); p(7, 13, 3, 1, '#444'); p(9, 11, 2, 2, '#d8b03a'); },
    puddle: p => { p(2, 8, 12, 5, '#2a3a52a0'); p(4, 9, 4, 1, '#6a88b0'); p(9, 11, 3, 1, '#5a78a0'); p(1, 10, 2, 2, '#2a3a5280'); },
    bones: p => { p(3, 10, 10, 2, '#d8d0bc'); p(2, 9, 2, 4, '#e8e0cc'); p(12, 9, 2, 4, '#e8e0cc'); p(5, 3, 6, 6, '#e0d8c4'); p(6, 5, 1, 2, '#222'); p(9, 5, 1, 2, '#222'); p(5, 5, 6, 1, '#3a3a3a'); p(7, 8, 2, 1, '#888'); },
    page: p => { p(4, 3, 8, 11, '#d8c89a'); p(5, 5, 6, 1, '#7a6a4a'); p(5, 7, 5, 1, '#7a6a4a'); p(5, 9, 6, 1, '#7a6a4a'); p(10, 3, 2, 2, '#b8a87a'); p(4, 13, 8, 1, '#a8986a'); },
    shoe: p => { p(4, 12, 9, 2, '#00000040'); p(4, 8, 9, 4, '#e8e8e8'); p(9, 6, 4, 3, '#e8e8e8'); p(4, 11, 9, 1, '#5a4a3a'); p(6, 8, 5, 1, '#c8282a'); p(3, 10, 3, 2, '#6a5a40'); },
    pc: p => { p(2, 13, 12, 2, '#00000050'); p(3, 3, 10, 8, '#2a2a30'); p(4, 4, 8, 6, '#3a9a5a'); p(5, 5, 4, 1, '#bff0c8'); p(5, 7, 6, 1, '#8ad0a0'); p(7, 11, 2, 2, '#2a2a30'); p(4, 13, 8, 1, '#4a4a50'); },
    key: p => { p(5, 7, 4, 4, '#d8b03a'); p(6, 8, 2, 2, '#2a2a2a'); p(9, 8, 5, 2, '#d8b03a'); p(12, 10, 1, 2, '#d8b03a'); p(10, 10, 1, 1, '#d8b03a'); p(6, 7, 1, 1, '#fff0a0'); },
    disk: p => { p(4, 4, 8, 8, '#2a3a6a'); p(5, 4, 6, 3, '#c8c8d0'); p(9, 5, 1, 1, '#2a3a6a'); p(5, 8, 6, 4, '#e8e8e0'); p(6, 9, 4, 1, '#888'); },
    doc: p => { p(3, 4, 10, 9, '#e8e0cc'); p(3, 4, 10, 2, '#c8282a'); p(4, 7, 8, 1, '#666'); p(4, 9, 6, 1, '#666'); p(4, 11, 7, 1, '#666'); p(11, 11, 2, 2, '#c8b898'); },
    bench: p => { p(1, 13, 14, 2, '#00000040'); p(1, 7, 14, 3, '#9a9a94'); p(1, 7, 14, 1, '#b8b8b0'); p(1, 3, 14, 2, '#8a8a84'); p(2, 5, 2, 2, '#6a6a64'); p(12, 5, 2, 2, '#6a6a64'); p(2, 10, 2, 4, '#6a6a64'); p(12, 10, 2, 4, '#6a6a64'); },
    pond: p => { p(1, 5, 14, 10, '#8a8a84'); p(2, 6, 12, 8, '#3a4a4a'); p(3, 9, 6, 3, '#2a3a3e'); p(7, 2, 2, 8, '#9a9a94'); p(5, 3, 6, 1, '#b0b0a8'); p(10, 11, 3, 1, '#5a7a6a'); },
    plant: p => { p(3, 14, 10, 1, '#00000050'); p(5, 10, 6, 5, '#a8603a'); p(4, 10, 8, 1, '#c0764a'); p(4, 4, 8, 6, '#2f6a2a'); p(6, 1, 4, 4, '#3a7a32'); p(2, 6, 3, 3, '#3a7a32'); p(11, 6, 3, 3, '#2a5a26'); p(7, 3, 1, 1, '#6aaa5a'); },
    vending: p => { p(2, 15, 12, 1, '#00000060'); p(3, 1, 10, 14, '#b8262c'); p(4, 2, 6, 9, '#a8d8e8'); p(5, 3, 1, 2, '#e8a030'); p(7, 3, 1, 2, '#3a8a3a'); p(5, 6, 1, 2, '#3a5ac8'); p(7, 6, 1, 2, '#e8e8e8'); p(5, 9, 1, 2, '#c83a8a'); p(11, 3, 1, 3, '#222'); p(5, 12, 6, 2, '#2a1010'); },
    bin: p => { p(4, 14, 9, 1, '#00000050'); p(4, 5, 8, 10, '#4a6a4a'); p(3, 4, 10, 2, '#6a8a6a'); p(6, 3, 4, 1, '#3a4a3a'); p(6, 7, 1, 6, '#35503a'); p(9, 7, 1, 6, '#35503a'); },
    bike: p => { p(1, 14, 14, 1, '#00000050'); p(1, 9, 5, 5, '#1a1a1a'); p(2, 10, 3, 3, '#6a6a6a'); p(10, 9, 5, 5, '#1a1a1a'); p(11, 10, 3, 3, '#6a6a6a'); p(4, 8, 8, 1, '#2a5a8a'); p(6, 5, 1, 5, '#2a5a8a'); p(5, 4, 3, 1, '#222'); p(11, 4, 1, 7, '#2a5a8a'); p(10, 4, 3, 1, '#222'); },
    board: p => { p(1, 2, 14, 10, '#6a4a2a'); p(2, 3, 12, 8, '#c8b080'); p(3, 4, 4, 5, '#f0ead8'); p(8, 4, 5, 3, '#e8e0f0'); p(9, 8, 3, 2, '#f0d8d8'); p(4, 4, 1, 1, '#c8282a'); p(10, 4, 1, 1, '#2a5ac8'); p(3, 12, 1, 3, '#4a3420'); p(12, 12, 1, 3, '#4a3420'); },
    bed: p => { p(1, 14, 14, 1, '#00000050'); p(2, 2, 12, 12, '#d8dde2'); p(3, 3, 10, 3, '#f8f8fa'); p(2, 7, 12, 7, '#8ab0c8'); p(2, 7, 12, 1, '#a8c8dc'); p(1, 1, 1, 14, '#8a929a'); p(14, 1, 1, 14, '#8a929a'); },
    crate: p => { p(1, 14, 14, 2, '#00000060'); p(1, 2, 14, 13, '#8a5f34'); p(2, 3, 12, 11, '#b8844a'); p(2, 3, 12, 2, '#d0a060'); p(1, 8, 14, 1, '#6a4524'); for (let i = 0; i < 10; i++) p(3 + i, 4 + i, 2, 1, '#7a5230'); p(2, 3, 2, 2, '#5a5a5a'); p(12, 3, 2, 2, '#5a5a5a'); p(2, 12, 2, 2, '#5a5a5a'); p(12, 12, 2, 2, '#5a5a5a'); },
    hide_wardrobe: p => { p(1, 15, 14, 1, '#00000070'); p(2, 0, 12, 15, '#4a2c18'); p(3, 1, 10, 13, '#7a4c2a'); p(3, 1, 10, 1, '#9a6638'); p(7, 1, 2, 13, '#1a0c04'); p(6, 7, 1, 2, '#e8c060'); p(9, 7, 1, 2, '#e8c060'); p(4, 3, 3, 1, '#5a3418'); p(9, 3, 3, 1, '#5a3418'); },
    // Tủ gỗ thường, hai cánh đang mở
    hide_cupboard: p => { p(1, 15, 14, 1, '#00000070'); p(3, 0, 10, 15, '#5a3a22'); p(4, 1, 8, 13, '#140c06'); p(4, 4, 8, 1, '#7a4c2a'); p(5, 2, 2, 2, '#c8c0a8'); p(8, 5, 3, 1, '#3a2a1a'); p(0, 1, 3, 13, '#8a5f38'); p(13, 1, 3, 13, '#8a5f38'); p(0, 1, 3, 1, '#a8784a'); p(13, 1, 3, 1, '#a8784a'); p(2, 7, 1, 2, '#e8c060'); p(13, 7, 1, 2, '#e8c060'); p(3, 14, 10, 1, '#7a4c2a'); },
    hide_boxes: p => { p(0, 15, 16, 1, '#00000070'); p(1, 7, 9, 8, '#a87c48'); p(1, 7, 9, 1, '#c89c62'); p(5, 7, 1, 8, '#6a4a28'); p(9, 9, 6, 6, '#8e6638'); p(9, 9, 6, 1, '#b08850'); p(3, 1, 8, 6, '#b88c54'); p(3, 1, 8, 1, '#d8b070'); p(6, 2, 2, 5, '#7a5830'); p(3, 11, 2, 1, '#e8d8b0'); },
    // Khoảng tối dưới gầm giường, gầm ghế (vẽ đè lên đồ đạc sẵn có)
    hide_underbed: p => { p(0, 9, 16, 1, '#e8f4f6'); p(0, 10, 16, 5, '#07050a'); p(1, 10, 2, 6, '#8f9aa2'); p(13, 10, 2, 6, '#8f9aa2'); p(5, 13, 4, 1, '#2a2430'); },
    hide_underseat: p => { p(1, 9, 14, 1, '#6a9ae8'); p(1, 10, 14, 5, '#07050a'); p(2, 10, 1, 6, '#8d979c'); p(13, 10, 1, 6, '#8d979c'); p(6, 13, 3, 1, '#2a2430'); },
    // Đồ trong hành lang lặp: mỗi món có bản bình thường và bản lạ
    lp_clock: p => { p(3, 2, 10, 12, '#3a2a1a'); p(4, 3, 8, 10, '#f0ece0'); p(8, 5, 1, 4, '#16181c'); p(5, 8, 4, 1, '#16181c'); },
    lp_clock_time: p => { p(3, 2, 10, 12, '#3a2a1a'); p(4, 3, 8, 10, '#f0ece0'); p(8, 8, 1, 4, '#16181c'); p(8, 8, 4, 1, '#16181c'); },
    lp_clock_red: p => { p(3, 2, 10, 12, '#6a1018'); p(4, 3, 8, 10, '#f0ece0'); p(8, 5, 1, 4, '#c0282d'); p(5, 8, 4, 1, '#c0282d'); },
    lp_board: p => { p(1, 2, 14, 11, '#6a4a2a'); p(2, 3, 12, 9, '#e8dfc4'); p(4, 5, 8, 1, '#4a4a4a'); p(4, 7, 8, 1, '#4a4a4a'); p(4, 9, 5, 1, '#4a4a4a'); },
    lp_board_red: p => { p(1, 2, 14, 11, '#6a4a2a'); p(2, 3, 12, 9, '#e8dfc4'); p(4, 5, 8, 1, '#b8101c'); p(3, 7, 10, 1, '#b8101c'); p(5, 9, 6, 1, '#b8101c'); p(7, 4, 1, 7, '#b8101c'); },
    lp_board_empty: p => { p(1, 2, 14, 11, '#6a4a2a'); p(2, 3, 12, 9, '#9a7a52'); p(3, 4, 1, 1, '#c8282a'); p(12, 10, 1, 1, '#c8282a'); },
    lp_window: p => { p(2, 1, 12, 13, '#c8ccd4'); p(3, 2, 10, 11, '#16263e'); p(7, 2, 2, 11, '#c8ccd4'); p(4, 4, 1, 3, '#5a7a9a'); p(11, 8, 1, 3, '#5a7a9a'); },
    lp_window_face: p => { p(2, 1, 12, 13, '#c8ccd4'); p(3, 2, 10, 11, '#16263e'); p(7, 2, 2, 11, '#c8ccd4'); p(9, 4, 4, 6, '#d8d2c8'); p(10, 6, 1, 1, '#0a0408'); p(12, 6, 1, 1, '#0a0408'); p(10, 8, 3, 1, '#3a0008'); },
    lp_window_hand: p => { p(2, 1, 12, 13, '#c8ccd4'); p(3, 2, 10, 11, '#16263e'); p(7, 2, 2, 11, '#c8ccd4'); p(3, 7, 4, 4, '#b8c8d8'); for (const x of [3, 4, 5, 6]) p(x, 4, 1, 3, '#b8c8d8'); },
    lp_lamp: p => { p(3, 0, 10, 2, '#5a626c'); p(4, 2, 8, 3, '#fff2b0'); p(5, 5, 6, 1, '#fff2b060'); },
    lp_lamp_off: p => { p(3, 0, 10, 2, '#5a626c'); p(4, 2, 8, 3, '#3a3a40'); },
    lp_locker_open: p => { p(1, 1, 9, 14, '#08060a'); p(10, 1, 5, 14, '#7a8a98'); p(11, 8, 1, 2, '#c8a24a'); p(1, 1, 9, 1, '#2c343c'); },
    lp_locker_gone: p => { p(0, 0, 16, 16, '#d6dbe2'); p(0, 3, 16, 3, '#2f5ea8'); p(0, 9, 16, 2, '#2f5ea8'); p(0, 14, 16, 2, '#2a2430'); },
    lp_locker_extra: p => { p(0, 0, 16, 16, '#4c5a66'); p(1, 1, 14, 14, '#5f6f7c'); p(1, 1, 14, 1, '#7a8a98'); p(15, 0, 1, 16, '#2c343c'); for (const k of [3, 5, 7]) p(4, k, 8, 1, '#3c4650'); p(11, 10, 2, 3, '#c8a24a'); },
    lp_ext: p => { p(5, 14, 7, 1, '#00000050'); p(6, 4, 5, 11, '#c0242a'); p(7, 2, 3, 2, '#2a2a2a'); p(10, 3, 2, 1, '#2a2a2a'); p(7, 7, 3, 3, '#f0e8d0'); },
    lp_plant: p => { p(5, 10, 6, 5, '#a8603a'); p(4, 4, 8, 6, '#2f6a2a'); p(6, 1, 4, 4, '#3a7a32'); p(2, 6, 3, 3, '#3a7a32'); p(11, 6, 3, 3, '#2a5a26'); },
    lp_plant_dead: p => { p(5, 10, 6, 5, '#a8603a'); p(7, 3, 1, 7, '#6a5030'); p(5, 5, 2, 1, '#6a5030'); p(8, 4, 3, 1, '#6a5030'); p(4, 12, 2, 1, '#8a6a3a'); p(11, 13, 3, 1, '#8a6a3a'); },
    lp_drip: p => { p(5, 0, 6, 3, '#8a0e18'); p(6, 3, 2, 8, '#8a0e18'); p(9, 3, 1, 4, '#8a0e18'); p(6, 11, 2, 2, '#b8161f'); },
    lp_prints: p => { for (const [x, y] of [[1, 3], [5, 9], [9, 3], [13, 9]]) { p(x, y, 3, 4, '#2a4a70b0'); p(x, y + 5, 2, 1, '#2a4a70b0'); } },
    // Gầm bàn, buồng vệ sinh hé cửa, kệ sách rỗng (đều vẽ đè lên đồ đạc sẵn có)
    hide_underdesk: p => { p(0, 8, 16, 2, '#a8784a'); p(0, 10, 16, 6, '#07040a'); p(1, 10, 2, 6, '#5a3c22'); p(13, 10, 2, 6, '#5a3c22'); p(5, 14, 6, 1, '#241a12'); },
    hide_stall: p => { p(0, 0, 16, 16, '#d9e2e4'); p(2, 1, 12, 14, '#0a0c10'); p(2, 1, 6, 13, '#63a6ae'); p(2, 1, 6, 1, '#8cc4ca'); p(6, 7, 1, 2, '#e8e8e8'); p(8, 1, 1, 14, '#2a3438'); p(10, 10, 3, 4, '#39424a'); p(1, 0, 1, 16, '#6a7a80'); p(14, 0, 1, 16, '#6a7a80'); },
    hide_bookshelf: p => { p(0, 0, 16, 16, '#5a3620'); for (const y of [1, 6, 11]) p(1, y, 14, 4, '#0e0704'); p(3, 9, 4, 1, '#2b5a8a'); p(11, 3, 1, 2, '#8a2b2b'); p(12, 4, 2, 1, '#a8843a'); },
    // Đống rác: thùng rác lớn hé nắp, vài bao rác đen
    hide_trash: p => { p(0, 15, 16, 1, '#00000070'); p(2, 5, 10, 10, '#3f6a3c'); p(2, 5, 10, 1, '#6a9a62'); for (const x of [4, 7, 10]) p(x, 7, 1, 7, '#2c4c2a'); p(1, 2, 12, 2, '#2f5230'); p(1, 2, 12, 1, '#5a8a54'); p(3, 4, 8, 1, '#0c1409'); p(5, 3, 2, 2, '#d8d0b8'); p(10, 10, 6, 5, '#2a2a30'); p(11, 9, 3, 1, '#2a2a30'); p(12, 8, 1, 1, '#4a4a52'); p(11, 11, 2, 1, '#5a5a64'); p(0, 11, 4, 4, '#45454e'); p(1, 10, 2, 1, '#45454e'); },
    hide_bush: p => { p(1, 14, 14, 2, '#00000070'); p(1, 7, 14, 8, '#1e4a1c'); p(3, 3, 10, 6, '#265a22'); p(5, 1, 6, 4, '#2f6a2a'); p(2, 8, 3, 3, '#38763060'); p(5, 4, 2, 2, '#4a8a3c'); p(10, 6, 3, 2, '#4a8a3c'); p(7, 10, 2, 2, '#4a8a3c'); p(6, 8, 5, 3, '#0e2a10'); },
    plate: p => { p(1, 1, 14, 14, '#2a2a2e'); p(2, 2, 12, 12, '#c8a030'); p(3, 3, 10, 10, '#3a3a40'); p(5, 5, 6, 6, '#4a4a52'); p(7, 7, 2, 2, '#ff6a3a'); },
    lever: p => { p(4, 14, 8, 1, '#00000050'); p(4, 8, 8, 6, '#4a4a52'); p(5, 9, 6, 2, '#6a6a74'); p(7, 2, 2, 8, '#c8c8c8'); p(5, 1, 6, 3, '#e8a030'); },
    sw_r: p => breaker(p, '#d0282c', false), sw_g: p => breaker(p, '#2aa84a', false), sw_y: p => breaker(p, '#e8c020', false),
    sw_r_on: p => breaker(p, '#d0282c', true), sw_g_on: p => breaker(p, '#2aa84a', true), sw_y_on: p => breaker(p, '#e8c020', true),
    shelf: p => { p(1, 0, 14, 16, '#4a2c18'); for (let s = 0; s < 3; s++) { p(2, 1 + s * 5, 12, 4, '#1a0e08'); for (let b = 0; b < 6; b++) p(2 + b * 2, 2 + s * 5, 2, 3, ['#8a2b2b', '#2b5a8a', '#2b6a3a', '#a8843a'][(b + s) % 4]); p(1, 5 + s * 5, 14, 1, '#6a4024'); } p(14, 0, 2, 16, '#000000a0'); },
    backpack: p => { p(3, 14, 10, 1, '#00000050'); p(4, 4, 8, 10, '#4a6a3a'); p(5, 2, 6, 3, '#2f4426'); p(5, 8, 6, 5, '#3a5430'); p(7, 8, 2, 1, '#d8b03a'); p(3, 6, 1, 7, '#2f4426'); p(12, 6, 1, 7, '#2f4426'); },
    water: p => { p(2, 4, 12, 8, '#d8dde2'); p(3, 5, 10, 6, '#9aa8b4'); p(4, 6, 8, 4, '#6a8aa8'); p(7, 2, 2, 3, '#b0b8c0'); p(5, 8, 2, 1, '#cfe6ff'); },
  };
  const FLAT_OBJ = new Set([
    'desk_plain', 'desk_scratch', 'desk_wet', 'desk_chalk', 'puddle', 'plate', 'wall', 'vent',
    'hide_underbed', 'hide_underseat', 'hide_underdesk', 'hide_stall', 'hide_bookshelf',
    'lp_locker_open', 'lp_locker_gone', 'lp_locker_extra', 'lp_drip', 'lp_prints',
  ]);
  function object(kind) {
    const key = 'obj|' + kind;
    if (cache.has(key)) return cache.get(key);
    const c = canvas(16, 16);
    OBJ[kind](pen(c.getContext('2d')));
    const out = hdPixel(c, 3, FLAT_OBJ.has(kind) ? null : '#0e0a12');
    cache.set(key, out);
    return out;
  }

  // Tán cây pixel nhiều tầng ở độ phân giải 48x48 (thay thế khối tròn phẳng)
  function hdTree(g, X, Y, rnd, small = false) {
    const sc = small ? .75 : 1;
    const leaf = (ox, oy, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(X + ox * sc), Math.round(Y + oy * sc), Math.round(w * sc), Math.round(h * sc)); };
    leaf(6, 36, 36, 10, 'rgba(8,14,8,.42)');
    const blobs = [[8, 18, 14, 14], [24, 16, 16, 16], [14, 8, 20, 16], [6, 22, 12, 12], [28, 22, 14, 12]];
    for (const [bx, by, bw, bh] of blobs) leaf(bx - 1, by - 1, bw + 2, bh + 2, '#0b160a');
    for (const [bx, by, bw, bh] of blobs) leaf(bx, by, bw, bh, '#1b3418');
    for (let i = 0; i < (small ? 7 : 12); i++) {
      const lx = 8 + (rnd() * 24 | 0), ly = 6 + (rnd() * 20 | 0);
      leaf(lx, ly, 8, 6, i % 3 === 0 ? '#3a6830' : '#294c24');
      if (ly < 18) leaf(lx + 1, ly + 1, 4, 3, '#528640');
    }
  }

  // Nền bản đồ 1:1 (960 x 624, 48px/ô): vẽ nền chuẩn 3x rồi phủ vân vật liệu, bóng đổ tường và lá cây HD
  const BOOKS = ['#8a2b2b', '#2b5a8a', '#2b6a3a', '#a8843a', '#5a3a7a', '#c8c0a8', '#3a3a3a'];
  // tag: phân biệt bản đã sửa lưới (trên bản đồ trường) với bản vẽ riêng của phòng đó
  function map(name, grid, night, tag = '') {
    const key = `map|${name}|${night}|${tag}`;
    if (cache.has(key)) return cache.get(key);
    const c = canvas(960, 624), g = c.getContext('2d'), p = pen(g);
    let seed = 1234 + name.length * 977;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const at = (x, y) => (grid[y] || '')[x] || '#';
    const circle = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    g.save();
    g.scale(3, 3);

    function floor(x, y) {
      const X = x * 16, Y = y * 16, ch = at(x, y);
      if (ch === 'R') {
        // Đường nhựa: Hoa Phượng chạy ngang phía trên, Bến Sông chạy dọc bên phải
        p(X, Y, 16, 16, '#3a3c40');
        for (let i = 0; i < 5; i++) p(X + (rnd() * 15 | 0), Y + (rnd() * 15 | 0), 1, 1, '#4a4c50');
        if (y === 0 && x < 18 && x % 2 === 0) p(X + 3, Y + 7, 10, 2, '#d8d4c0');
        if (x === 18 && y > 0 && y % 2 === 1) p(X + 15, Y + 3, 2, 10, '#d8d4c0');
        if (x === 18 && y > 0) p(X, Y, 1, 16, '#8a8a84');
        if (y === 0 && x < 18) p(X, Y + 15, 16, 1, '#8a8a84');
        return;
      }
      if (ch === 'W' || ch === 'E') {
        // Mặt tiền tòa nhà: dải xanh dương và trắng
        p(X, Y, 16, 16, '#e4e8ee');
        p(X, Y, 16, 3, '#2f5ea8'); p(X, Y + 9, 16, 2, '#2f5ea8');
        if (ch === 'E') {
          p(X, Y + 3, 16, 2, '#c8ccd4');
          p(X + 1, Y + 5, 14, 11, night ? '#26384a' : '#7a9ab4'); p(X + 8, Y + 5, 1, 11, '#c8ccd4');
          p(X + 2, Y + 6, 3, 1, '#b8d0e0');
        } else {
          p(X + 3, Y + 4, 10, 4, '#1a2a40');
          if (night && rnd() < .3) p(X + 4, Y + 5, 8, 2, '#e8c870');
          else p(X + 4, Y + 4, 3, 1, '#5a7a98');
          p(X + 3, Y + 12, 10, 3, '#1a2a40');
        }
        return;
      }
      if (name === 'yard') {
        // Gạch lát sân
        p(X, Y, 16, 16, '#6e6256');
        for (let k = 0; k < 4; k++) {
          const off = k % 2 ? 4 : 0;
          if (off) p(X, Y + k * 4, 3, 3, rgb([0x9a, 0x8a, 0x78], .9 + rnd() * .15));
          for (const bx of [0, 8]) p(X + bx + off, Y + k * 4, Math.min(7, 16 - bx - off), 3, rgb([0x9a, 0x8a, 0x78], .88 + rnd() * .16));
        }
        if (rnd() < .1) p(X + (rnd() * 12 | 0), Y + (rnd() * 12 | 0), 4, 2, '#4a5a6a80');
      } else if (name === 'nhaxe') {
        p(X, Y, 16, 16, '#58585a');
        for (let i = 0; i < 5; i++) p(X + (rnd() * 15 | 0), Y + (rnd() * 15 | 0), 2, 1, rnd() < .5 ? '#505052' : '#646466');
        if (rnd() < .12) p(X + 4, Y + 5, 6, 4, '#3a3a3c');
        if (x % 5 === 0 && y % 4 === 1) p(X + 6, Y + 6, 4, 4, '#8a8a8c');
      } else if (name === 'hall') {
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          p(X + i * 8, Y + j * 8, 8, 8, (i + j) % 2 ? '#8e9284' : '#a3a596');
          p(X + i * 8, Y + j * 8, 8, 1, '#00000022'); p(X + i * 8, Y + j * 8, 1, 8, '#00000022');
        }
        if (rnd() < .15) p(X + (rnd() * 12 | 0), Y + (rnd() * 12 | 0), 3, 1, '#6e7266');
      } else if (name === 'wc') {
        // Gạch men nhỏ, mạch vữa, miệng thoát nước, vệt nước đọng
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          p(X + i * 8, Y + j * 8, 8, 8, (i + j + x + y) % 2 ? '#a9c3c6' : '#c4d9da');
          p(X + i * 8, Y + j * 8 + 7, 8, 1, '#7d979b'); p(X + i * 8 + 7, Y + j * 8, 1, 8, '#7d979b');
        }
        if (x % 6 === 3 && y === 5) { p(X + 4, Y + 4, 8, 8, '#6a7478'); for (const k of [6, 8, 10]) p(X + 5, Y + k, 6, 1, '#2e3438'); }
        if (rnd() < .07) { p(X + 3, Y + 6, 9, 4, '#8fb8cc90'); p(X + 5, Y + 7, 3, 1, '#e8f6ff'); }
      } else if (name === 'room') {
        // Sàn bệnh xá: gạch lớn sáng màu
        p(X, Y, 16, 16, (x + y) % 2 ? '#cfdcd4' : '#dbe6df');
        p(X, Y + 15, 16, 1, '#a9bab0'); p(X + 15, Y, 1, 16, '#a9bab0');
        if (rnd() < .2) p(X + (rnd() * 12 | 0), Y + (rnd() * 12 | 0), 2, 1, '#b8c8be');
      } else if (name === 'ham') {
        p(X, Y, 16, 16, '#3a3a3e');
        for (let i = 0; i < 6; i++) p(X + (rnd() * 15 | 0), Y + (rnd() * 15 | 0), 2, 1, rnd() < .5 ? '#323236' : '#46464a');
        if (rnd() < .12) { p(X + 3, Y + 6, 9, 4, '#2a3444'); p(X + 4, Y + 7, 3, 1, '#4a5a70'); }
        if (rnd() < .15) p(X + (rnd() * 10 | 0), Y + (rnd() * 14 | 0), 5, 1, '#2a2a2e');
      } else if (name === 'garden') {
        p(X, Y, 16, 16, '#3d6634');
        for (let i = 0; i < 10; i++) p(X + (rnd() * 15 | 0), Y + (rnd() * 15 | 0), 1, 2, rnd() < .5 ? '#2f5228' : '#4f7d42');
        if (rnd() < .08) p(X + (rnd() * 13 | 0), Y + (rnd() * 13 | 0), 2, 2, ['#d8d070', '#e0e0e8', '#c86a8a'][rnd() * 3 | 0]);
      } else if (name === 'library') {
        p(X, Y, 16, 16, '#4e1f26');
        for (const [a, b] of [[7, 3], [3, 7], [11, 7], [7, 11]]) p(X + a, Y + b, 2, 2, '#5f2a31');
        p(X, Y + 15, 16, 1, '#451b21');
      } else {
        const base = name === 'room' ? [0x5b, 0x43, 0x32] : [0x7a, 0x5a, 0x3e];
        for (let k = 0; k < 4; k++) {
          p(X, Y + k * 4, 16, 4, rgb(base, .9 + rnd() * .18));
          p(X, Y + k * 4 + 3, 16, 1, rgb(base, .72));
          if (rnd() < .35) p(X + (rnd() * 14 | 0), Y + k * 4, 1, 3, rgb(base, .72));
          if (rnd() < .25) p(X + (rnd() * 12 | 0), Y + k * 4 + 1, 3, 1, rgb(base, 1.12));
        }
      }
    }

    function wall(x, y) {
      const X = x * 16, Y = y * 16;
      const pal = name === 'ham' ? ['#0e0d10', '#2a272c', '#363238'] : name === 'room' ? ['#2a2220', '#6b5847', '#7a6552'] : name === 'library' ? ['#1e1416', '#4a3430', '#58403a'] : ['#1c1924', '#5c566a', '#6a6479'];
      if (at(x, y + 1) === '#' || y >= 12) {
        p(X, Y, 16, 16, pal[0]);
        if (rnd() < .3) p(X + (rnd() * 14 | 0), Y + (rnd() * 14 | 0), 2, 1, '#ffffff0a');
        return;
      }
      if (name === 'wc') {
        // Tường ốp gạch trắng, viền xanh; gương soi phía trên bồn rửa
        p(X, Y, 16, 16, '#e6eef0');
        for (const k of [5, 10]) p(X, Y + k, 16, 1, '#b8c8cc');
        p(X + (x % 2 ? 4 : 12), Y, 1, 16, '#b8c8cc');
        p(X, Y, 16, 2, '#2a3a40'); p(X, Y + 11, 16, 2, '#2f7a8a'); p(X, Y + 15, 16, 1, '#7d979b');
        if (at(x, y + 1) === 'N') {
          p(X + 2, Y + 2, 12, 13, '#7a858c'); p(X + 3, Y + 3, 10, 11, '#a8cbe0');
          p(X + 4, Y + 4, 2, 1, '#f4fbff'); p(X + 4, Y + 5, 1, 3, '#f4fbff'); p(X + 9, Y + 9, 3, 1, '#7aa0ba');
        } else if (x === 15) {
          p(X + 1, Y + 3, 14, 8, '#1f5a8a'); p(X + 3, Y + 5, 1, 4, '#fff'); p(X + 5, Y + 5, 1, 4, '#fff'); p(X + 4, Y + 8, 1, 1, '#fff'); p(X + 6, Y + 8, 1, 1, '#fff'); p(X + 7, Y + 5, 1, 4, '#fff');
          p(X + 10, Y + 5, 3, 1, '#fff'); p(X + 9, Y + 6, 1, 2, '#fff'); p(X + 10, Y + 8, 3, 1, '#fff');
        }
        return;
      }
      if (name === 'room') {
        // Tường trắng, chân tường xanh ngọc, cửa sổ rèm, chữ thập đỏ
        p(X, Y, 16, 16, '#eef4f0');
        p(X, Y, 16, 2, '#2a3a34'); p(X, Y + 10, 16, 5, '#8fc4ae'); p(X, Y + 10, 16, 1, '#5a9a80'); p(X, Y + 15, 16, 1, '#6a8a7c');
        if (x === 4 || x === 8) {
          p(X + 2, Y + 3, 12, 8, '#5a6a70'); p(X + 3, Y + 4, 10, 6, night ? '#16263e' : '#a8d4ee'); p(X + 8, Y + 4, 1, 6, '#5a6a70');
          p(X + 3, Y + 4, 2, 6, '#e8d8c0'); p(X + 11, Y + 4, 2, 6, '#e8d8c0');
        } else if (x === 15) {
          p(X + 1, Y + 2, 13, 12, '#ffffff'); p(X + 6, Y + 3, 3, 10, '#d0232c'); p(X + 3, Y + 6, 9, 4, '#d0232c');
        } else if (x === 12) {
          p(X + 3, Y + 3, 10, 9, '#d8e8f0'); p(X + 4, Y + 4, 8, 1, '#d0232c'); for (const k of [6, 8, 10]) p(X + 4, Y + k, 6, 1, '#7a8a94');
        }
        return;
      }
      p(X, Y, 16, 16, pal[1]);
      if (name === 'hall') { p(X, Y, 16, 16, '#d6dbe2'); p(X, Y + 3, 16, 3, '#2f5ea8'); p(X, Y + 9, 16, 2, '#2f5ea8'); }
      p(X, Y, 16, 2, pal[0]); p(X, Y + 2, 16, 1, pal[2]);
      p(X, Y + 13, 16, 3, '#2a2430'); p(X, Y + 13, 16, 1, '#3e3646');
      const r = rnd();
      if (name === 'ham') {
        if (r < .35) { p(X, Y + 6, 16, 2, '#4a4038'); p(X, Y + 6, 16, 1, '#5a5048'); }
      } else if (r < .22 && x > 0 && x < 19) {
        p(X + 3, Y + 4, 10, 8, '#2a2430');
        p(X + 4, Y + 5, 8, 6, night ? '#0c1428' : '#7fa6c8');
        p(X + 7, Y + 5, 2, 6, '#2a2430');
        if (night) { p(X + 5, Y + 6, 1, 2, '#3a5070'); p(X + 10, Y + 8, 1, 2, '#3a5070'); }
        else p(X + 4, Y + 5, 3, 1, '#c8e0f0');
      } else if (r < .32 && x > 0 && x < 19) {
        p(X + 4, Y + 5, 8, 6, '#d8cfb4'); p(X + 5, Y + 6, 5, 1, '#8a2b2b'); p(X + 5, Y + 8, 6, 1, '#777');
      }
    }

    function furniture(ch, x, y) {
      const X = x * 16, Y = y * 16;
      if (ch === 'N') {
        // Bàn đá liền bồn rửa tay, vòi nước, chai xà phòng
        p(X, Y + 3, 16, 9, '#8d979c'); p(X, Y + 3, 16, 2, '#c4cdd1'); p(X, Y + 11, 16, 2, '#5e676c');
        p(X + 3, Y + 6, 10, 5, '#f4f8fa'); p(X + 4, Y + 7, 8, 3, '#bcd6e2'); p(X + 7, Y + 9, 2, 1, '#5a6a70');
        p(X + 7, Y + 3, 2, 3, '#dfe6ea'); p(X + 6, Y + 5, 4, 1, '#9aa6ac');
        if (x % 2) { p(X + 13, Y + 3, 2, 4, '#e8a0b0'); p(X + 13, Y + 2, 2, 1, '#fff'); }
        p(X + 2, Y + 13, 2, 3, '#5e676c'); p(X + 12, Y + 13, 2, 3, '#5e676c');
      } else if (ch === 'S') {
        const front = at(x, y - 1) !== 'S', back = at(x, y + 1) !== 'S';
        if (front) {
          // Cửa buồng vệ sinh
          p(X, Y, 16, 16, '#d9e2e4'); p(X + 2, Y + 1, 12, 13, '#4f8f98'); p(X + 3, Y + 2, 10, 11, '#63a6ae');
          p(X + 3, Y + 2, 10, 1, '#8cc4ca'); p(X + 11, Y + 7, 2, 2, '#e8e8e8'); p(X + 7, Y + 4, 2, 2, (x % 3 ? '#3aa04a' : '#c8282a'));
          p(X, Y, 1, 16, '#6a7a80'); p(X + 15, Y, 1, 16, '#6a7a80'); p(X + 2, Y + 14, 12, 2, '#2a3438');
        } else {
          p(X, Y, 16, 16, '#b4c8cb'); p(X, Y, 2, 16, '#e0e8ea'); p(X, Y, 1, 16, '#6a7a80');
          if (!back) {
            // Bồn cầu
            p(X + 5, Y + 5, 8, 9, '#f6f9fa'); p(X + 6, Y + 7, 6, 5, '#b8d4e0'); p(X + 7, Y + 8, 4, 3, '#8ab4c8');
            p(X + 5, Y + 14, 8, 1, '#8d9a9e'); p(X + 13, Y + 3, 2, 4, '#fff'); p(X + 13, Y + 5, 2, 1, '#c8d0d4');
          } else {
            p(X + 4, Y, 10, 6, '#f6f9fa'); p(X + 8, Y + 1, 2, 1, '#9aa6ac'); p(X + 8, Y + 6, 2, 6, '#9aa6ac');
            p(X, Y + 13, 16, 3, '#5a6a70');
          }
        }
      } else if (ch === 'H') {
        if (at(x - 1, y) !== 'H' && at(x, y - 1) !== 'H') {
          // Giường bệnh 2x2: khung inox, nệm, gối, chăn xanh, cây truyền dịch
          p(X + 3, Y + 29, 28, 3, '#00000030');
          p(X + 2, Y + 1, 28, 29, '#8f9aa2'); p(X + 4, Y + 3, 24, 26, '#f7f9fb');
          p(X + 7, Y + 5, 18, 7, '#ffffff'); p(X + 7, Y + 11, 18, 1, '#c8d0d8');
          p(X + 4, Y + 14, 24, 15, '#6fb6c8'); p(X + 4, Y + 14, 24, 3, '#e8f4f6'); p(X + 4, Y + 22, 24, 1, '#5a9cae'); p(X + 15, Y + 17, 1, 12, '#5a9cae');
          p(X + 2, Y, 28, 2, '#c4ccd2'); p(X + 2, Y + 29, 28, 2, '#c4ccd2');
          p(X + 33, Y + 4, 1, 24, '#7a858c'); p(X + 31, Y + 4, 5, 1, '#7a858c'); p(X + 31, Y + 5, 4, 6, '#d8f0f8'); p(X + 32, Y + 8, 2, 2, '#e8a0a0'); p(X + 31, Y + 28, 5, 1, '#5e676c');
          // Rèm ngăn giữa các giường
          for (let k = 0; k < 4; k++) p(X + 40 + k * 3, Y, 3, 30, k % 2 ? '#9fd0bc' : '#bfe0d2');
          p(X + 40, Y, 12, 2, '#5a6a70');
        }
      } else if (ch === 'C') {
        p(X, Y, 16, 16, '#e8eef0'); p(X, Y, 16, 1, '#8f9aa2'); p(X + 15, Y, 1, 16, '#8f9aa2'); p(X, Y + 14, 16, 2, '#8f9aa2');
        p(X + 2, Y + 2, 12, 11, '#a8d0e0');
        p(X + 2, Y + 7, 12, 1, '#e8eef0');
        for (const [bx, by, col] of [[3, 3, '#a8603a'], [7, 4, '#3a8a5a'], [11, 3, '#c8d0d8'], [4, 9, '#e8e8e8'], [9, 8, '#c8282a'], [12, 9, '#3a5ac8']]) p(X + bx, Y + by, 2, by < 7 ? 7 - by : 13 - by, col);
        if (at(x - 1, y) === 'C' && at(x + 1, y) === 'C') { p(X + 5, Y + 4, 6, 6, '#fff'); p(X + 7, Y + 5, 2, 4, '#d0232c'); p(X + 6, Y + 6, 4, 2, '#d0232c'); }
      } else if (ch === 'Q') {
        p(X + 1, Y + 14, 14, 1, '#00000030'); p(X + 3, Y + 2, 10, 6, '#2f6ac8'); p(X + 3, Y + 2, 10, 1, '#6a9ae8'); p(X + 2, Y + 8, 12, 4, '#3a7ae0'); p(X + 3, Y + 12, 1, 3, '#5e676c'); p(X + 12, Y + 12, 1, 3, '#5e676c');
      } else if (ch === 'D') {
        p(X + 1, Y + 13, 14, 3, '#00000035');
        p(X, Y + 3, 16, 9, '#8a5f38'); p(X, Y + 3, 16, 1, '#a8784a'); p(X, Y + 11, 16, 2, '#5a3c22');
        p(X + 2, Y + 13, 1, 2, '#3a2616'); p(X + 13, Y + 13, 1, 2, '#3a2616');
        const r = rnd();
        if (r < .3) { p(X + 4, Y + 5, 5, 4, '#e8e0c8'); p(X + 5, Y + 6, 3, 1, '#999'); }
        else if (r < .5) p(X + 9, Y + 5, 3, 5, BOOKS[rnd() * 3 | 0]);
      } else if (ch === 'B') {
        p(X, Y, 16, 16, '#3e2414');
        for (let s = 0; s < 3; s++) {
          const sy = Y + 1 + s * 5;
          p(X + 1, sy, 14, 4, '#1e120a');
          for (let bx = X + 1; bx < X + 15;) {
            const w = Math.min(1 + (rnd() * 2 | 0), X + 15 - bx), h = 2 + (rnd() * 2 | 0);
            p(bx, sy + 4 - h, w, h, BOOKS[rnd() * BOOKS.length | 0]);
            bx += w;
          }
          p(X, sy + 4, 16, 1, '#5a3620');
        }
      } else if (ch === 'F') {
        p(X + 5, Y + 12, 6, 3, '#8a8a8a'); p(X + 7, Y - 12, 2, 25, '#c8c8c8'); p(X + 7, Y - 13, 2, 1, '#e8d070');
        p(X + 9, Y - 12, 9, 6, '#c8202a'); p(X + 12, Y - 10, 2, 2, '#f0d020');
      } else if (ch === 'P') {
        p(X + 4, Y + 13, 8, 2, '#00000040');
        p(X + 7, Y + 2, 2, 12, '#7a5a3a'); p(X + 7, Y + 5, 2, 1, '#5a4028'); p(X + 7, Y + 9, 2, 1, '#5a4028');
        p(X + 1, Y, 14, 2, '#2f6a2a'); p(X + 3, Y - 2, 10, 2, '#3a7a32'); p(X + 6, Y - 4, 4, 3, '#4a8a3a');
        p(X, Y + 2, 4, 2, '#2f6a2a'); p(X + 12, Y + 2, 4, 2, '#2f6a2a');
      } else if (ch === 'M') {
        const col = ['#a8282a', '#2a4a8a', '#1a1a1e', '#c8c8c8', '#3a6a3a'][rnd() * 5 | 0];
        p(X + 1, Y + 13, 14, 2, '#00000050');
        p(X + 1, Y + 9, 4, 4, '#141414'); p(X + 11, Y + 9, 4, 4, '#141414');
        p(X + 2, Y + 6, 12, 4, col); p(X + 5, Y + 4, 6, 2, '#1e1e1e'); p(X + 12, Y + 2, 2, 5, '#9a9a9a');
        p(X + 3, Y + 6, 3, 1, '#ffffff40');
      } else if (ch === 'L') {
        p(X, Y, 16, 16, '#4c5a66'); p(X + 1, Y + 1, 14, 14, '#5f6f7c'); p(X + 1, Y + 1, 14, 1, '#7a8a98');
        p(X + 15, Y, 1, 16, '#2c343c');
        for (const k of [3, 5, 7]) p(X + 4, Y + k, 8, 1, '#3c4650');
        p(X + 11, Y + 10, 2, 3, '#c8a24a');
      }
    }

    for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) floor(x, y);
    // Thảm trong phòng trọ, bảng đen trong lớp
    for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) if (at(x, y) === '#') wall(x, y);
    if (name === 'classroom') {
      p(6 * 16, 1, 8 * 16, 13, '#5a3c22'); p(6 * 16 + 2, 3, 8 * 16 - 4, 9, '#1f3a2c');
      p(6 * 16 + 10, 5, 22, 1, '#cfd8cf'); p(6 * 16 + 10, 8, 34, 1, '#cfd8cf'); p(10 * 16, 6, 16, 1, '#cfd8cf');
    }
    // Đồ đạc vẽ trước tán cây lớn
    for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) furniture(at(x, y), x, y);
    g.restore();

    // Lớp chi tiết HD 1:1 (48px/ô): tán cây pixel, vân gỗ/gạch, bóng đổ chân tường và cửa sổ
    if (name === 'yard' || name === 'garden') {
      for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) if (at(x, y) === 'G') hdTree(g, x * 48, y * 48, rnd);
    }
    const wallSide = new Set(['#', 'W', 'E', 'L', 'B', 'S']);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) {
      const X = x * 48, Y = y * 48, ch = at(x, y);
      if (ch === '.' || ch === 'D') {
        if (name === 'classroom') {
          g.fillStyle = 'rgba(20,12,6,.24)';
          for (let k = 12; k < 48; k += 12) g.fillRect(X, Y + k, 48, 1);
          if (rnd() < .25) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(X + (rnd() * 34 | 0), Y + (rnd() * 36 | 0) + 4, 5, 2); }
        } else if (name === 'hall' || name === 'wc' || name === 'room') {
          g.fillStyle = 'rgba(0,0,0,.13)';
          g.fillRect(X, Y + 23, 48, 1); g.fillRect(X + 23, Y, 1, 48);
          if (rnd() < .15) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(X + 4, Y + 4, 14, 1); }
        } else if (name === 'yard') {
          g.fillStyle = 'rgba(25,20,16,.28)';
          for (let k = 12; k < 48; k += 12) g.fillRect(X, Y + k - 1, 48, 1);
          if (rnd() < .14) { g.fillStyle = 'rgba(65,92,48,.35)'; g.fillRect(X + (rnd() * 36 | 0), Y + (rnd() * 36 | 0), 4, 2); }
        } else if (name === 'ham' || name === 'kho' || name === 'secret') {
          if (rnd() < .22) { g.fillStyle = 'rgba(10,12,18,.35)'; g.fillRect(X + (rnd() * 30 | 0), Y + (rnd() * 30 | 0), 9, 1); }
        }
        if (wallSide.has(at(x, y - 1))) {
          g.fillStyle = 'rgba(4,4,10,.26)'; g.fillRect(X, Y, 48, 6);
          g.fillStyle = 'rgba(4,4,10,.14)'; g.fillRect(X, Y + 6, 48, 4);
        }
        if (wallSide.has(at(x - 1, y))) { g.fillStyle = 'rgba(4,4,10,.18)'; g.fillRect(X, Y, 5, 48); }
      }
      if (ch === 'D') {
        g.fillStyle = 'rgba(255,220,170,.16)'; g.fillRect(X + 2, Y + 10, 44, 1);
        g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(X + 2, Y + 36, 44, 4);
      }
    }
    if (name === 'classroom') {
      g.fillStyle = 'rgba(255,228,180,.18)'; g.fillRect(6 * 48 + 3, 4, 8 * 48 - 6, 2);
      g.fillStyle = '#c8b89a'; g.fillRect(6 * 48 + 20, 39, 16, 4);
      g.fillStyle = '#f2f4ec'; g.fillRect(6 * 48 + 44, 40, 10, 3);
      g.fillStyle = '#e06060'; g.fillRect(6 * 48 + 60, 40, 8, 3);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(6 * 48, 42, 8 * 48, 5);
    }
    cache.set(key, c);
    return c;
  }

  // Ghép nền các khu thành bản đồ trường lớn (1:1 ở 48px/ô); nightOf(zone) cho biết khu nào đang tối
  function campus(maps, nightOf) {
    const names = Object.keys(Campus.ZONES);
    const key = 'campus|' + names.map(n => (nightOf(n) ? 1 : 0)).join('');
    if (cache.has(key)) return cache.get(key);
    const c = canvas(Campus.W * 48, Campus.H * 48), g = c.getContext('2d'), p = pen(g);
    const lane = new Set();
    for (const [x1, y1, x2, y2] of Campus.PATHS) for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) lane.add(x + ',' + y);
    const ground = {};
    for (const n of names) {
      const z = Campus.ZONES[n];
      const src = z.map === 'garden' ? Campus.GARDEN : maps[z.map];
      ground[n] = src.map((row, y) => [...row].map((c, x) =>
        (c === 'G' && x > 0 && x < 19 && y > 0 && y < 12 && lane.has((z.ox + x) + ',' + (z.oy + y)) ? '.' : c)).join(''));
      const changed = ground[n].some((row, y) => row !== src[y]);
      g.drawImage(map(z.map, ground[n], nightOf(n), changed ? 'campus' : ''), z.ox * 48, z.oy * 48);
    }
    const G = Campus.grid(maps);
    let seed = 99;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const wallAt = (x, y) => !G[y] || G[y][x] === undefined || G[y][x] === '#';
    const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const deepTrees = [];

    g.save();
    g.scale(3, 3);
    // Ô tường nằm sâu (xung quanh toàn tường) vẽ thành vườn cỏ, bụi cây, vũng nước
    for (let y = 0; y < Campus.H; y++) for (let x = 0; x < Campus.W; x++) {
      let deep = true;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!wallAt(x + dx, y + dy)) deep = false;
      if (!deep) continue;
      const X = x * 16, Y = y * 16;
      p(X, Y, 16, 16, '#1c2a1e');
      for (let i = 0; i < 7; i++) p(X + (rnd() * 15 | 0), Y + (rnd() * 14 | 0), 1, 2, rnd() < .5 ? '#25382a' : '#152018');
      const r = rnd();
      if (r < .13) deepTrees.push([x * 48, y * 48]);
      else if (r < .17) { dot(X + 5, Y + 8, 2, '#55584e'); dot(X + 10, Y + 10, 3, '#43463e'); dot(X + 9, Y + 9, 1, '#6a6e62'); }
      else if (r < .21) { p(X + 3, Y + 7, 9, 4, '#223040'); p(X + 5, Y + 6, 5, 6, '#223040'); p(X + 5, Y + 8, 3, 1, '#4a6078'); }
      else if (r < .23) { p(X + 4, Y + 5, 2, 2, '#8a8aa8'); p(X + 10, Y + 9, 2, 2, '#a89a60'); }
    }
    // Lối nối các khu. Chỉ lát ở chỗ vốn là tường hay đồ đạc: nền sẵn có của phòng thì giữ nguyên.
    const outdoor = new Set(), indoor = new Set();
    Campus.PATHS.forEach(([x1, y1, x2, y2], i) => {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) (Campus.OUTDOOR.includes(i) ? outdoor : indoor).add(x + ',' + y);
    });
    const carved = (x, y) => {
      const n = Campus.zoneAt(x, y);
      if (!n) return true;
      const z = Campus.ZONES[n];
      return ground[n][y - z.oy][x - z.ox] !== '.';
    };
    // Hành lang trong nhà được tường bao quanh, không để trống ra vườn
    for (const k of indoor) {
      const [x, y] = k.split(',').map(Number);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!wallAt(x + dx, y + dy)) continue;
        const X = (x + dx) * 16, Y = (y + dy) * 16;
        p(X, Y, 16, 16, '#4a4456'); p(X, Y, 16, 2, '#6a6479'); p(X, Y + 7, 16, 1, '#3a3446'); p(X, Y + 14, 16, 2, '#2a2430');
      }
    }
    for (const k of [...outdoor, ...indoor]) {
      const [x, y] = k.split(',').map(Number), X = x * 16, Y = y * 16, out = outdoor.has(k);
      if (!carved(x, y)) continue;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        if (out) {   // đá lát ngoài trời
          p(X + i * 8, Y + j * 8, 8, 8, (i + j) % 2 ? '#8c877c' : '#a09a8d');
          p(X + i * 8, Y + j * 8 + 7, 8, 1, '#6a655b'); p(X + i * 8 + 7, Y + j * 8, 1, 8, '#6a655b');
        } else {     // gạch hành lang trong nhà
          p(X + i * 8, Y + j * 8, 8, 8, (i + j) % 2 ? '#8e9284' : '#a3a596');
          p(X + i * 8, Y + j * 8, 8, 1, '#00000022'); p(X + i * 8, Y + j * 8, 1, 8, '#00000022');
        }
      }
      if (out && rnd() < .3) p(X + (rnd() * 12 | 0), Y + (rnd() * 12 | 0), 3, 1, '#5f6a50');
      const edge = out ? '#4f5a44' : '#2a2430';
      if (wallAt(x - 1, y)) p(X, Y, 2, 16, edge);
      if (wallAt(x + 1, y)) p(X + 14, Y, 2, 16, edge);
      if (wallAt(x, y - 1)) p(X, Y, 16, 2, edge);
      if (wallAt(x, y + 1)) p(X, Y + 14, 16, 2, edge);
    }
    // Đèn và chậu cây đặt cạnh lối ngoài trời (đặt trên ô tường nên không chặn đường)
    let n2 = 0;
    for (const key2 of outdoor) {
      const [x, y] = key2.split(',').map(Number);
      for (const dx of [-1, 1]) {
        if (!wallAt(x + dx, y) || ++n2 % 2) continue;
        const X = (x + dx) * 16, Y = y * 16;
        if (n2 % 4) {
          dot(X + 8, Y + 4, 8, '#ffdc8028'); p(X + 7, Y + 4, 2, 11, '#3a3a40'); p(X + 5, Y + 1, 6, 4, '#2a2a30'); p(X + 6, Y + 2, 4, 3, '#ffe9a0');
        } else {
          p(X + 5, Y + 10, 6, 5, '#a8603a'); dot(X + 8, Y + 8, 4, '#2f6a2a'); dot(X + 7, Y + 6, 2, '#4a8a3a');
        }
      }
    }
    // Khung cửa: gỗ (trong nhà), xanh trắng của tòa nhà (ra vào), cổng sắt (ngoài trời)
    const FRAME = { indoor: ['#5a3a22', '#8a5f38', '#8a5f38'], entry: ['#d6dbe2', '#2f5ea8', '#7fa6c8'], gate: ['#2a2e34', '#5a626c', '#9aa0a8'] };
    for (const [axis, x, y, len, style] of Campus.DOORWAYS) {
      const [post, top, leaf] = FRAME[style], X = x * 16, Y = y * 16, L = len * 16;
      if (axis === 'h') {
        p(X - 3, Y - 4, 4, 20, post); p(X + L - 1, Y - 4, 4, 20, post); p(X - 3, Y - 4, L + 6, 4, top);
        if (style === 'gate') for (const bx of [X + 2, X + 5, X + L - 6, X + L - 3]) p(bx, Y, 1, 14, leaf);
        else { p(X + 1, Y, 3, 14, leaf); p(X + L - 4, Y, 3, 14, leaf); }
        p(X + 1, Y + 14, L - 2, 2, '#00000050');
      } else {
        p(X - 4, Y - 3, 8, 5, post); p(X - 4, Y + L - 2, 8, 5, post); p(X - 4, Y - 4, 8, 2, top);
        p(X - 1, Y + 2, 2, L - 4, '#00000050');
        p(X + 3, Y + 1, 9, 2, leaf); p(X + 3, Y + L - 3, 9, 2, leaf);
      }
    }
    g.restore();

    for (const [tx, ty] of deepTrees) hdTree(g, tx, ty, rnd, true);
    cache.set(key, c);
    return c;
  }

  // Cổng trường: hai trụ gạch có đèn, cánh sắt rộng 2 ô, biển tên.
  const GATE = { x: 7 * 16 - 24, y: 0, lamps: [[19, 8], [61, 8]], guide: [4, 6, 8, 10].map(row => [8 * 16, row * 16]) };
  function gate(open) {
    const key = 'gate|' + !!open;
    if (cache.has(key)) return cache.get(key);
    const c = canvas(240, 114), g = c.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * 3, y * 3, w * 3, h * 3); };
    const pillar = (x, y) => {
      r(x - 1, y + 24, 12, 3, '#00000060'); r(x, y, 10, 26, '#8a4a34');
      g.fillStyle = 'rgba(255,215,180,.14)'; g.fillRect(x * 3, y * 3, 2, 26 * 3);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect((x + 9) * 3, y * 3, 3, 26 * 3);
      for (let k = 4; k < 26; k += 5) r(x, y + k, 10, 1, '#5a2e20');
      r(x - 1, y - 3, 12, 4, '#c8c0b0'); r(x + 3, y - 6, 4, 3, '#e3ac4b');
    };
    const bars = (x, y, w, h) => {
      for (let k = 0; k < w; k += 4) {
        r(x + k, y, 1, h, '#c2c8d0');
        g.fillStyle = '#ffe288'; g.fillRect((x + k) * 3 + 1, (y - 1) * 3, 1, 3);
      }
      r(x, y + 3, w, 1, '#5a626c'); r(x, y + h - 3, w, 1, '#5a626c');
    };
    pillar(14, 10); pillar(56, 10);
    if (open) { bars(24, 16, 6, 18); bars(50, 16, 6, 18); } else bars(25, 16, 31, 18);
    // Biển bắc ngang hai trụ, viền mảnh vàng đồng
    r(4, 13, 72, 11, '#22150e'); r(5, 14, 70, 9, '#8a1c20');
    g.strokeStyle = 'rgba(227,172,75,.55)'; g.lineWidth = 1; g.strokeRect(15.5, 42.5, 209, 26);
    g.fillStyle = '#ffe9b0'; g.font = 'bold 20px "Times New Roman", serif'; g.textAlign = 'center';
    g.fillText('CỔNG TRƯỜNG', 120, 62);
    cache.set(key, c);
    return c;
  }

  return { person, actor, monster, object, map, campus, gate, GATE, has: look => !!CAST[look] };
})();
