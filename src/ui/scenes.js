// Cuộc gọi mở đầu, cảnh hù khi chết, cảnh chết theo từng tình huống
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { Sprites } from '../world/sprites.js';
import { SOUNDS } from '../audio/audio.js';

export function createScenes(api) {
  // ---------- Mở đầu: cuộc gọi đổ chuông, không ai bắt, rồi lời nhắn thoại ----------
  // beats: ring = đổ chuông; status = đổi dòng trạng thái; text là câu hiện ra, không có who là tiếng động
  function phoneCall({ time, caller, look, status, beats }) {
    return new Promise(resolve => {
      const s = api.$('screen');
      s.innerHTML = ''; s.className = 'call';
      const ava = api.mk('div', 'ava'), state_ = api.mk('div', 'st', status), line = api.mk('div', 'line');
      ava.style.backgroundImage = `url("assets/anh/${api.PHOTOS[look][0]}.png")`;
      line.setAttribute('aria-live', 'polite');
      const skip = api.mk('button', 'skip', 'Bỏ qua ▸▸');
      skip.type = 'button';
      s.append(api.mk('div', 'time', time), ava, api.mk('h2', '', caller), state_, line, skip);
      let at = -1, since = 0, timer = 0;
      const done = () => {
        clearTimeout(timer);
        s.onkeydown = s.onclick = s.dismiss = null;
        s.removeAttribute('tabindex');
        api.closeScreen();
        resolve();
      };
      const next = () => {
        clearTimeout(timer);
        // Đang cầm dọc điện thoại hay đang ở thẻ khác thì chờ, kẻo lời nhắn trôi mất
        if (document.hidden || (api.TOUCH && innerHeight > innerWidth)) { timer = setTimeout(next, 400); return; }
        const beat = beats[++at];
        if (!beat) return done();
        since = performance.now();
        s.classList.toggle('ringing', !!beat.ring);
        if (beat.status !== undefined) state_.textContent = beat.status;
        if (beat.ring) { SOUNDS.ring(); if (api.TOUCH && navigator.vibrate) navigator.vibrate([320, 140, 320]); }
        if (beat.sound) SOUNDS[beat.sound](beat.arg);
        line.textContent = '';
        if (beat.text) {
          const p = api.mk('p', beat.who ? '' : 'sfx', beat.text);
          if (beat.who) p.prepend(api.mk('b', '', beat.who));
          line.append(p);
        }
        timer = setTimeout(next, beat.ms);
      };
      skip.onclick = ev => { ev.stopPropagation(); done(); };
      // Chạm, bấm chuột, E hay Space: sang câu kế. Esc: bỏ qua cả đoạn.
      const hurry = () => { if (performance.now() - since > 350) next(); };
      s.onclick = hurry;
      s.onkeydown = e => {
        if (e.target === skip || !['Space', 'Enter', 'KeyE'].includes(e.code)) return;
        e.preventDefault(); e.stopPropagation();
        if (!e.repeat) hurry();
      };
      s.dismiss = done;
      s.tabIndex = -1;
      s.style.display = 'flex';
      s.focus({ preventScroll: true });
      next();
    });
  }

  // ---------- Tranh Pixel CG cho cảnh hù và cảnh chết (tải sẵn, dự phòng hình vẽ tay nếu chưa tải xong) ----------
  const CG = {};
  for (const k of ['scare_ke', 'death_guard', 'death_mirror', 'death_cabinet', 'death_kho']) {
    const img = new Image();
    img.src = `assets/cg/${k}.jpg`;
    CG[k] = img;
  }
  const cgReady = k => CG[k] && CG[k].complete && CG[k].naturalWidth > 0;
  const drawCG = (x, k, zoom = 1, alpha = 1, sx = 0, sy = 0) => {
    const w = 960 * zoom, h = 624 * zoom;
    x.save();
    x.globalAlpha = alpha;
    x.imageSmoothingEnabled = true;
    x.drawImage(CG[k], 480 - w / 2 + sx, 312 - h / 2 + sy, w, h);
    x.restore();
  };

  // ---------- Cảnh hù khi chết: khuôn mặt Kẻ Điểm Danh lao thẳng vào màn hình ----------
  const scareFace = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'), p = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    // Vẽ hình bầu dục theo từng hàng điểm ảnh
    const oval = (cx, cy, rx, ry, col, jag = 0) => {
      for (let y = -ry; y <= ry; y++) {
        const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2))) + (jag ? (Math.random() * jag | 0) : 0);
        p(cx - w, cy + y, w * 2, 1, col);
      }
    };
    oval(32, 31, 27, 31, '#2a2026');            // tóc / bóng đen quanh mặt
    oval(32, 33, 22, 28, '#b8b0a8');            // mặt tái nhợt
    oval(32, 35, 20, 25, '#cfc8bf');
    p(18, 12, 6, 1, '#8a8078'); p(40, 14, 8, 1, '#8a8078');   // vết nứt trán
    p(23, 13, 1, 4, '#8a8078'); p(44, 15, 1, 3, '#8a8078');
    for (const ex of [22, 42]) {
      oval(ex, 27, 7, 6, '#0a0508');            // hốc mắt sâu hoắm
      oval(ex, 27, 5, 4, '#000');
      p(ex - 1, 26, 2, 2, '#ff1a1a'); p(ex, 26, 1, 1, '#ffd0d0');   // đồng tử đỏ rực
      p(ex - 1, 33, 2, 9, '#7a0008'); p(ex, 42, 1, 6, '#5a0006');    // máu chảy
    }
    p(30, 34, 4, 5, '#9a928a');                 // mũi
    oval(32, 50, 15, 8, '#000');                // miệng há rộng
    oval(32, 51, 12, 6, '#3a0006');
    for (let i = 0; i < 7; i++) {               // răng nhọn
      const tx = 19 + i * 4;
      p(tx, 43, 3, 2, '#e8e0cc'); p(tx + 1, 45, 1, 2, '#e8e0cc');
      p(tx + 1, 56, 3, 2, '#d8d0bc'); p(tx + 2, 54, 1, 2, '#d8d0bc');
    }
    return c;
  })();

  function jumpscare(ms = 1400) {
    return new Promise(resolve => {
      const el = api.$('scare'), x = el.getContext('2d');
      el.style.display = 'block';
      x.imageSmoothingEnabled = false;
      api.closePanel();
      SOUNDS.scream();
      const start = performance.now();
      // Từ mức Vừa: thường là gương mặt đeo mặt nạ lao vào, lắc đầu liên hồi
      const mask = api.tier() !== 'easy' && Math.random() < .75 ? Sprites.monster('ke', api.tier(), 1) : null;
      const frame = now => {
        const t = Math.min(1, (now - start) / ms);
        x.fillStyle = api.rnd60(now, 11) < .15 ? '#5a0000' : '#000';
        x.fillRect(0, 0, 960, 624);
        const size = 300 + 900 * Math.min(1, t * 1.6) ** 2;
        const sx = (api.rnd60(now, 12) - .5) * 40, sy = (api.rnd60(now, 13) - .5) * 40;
        if (cgReady('scare_ke')) {
          const z = 1.02 + .36 * Math.min(1, t * 1.45) ** 2;
          drawCG(x, 'scare_ke', z, 1, sx, sy);
        } else if (mask) {
          const [hx, hy, hw, hh] = mask.head, sc = mask.c.width / mask.w, w = size * 1.05, h = w * hh / hw;
          x.save();
          x.translate(480 + sx, 312 + sy);
          x.rotate(Math.sin(now / 35) * .12);
          x.drawImage(mask.c, hx * sc, hy * sc, hw * sc, hh * sc, -w / 2, -h / 2, w, h);
          x.fillStyle = '#ff2020';
          for (const [ex, ey] of mask.eyes.slice(0, 2)) x.fillRect((ex - hx) / hw * w - w / 2, (ey - hy) / hh * h - h / 2, w / hw, h / hh);
          x.restore();
        } else x.drawImage(scareFace, 480 - size / 2 + sx, 312 - size / 2 + sy, size, size);
        if (api.rnd60(now, 14) < .3) { x.fillStyle = 'rgba(255,0,0,.25)'; x.fillRect(0, 0, 960, 624); }
        x.fillStyle = 'rgba(255,255,255,.08)';
        for (let i = 0; i < 6; i++) x.fillRect(0, api.rnd60(now, 15 + i) * 624, 960, 2 + api.rnd60(now, 21 + i) * 6);
        if (t < 1) { requestAnimationFrame(frame); return; }
        x.fillStyle = '#000'; x.fillRect(0, 0, 960, 624);
        setTimeout(() => { el.style.display = 'none'; resolve(); }, 350);
      };
      requestAnimationFrame(frame);
    });
  }

  // ---------- Cảnh chết theo từng tình huống ----------
  // Mỗi cảnh: [tiêu đề, lời kết, hàm vẽ(x, t, now) với t chạy từ 0 tới 1, danh sách [thời điểm, âm thanh]]
  const clamp = v => Math.max(0, Math.min(1, v));
  const box_ = (x, a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const who_ = (x, look, dir, cx, foot, size, step = 0) => x.drawImage(Sprites.actor(look, dir, { step }), cx - size / 2, foot - size, size, size);
  const foe_ = (x, type, cx, foot, scale, frame = 1) => {
    const m = Sprites.monster(type, api.tier(), frame), w = m.w * scale, h = m.h * scale;
    x.drawImage(m.c, cx - w / 2, foot - h, w, h);
    if (m.eyeColor) { x.fillStyle = m.eyeColor; for (const [ex, ey, n] of m.eyes) x.fillRect(cx - w / 2 + ex * scale, foot - h + ey * scale, n * scale, scale); }
  };
  const eyes_ = (x, cx, cy, gap, size, c = '#ff2a2a') => { box_(x, cx - gap - size, cy, size, size * .6, c); box_(x, cx + gap, cy, size, size * .6, c); };
  const face_ = (x, k) => {
    if (cgReady('scare_ke')) {
      box_(x, 0, 0, 960, 624, `rgba(0,0,0,${(clamp(k * 1.8) * .88).toFixed(2)})`);
      drawCG(x, 'scare_ke', 1 + .3 * k * k, clamp(k * 2));
      return;
    }
    const s = 200 + 900 * k * k; x.drawImage(scareFace, 480 - s / 2, 312 - s / 2, s, s);
  };
  function keys_(x, cx, cy, swing) {
    x.save(); x.translate(cx, cy); x.rotate(Math.sin(swing) * .5);
    x.strokeStyle = '#d8b03a'; x.lineWidth = 5; x.beginPath(); x.arc(0, 20, 20, 0, 7); x.stroke();
    for (const a of [-.5, 0, .5]) { x.save(); x.translate(0, 38); x.rotate(a); box_(x, -3, 0, 6, 42, '#d8b03a'); box_(x, 3, 30, 10, 5, '#d8b03a'); box_(x, 3, 20, 7, 5, '#d8b03a'); x.restore(); }
    x.restore();
  }
  // Bị đèn pin rọi rồi chùm chìa giơ lên (dùng cho bác Vinh)
  function guardScene(x, t, now, look) {
    if (cgReady('death_guard')) {
      drawCG(x, 'death_guard', 1 + .14 * clamp(t), 1);
      const flare = x.createRadialGradient(480, 330, 12, 480, 330, 180 + 260 * clamp(t / .7));
      flare.addColorStop(0, `rgba(255,244,205,${.35 + .45 * clamp(t)})`);
      flare.addColorStop(1, 'rgba(255,244,205,0)');
      x.fillStyle = flare; x.fillRect(0, 0, 960, 624);
      if (t > .82) box_(x, 0, 0, 960, 624, `rgba(255,255,255,${1 - clamp((t - .82) / .1)})`);
      if (t > .92) box_(x, 0, 0, 960, 624, '#000');
      return;
    }
    box_(x, 0, 0, 960, 624, '#05040a'); box_(x, 0, 470, 960, 154, '#15111a');
    const walk = clamp(t / .6), gx = 120 + 420 * walk;
    const beam_ = x.createLinearGradient(gx, 0, 760, 0);
    beam_.addColorStop(0, 'rgba(255,240,190,.55)'); beam_.addColorStop(1, 'rgba(255,240,190,.12)');
    x.fillStyle = beam_; x.beginPath(); x.moveTo(gx, 380); x.lineTo(860, 220); x.lineTo(860, 520); x.closePath(); x.fill();
    who_(x, look, 'left', 720, 500, 190);
    who_(x, 'thinh', 'right', gx, 520, 260, walk < 1 ? 1 + (now / 160 | 0) % 4 : 0);
    if (t > .5) keys_(x, gx + 90, 330 - 150 * clamp((t - .5) / .25), now / 90);
    if (t > .82) box_(x, 0, 0, 960, 624, `rgba(255,255,255,${1 - clamp((t - .82) / .1)})`);
    if (t > .92) box_(x, 0, 0, 960, 624, '#000');
  }
  const DEATHS = {
    ke: ['ĐÃ ĐIỂM DANH', 'Phấn tự viết lên bảng tên Huy, kèm một chữ: VẮNG.', (x, t, now) => {
      box_(x, 0, 0, 960, 624, '#120c10'); box_(x, 0, 430, 960, 194, '#2a1c14');
      box_(x, 180, 60, 600, 220, '#5a3c22'); box_(x, 192, 72, 576, 196, '#1f3a2c');
      x.font = 'bold 34px Consolas, monospace'; x.textAlign = 'center'; x.fillStyle = '#e8eee0';
      const name = 'ĐINH PHÙNG DUY HUY';
      x.fillText(name.slice(0, Math.floor(name.length * clamp(t / .45))), 480, 150);
      if (t > .5) { x.fillStyle = '#d83030'; x.font = 'bold 54px Consolas, monospace'; x.fillText('VẮNG', 480, 230); }
      foe_(x, 'ke', 480, 560, 5 + 9 * clamp((t - .2) / .7), now / 140 | 0 & 3);
      who_(x, 'huy', 'up', 480, 560, 170);
      if (t > .82) face_(x, clamp((t - .82) / .18));
    }, [[.0, 'knock'], [.5, 'bad'], [.82, 'scream']]],
    blind: ['NÓ NGHE THẤY BẠN', 'Tiếng gõ dừng lại ngay bên tai Huy.', (x, t) => {
      const g = x.createRadialGradient(480, 320, 30, 480, 320, 520);
      g.addColorStop(0, '#0c1020'); g.addColorStop(1, '#020206');
      x.fillStyle = g; x.fillRect(0, 0, 960, 624);
      who_(x, 'huy', 'down', 480, 400, 170);
      x.lineWidth = 5;
      [0, .22, .4, .54, .65].forEach((at, i) => {
        const age = t - at;
        if (age < 0 || age > .3) return;
        const from = 440 - i * 90;
        x.strokeStyle = `rgba(150,190,255,${1 - age / .3})`;
        x.beginPath(); x.arc(480 + from * (i % 2 ? 1 : -1), 320, 30 + age * 500, 0, 7); x.stroke();
      });
      if (t > .72) {
        x.strokeStyle = '#d0141c'; x.lineWidth = 16;
        const k = clamp((t - .72) / .12);
        for (const dx of [-110, 0, 110]) { x.beginPath(); x.moveTo(380 + dx, 80); x.lineTo(380 + dx + 260 * k, 80 + 460 * k); x.stroke(); }
      }
      if (t > .88) face_(x, clamp((t - .88) / .12));
    }, [[0, 'knock'], [.22, 'knock'], [.4, 'knock'], [.54, 'knock'], [.65, 'knock'], [.74, 'scream']]],
    mirror: ['KẺ TRONG GƯƠNG', 'Trong gương, một Huy khác mỉm cười. Huy thật thì không cử động nữa.', (x, t, now) => {
      if (cgReady('death_mirror')) {
        drawCG(x, 'death_mirror', 1 + .24 * clamp(t), 1);
        if (t > .45 && t < .55) box_(x, 0, 0, 960, 624, `rgba(220,245,255,${.38 * (1 - (t - .45) / .1)})`);
        if (t > .65) box_(x, 0, 0, 960, 624, `rgba(140,0,12,${.35 * clamp((t - .65) / .25)})`);
        if (t > .93) box_(x, 0, 0, 960, 624, '#000');
        return;
      }
      box_(x, 0, 0, 960, 624, '#0a1014');
      box_(x, 290, 50, 380, 480, '#8a8f99'); box_(x, 306, 66, 348, 448, '#5a7a8c');
      const grow = 1 + 1.4 * clamp((t - .65) / .3);
      who_(x, 'huy', 'down', 480, 470 + 90 * (grow - 1), 300 * grow);
      if (t > .3) eyes_(x, 480, 470 + 90 * (grow - 1) - 300 * grow * .58, 14 * grow, 22 * grow);
      x.strokeStyle = '#e8f4ff'; x.lineWidth = 3;
      const k = clamp((t - .45) / .3);
      for (const [a, len] of [[.3, 300], [1.4, 260], [2.2, 330], [3.5, 280], [4.4, 340], [5.5, 250]]) {
        x.beginPath(); x.moveTo(480, 260); x.lineTo(480 + Math.cos(a) * len * k * .6, 260 + Math.sin(a) * len * k * .6 + 12); x.lineTo(480 + Math.cos(a) * len * k, 260 + Math.sin(a) * len * k); if (k) x.stroke();
      }
      if (t > .93) box_(x, 0, 0, 960, 624, '#000');
    }, [[.3, 'bad'], [.45, 'clang'], [.65, 'scream']]],
    guard: ['BỊ PHÁT HIỆN', '"Cháu làm gì dưới này giờ này?"', (x, t, now) => guardScene(x, t, now, 'huy'), [[0, 'keys'], [.4, 'keys'], [.82, 'clang']]],
    guard_nhien: ['BỊ PHÁT HIỆN', '"Còn dám ra ngoài à?"\nMột người bị bắt là cả hai phải làm lại.', (x, t, now) => guardScene(x, t, now, 'nhien'), [[0, 'keys'], [.4, 'keys'], [.82, 'clang']]],
    voice: ['GIỌNG NÓI HIỀN TỪ', '', (x, t, now) => {
      guardScene(x, t, now, 'huy');
      if (t < .5) { x.font = 'italic 28px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ffe3a0'; x.fillText('"Lại đây, bác dẫn ra..."', 360, 200); }
    }, [[.4, 'keys'], [.82, 'clang']]],
    cabinet: ['CÁNH TỦ', '', (x, t) => {
      if (cgReady('death_cabinet')) {
        drawCG(x, 'death_cabinet', 1 + .16 * clamp(t), clamp(t * 3.5));
        if (t > .32 && t < .58) box_(x, 0, 0, 960, 624, `rgba(160,10,18,${.28 * (1 - Math.abs(t - .45) / .13)})`);
        if (t > .9) box_(x, 0, 0, 960, 624, '#000');
        return;
      }
      box_(x, 0, 0, 960, 624, '#16101a'); box_(x, 0, 500, 960, 124, '#241a22');
      box_(x, 310, 90, 340, 420, '#05040a');
      const open = clamp(t / .3) * (1 - clamp((t - .82) / .08));
      if (t > .15) eyes_(x, 480, 220, 20, 26);
      const reach = clamp((t - .32) / .2), pull = clamp((t - .55) / .25);
      const hx = 720 - 250 * pull;
      who_(x, 'huy', 'left', hx, 500, 210 * (1 - .35 * pull));
      if (reach) { const end = 420 + (hx - 420) * reach * (1 - .2 * pull); box_(x, 420, 330, end - 420, 26, '#b8c8c0'); for (const k of [-16, 4, 24]) box_(x, end - 4, 330 + k, 34, 9, '#b8c8c0'); }
      const w = 170 * (1 - open);
      box_(x, 310, 90, w + 12, 420, '#5f6f7c'); box_(x, 638 - w, 90, w + 12, 420, '#5f6f7c');
      for (const k of [140, 170, 200]) { box_(x, 330, k, w * .7, 8, '#3c4650'); box_(x, 650 - w, k, w * .7, 8, '#3c4650'); }
      if (t > .9) box_(x, 0, 0, 960, 624, '#000');
    }, [[0, 'open'], [.32, 'bad'], [.55, 'scream'], [.88, 'clang']]],
    whisper: ['ĐỪNG NGOẢNH LẠI', '', (x, t) => {
      box_(x, 0, 0, 960, 624, '#08060c');
      const near = clamp(t / .55);
      x.globalAlpha = near;
      if (cgReady('scare_ke')) drawCG(x, 'scare_ke', .45 + .35 * near, near, 120 - 80 * near, -40);
      else { const s = 150 + 180 * near; x.drawImage(scareFace, 560 - 60 * near - s / 2, 230 - s / 2, s, s); }
      x.globalAlpha = 1;
      who_(x, 'huy', t > .6 ? 'right' : 'down', 440, 600, 380);
      if (t < .55) { x.font = 'italic 30px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#c8d0e8'; x.fillText('"Huy..."', 700, 120 + 8 * Math.sin(t * 40)); }
      if (t > .74) face_(x, clamp((t - .74) / .2));
      if (t > .95) box_(x, 0, 0, 960, 624, '#000');
    }, [[0, 'knock'], [.6, 'bad'], [.74, 'scream']]],
    kho: ['CÒN THỨC À?', '', (x, t) => {
      if (cgReady('death_kho')) {
        drawCG(x, 'death_kho', 1 + .14 * clamp(t), clamp(t * 2.8));
        if (t > .84) box_(x, 0, 0, 960, 624, `rgba(0,0,0,${clamp((t - .84) / .14)})`);
        return;
      }
      box_(x, 0, 0, 960, 624, '#030306');
      const open = clamp(t / .35) * (1 - clamp((t - .8) / .08));
      box_(x, 600, 100, 220 * open, 400, '#ffe9b0');
      const light = x.createLinearGradient(600, 0, 120, 0);
      light.addColorStop(0, `rgba(255,233,176,${.5 * open})`); light.addColorStop(1, 'rgba(255,233,176,0)');
      x.fillStyle = light; x.beginPath(); x.moveTo(600, 100); x.lineTo(80, 560); x.lineTo(600, 500); x.closePath(); x.fill();
      who_(x, 'nhien', 'right', 260, 520, 200);
      if (t > .25) { x.globalAlpha = open; who_(x, 'thinh', 'left', 660 - 220 * clamp((t - .4) / .4), 520, 300 + 90 * clamp((t - .4) / .4)); x.globalAlpha = 1; }
      if (t > .55 && t < .8) keys_(x, 430, 200, t * 40);
    }, [[0, 'open'], [.35, 'keys'], [.55, 'keys'], [.8, 'clang']]],
    hall: ['HÀNH LANG KHÔNG LỐI RA', '', (x, t) => {
      box_(x, 0, 0, 960, 624, '#10080c');
      for (let i = 0; i < 6; i++) {
        const k = i / 6, w = 900 * (1 - k * .85), h = 560 * (1 - k * .85), dim = t > .1 + (5 - i) * .1;
        x.strokeStyle = dim ? '#1c1014' : '#6a4a52'; x.lineWidth = 6; x.strokeRect(480 - w / 2, 312 - h / 2, w, h);
        box_(x, 480 - w * .08, 312 - h / 2, w * .16, h * .04, dim ? '#22161a' : '#fff2b0');
      }
      const come = clamp(t / .8) ** 2;
      foe_(x, 'ke', 480, 350 + 300 * come, 2 + 20 * come);
      if (t > .85) face_(x, clamp((t - .85) / .15));
    }, [[.1, 'knock'], [.35, 'knock'], [.6, 'knock'], [.85, 'scream']]],
  };
  function deathScene(kind, note = '', ms = 3600) {
    const [, , paint, cues] = DEATHS[kind];
    return new Promise(resolve => {
      const el = api.$('scare'), x = el.getContext('2d');
      el.style.display = 'block';
      x.imageSmoothingEnabled = false;
      api.closePanel();
      const start = performance.now(), todo = [...cues].sort((p, q) => p[0] - q[0]);
      const frame = () => {
        const now = performance.now(), t = clamp((now - start) / ms);
        while (todo.length && t >= todo[0][0]) { const [, name] = todo.shift(); SOUNDS[name](name === 'knock' ? 2 : undefined); }
        const jolt = t > .7 ? 16 * (t - .7) / .3 : 0;
        x.setTransform(1, 0, 0, 1, (api.rnd60(now, 27) - .5) * jolt * 2, (api.rnd60(now, 28) - .5) * jolt * 2);
        paint(x, t, now);
        x.setTransform(1, 0, 0, 1, 0, 0);
        if (note && t < .8) { box_(x, 0, 556, 960, 68, '#000000d0'); x.font = '18px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#e8ded0'; x.fillText(note.length > 100 ? note.slice(0, note.lastIndexOf(' ', 100)) + '...' : note, 480, 596); }
        if (t < 1) { requestAnimationFrame(frame); return; }
        box_(x, 0, 0, 960, 624, '#000');
        setTimeout(() => { el.style.display = 'none'; resolve(); }, 300);
      };
      requestAnimationFrame(frame);
    });
  }


  return { DEATHS, deathScene, jumpscare, phoneCall };
}
