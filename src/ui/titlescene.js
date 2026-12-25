// Cảnh động ở trang chủ, vẽ 480 x 312 điểm rồi phóng gấp đôi: sông Hàn và cầu Rồng ở xa, dãy nhà trường,
// Huy đứng giữa sân soi đèn vào Kẻ Điểm Danh. Bảy ô cửa tầng trên là bảy đêm: đêm nào qua rồi thì sáng đèn.
import { Sprites } from '../world/sprites.js';
import { hash } from '../world/brush.js';

const H = 312, GROUND = 232, TAU = Math.PI * 2;
const smooth = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = t => t * t * (3 - 2 * t), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v); };
const fbm = (x, y) => smooth(x, y) * .5 + smooth(x * 2.1 + 7, y * 2.1) * .28 + smooth(x * 4.3, y * 4.3 + 3) * .15 + smooth(x * 9, y * 9) * .07;
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); return [c, g, (x, y, bw, bh, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); }]; };

export function createTitleScene() {
  let W = 0, layers = null, art = null, ag = null, flashes = [], next = 0, mouse = 0, pan = 0;
  addEventListener('pointermove', e => { mouse = e.clientX / innerWidth - .5; }, { passive: true });

  // Trời mây: nhiễu nhiều tầng, chia nấc màu và chấm xen kẽ
  function paintSky() {
    const [c, g] = sheet(W + 24, 214), img = g.createImageData(W + 24, 214);
    const tones = [[6, 8, 20], [10, 13, 30], [16, 20, 42], [24, 29, 56], [36, 41, 74], [54, 58, 96]];
    const mx = (W + 24) * .47, my = 40;   // trăng khuất sau mây
    for (let y = 0; y < 214; y++) for (let x = 0; x < W + 24; x++) {
      const n = fbm(x / 74 + y / 130, y / 24), glow = Math.max(0, 1 - Math.hypot((x - mx) / 150, (y - my) / 66)), low = Math.max(0, (y - 120) / 94);
      const k = (n - .27) * 4.2 + glow * 2.7 * (.5 + n * .6) + low * 1.5 + ((x + y) & 1 ? .22 : -.22), t = tones[Math.max(0, Math.min(5, Math.floor(k + .7)))], o = (y * (W + 24) + x) * 4;
      img.data[o] = t[0] + low * 34; img.data[o + 1] = t[1] + low * 12; img.data[o + 2] = t[2] + low * 6; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  // Bờ bên kia: nhà cao tầng, cầu Rồng thắp đèn, mặt sông loang ánh vàng
  function paintFar() {
    const [c, g, p] = sheet(W + 24, 240), base = 196;
    for (let x = -4, i = 0; x < W + 24; i++) {
      const w = 9 + hash(i, 1) * 17, h = 12 + hash(i, 2) ** 2 * 62, near = hash(i, 3) > .5;
      p(x, base - h, w, h, near ? '#12142a' : '#1a1c36'); p(x, base - h, w, 1, '#2a2d50');
      for (let yy = base - h + 3; yy < base - 3; yy += 4) for (let xx = x + 2; xx < x + w - 2; xx += 3) if (hash(xx, yy) > .74) p(xx, yy, 1, 2, hash(xx, yy + 1) > .8 ? '#8fb8d8' : hash(xx, yy) > .9 ? '#ffd68a' : '#8a6a44');
      if (hash(i, 5) > .8) p(x + w / 2, base - h - 7, 1, 7, '#22243e');
      x += w - 1;
    }
    p(0, base, W + 24, 44, '#0c1122');
    // Thân rồng: ba nhịp uốn, vảy sáng, đầu ngẩng ở đầu cầu
    const from = 40, to = 246, body = x => base - 6 - Math.max(0, Math.sin((x - from) / (to - from) * Math.PI * 3)) * 24 * (.7 + .3 * Math.sin((x - from) / (to - from) * Math.PI));
    for (const x of [74, 143, 212]) { p(x - 3, base - 4, 7, 14, '#191b30'); p(x - 5, base + 8, 11, 3, '#141628'); }
    for (let x = from; x < to; x++) {
      const y = body(x), k = .5 + .5 * Math.sin(x * .9);
      if (x % 5 === 0) for (let yy = y + 3; yy < base - 2; yy += 2) p(x, yy, 1, 1, '#6a4a28');
      p(x, y - 1, 1, 5, '#b8761e'); p(x, y, 1, 3, k > .5 ? '#ffd070' : '#f0a63a'); if (x % 4 === 0) { p(x, y - 3, 1, 2, '#ffdf98'); p(x, y + 4, 1, 1, '#7a4a16'); }
    }
    p(from - 26, base - 3, to - from + 60, 3, '#23243e'); p(from - 26, base - 3, to - from + 60, 1, '#4a4668');
    for (let x = from - 24; x < to + 34; x += 9) p(x, base - 5, 1, 1, '#ffe0a0');
    const hx = to + 2, hy = body(to) - 5;   // đầu rồng
    g.fillStyle = '#f0a63a'; g.beginPath(); g.moveTo(hx - 5, hy + 8); g.lineTo(hx - 2, hy - 4); g.lineTo(hx + 7, hy - 6); g.lineTo(hx + 15, hy - 1); g.lineTo(hx + 7, hy + 1); g.lineTo(hx + 13, hy + 5); g.lineTo(hx + 3, hy + 6); g.fill();
    p(hx - 3, hy - 9, 2, 6, '#ffdf98'); p(hx - 6, hy - 6, 2, 5, '#ffdf98'); p(hx + 5, hy - 4, 2, 1, '#fff6d8'); g.fillStyle = 'rgba(255,150,40,.16)'; g.beginPath(); g.ellipse((from + to) / 2, base - 8, 120, 26, 0, 0, TAU); g.fill();
    for (let i = 0; i < 260; i++) { const x = from - 20 + hash(i, 8) * (to - from + 50), y = base + 2 + hash(i, 9) * 38; p(x, y, 2 + hash(i, 10) * 8, 1, `rgba(${hash(i, 11) > .3 ? '240,166,58' : '120,160,210'},${(.5 * (1 - (y - base) / 44)).toFixed(2)})`); }
    return c;
  }
  // Dãy nhà ba tầng tường vôi vàng, cửa lá sách xanh, đồng hồ chết ở 23:17
  const bays = [], at = {};
  function paintSchool() {
    const [c, g, p] = sheet(W + 24, H), bx = W - 238, bw = 300, top = 66;
    // Tường rào song sắt trước bờ sông
    for (let x = 0; x < bx; x += 5) { p(x, GROUND - 25, 1, 25, '#0b0d18'); p(x - 1, GROUND - 27, 3, 2, '#141728'); }
    p(0, GROUND - 22, bx, 1, '#141728'); p(0, GROUND - 8, bx, 8, '#1c1b26'); p(0, GROUND - 8, bx, 1, '#343247');
    for (let x = 26; x < bx; x += 62) { p(x, GROUND - 34, 9, 34, '#262330'); p(x, GROUND - 34, 2, 34, '#3c384a'); p(x - 1, GROUND - 37, 11, 3, '#322e3e'); p(x - 1, GROUND - 37, 11, 1, '#4c475c'); }
    // Tường: vôi vàng ngả xám, loang nước, bong vữa lộ gạch
    const img = g.createImageData(bw, GROUND - top);
    for (let y = 0; y < GROUND - top; y++) for (let x = 0; x < bw; x++) {
      const streak = Math.max(0, fbm(x / 5, y / 90 + 9) - .5) * 1.7, damp = Math.max(0, (y - 120) / 50) * fbm(x / 26, 3), n = fbm(x / 34, y / 30 + 20), k = Math.floor((.98 - streak - damp * .9 - (.5 - n) * .7 - x / bw * .16 + ((x + y) & 1 ? .03 : -.03)) * 7) / 7;
      const brick = n > .67 && fbm(x / 9, y / 9) > .5, o = (y * bw + x) * 4, mortar = y % 4 === 0 || (x + (y >> 2) % 2 * 4) % 8 === 0;
      const rgb = brick ? (mortar ? [52, 44, 50] : [92, 52, 46]) : [98 * k + 10, 80 * k + 9, 58 * k + 18];
      img.data.set([...rgb, 255], o);
    }
    g.putImageData(img, bx, top);
    // Mái ngói và diềm
    for (let y = 0; y < 17; y++) { const inset = Math.max(0, 14 - y); p(bx - 7 + inset, top - 17 + y, bw + 20, 1, y % 4 === 3 ? '#1e1018' : '#4a2228'); if (y % 4 !== 3) for (let x = bx - 7 + inset; x < bx + bw; x += 4) p(x + (y >> 2) % 2 * 2, top - 17 + y, 1, 1, '#6a3436'); }
    p(bx - 8, top, bw + 20, 4, '#59503f'); p(bx - 8, top, bw + 20, 1, '#8c7e62'); p(bx - 8, top + 4, bw + 20, 3, 'rgba(6,5,16,.6)');
    for (const y of [top + 50, top + 104]) { p(bx - 3, y, bw, 4, '#5f5543'); p(bx - 3, y, bw, 1, '#988a6a'); p(bx - 3, y + 4, bw, 3, 'rgba(6,5,16,.5)'); }
    // Cửa sổ
    const win = (x, y, w, h, i, night) => {
      p(x - 7, y - 2, w + 14, h + 4, 'rgba(8,6,16,.42)'); p(x - 1, y - 3, w + 2, h + 5, '#6e624c'); p(x - 1, y - 3, w + 2, 1, '#a89878'); p(x, y, w, h, '#090912');
      for (const s of [-1, 1]) { const sx = s < 0 ? x - 7 : x + w + 1; p(sx, y - 1, 6, h + 2, '#1f3f38'); for (let yy = y + 1; yy < y + h; yy += 2) p(sx + 1, yy, 4, 1, '#32605270'); p(sx, y - 1, 6, 1, '#4a7c6c'); if (hash(i, night ? 4 : 5) > .7) p(sx + 1, y + h - 8, 4, 6, '#0d1a1a'); }
      p(x - 3, y + h + 1, w + 6, 2, '#857655'); p(x - 2, y + h + 3, w + 4, 2, 'rgba(6,5,16,.5)');
      p(x + w / 2 - .5, y, 1, h, '#2a2420'); p(x, y + h * .4, w, 1, '#2a2420');
    };
    bays.length = 0;
    for (let i = 0; i < 9; i++) {
      const x = bx + 15 + i * 32;
      if (i < 7) bays.push([x, top + 14, 16, 27]);
      win(x, top + 14, 16, 27, i, true); win(x, top + 66, 16, 27, i + 20);
      if (i !== 3) win(x, top + 120, 16, 27, i + 40);
    }
    // Đồng hồ, bảng tên, cửa chính, bậc thềm
    const cx = at.door = bx + 119;
    g.fillStyle = '#59503f'; g.beginPath(); g.moveTo(cx - 32, top + 2); g.lineTo(cx, top - 32); g.lineTo(cx + 32, top + 2); g.fill(); g.fillStyle = '#74684f'; g.beginPath(); g.moveTo(cx - 26, top); g.lineTo(cx, top - 27); g.lineTo(cx + 26, top); g.fill();
    g.fillStyle = '#16131c'; g.beginPath(); g.arc(cx, top - 10, 9.4, 0, TAU); g.fill(); g.fillStyle = '#cfc6a8'; g.beginPath(); g.arc(cx, top - 10, 7.6, 0, TAU); g.fill();
    for (let i = 0; i < 12; i++) p(cx + Math.sin(i / 12 * TAU) * 6.4 - .5, top - 10.5 - Math.cos(i / 12 * TAU) * 6.4, 1, 1, '#4a4238');
    g.strokeStyle = '#1a1216'; g.lineWidth = 1.2; for (const [a, l] of [[(23 % 12 + 17 / 60) / 12, 3.6], [17 / 60, 5.6]]) { g.beginPath(); g.moveTo(cx, top - 10); g.lineTo(cx + Math.sin(a * TAU) * l, top - 10 - Math.cos(a * TAU) * l); g.stroke(); }
    p(cx - 27, top + 112, 54, GROUND - top - 112, '#4c4436'); p(cx - 27, top + 112, 54, 1, '#94866a'); p(cx - 20, top + 119, 40, GROUND - top - 119, '#07060d');
    p(cx - 27, top + 112, 4, 54, '#6a5f4a'); p(cx + 23, top + 112, 4, 54, '#3c352b');
    p(cx - 34, GROUND - 8, 68, 4, '#4a4654'); p(cx - 34, GROUND - 8, 68, 1, '#77718a'); p(cx - 40, GROUND - 4, 80, 5, '#3a3744'); p(cx - 40, GROUND - 4, 80, 1, '#625d74');
    // Dây leo bên mép, vết nứt
    for (let i = 0; i < 230; i++) { const y = top + 18 + hash(i, 21) * 146, w = 6 + Math.sin(y * .1) * 4 + (y - top) * .07; p(bx - 3 + hash(i, 22) ** 1.6 * w * 1.5, y, 2, 2, ['#16302a', '#23483a', '#2f5e46'][hash(i, 23) * 3 | 0]); }
    for (let i = 0, x = bx + 92, y = top + 8; i < 44; i++) { p(x, y, 1, 1, '#2a2220'); y++; x += hash(i, 31) > .6 ? 1 : hash(i, 31) < .28 ? -1 : 0; }
    // Cột điện, loa phường, dây võng qua sân
    const px = at.pole = bx - 26;
    p(px, 40, 5, GROUND - 40, '#24222e'); p(px, 40, 1, GROUND - 40, '#4c4a60'); p(px - 13, 50, 31, 3, '#2c2a38'); p(px - 9, 60, 23, 2, '#2c2a38'); for (const x of [-12, -6, 9, 15]) p(px + x, 47, 2, 3, '#7a8a94');
    p(px + 5, 78, 6, 3, '#2c2a38'); g.fillStyle = '#5a5c70'; g.beginPath(); g.moveTo(px + 10, 77); g.lineTo(px + 21, 71); g.lineTo(px + 21, 87); g.lineTo(px + 10, 82); g.fill(); p(px + 21, 71, 2, 16, '#8a8ca4');
    g.strokeStyle = '#0a0b16'; g.lineWidth = 1; for (const [y0, x1, y1, sag] of [[47, -4, 22, 16], [48, -4, 36, 20], [61, -4, 60, 12], [47, W + 24, 30, 24], [61, bx + 6, 84, 8]]) { g.beginPath(); g.moveTo(px + 2, y0); g.quadraticCurveTo((px + x1) / 2, (y0 + y1) / 2 + sag, x1, y1); g.stroke(); }
    // Đèn sân
    const lx = at.lamp = bx - 58; p(lx, GROUND - 92, 3, 92, '#1e2130'); p(lx, GROUND - 92, 1, 92, '#444a64'); p(lx - 1, GROUND - 6, 5, 6, '#2a2e40'); p(lx + 1, GROUND - 94, 17, 2, '#2a2e40'); p(lx + 11, GROUND - 93, 10, 3, '#3c425a'); p(lx + 12, GROUND - 90, 8, 1, '#fff2c8');
    return c;
  }
  // Mạch gạch và vệt ướt trên sân, vẽ đè lên bóng phản chiếu
  function paintGround() {
    const [c, g, p] = sheet(W + 24, H - GROUND);
    for (let j = 0, y = 0; y < H - GROUND; j++) { const h = 4 + j * 1.9; p(0, y, W + 24, 1, 'rgba(6,7,16,.62)'); const step = 26 + j * 9; for (let x = (j % 2) * step / 2 - 10; x < W + 24; x += step) p((x - W * .6) * (1 + j * .02) + W * .6, y, 1, h, 'rgba(6,7,16,.5)'); for (let i = 0; i < 16; i++) if (hash(i, j + 50) > .4) p(hash(i, j) * (W + 24), y + 1 + hash(i, j + 9) * (h - 2), 6 + hash(i, j + 3) * 26, 1, 'rgba(150,170,220,.06)'); y += h; }
    for (let i = 0; i < 46; i++) { const x = hash(i, 61) * (W + 24), y = 6 + hash(i, 62) * 70; p(x, y, 3, 2, ['#6a4220', '#7a5226', '#54301e'][i % 3]); p(x + 1, y - 1, 2, 1, '#8a6a34'); }
    return c;
  }
  // Tán bàng sẫm ở góc trên bên phải
  function paintLeaves() {
    const [c, , p] = sheet(180, 90);
    for (let i = 0; i < 40; i++) p(180 - i * 3.4, 4 + i * .55 + Math.sin(i * .5) * 2, 5, 3 - i * .05, '#07070e');
    for (let i = 0; i < 260; i++) { const t = hash(i, 71), x = 176 - t * 146, y = 6 + t * 22 + (hash(i, 72) - .35) * 34 * (1 - t * .45), s = 3 + hash(i, 73) * 4; p(x - s, y, s * 2, 2, '#0a0c14'); p(x - s + 1, y - 1, s * 2 - 2, 4, '#0a0c14'); if (hash(i, 74) > .62) p(x - s + 2, y - 1, s, 1, '#1c2438'); }
    return c;
  }
  function build(w) {
    W = w;
    art = document.createElement('canvas'); art.width = W; art.height = H; ag = art.getContext('2d'); ag.imageSmoothingEnabled = false;
    layers = { sky: paintSky(), far: paintFar(), school: paintSchool(), ground: paintGround(), leaves: paintLeaves() };
  }
  const glow = (x, y, r, color, a) => { const s = ag.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${color},${a})`); s.addColorStop(.45, `rgba(${color},${a * .34})`); s.addColorStop(1, `rgba(${color},0)`); ag.fillStyle = s; ag.fillRect(x - r, y - r, r * 2, r * 2); };
  // Chớp: hai nhịp, sáng gắt rồi lịm
  function bolt(now) {
    if (!next) next = now + 2600;
    if (now > next) { flashes = [now, now + 130 + hash(now | 0, 1) * 90]; next = now + 5200 + hash(now | 0, 2) * 6500; }
    return flashes.reduce((k, t) => Math.max(k, now < t ? 0 : Math.exp(-(now - t) / 190)), 0);
  }

  // chapter: số đêm đã qua, -1 nếu chưa có bản lưu
  // Vẽ lại 30 lần mỗi giây là đủ cho cảnh điểm ảnh; các khung ở giữa dùng lại hình cũ
  let drawn = 0;
  function draw(g, width, now, chapter) {
    const w = Math.ceil(width / 2);
    if (w !== W) build(w);
    else if (now - drawn < 30) return;
    drawn = now;
    pan += (mouse - pan) * .05;
    const f = bolt(now), t = now / 1000, x = ag, shift = k => Math.round(-12 - pan * k), P = (a, b, c, d, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), c, d); };
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    x.drawImage(layers.sky, shift(4), 0); if (f > .02) { x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(120,140,200,${.42 * f})`; x.fillRect(0, 0, W, 214); x.globalCompositeOperation = 'source-over'; }
    x.drawImage(layers.far, shift(8), 0);
    const sx = shift(16); x.drawImage(layers.school, sx, 0);

    // Đèn trong cửa sổ, đêm hiện tại thì chập chờn
    const live = Math.max(0, chapter);
    bays.forEach(([bx, by, bw, bh], i) => {
      const on = i < live ? 1 : i === live && chapter < 7 ? (Math.sin(t * 9) + Math.sin(t * 23.7) > -.7 ? .85 : .12) : 0, X = bx + sx;
      if (on > .05) {
        P(X, by, bw, bh, `rgba(255,186,92,${.86 * on})`); P(X + 1, by + 1, bw - 2, 9, `rgba(255,228,160,${.6 * on})`);
        P(X + bw / 2 - 1, by, 1, bh, '#3a2614'); P(X, by + bh * .4, bw, 1, '#3a2614');
        if (i < live && hash(i, 80) > .3) { P(X + 3 + i % 3 * 3, by + 14, 5, 13, '#4a2c1a'); P(X + 4 + i % 3 * 3, by + 10, 3, 4, '#4a2c1a'); }   // bóng người ngồi trong lớp
        x.globalCompositeOperation = 'lighter'; glow(X + bw / 2, by + bh / 2, 34, '255,150,60', .34 * on); x.globalCompositeOperation = 'source-over';
      } else if (f > .25) { P(X + 5, by + 9, 6, 7, '#c8c4bc'); P(X + 6, by + 12, 1, 2, '#0a0a12'); P(X + 9, by + 12, 1, 2, '#0a0a12'); P(X + 3, by + 16, 10, 11, '#14121e'); }   // chớp: có thứ đứng sau cửa tối
    });
    const lampOn = Math.sin(t * 1.7) + Math.sin(t * 13) > -1.75 ? 1 : .3, door = at.door + sx, lamp = at.lamp + sx + 16;
    x.globalCompositeOperation = 'lighter';
    glow(door, GROUND - 40, 46, '255,120,60', .3); glow(lamp, GROUND - 89, 30, '255,214,140', .75 * lampOn);
    const cone = x.createLinearGradient(0, GROUND - 88, 0, GROUND + 24); cone.addColorStop(0, `rgba(255,206,130,${.34 * lampOn})`); cone.addColorStop(1, 'rgba(255,206,130,0)');
    x.fillStyle = cone; x.beginPath(); x.moveTo(lamp - 4, GROUND - 89); x.lineTo(lamp + 4, GROUND - 89); x.lineTo(lamp + 40, GROUND + 26); x.lineTo(lamp - 40, GROUND + 26); x.fill();
    if (f > .02) { x.fillStyle = `rgba(104,122,170,${.4 * f})`; x.fillRect(at.door - 119 + sx, 34, W, GROUND - 34); }
    x.globalCompositeOperation = 'source-over';

    // Mặt sân ướt: soi ngược cảnh phía trên, lăn tăn theo mưa
    P(0, GROUND, W, H - GROUND, '#10121e');
    for (let r = 0; r < H - GROUND; r++) {
      x.globalAlpha = .62 * (1 - r / 112);
      x.drawImage(art, 0, Math.max(0, Math.round(GROUND - 1 - r * 1.7)), W, 1, Math.round(Math.sin(r * .55 + t * 2.4) * (.6 + r * .035) + Math.sin(r * 1.9 - t * 3.7) * .7), GROUND + r, W, 1);
    }
    x.globalAlpha = 1;
    x.drawImage(layers.ground, sx, GROUND);
    x.globalCompositeOperation = 'lighter';
    x.save(); x.translate(lamp, GROUND + 18); x.scale(1, .3); glow(0, 0, 70, '255,196,120', .36 * lampOn); x.restore();
    x.globalCompositeOperation = 'source-over';

    // Kẻ Điểm Danh đứng trước cửa, Huy quay lưng lại phía ta
    const ox = shift(24) + 12, kx = W - 112 + ox, ky = 262, hx = W - 190 + ox, hy = 298, near = Math.sin(t * .9) * .5 + .5;
    const stand = (img, cx, foot, iw, ih, dark) => {
      x.save(); x.globalAlpha = .4; x.translate(0, foot * 2); x.scale(1, -1); x.drawImage(img, Math.round(cx - iw / 2), foot - ih + 1, iw, ih); x.restore();
      x.globalAlpha = 1; x.fillStyle = 'rgba(2,3,10,.55)'; x.beginPath(); x.ellipse(cx, foot, iw * .34, 4, 0, 0, TAU); x.fill();
      x.drawImage(img, Math.round(cx - iw / 2), Math.round(foot - ih), iw, ih);
      if (dark) { x.globalAlpha = dark; x.drawImage(shadeOf(img), Math.round(cx - iw / 2), Math.round(foot - ih), iw, ih); x.globalAlpha = 1; }
    };
    const ke = Sprites.monster('ke', 'normal', Math.floor(t * 1.6) % 4);
    stand(ke.c, kx, ky, 66, 114, Math.max(0, .5 - f * .5));
    x.globalCompositeOperation = 'lighter';
    for (const [ex, ey] of ke.eyes) { const X = kx - 33 + ex * 3, Y = ky - 114 + ey * 3; P(X, Y, 3, 3, '#ff4a3a'); glow(X + 1.5, Y + 1.5, 7, '255,40,30', .3 + near * .3); }
    // Vệt đèn pin của Huy
    const beam = x.createRadialGradient(hx + 13, hy - 24, 2, hx + 13, hy - 24, 150); beam.addColorStop(0, 'rgba(255,238,190,.44)'); beam.addColorStop(.6, 'rgba(255,232,180,.17)'); beam.addColorStop(1, 'rgba(255,232,180,0)');
    x.fillStyle = beam;
    for (const [a, k] of [[0, .34], [10, .26], [20, .22], [30, .18]]) { x.globalAlpha = k * 1.25; x.beginPath(); x.moveTo(hx + 12, hy - 25); x.lineTo(kx - 38 + a, ky - 132 + a * .6); x.lineTo(kx + 58 - a * .5, ky - 8 - a); x.lineTo(hx + 14, hy - 21); x.fill(); }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    const huy = Sprites.actor('huy', 'up', { step: 0, breath: Math.floor(t / .9) % 2 === 1 });
    stand(huy, hx, hy + 6, 60, 60, Math.max(0, .24 - f * .2));

    // Mưa hai lớp, tia nước bắn, sương thấp
    for (let i = 0; i < W * .5; i++) {
      const deep = i % 3 === 0, v = deep ? 430 : 300, len = deep ? 11 : 6, y = (hash(i, 90) * 500 + t * v) % (H + 40) - 20, X = ((hash(i, 91) * (W + 90) - y * .2 + 900) % (W + 90)) - 20;
      const lit = Math.max(0, 1 - Math.abs(X - lamp) / 44) * lampOn;
      x.fillStyle = `rgba(${lit > .1 ? '255,226,176' : '168,188,232'},${((deep ? .26 : .13) + lit * .4 + f * .25).toFixed(2)})`;
      for (let k = 0; k < len; k += 3) x.fillRect(Math.round(X - k * .2), Math.round(y + k), 1, 3);
    }
    for (let i = 0; i < W * .11; i++) { const q = (t * 2.4 + hash(i, 95)) % 1, s = Math.floor(t * 2.4 + hash(i, 95)), X = hash(i + s * 7, 96) * W, y = GROUND + 4 + hash(i + s * 3, 97) ** .8 * 74, r = 1 + q * (2 + (y - GROUND) * .07); x.fillStyle = `rgba(190,208,244,${.4 * (1 - q)})`; x.fillRect(Math.round(X - r), Math.round(y), 1, 1); x.fillRect(Math.round(X + r), Math.round(y), 1, 1); if (q < .3) x.fillRect(Math.round(X), Math.round(y - 2), 1, 2); }
    for (let i = 0; i < 5; i++) { const X = ((i * 190 + t * (5 + i)) % (W + 300)) - 150; x.save(); x.translate(X, GROUND + 2 + i * 9); x.scale(1, .13); glow(0, 0, 130, '120,136,184', .13); x.restore(); }
    x.drawImage(layers.leaves, W - 176 + Math.round(Math.sin(t * .8) * 1.4 - pan * 34), -4 + Math.round(Math.sin(t * 1.3)));
    if (f > .02) { x.fillStyle = `rgba(200,214,255,${.1 * f})`; x.fillRect(0, 0, W, H); }
    g.imageSmoothingEnabled = false;
    g.drawImage(art, 0, 0, W * 2, H * 2);
  }
  // Bản đen của một hình, phủ lên cho nhân vật chìm trong tối
  const shades = new Map();
  function shadeOf(img) {
    if (shades.has(img)) return shades.get(img);
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const q = c.getContext('2d'); q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#060814'; q.fillRect(0, 0, c.width, c.height);
    shades.set(img, c);
    return c;
  }
  return { draw };
}

