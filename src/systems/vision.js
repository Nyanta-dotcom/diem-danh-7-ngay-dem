// Vẽ tầm nhìn: bóng đêm, che phòng bên kia tường, nhìn bằng âm thanh, hình phản diện và người đi tuần. Đường nhìn tính ở src/logic/vision.js
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { Sprites } from '../world/sprites.js';
import * as Vision from '../logic/vision.js';
import { fillRich } from '../ui/icons.js';

export function createVision(api) {
  let aimAngle = Math.PI / 2, lastConeAt = 0;
  const SOFT = 8, soft = document.createElement('canvas');   // khung nhỏ để làm mềm rìa đèn pin
  soft.height = 78;
  const sg = soft.getContext('2d');
  // Hình bao lồi của một nhóm điểm (quét từ trái sang phải)
  const hull = pts => {
    const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = list => { const out = []; for (const q of list) { while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop(); out.push(q); } out.pop(); return out; };
    return half(s).concat(half(s.reverse()));
  };
  const CASTS = 'DPMQFT';   // đồ đạc đổ bóng dài khi đèn pin rọi tới

  // Vẽ đường viền vùng nhìn thấy quanh điểm (cx, cy) của khung vẽ; ox, oy là độ lệch camera
  function sightPath(ctx, cx, cy, ox, oy, max = 14) {
    const wx = (cx + ox) / api.T, wy = (cy + oy) / api.T, rays = 540;
    ctx.beginPath();
    for (let i = 0; i < rays; i++) {
      const a = i / rays * Math.PI * 2, d = api.castRay(wx, wy, a, max) * api.T;
      ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    }
    ctx.closePath();
  }
  const canSee = (a, b) => Vision.canSee(api.grid, a, b);

  // Che những ô trong vòng sáng mà mắt không nhìn tới được (phòng bên kia tường).
  // Mặt tường, tủ, kệ sát chỗ nhìn thấy vẫn hiện, nên vòng sáng không bị cắt méo.
  const LOOKS = [[0, 0], [-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]];
  // Mặt nạ bóng: mỗi ô chỉ 3 x 3 điểm, phóng to lên thì mép tự mềm.
  // Đừng dùng filter blur ở đây: trình duyệt làm mờ lại cả khung cho từng ô một, giật hẳn.
  const MASK = 3, mask = document.createElement('canvas');
  mask.width = mask.height = 48 * MASK;
  const mx = mask.getContext('2d');
  function shadeUnseen(cx, cy, ox, oy, r) {
    const me = { x: (cx + ox) / api.T - .5, y: (cy + oy) / api.T - .5 };
    const x0 = Math.floor((cx + ox - r) / api.T), x1 = Math.floor((cx + ox + r) / api.T);
    const y0 = Math.floor((cy + oy - r) / api.T), y1 = Math.floor((cy + oy + r) / api.T);
    const seen = new Map();
    const floorSeen = (x, y) => {
      const k = x + ',' + y;
      if (!seen.has(k)) seen.set(k, !api.opaque(x, y) && LOOKS.some(([dx, dy]) => canSee(me, { x: x + dx, y: y + dy })));
      return seen.get(k);
    };
    const around = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    mx.clearRect(0, 0, mask.width, mask.height);
    mx.fillStyle = '#03050bfa';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let show = floorSeen(x, y);
      if (!show && api.opaque(x, y)) {
        const open = around.filter(([dx, dy]) => !api.opaque(x + dx, y + dy));
        // khối tường đặc (không giáp sàn) thì cứ để, còn lại phải giáp một ô sàn đang nhìn thấy
        show = !open.length || open.some(([dx, dy]) => floorSeen(x + dx, y + dy));
      }
      if (!show) mx.fillRect((x - x0) * MASK, (y - y0) * MASK, MASK, MASK);
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    api.gl.drawImage(mask, 0, 0, w * MASK, h * MASK, x0 * api.T - ox, y0 * api.T - oy, w * api.T, h * api.T);
  }

  // Ban đêm: quầng sáng hẹp quanh người + chùm đèn pin hình nón cắt bóng theo tường và bàn ghế
  function drawNight(now, cx, cy) {
    const snuffed = now < api.snuffUntil, flicker = !api.menuMode && api.nearThreat() <= 5 && api.rnd60(now, 1) < .13;
    const drained = !api.menuMode && api.hero === 'huy' && (api.state.battery ?? 0) <= 0;   // hết pin: vòng sáng co lại
    const hasCone = !api.menuMode && !api.shot && !api.hidden && !snuffed && !drained && !api.dark && api.hero === 'huy' && api.roomLight <= 1;
    // roomLight > 1: cảnh cần nhìn rộng (hành lang lặp)
    let r = api.roomLight > 1 || api.menuMode ? 270 * api.roomLight : api.dark ? 125 : drained ? 150 : hasCone ? 165 : 215;
    r += Math.sin(now / 130) * 5 + Math.sin(now / 47) * 3 - (api.rnd60(now, 2) < .04 ? 28 : 0);
    if (api.tier() === 'nightmare') r *= .86 + .1 * Math.sin(now / 1700);   // đèn đóm thoi thóp
    if (snuffed || flicker) r *= .55;

    const ox = api.snap(api.camX), oy = api.snap(api.camY);
    const targetAng = Math.atan2(api.player.dir[1], api.player.dir[0]);
    const stepK = lastConeAt ? Math.min(1, (now - lastConeAt) * .018) : 1;
    aimAngle = Vision.stepAimAngle(aimAngle, targetAng, stepK);
    lastConeAt = now;

    const coneReach = (flicker ? 5.2 : 7.4) * (api.tier() === 'nightmare' ? .92 : 1);
    const cone = hasCone ? Vision.castCone(api.grid, (cx + ox) / api.T, (cy + oy) / api.T, aimAngle, .5, coneReach, 40) : null;
    // Mở rộng nhẹ gốc chùm tia quanh vai/tay cầm đèn để không bị thắt cổ chai ở đầu nhân vật
    const perpX = -Math.sin(aimAngle) * 14, perpY = Math.cos(aimAngle) * 14;
    const backX = cx - Math.cos(aimAngle) * 6, backY = cy - Math.sin(aimAngle) * 6;
    const traceCone = (ctx, rays = cone) => {
      ctx.beginPath();
      ctx.moveTo(backX - perpX, backY - perpY);
      for (const ray of rays) ctx.lineTo(cx + Math.cos(ray.angle) * ray.dist * api.T, cy + Math.sin(ray.angle) * ray.dist * api.T);
      ctx.lineTo(backX + perpX, backY + perpY);
      ctx.closePath();
    };

    // Lớp sáng có màu, nhân lên hình: nền gần như đen, mắt quen tối thấy lờ mờ xanh, đèn pin vàng ấm viền mềm
    const gl = api.gl, reachPx = coneReach * api.T;
    gl.globalCompositeOperation = 'source-over';
    gl.fillStyle = '#03050b'; gl.fillRect(0, 0, api.VW, 624);
    gl.globalCompositeOperation = 'lighter';
    const tone = hasCone ? '206,208,226' : api.hero === 'nhien' || api.dark ? '176,190,226' : '255,232,196';
    const near = gl.createRadialGradient(cx, cy, 16, cx, cy, r);
    for (const [at, a] of hasCone ? [[0, .92], [.38, .72], [.62, .4], [.82, .13], [1, 0]] : [[0, 1], [.5, .8], [.82, .3], [1, 0]]) near.addColorStop(at, `rgba(${tone},${a})`);
    gl.fillStyle = near; gl.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (cone) {
      // Nhiều chùm lồng nhau vẽ trên khung nhỏ rồi phóng lên: rìa tia sáng tan dần, không cắt cứng, không thành bậc
      soft.width = Math.ceil(api.VW / SOFT); sg.setTransform(1 / SOFT, 0, 0, 1 / SOFT, 0, 0);
      sg.globalCompositeOperation = 'lighter';
      const beam = sg.createRadialGradient(cx, cy, 10, cx, cy, reachPx);
      for (const [at, k] of [[0, 1], [.45, .86], [.75, .42], [1, 0]]) beam.addColorStop(at, `rgba(255,228,176,${.19 * k})`);
      sg.fillStyle = beam;
      for (let half = .7; half > .2; half -= .07) {
        traceCone(sg, Vision.castCone(api.grid, (cx + ox) / api.T, (cy + oy) / api.T, aimAngle, half, coneReach, Math.round(half * 70)));
        sg.fill();
      }
      gl.imageSmoothingEnabled = true;
      gl.drawImage(soft, 0, 0, soft.width * SOFT, soft.height * SOFT);
    }
    // Chớp: cả gian phòng hiện ra trong tích tắc (chỗ khuất sau tường vẫn tối, che ở bên dưới)
    if (api.flash > 0 && !api.menuMode) { gl.fillStyle = `rgba(120,146,215,${api.flash * (api.outdoors() ? .8 : .42)})`; gl.fillRect(0, 0, api.VW, 624); }

    if (api.shot && api.shot.last) {   // đang quay ai thì người đó cũng được soi
      const sx = api.shot.last[0] * api.T + api.T / 2 - ox, sy = api.shot.last[1] * api.T + api.T / 2 - oy;
      const spot = api.gl.createRadialGradient(sx, sy, 20, sx, sy, 170);
      spot.addColorStop(0, 'rgba(236,226,206,.95)'); spot.addColorStop(.7, 'rgba(236,226,206,.5)'); spot.addColorStop(1, 'rgba(236,226,206,0)');
      api.gl.fillStyle = spot; api.gl.fillRect(0, 0, api.VW, 624);
    }

    api.gl.globalCompositeOperation = 'source-over';
    // Bóng đổ mềm sau bàn học ('D') khi rọi đèn pin tới
    if (cone) {
      const px = cx + ox, py = cy + oy;
      const x0 = Math.max(0, Math.floor((px - reachPx) / api.T)), x1 = Math.ceil((px + reachPx) / api.T);
      const y0 = Math.max(0, Math.floor((py - reachPx) / api.T)), y1 = Math.ceil((py + reachPx) / api.T);
      api.gl.fillStyle = 'rgba(3,5,11,.42)';
      for (let ty = y0; ty <= y1 && ty < api.grid.length; ty++) {
        const row = api.grid[ty] || '';
        for (let tx = x0; tx <= x1 && tx < row.length; tx++) {
          if (!CASTS.includes(row[tx])) continue;
          const dx = (tx + .5) * api.T - px, dy = (ty + .5) * api.T - py, d = Math.hypot(dx, dy);
          if (d < 34 || d > reachPx) continue;
          if (Math.cos(Math.atan2(dy, dx) - aimAngle) < .58) continue;
          const left = tx * api.T - ox, top = ty * api.T - oy, foot = [[left + 4, top + 26], [left + 44, top + 26], [left + 44, top + 42], [left + 4, top + 42]];
          api.gl.save();
          api.gl.beginPath(); api.gl.rect(0, 0, api.VW, 624); api.gl.rect(left, top + 6, api.T, 36); api.gl.clip('evenodd');
          for (const len of [30, 64]) {
            const pts = foot.concat(foot.map(([x, y]) => { const ux = x - cx, uy = y - cy, n = Math.hypot(ux, uy) || 1; return [x + ux / n * len, y + uy / n * len]; }));
            api.gl.beginPath(); hull(pts).forEach(([x, y], i) => api.gl[i ? 'lineTo' : 'moveTo'](x, y)); api.gl.closePath(); api.gl.fill();
          }
          api.gl.restore();
        }
      }
    }

    if (!api.menuMode && !api.shot) shadeUnseen(cx, cy, ox, oy, api.flash > 0 ? api.VW * .62 : Math.max(r, cone ? reachPx * 1.05 : 0));
    api.multiplyLight();
    if (api.menuMode || snuffed) return;

    const warm = api.g.createRadialGradient(cx, cy, 8, cx, cy, r);
    warm.addColorStop(0, hasCone ? 'rgba(150,170,220,.03)' : 'rgba(255,214,150,.08)');
    warm.addColorStop(1, 'rgba(255,214,150,0)');
    api.g.fillStyle = warm; api.g.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Chùm sáng ấm + hạt bụi trôi trong tia đèn pin
    if (cone) {
      api.g.save();
      traceCone(api.g);
      api.g.clip();
      const tint = api.g.createRadialGradient(cx, cy, 10, cx, cy, coneReach * api.T);
      tint.addColorStop(0, 'rgba(255,236,184,.12)');
      tint.addColorStop(.5, 'rgba(255,212,138,.05)');
      tint.addColorStop(1, 'rgba(255,200,120,0)');
      api.g.fillStyle = tint;
      api.g.fillRect(cx - coneReach * api.T, cy - coneReach * api.T, coneReach * api.T * 2, coneReach * api.T * 2);
      for (let i = 0; i < 16; i++) {
        const distK = .16 + ((i * 37) % 100) / 125;
        const angOff = Math.sin(now * .0007 + i * 2.1) * .42;
        const drift = Math.cos(now * .0011 + i * 1.7) * 14;
        const mx = cx + Math.cos(aimAngle + angOff) * (coneReach * api.T * distK) + drift;
        const my = cy + Math.sin(aimAngle + angOff) * (coneReach * api.T * distK) - (now * .012 + i * 9) % 18;
        const alpha = (.22 + .18 * Math.sin(now * .003 + i)) * (1 - distK * .7);
        api.g.fillStyle = `rgba(255,244,210,${alpha.toFixed(2)})`;
        api.g.fillRect(Math.round(mx), Math.round(my), 2, 2);
      }
      api.g.restore();
    }
  }

  // Tối đặc: chỉ hở ra quanh người và chỗ sóng âm vừa lan qua. Sóng đỏ là tiếng chìa khóa của bác Vinh.
  function drawSonar(now, cx, cy, ox, oy) {
    api.waves = api.waves.filter(w => now - w.born < 2300);
    api.gl.globalCompositeOperation = 'source-over';
    api.gl.clearRect(0, 0, api.VW, 624);
    api.gl.fillStyle = 'rgba(2,3,9,.985)'; api.gl.fillRect(0, 0, api.VW, 624);
    api.gl.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => {
      const gr = api.gl.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.72, `rgba(0,0,0,${a * .85})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      api.gl.fillStyle = gr; api.gl.fillRect(x - r, y - r, r * 2, r * 2);
    };
    hole(cx, cy, 80, .92);   // chỗ tay chân chạm tới
    for (const w of api.waves) {
      if (w.red) continue;
      const age = Math.max(0, now - w.born), front = Math.max(1, w.r * Math.min(1, age / 600));
      hole(w.x - ox, w.y - oy, front, .85 * (age < 600 ? 1 : 1 - (age - 600) / 1700));
    }
    api.layGloom();
    api.g.lineWidth = 2;
    for (const w of api.waves) {
      const age = Math.max(0, now - w.born), x = w.x - ox, y = w.y - oy;   // khung hình có thể mang giờ sớm hơn lúc sóng ra đời
      if (w.red) {
        const a = Math.max(0, 1 - age / 1400), front = w.r * Math.min(1, age / 1000);
        api.g.strokeStyle = `rgba(235,70,60,${a * .9})`;
        for (const k of [1, .62]) { api.g.beginPath(); api.g.arc(x, y, front * k + 4, 0, 7); api.g.stroke(); }
        if (a) {   // bóng ông ta ở đúng chỗ vừa phát ra tiếng
          api.g.globalAlpha = a * .75;
          api.g.drawImage(Sprites.actor('thinh', api.dirName(w.dir), { step: 0 }), x - 30, y - 33, 60, 60);
          api.g.globalAlpha = 1;
        }
      } else if (age < 600) {
        api.g.strokeStyle = `rgba(140,185,250,${.5 * (1 - age / 600)})`;
        api.g.beginPath(); api.g.arc(x, y, w.r * (age / 600), 0, 7); api.g.stroke();
      }
    }
  }
  // Góc dưới trái: đang điều khiển ai; Nhiên có thêm thanh tiếng ồn
  function drawBadge() {
    const h = api.sonar ? 62 : 28, y = 582 - h;
    api.g.textAlign = 'left';
    api.g.fillStyle = '#0b0d14eb'; api.g.strokeStyle = '#2d3242'; api.g.lineWidth = 1.5;
    api.g.beginPath(); api.g.roundRect(8, y, 224, h, 4); api.g.fill(); api.g.stroke();
    api.g.fillStyle = '#e3ac4b'; api.g.fillRect(8, y + 4, 3, h - 8);
    api.g.font = 'bold 13px "Segoe UI", sans-serif'; api.g.fillStyle = '#ede6d6'; fillRich(api.g, `👤 Đang điều khiển: ${api.badge}`, 16, y + 19, 18);
    if (!api.sonar) return;
    api.g.font = 'bold 11px "Segoe UI", sans-serif'; api.g.fillStyle = '#b9c2d4'; api.g.fillText('Tiếng ồn', 18, y + 37);
    api.g.fillStyle = '#1b1f2b'; api.g.beginPath(); api.g.roundRect(74, y + 28, 140, 8, 2); api.g.fill();
    if (api.loud > 3) { api.g.fillStyle = api.loud > 55 ? '#e04242' : '#64ce78'; api.g.beginPath(); api.g.roundRect(74, y + 28, 140 * api.loud / 100, 8, 2); api.g.fill(); }
    api.g.fillStyle = '#8fa8d4'; api.g.fillText(api.tx('F  Gõ để nhìn xa · Shift chạy là rất ồn'), 18, y + 54);
  }

  // Khói đen quanh chân phản diện
  function smoke(x, y, now, w) {
    for (let i = 0; i < 12; i++) {
      const p = (now / 1400 + i / 12) % 1;
      api.g.fillStyle = `rgba(6,3,10,${.55 * (1 - p)})`;
      api.g.fillRect(Math.round((x + Math.sin(i * 2.4) * w * (.3 + p * .45)) / 3) * 3 - 6, Math.round((y - p * 24 + (i % 3) * 3) / 3) * 3, 12, 6);
    }
  }
  // Một phản diện: chân đặt đáy ô, mắt được ghi lại để vẽ sáng lên sau bóng tối
  // Bóng kéo theo sau khi quái đang săn: nhớ vài vị trí vừa qua, vẽ mờ dần
  const wake = new WeakMap();
  function drawWake(e, img, left, top, w, h, now) {
    const list = wake.get(e) || [], last = list[list.length - 1];
    if (!last || now - last[2] > 55) { list.push([left, top, now]); if (list.length > 5) list.shift(); wake.set(e, list); }
    list.forEach(([x, y, t], i) => {
      const far = Math.hypot(x - left, y - top);
      if (now - t > 360 || far < 6 || far > 160) return;
      api.g.globalAlpha = .07 + i * .05;
      api.g.drawImage(img, x, y, w, h);
    });
    api.g.globalAlpha = 1;
  }
  function drawMonster(e, px, py, now, ox, oy, ghost) {
    const type = e.look === 'blind' || e.look === 'mirror' ? e.look : 'ke';
    const wind = e.lunge && !e.lunge.dashing, fast = e.hunting || e === api.monster;
    const frame = e.frozen ? 0 : Math.floor(now / (fast ? 110 : 300)) % 4;
    const m = Sprites.monster(type, api.tier(), frame);
    const stunned = e.stunned && now < e.stunned;
    const salt = ghost ? 40 : e === api.twin ? 50 : 0;
    const jitter = wind ? api.rnd60(now, salt + 3) * 10 - 5 : api.rnd60(now, salt + 4) < .1 ? api.rnd60(now, salt + 5) * 6 - 3 : 0;
    const w = m.w * 3, h = m.h * 3 * (wind ? .8 : 1), left = px + 24 - w / 2 + jitter, top = py + 46 - h;
    if (!ghost) { api.reflect(m.c, left, top, w, h, py + 46, e.x, e.y, now); smoke(px + 24, py + 44, now, w); }
    if (fast && !ghost && !stunned && !e.frozen) drawWake(e, m.c, left - jitter, top, w, h, now);
    api.g.globalAlpha = ghost ? .4 : stunned ? .25 + api.rnd60(now, salt + 6) * .3 : .9 + api.rnd60(now, salt + 6) * .1;
    api.g.drawImage(m.c, left, top, w, h);
    api.g.globalAlpha = 1;
    if (!stunned && m.eyeColor && canSee(api.player, e)) for (const [x, y, n] of m.eyes) api.glow.push([left + x * 3 - ox, top + y * h / m.h - oy, n * 3, m.eyeColor]);
  }
  // Bác Vinh: càng khó càng to, mắt đỏ lên
  function drawGuardBody(a, now, ox, oy) {
    const k = { easy: 1, normal: 1.18, nightmare: 1.32 }[api.tier()], dir = api.dirName(api.guard.dir);
    const size = 60 * k, left = api.snap(a.x) + 24 - size / 2, top = api.snap(a.y) + 51 - size;
    api.g.drawImage(Sprites.actor('thinh', dir, api.poseOf(api.guard, a, now)), left, top, size, size);
    if (api.tier() !== 'easy' && dir !== 'up' && api.dist(api.guard) <= 7 && canSee(api.player, api.guard))
      for (const x of dir === 'down' ? [8, 11] : [dir === 'right' ? 12 : 7]) api.glow.push([left + x * 3 * k - ox, top + 7 * 3 * k - oy, 3, '#ff3a3a']);
  }
  // Mức Ác mộng: đêm xuống là trường đầy vết cào
  function drawCurse() {
    const x0 = Math.max(0, Math.floor(api.camX)), y0 = Math.floor(api.camY);
    api.g.strokeStyle = 'rgba(110,8,18,.75)'; api.g.lineWidth = 3;
    api.g.beginPath();
    for (let y = y0; y <= y0 + 13 && y < api.H(); y++) for (let x = x0; x <= x0 + Math.ceil(api.VW / api.T) && x < api.W(); x++) {
      const n = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (n % 23) continue;
      for (let i = 0; i < 3; i++) { const sx = x * api.T + 8 + i * 11 + (n % 7), sy = y * api.T + 8 + (n % 11); api.g.moveTo(sx, sy); api.g.lineTo(sx + 9, sy + 27); }
    }
    api.g.stroke();
  }


  return { canSee, drawBadge, drawCurse, drawGuardBody, drawMonster, drawNight, drawSonar, sightPath };
}
