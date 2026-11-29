// Bản đồ nhỏ góc màn hình và bản đồ trường (M / Tab)
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { Campus } from '../world/campus.js';

export function createMinimap(api) {
  // ---------- Bản đồ nhỏ ----------
  function buildMini(scale) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(api.W() * scale); c.height = Math.ceil(api.H() * scale);
    const x = c.getContext('2d');
    for (let j = 0; j < api.H(); j++) for (let i = 0; i < api.W(); i++) {
      const ch = api.grid[j][i], z = api.campusMode ? Campus.zoneAt(i, j) : null;
      x.fillStyle = ch === '.' ? (z ? Campus.ZONES[z].color : '#7a746a') : ch === '#' ? '#0c0a10' : '#2a2430';
      x.fillRect(Math.floor(i * scale), Math.floor(j * scale), Math.ceil(scale), Math.ceil(scale));
    }
    for (const e of api.ents) if (e.hide) { x.fillStyle = '#3ce07a'; x.fillRect(e.x * scale, e.y * scale, scale, scale); }
    for (const e of api.ents) if (e.lock) { x.fillStyle = '#ff3030'; x.fillRect(e.x * scale - 1, e.y * scale - 1, scale + 2, scale + 2); }
    if (api.campusMode) {
      x.font = `bold ${Math.max(8, Math.round(scale * 2.7))}px "Segoe UI", sans-serif`; x.textAlign = 'center';
      for (const z of Object.values(Campus.ZONES)) {
        x.fillStyle = '#000000a0';
        x.fillText(z.short, (z.ox + 10) * scale + 1, (z.oy + 7) * scale + 1);
        x.fillStyle = '#f2ead8';
        x.fillText(z.short, (z.ox + 10) * scale, (z.oy + 7) * scale);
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
    x.fillStyle = '#ffffff';
    x.strokeStyle = '#2a7aff'; x.lineWidth = 2;
    x.beginPath(); x.arc(left + (api.player.x + .5) * scale, top + (api.player.y + .5) * scale, Math.max(4, scale * .8), 0, 7); x.fill(); x.stroke();
  }
  // Phím Tab: xem bản đồ trường cỡ lớn
  function showSchoolMap() {
    const p = api.openPanel('🗺 BẢN ĐỒ TRƯỜNG   ·   bấm M hoặc Tab để đóng');
    p.dataset.toggle = 'Tab';
    api.hubTabs(p, 'map');
    const scale = Math.min(660 / api.W(), 429 / api.H()), base = buildMini(scale);
    const c = document.createElement('canvas');
    c.width = base.width; c.height = base.height;
    c.style.cssText = 'width:100%;max-width:660px;display:block;margin:8px auto';
    const x = c.getContext('2d');
    x.drawImage(base, 0, 0);
    drawMiniMarks(x, 0, 0, scale, performance.now());
    p.appendChild(c);
    p.appendChild(api.mk('div', 'muted', 'Chấm trắng xanh: bạn · Ô vàng: mục tiêu · Ô đỏ: cửa đang khóa · Ô xanh lá: chỗ trốn'));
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