// Tên game: chữ khắc điểm ảnh màu xương, mực đỏ ngấm dần từ chân lên và nhỏ giọt
export function paintLogo(text) {
  const Z = 3, probe = document.createElement('canvas').getContext('2d'), font = '900 37px "Times New Roman", Georgia, serif';
  probe.font = font;
  const gap = 3, w = Math.ceil([...text].reduce((s, ch) => s + probe.measureText(ch).width + gap, 0)) + 6, h = 58, small = document.createElement('canvas');
  small.width = w; small.height = h;
  const s = small.getContext('2d', { willReadFrequently: true }); s.font = font; s.fillStyle = '#fff'; s.textBaseline = 'alphabetic';
  let x = 3; for (const ch of text) { s.fillText(ch, x, 43); x += s.measureText(ch).width + gap; }
  const src = s.getImageData(0, 0, w, h).data, on = (i, j) => i >= 0 && j >= 0 && i < w && j < h && src[(j * w + i) * 4 + 3] > 118;
  const c = document.createElement('canvas'); c.width = w * Z; c.height = h * Z;
  const g = c.getContext('2d'), dot = (i, j, col) => { g.fillStyle = col; g.fillRect(i * Z, j * Z, Z, Z); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (on(i, j)) { dot(i + 1, j + 1, '#050409'); dot(i + 1, j + 2, '#050409'); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!on(i, j) || hash(i * 1.7, j * .6) > .985) continue;
    const soak = 40 - fbm(i / 6, 4) * 17, wet = j > soak, edge = !on(i - 1, j) || !on(i, j - 1), low = !on(i + 1, j) || !on(i, j + 1), n = hash(i >> 1, j >> 1);
    dot(i, j, wet ? (edge ? '#e2444a' : low ? '#6e0d18' : n > .7 ? '#a51824' : '#b81f2b') : j > soak - 2 ? '#a06a58' : edge ? '#fffaf0' : low ? '#9a8a78' : n > .8 ? '#d2c5ae' : '#e6dac5');
  }
  for (let i = 0; i < w; i++) {   // giọt mực chảy dưới chân chữ
    if (!on(i, 42) || hash(i, 40) < .86) continue;
    const len = 2 + hash(i, 41) ** 2 * 13; for (let k = 0; k < len; k++) dot(i, 43 + k, k > len - 2 ? '#e2444a' : '#a51824');
  }
  c.className = 'logoart';
  return c;
}
