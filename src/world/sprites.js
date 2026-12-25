// Hình pixel: nhân vật, đồ vật và nền bản đồ.
// Mỗi ô rộng 16 x 16 điểm, khi vẽ ra màn hình được phóng to 3 lần.
import { Campus } from './campus.js';
import { applyDetail } from './detail.js';
import { foliage } from './foliage.js';
import { paintFurniture, paintNook, PAINTED } from './furniture.js';
import { paintFixture, paintWall, paintBlackboard, paintPlanks } from './rooms.js';
import { paintMonster } from './monsters.js';
import { paintPerson } from './people.js';

export const Sprites = (() => {
    const NAVY = '#1f2d5a', RED = '#b8262c', DARK = '#202530';

  // Ngoại hình lấy theo ảnh trong file dàn nhân vật: kiểu tóc, kính, mũ, màu áo.
  // style: short (ngắn), messy (rối), bowl (tóc nấm), swept (mái lệch), long (dài), receding (hói)
  const CAST = {
    nhien:  { wear: 'shirt', style: 'short', hat: 'bucket', hatColor: '#ececf0', shirt: '#f0f0f0', pants: '#2d3a55' },
    phu:    { wear: 'tee', item: 'gold', style: 'short', shirt: '#d9d6a6', pants: '#3b3b46' },
    phat:   { wear: 'tee', item: 'cash', style: 'messy', glasses: '#1a1a1a', chubby: true, shirt: '#e2e2e2', pants: '#26262c' },
    dung:   { wear: 'tee', item: 'band', style: 'bowl', shirt: '#2c2f3a', pants: '#1f2a3a' },
    loc:    { wear: 'tee', item: 'stones', style: 'short', glasses: '#3a2a2a', chubby: true, shirt: RED, pants: '#26262c' },
    sy:     { wear: 'tee', item: 'keyring', print: '#f0e0c8', style: 'swept', shirt: '#c43a3a', pants: '#2b2b33' },
    huy:    { wear: 'uniform', pack: '#8a2228', style: 'messy', shirt: NAVY, collar: RED, pants: DARK },
    nguyen: { wear: 'tee', badge: '#b8262c', style: 'short', hat: 'cap', hatColor: '#e6e0cf', shirt: RED, pants: DARK },
    duyanh: { wear: 'tee', item: 'broom', print: '#e8d8c0', style: 'bowl', glasses: '#2a2a2a', shirt: '#a8242a', pants: DARK },
    thay:   { wear: 'shirt', item: 'tie', style: 'short', shirt: '#6a8a7a', pants: '#2f3a44', skin: '#e2b28c', hair: '#1f1a18' },
    triet:  { wear: 'hoodie', item: 'earphone', style: 'messy', hair: '#4a3020', shirt: '#2a3a6a', pants: DARK },
    long:   { wear: 'hoodie', item: 'keytag', style: 'messy', glasses: '#1a1a1a', shirt: '#3a2a3a', pants: DARK },
    an:     { wear: 'shirt', item: 'notebook', style: 'swept', hair: '#8a5a32', shirt: '#dfe6f0', pants: '#3a4a6a' },
    pho:    { wear: 'shirt', old: true, style: 'short', glasses: '#5a3a2a', shirt: '#7a6a8a', pants: '#2f2f38', skin: '#e2b28c', hair: '#8a8480' },
    nam:    { wear: 'tee', style: 'messy', glasses: '#c8c8c8', shirt: '#9e2a30', pants: DARK },
    phuc:   { wear: 'hoodie', style: 'swept', shirt: '#5a5e66', pants: DARK, skin: '#d6a47e' },
    vy:     { wear: 'hoodie', item: 'flower', style: 'long', hat: 'hood', hatColor: '#c8262a', shirt: '#c8262a', pants: '#2a2a33' },
    tdung:  { wear: 'uniform', item: 'card', style: 'short', shirt: NAVY, collar: RED, pants: DARK },
    hung:   { wear: 'uniform', item: 'phone', style: 'swept', hair: '#3a2a20', shirt: NAVY, collar: RED, pants: DARK },
    thaylong: { wear: 'shirt', style: 'short', shirt: '#c8b48a', pants: '#44443c', skin: '#e2b28c', hair: '#241c18' },
    thinh:  { wear: 'shirt', old: true, beard: true, style: 'short', hair: '#8a8480', shirt: '#4e5a44', pants: '#33352c', skin: '#d6a47e', keys: true },
    laocong: { wear: 'shirt', style: 'short', hat: 'cone', shirt: '#5a7aa8', pants: '#33384a', skin: '#d9a882' },
    baove:  { wear: 'guard', item: 'torch', style: 'short', hat: 'cap', hatColor: '#2a3a2a', shirt: '#4a5a8a', collar: '#e8e8e8', pants: '#1f2430', skin: '#d6a47e' },
    sv1:    { wear: 'tee', item: 'headphones', style: 'bowl', shirt: '#4a8a6a', pants: '#2a2a33' },
    thuthu: { wear: 'shirt', item: 'book', style: 'long', glasses: '#5a3a2a', shirt: '#8a5a7a', pants: '#33303a' },
    yta:    { wear: 'nurse', style: 'bowl', hat: 'nurse', hatColor: '#f4f4f4', shirt: '#f0f4f8', pants: '#c8d0da' },
    ke:     { shadow: true },
    blind:  { shadow: 'blind' },   // Tiếng gõ: không có mắt
    mirror: { shadow: 'mirror' },  // Bóng trong gương                                                   // Kẻ Điểm Danh
    kehuy:  { wear: 'uniform', style: 'messy', shirt: NAVY, collar: RED, pants: DARK, dark: true },  // Kẻ Điểm Danh mang mặt Huy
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

  const cache = new Map();
  // Nhân vật trên bản đồ, 60 x 60 điểm (người vẽ ở people.js). Kẻ mang mặt Huy: phủ đen, chỉ còn mắt đỏ.
  function actor(look, dir, pose) {
    const key = `a|${look}|${dir}|${pose.step}|${+!!pose.run}|${+!!pose.tired}|${+!!pose.breath}|${+!!pose.blink}`;
    if (cache.has(key)) return cache.get(key);
    const L = CAST[look] || CAST.huy;
    let out;
    if (L.shadow) {   // quái đứng trong cảnh cắt: thu nhỏ hình quái
      const m = monster(L.shadow === true ? 'ke' : L.shadow, 'normal', pose.step % 4);
      out = canvas(60, 60);
      out.getContext('2d').drawImage(m.c, 30 - 17, 0, 34, 57);
    } else {
      out = paintPerson(L, dir, pose).canvas();
      if (L.dark) {
        const g = out.getContext('2d');
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = '#05030ad8'; g.fillRect(0, 0, 60, 60);
        g.globalCompositeOperation = 'source-over';
        if (dir === 'down') { g.fillStyle = '#ff2a2a'; g.fillRect(24, 14, 3, 2); g.fillRect(33, 14, 3, 2); }
      }
    }
    cache.set(key, out);
    return out;
  }
  // Vẽ trước các khung đi, chạy của những người sắp xuất hiện, mỗi lượt rảnh vài khung, để lúc chơi không khựng
  let queue = [];
  function warm(looks) {
    const fresh = queue.length === 0;
    for (const look of looks) for (const dir of ['down', 'up', 'left', 'right']) for (const run of look === 'huy' ? [false, true] : [false]) for (let step = run ? 1 : 0; step < 9; step++) queue.push([look, dir, { step, run }]);
    const idle = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 4 }), 40));
    const work = t => { do { const job = queue.shift(); if (job && CAST[job[0]] && !CAST[job[0]].shadow) actor(...job); } while (queue.length && t.timeRemaining() > 3); if (queue.length) idle(work); };
    if (fresh && queue.length) idle(work);
  }
  // Nửa người trên trong khung 48 x 48, cho hộp thoại, phòng ảnh và người thò đầu khỏi chỗ nấp
  function person(look, dir) {
    const key = `${look}|${dir}`;
    if (cache.has(key)) return cache.get(key);
    const c = canvas(48, 48), g = c.getContext('2d'), L = CAST[look] || CAST.huy;
    if (L.shadow) {
      const m = monster(L.shadow === true ? 'ke' : L.shadow, 'normal', 0), [hx, hy, hw] = m.head;
      g.drawImage(m.c, (hx + hw / 2) * 3 - 24, Math.max(0, hy * 3 - 6), 48, 48, 0, 0, 48, 48);
    } else g.drawImage(actor(look, dir, { step: 0 }), -6, -1);
    cache.set(key, c);
    return c;
  }

  // ---------- Phản diện, ba dạng theo độ khó (vẽ ở monsters.js) ----------
  // type: 'ke' (Kẻ Điểm Danh), 'blind' (Tiếng gõ, không mắt), 'mirror' (Bóng trong gương). frame 0-3.
  // Trả về { c: hình, w, h, eyes: [[x, y, rộng]], eyeColor, head: [x, y, rộng, cao] }, đơn vị là 3 điểm.
  const EYES = { ke: '#ff3a3a', blind: null, mirror: '#9ae8ff' };
  function monster(type, tier, frame = 0) {
    const key = `m|${type}|${tier}|${frame}`;
    if (cache.has(key)) return cache.get(key);
    const { b, w, h, eyes, head } = paintMonster(type, tier, frame);
    const out = { c: b.canvas(), w, h, eyes, eyeColor: EYES[type], head };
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
    shard: p => { for (const [x, y, w, h] of [[2, 10, 4, 2], [3, 9, 2, 1], [8, 5, 2, 3], [9, 4, 1, 1], [11, 11, 3, 2], [6, 12, 2, 1], [12, 6, 2, 2]]) p(x, y, w, h, '#b8d8e8'); for (const [x, y] of [[3, 10], [8, 5], [12, 11], [12, 6]]) p(x, y, 1, 1, '#ffffff'); },
    nook: p => { p(2, 12, 12, 3, '#00000060'); p(3, 6, 6, 8, '#6a5a40'); p(4, 5, 4, 2, '#8a7a58'); p(9, 8, 5, 6, '#57492f'); p(10, 7, 3, 2, '#77683f'); p(5, 9, 2, 1, '#3a3020'); },
    wall: p => { p(2, 3, 12, 10, '#5a5660'); p(4, 5, 1, 5, '#d8d4cc'); p(6, 5, 1, 5, '#d8d4cc'); p(5, 7, 1, 1, '#d8d4cc'); p(9, 6, 1, 4, '#d8d4cc'); p(11, 6, 1, 4, '#d8d4cc'); },
    vent: p => { p(2, 3, 12, 10, '#8a8f99'); p(3, 4, 10, 8, '#15151a'); for (let i = 0; i < 4; i++) p(3, 5 + i * 2, 10, 1, '#6a707a'); },
    // Cửa nhìn nghiêng (nằm trên tường dọc), cổng sắt nghiêng và cổng sắt nhìn thẳng
    door_side: p => { p(5, 0, 6, 16, '#3a2414'); p(6, 0, 4, 16, '#6a4428'); p(7, 0, 1, 16, '#8a5f38'); p(4, 0, 8, 2, '#2a180c'); p(4, 14, 8, 2, '#2a180c'); p(5, 8, 1, 2, '#d8b25a'); },
    gate_side: p => { p(6, 0, 1, 16, '#c0c6ce'); p(9, 0, 1, 16, '#7a828c'); for (const y of [1, 7, 13]) p(5, y, 6, 2, '#3a4048'); p(10, 6, 2, 4, '#d8b25a'); },
    door_gate: p => { p(0, 1, 2, 15, '#2a2e34'); p(14, 1, 2, 15, '#2a2e34'); for (let x = 3; x < 13; x += 3) { p(x, 3, 1, 13, '#9aa0a8'); p(x, 2, 1, 1, '#d8b25a'); } p(2, 5, 12, 1, '#5a626c'); p(2, 12, 12, 1, '#5a626c'); p(7, 8, 2, 2, '#d8b25a'); },
    bike: p => { p(1, 14, 14, 1, '#00000050'); p(1, 9, 5, 5, '#1a1a1a'); p(2, 10, 3, 3, '#6a6a6a'); p(10, 9, 5, 5, '#1a1a1a'); p(11, 10, 3, 3, '#6a6a6a'); p(4, 8, 8, 1, '#2a5a8a'); p(6, 5, 1, 5, '#2a5a8a'); p(5, 4, 3, 1, '#222'); p(11, 4, 1, 7, '#2a5a8a'); p(10, 4, 3, 1, '#222'); },
    // Tủ gỗ thường, hai cánh đang mở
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
    plate: p => { p(1, 1, 14, 14, '#2a2a2e'); p(2, 2, 12, 12, '#c8a030'); p(3, 3, 10, 10, '#3a3a40'); p(5, 5, 6, 6, '#4a4a52'); p(7, 7, 2, 2, '#ff6a3a'); },
    lever: p => { p(4, 14, 8, 1, '#00000050'); p(4, 8, 8, 6, '#4a4a52'); p(5, 9, 6, 2, '#6a6a74'); p(7, 2, 2, 8, '#c8c8c8'); p(5, 1, 6, 3, '#e8a030'); },
    sw_r: p => breaker(p, '#d0282c', false), sw_g: p => breaker(p, '#2aa84a', false), sw_y: p => breaker(p, '#e8c020', false),
    sw_r_on: p => breaker(p, '#d0282c', true), sw_g_on: p => breaker(p, '#2aa84a', true), sw_y_on: p => breaker(p, '#e8c020', true),
    water: p => { p(2, 4, 12, 8, '#d8dde2'); p(3, 5, 10, 6, '#9aa8b4'); p(4, 6, 8, 4, '#6a8aa8'); p(7, 2, 2, 3, '#b0b8c0'); p(5, 8, 2, 1, '#cfe6ff'); },
  };
  const FLAT_OBJ = new Set([
    'desk_plain', 'desk_scratch', 'desk_wet', 'desk_chalk', 'puddle', 'plate', 'wall', 'vent',
    'hide_underbed', 'hide_underseat', 'hide_underdesk', 'hide_stall', 'hide_bookshelf',
    'lp_locker_open', 'lp_locker_gone', 'lp_locker_extra', 'lp_drip', 'lp_prints',
  ]);
  function nook(kind) {
    const key = 'nook|' + kind;
    if (!cache.has(key)) cache.set(key, paintNook(kind));
    return cache.get(key);
  }
  function object(kind) {
    const key = 'obj|' + kind;
    if (cache.has(key)) return cache.get(key);
    if (kind === 'plant' || kind === 'hide_bush' || PAINTED.has(kind)) { cache.set(key, PAINTED.has(kind) ? paintFurniture(kind) : foliage(kind)); return cache.get(key); }
    const c = canvas(16, 16), draw = pen(c.getContext('2d'));
    let floor = 0;   // vạch bóng dưới chân: vẽ lại thành bóng tròn mờ, không để viền thành cái bệ
    OBJ[kind]((x, y, w, h, color) => { if (/^#000000[4-7]0$/.test(color) && y > 11) floor = Math.max(floor, w); else draw(x, y, w, h, color); });
    const hd = hdPixel(c, 3, FLAT_OBJ.has(kind) ? null : '#0e0a12');
    let out = hd;
    if (floor) {
      out = canvas(48, 48);
      const g = out.getContext('2d');
      g.fillStyle = 'rgba(3,4,12,.42)'; g.beginPath(); g.ellipse(25, 43, floor * 1.6, 4, 0, 0, 7); g.fill();
      g.drawImage(hd, 0, 0);
    }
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
  // tag: phân biệt bản đã sửa lưới (trên bản đồ trường) với bản vẽ riêng của phòng đó
  function map(name, grid, night, tag = '') {
    if (name !== 'yard') night = true;   // chỉ mặt tiền ngoài sân đổi theo sáng tối; phòng khác dùng chung một nền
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
          p(X + i * 8, Y + j * 8 + 7, 8, 1, '#93abad'); p(X + i * 8 + 7, Y + j * 8, 1, 8, '#93abad');
        }
        if (x % 6 === 3 && y === 5) { p(X + 4, Y + 4, 8, 8, '#6a7478'); for (const k of [6, 8, 10]) p(X + 5, Y + k, 6, 1, '#2e3438'); }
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
          p(X, Y + k * 4 + 3, 16, 1, rgb(base, .8));
          if (rnd() < .3) p(X + (rnd() * 14 | 0), Y + k * 4, 1, 3, rgb(base, .76));
          if (rnd() < .25) p(X + (rnd() * 12 | 0), Y + k * 4 + 1, 3, 1, rgb(base, 1.12));
        }
      }
    }

    for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) floor(x, y);
    g.restore();
    if (name === 'classroom' || name === 'kho' || name === 'secret') paintPlanks(g, 960, 624);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) if (at(x, y) === '#') paintWall(g, x, y, at, name);
    if (name === 'classroom') paintBlackboard(g, 6 * 48, 1);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) if (!'#.RWEGPMF'.includes(at(x, y))) paintFixture(g, at(x, y), x, y, at, name);
    applyDetail(g, name, at, rnd);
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
        p(X, Y, 16, 16, '#2b2637'); p(X, Y, 16, 1, '#48425c'); p(X, Y + 5, 16, 1, '#211d2b'); p(X, Y + 10, 16, 1, '#211d2b'); p(X + ((x + dx) % 2 ? 5 : 11), Y + 1, 1, 4, '#211d2b'); p(X + ((x + dx) % 2 ? 11 : 4), Y + 6, 1, 4, '#211d2b'); p(X, Y + 15, 16, 1, '#17141f');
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

  return { person, actor, warm, monster, object, nook, map, campus, gate, GATE, has: look => !!CAST[look] };
})();
