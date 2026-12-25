// Bản đồ nhỏ góc màn hình và bản đồ trường (M / Tab)
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { Campus } from '../world/campus.js';
import { iconCanvas } from './icons.js';

export function createMinimap(api) {
  // ---------- Bản đồ nhỏ ----------
  function buildMini(scale) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(api.W() * scale); c.height = Math.ceil(api.H() * scale);
    const x = c.getContext('2d');
    if (api.campusMode && api.bg) {   // bản đồ trường: thu nhỏ chính hình nền thật
      x.imageSmoothingQuality = 'high';
      x.drawImage(api.bg, 0, 0, c.width, c.height);
      x.fillStyle = 'rgba(8,10,20,.34)'; x.fillRect(0, 0, c.width, c.height);
    } else for (let j = 0; j < api.H(); j++) for (let i = 0; i < api.W(); i++) {
      const ch = api.grid[j][i], z = api.campusMode ? Campus.zoneAt(i, j) : null;
      x.fillStyle = ch === '.' ? (z ? Campus.ZONES[z].color : '#7a746a') : ch === '#' ? '#0c0a10' : '#2a2430';
      x.fillRect(Math.floor(i * scale), Math.floor(j * scale), Math.ceil(scale), Math.ceil(scale));
    }
    // Chỗ trốn: hình thoi xanh có viền. Cửa khóa: ổ khóa
    for (const e of api.ents) if (e.hide) {
      const cx = (e.x + .5) * scale, cy = (e.y + .5) * scale;
      for (const [r, c2] of [[6, '#06140c'], [4.2, '#46e88a']]) { x.fillStyle = c2; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.fill(); }
    }
    for (const e of api.ents) if (e.lock) { x.fillStyle = '#b51e28'; x.beginPath(); x.arc((e.x + .5) * scale, (e.y + .5) * scale, 10, 0, 7); x.fill(); x.drawImage(iconCanvas('🔒'), (e.x + .5) * scale - 8, (e.y + .5) * scale - 8.5, 16, 16); }
    if (api.campusMode) {
      // Tên sông, tên đường: để biết trường quay mặt về đâu
      const side = (str, cx, cy, turn, color, size) => { x.save(); x.translate(cx * scale, cy * scale); x.rotate(turn); x.font = `italic bold ${Math.round(scale * size)}px "Segoe UI", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeStyle = '#05070ed0'; x.strokeText(str, 0, 0); x.fillStyle = color; x.fillText(str, 0, 0); x.restore(); };
      side('SÔNG HÀN', 1.5, 13, -Math.PI / 2, '#8fc4ff', 1.5); side('đường Bến Sông', 4.6, 24, -Math.PI / 2, '#f0e6c8', 1.15);
      side('đường Hoa Phượng', 16, .95, 0, '#f0e6c8', 1.15); side('Cổng trường', 36, .95, 0, '#ffd24a', 1.15); side('Cổng phụ', 5.7, 34, -Math.PI / 2, '#ffd24a', 1);
      x.font = `bold ${Math.max(8, Math.round(scale * 1.9))}px "Segoe UI", sans-serif`; x.textAlign = 'center';
      for (const z of Object.values(Campus.ZONES)) {
        // Bảng tên phòng, phòng đang đứng viền vàng
        const cx = (z.ox + 10) * scale, cy = (z.oy + 2.6) * scale, w = x.measureText(z.short).width + 18, h = scale * 2.7;
        const here = api.player.x >= z.ox && api.player.x < z.ox + 20 && api.player.y >= z.oy && api.player.y < z.oy + 13;
        x.fillStyle = here ? '#e3ac4b' : '#0a0c14d8'; x.fillRect(Math.round(cx - w / 2), Math.round(cy - h / 2), Math.round(w), Math.round(h));
        x.fillStyle = here ? '#fff2cc' : '#4a5268'; x.fillRect(Math.round(cx - w / 2), Math.round(cy - h / 2), Math.round(w), 1);
        if (here) { x.strokeStyle = '#e3ac4b'; x.lineWidth = 2; x.strokeRect(z.ox * scale + 2, z.oy * scale + 2, 20 * scale - 4, 13 * scale - 4); }
        x.fillStyle = here ? '#1a1206' : '#f2ead8'; x.textBaseline = 'middle'; x.fillText(z.short, cx, cy + 1); x.textBaseline = 'alphabetic';
      }
    }
    return c;
  }
  // Nút radar nhỏ ở góc dưới phải: chấm vàng chỉ hướng mục tiêu, bấm Tab để mở bản đồ
  const RADAR = { x: 902, y: 564, r: 46 };   // điện thoại: fitTouch() dời sang trái cột nút
  function drawRadar(now) {
    const { x, y, r } = RADAR;
    const circle = (rr, fill, stroke, width = 1) => {
      api.g.beginPath(); api.g.arc(x, y, rr, 0, 7);
      if (fill) { api.g.fillStyle = fill; api.g.fill(); }
      if (stroke) { api.g.strokeStyle = stroke; api.g.lineWidth = width; api.g.stroke(); }
    };
    api.g.save();
    circle(r + 5, '#140a0cd8', '#4a1a20', 5);
    circle(r, '#0b1a10ee', '#7a3a34', 2);
    // Vệt quét: càng gần tia chính càng sáng
    const a = now / 700;
    for (let i = 0; i < 14; i++) {
      api.g.fillStyle = `rgba(80,230,120,${.2 * (1 - i / 14)})`;
      api.g.beginPath(); api.g.moveTo(x, y); api.g.arc(x, y, r - 2, a - (i + 1) * .09, a - i * .09); api.g.closePath(); api.g.fill();
    }
    for (const k of [.28, .52, .76]) circle(r * k, null, '#2f7a4a90');
    api.g.strokeStyle = '#2f7a4a90';
    api.g.beginPath(); api.g.moveTo(x - r, y); api.g.lineTo(x + r, y); api.g.moveTo(x, y - r); api.g.lineTo(x, y + r); api.g.stroke();
    api.g.strokeStyle = '#b8ffc8'; api.g.lineWidth = 2; api.g.setLineDash([3, 2]);
    api.g.beginPath(); api.g.moveTo(x, y); api.g.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); api.g.stroke();
    api.g.setLineDash([]);
    // Chấm vàng: hướng mục tiêu. Ô đỏ ở giữa: người chơi
    for (const e of api.ents) if (api.targets.includes(e.id) && !e.quiet) {
      const dx = e.x - api.player.x, dy = e.y - api.player.y, ang = Math.atan2(dy, dx), d = Math.min(r - 7, Math.hypot(dx, dy) * 1.8);
      const size = 6 + Math.round(Math.sin(now / 180));
      api.g.fillStyle = '#ffd24a'; api.g.fillRect(x + Math.cos(ang) * d - size / 2, y + Math.sin(ang) * d - size / 2, size, size);
    }
    drawRadarFoes(now, a);
    api.g.fillStyle = '#ffffff'; api.g.fillRect(x - 3, y - 3, 6, 6);   // người chơi
    // Nhãn phím (màn cảm ứng thì không có)
    if (api.TOUCH) { api.g.restore(); return; }
    api.g.fillStyle = '#171019'; api.g.strokeStyle = '#8a7a6a'; api.g.lineWidth = 1.5;
    api.g.beginPath(); api.g.roundRect(x + r - 16, y + r - 15, 24, 22, 5); api.g.fill(); api.g.stroke();
    api.g.font = 'bold 13px Consolas, monospace'; api.g.textAlign = 'center'; api.g.fillStyle = '#ffe3a0'; api.g.fillText('M', x + r - 4, y + r + 1);
    api.g.restore();
  }
  // Kẻ đang săn trong vòng 14 ô. Mỗi loại một dấu: đỏ Kẻ Điểm Danh, tím Tiếng gõ, xanh lơ Bóng trong gương, ô cam bác Vinh.
  const FOE_DOT = { ke: '#ff3a3a', blind: '#c77dff', mirror: '#5fe8ff', guard: '#ff9a1f' };
  function drawRadarFoes(now, sweep) {
    const { x, y, r } = RADAR, reach = 14, k = (r - 7) / reach, turn = Math.PI * 2;
    const foes = [api.stalker, api.twin, api.monster, api.guard].filter(Boolean).map(w => ({ w, x: w.x, y: w.y,
      kind: w === api.guard ? 'guard' : w.look === 'blind' || w.look === 'mirror' ? w.look : 'ke' }));
    // Ảo ảnh của Bóng trong gương cũng lên radar, để nó vẫn lừa được người chơi
    if (api.stalker && api.stalker.type === 'mirror' && api.stalker.hunting && api.tier() !== 'easy' && api.beam <= 0)
      foes.push({ w: api.stalker, x: 2 * api.player.x - api.stalker.x, y: 2 * api.player.y - api.stalker.y, kind: 'mirror' });
    for (const foe of foes) {
      const dx = foe.x - api.player.x, dy = foe.y - api.player.y;
      if (Math.hypot(dx, dy) > reach) continue;
      const px = x + dx * k, py = y + dy * k, angry = foe.w.hunting || foe.w === api.monster;
      const since = ((sweep - Math.atan2(dy, dx)) % turn + turn) % turn;   // tia quét qua bao lâu rồi
      api.g.globalAlpha = angry ? 1 : Math.max(.45, 1 - since / 5);
      api.g.fillStyle = FOE_DOT[foe.kind];
      if (foe.kind === 'guard') api.g.fillRect(px - 4.5, py - 4.5, 9, 9);
      else { api.g.beginPath(); api.g.arc(px, py, 5, 0, 7); api.g.fill(); }
      if (angry) {   // đã phát hiện bạn: vòng đỏ lan ra
        const pulse = (now % 600) / 600;
        api.g.strokeStyle = `rgba(255,60,60,${1 - pulse})`; api.g.lineWidth = 2;
        api.g.beginPath(); api.g.arc(px, py, 5 + pulse * 9, 0, 7); api.g.stroke();
      }
      api.g.globalAlpha = 1;
    }
  }
  function drawMiniMarks(x, left, top, scale, now) {
    x.fillStyle = '#ffd24a';
    for (const e of api.ents) if (api.targets.includes(e.id) && !e.quiet) {
      const r = Math.max(3, scale) + Math.sin(now / 200);
      x.fillRect(left + (e.x + .5) * scale - r / 2, top + (e.y + .5) * scale - r / 2, r, r);
    }
    // Người chơi: chấm trắng viền xanh, có vòng lan ra
    const px = left + (api.player.x + .5) * scale, py = top + (api.player.y + .5) * scale, wave = now % 1400 / 1400;
    x.strokeStyle = `rgba(90,160,255,${1 - wave})`; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 6 + wave * 14, 0, 7); x.stroke();
    x.fillStyle = '#ffffff'; x.strokeStyle = '#1f6aff'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 5.5, 0, 7); x.fill(); x.stroke();
  }
  // Phím Tab: xem bản đồ trường cỡ lớn
  function showSchoolMap() {
    const p = api.openPanel('🗺 BẢN ĐỒ TRƯỜNG   ·   bấm M hoặc Tab để đóng');
    p.dataset.toggle = 'Tab';
    api.hubTabs(p, 'map');
    const scale = Math.min(660 / api.W(), 429 / api.H()), base = buildMini(scale);
    const c = document.createElement('canvas');
    c.width = base.width; c.height = base.height;
    c.style.cssText = 'width:100%;max-width:660px;display:block;margin:8px auto;border:1px solid #3a4258;box-shadow:0 0 0 4px #0a0c14,0 0 0 5px #2a3040';
    const x = c.getContext('2d');
    const tick = now => { x.drawImage(base, 0, 0); drawMiniMarks(x, 0, 0, scale, now); if (c.isConnected && p.style.display === 'block') requestAnimationFrame(tick); };
    p.appendChild(c);
    tick(performance.now());
    p.appendChild(api.mk('div', 'muted', 'Chấm trắng: bạn · Ô vàng: mục tiêu · Ổ khóa đỏ: cửa đang khóa · Thoi xanh: chỗ trốn'));
    api.addClose(p, api.closePanel);
  }

  // Manh mối phụ: không bắt buộc, kể thêm chuyện, ghi vào sổ tay
  function sideClue(e) {
    api.state.sides = api.state.sides || [];
    const fresh = !api.state.sides.includes(e.id);
    if (fresh) {
      api.state.sides.push(e.id);
      api.state.notes = api.state.notes || [];
      api.state.notes.push(`Manh mối phụ — ${e.name}: ${e.side}`);
      api.refreshHud();
    }
    api.say('', `🔎 ${e.name}\n${e.side}${fresh ? `\n(Manh mối phụ ${api.state.sides.length}/${Campus.SIDE_TOTAL})` : ''}`);
  }


  return { RADAR, drawRadar, showSchoolMap, sideClue };
}
