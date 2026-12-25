// Nín thở khi bị lục chỗ trốn: bắt đầu, nhận phím, vẽ. Luật trúng trượt ở src/logic/breath.js
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { iconCanvas } from '../ui/icons.js';
import balance from '../data/balance.json' with { type: 'json' };
import * as Breath from '../logic/breath.js';
import { BREATHS } from '../logic/breath.js';
import { SOUNDS, tone } from '../audio/audio.js';
import { rand } from '../logic/rng.js';

export function createBreath(api) {
  // ---------- Nín thở: bị lục chỗ trốn ----------
  // Bị lục chỗ trốn: mỗi lần một trò khác. bar = thanh lực, rings = vòng củ hành, arrows = bấm mũi tên.
  // Chỉnh cho người chơi khoảng 18 tuổi. Cặp số là [lần đầu, lần cuối]: lần sau khó hơn lần trước.
  // need: số lần phải trúng (mức Vừa thêm một từ đêm 5); spare: được sai mấy lần; ready: lúc chuẩn bị (ms); limit: hết giờ (ms)
  // half: nửa vùng xanh (vòng tròn thì tính theo cả vòng); ms: vạch chạy hết thanh, chấm chạy hết một vòng
  const BREATH = balance.breath;
  let lastBreath = '';
  function startBreath(kind) {
    api.held.clear();
    const left = BREATHS.filter(b => b !== lastBreath);
    lastBreath = BREATHS.includes(kind) ? kind : left[rand() * left.length | 0];
    const rule = BREATH[api.tier()], need = rule.need + (api.nightNo() >= (balance.breathHarderFromNight[api.tier()] ?? 99) ? 1 : 0);
    api.holding = Breath.newRound(lastBreath, rule, need);
    Breath.nextStage(api.holding, rand);
    SOUNDS.knock(2);
  }
  const breathPos = () => Breath.barPos(api.holding);
  // Mỗi khung hình: vạch, chấm chạy (càng về sau càng nhanh) và đồng hồ
  function breathTick(dt) {
    const ev = Breath.tick(api.holding, dt);
    if (ev === 'miss') breathResult(false);
    else if (ev === 'timeout') endBreath(false);
  }
  function breathResult(good) {
    const out = Breath.result(api.holding, good);
    if (good) tone(330 + api.holding.hits * 60, .2, 'sine', .08); else SOUNDS.bad();
    if (out === 'win') endBreath(true);
    else if (out === 'lose') endBreath(false);
    else if (out === 'next') Breath.nextStage(api.holding, rand);
  }
  function breathPress() {
    const hit = Breath.press(api.holding);
    if (hit !== null) breathResult(hit);
  }
  function breathArrow(code) {
    const key = { KeyA: 'ArrowLeft', KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyD: 'ArrowRight' }[code] || code;
    const out = Breath.arrow(api.holding, key);
    if (out === 'wrong') breathResult(false);
    else if (out === 'step') SOUNDS.blip();
    else if (out === 'done') { SOUNDS.blip(); breathResult(true); }
  }
  // Bốn nút mũi tên vẽ trên khung, bấm chuột hay chạm đều được
  const PAD_KEYS = Breath.ARROWS;
  const padBox = i => ({ x: api.VW / 2 - 202 + i * 104, y: 412, w: 92, h: 82 });
  function breathPointer(ev) {
    if (api.holding.kind !== 'arrows') return breathPress();
    const r = api.cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * api.VW, y = (ev.clientY - r.top) / r.height * 624;
    const i = PAD_KEYS.findIndex((_, n) => { const b = padBox(n); return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; });
    if (i >= 0) breathArrow(PAD_KEYS[i]);
  }
  function endBreath(ok) {
    api.holding = null;
    api.breathAfter = performance.now() + 7000;
    if (ok) {
      // Nó không bị dời đi: đứng nghe ngóng rồi đi tiếp, và không lục lại chỗ này nữa
      api.passBy();
      api.toast('Nó không thấy bạn... Chờ nó đi xa rồi hãy ra.', 3500);
      return;
    }
    api.hidden = false;
    api.hurtUntil = 0;
    api.toast('Bạn thở hắt ra. Cánh tủ bật mở!', 2500);
    api.hurt();
  }
  function drawArrow(x, y, size, key, color) {
    api.g.save();
    api.g.translate(x, y);
    api.g.rotate({ ArrowUp: 0, ArrowRight: Math.PI / 2, ArrowDown: Math.PI, ArrowLeft: -Math.PI / 2 }[key]);
    api.g.fillStyle = color;
    api.g.beginPath();
    api.g.moveTo(0, -size); api.g.lineTo(size, 0); api.g.lineTo(size * .42, 0); api.g.lineTo(size * .42, size);
    api.g.lineTo(-size * .42, size); api.g.lineTo(-size * .42, 0); api.g.lineTo(-size, 0);
    api.g.closePath(); api.g.fill();
    api.g.restore();
  }
  function drawBreath() {
    const h = api.holding, cx = api.VW / 2, hot = h.flash > .1 ? '#6ada7a' : h.flash < -.1 ? '#c0282d' : '#2f9a5a';
    const now = performance.now(), fog = api.g.createRadialGradient(cx, 340, 60, cx, 340, 430);
    fog.addColorStop(0, 'rgba(16,14,26,.8)'); fog.addColorStop(1, 'rgba(0,0,0,.94)');
    api.g.fillStyle = fog; api.g.fillRect(0, 0, api.VW, 624);
    api.g.textAlign = 'center'; api.g.font = 'bold 20px "Segoe UI", sans-serif'; api.g.fillStyle = '#ffe3a0';
    api.g.fillText('Nó đang đứng ngay ngoài chỗ trốn. NÍN THỞ!', cx, 92);
    const how = { bar: 'Bấm E / Space khi vạch trắng nằm trong vùng xanh', rings: 'Bấm E / Space khi chấm trắng đi vào cung xanh',
      arrows: api.TOUCH ? 'Chạm các mũi tên theo đúng thứ tự' : 'Bấm các phím mũi tên theo đúng thứ tự' }[h.kind];
    api.g.font = '19px "Segoe UI", sans-serif'; api.g.fillStyle = '#f2e8d8';
    api.g.fillText(api.tx(how), cx, 124);
    api.g.font = '15px "Segoe UI", sans-serif'; api.g.fillStyle = '#b8aca0';
    api.g.fillText(`Trúng ${h.hits}/${h.need}  ·  còn được sai ${h.rule.spare - h.miss} lần`, cx, 150);
    const note = h.wait > 0 ? ['Chuẩn bị...', '#ffe3a0'] : h.flash > .25 ? ['Trúng rồi!', '#8af09a'] : h.flash < -.25 ? ['Trượt. Thử lại!', '#ff7a6a'] : null;
    if (note) { api.g.font = 'bold 22px "Segoe UI", sans-serif'; api.g.fillStyle = note[1]; api.g.fillText(note[0], cx, 182); }
    if (h.kind === 'bar') {
      const y = 330, w = 420, x = cx - w / 2;
      api.g.fillStyle = '#2a1e28'; api.g.fillRect(x, y, w, 30);
      api.g.fillStyle = hot; api.g.fillRect(x + w * (h.mid - h.half), y, w * h.half * 2, 30);
      api.g.fillStyle = '#ffffff'; api.g.fillRect(x + w * breathPos() - 3, y - 7, 6, 44);
    } else if (h.kind === 'rings') {
      // Củ hành: mỗi lớp một vòng, trúng thì chui vào lớp trong, nhỏ hơn và nhanh hơn
      const cy = 362, radius = i => 150 - i * (100 / Math.max(1, h.need - 1));
      api.g.lineWidth = 15;
      for (let i = 0; i < h.need; i++) {
        api.g.strokeStyle = i < h.hits ? '#1f4a30' : i === h.hits ? '#4a3648' : '#241a26';
        api.g.beginPath(); api.g.arc(cx, cy, radius(i), 0, Math.PI * 2); api.g.stroke();
      }
      const r = radius(h.hits), arc = h.half * Math.PI * 2;
      api.g.save(); api.g.shadowColor = hot; api.g.shadowBlur = 16;
      api.g.strokeStyle = hot; api.g.beginPath(); api.g.arc(cx, cy, r, h.mid - arc, h.mid + arc); api.g.stroke();
      api.g.restore();
      const beat = 44 * (1 + .16 * Math.max(0, Math.sin(now / 130)));   // tim đập giữa vòng
      api.g.drawImage(iconCanvas('❤'), cx - beat / 2, cy - beat / 2, beat, beat);
      api.g.fillStyle = '#ffffff';
      api.g.beginPath(); api.g.arc(cx + Math.cos(h.angle) * r, cy + Math.sin(h.angle) * r, 10, 0, Math.PI * 2); api.g.fill();
    } else {
      const n = h.keys.length, step = 62, start = cx - (n - 1) * step / 2;
      h.keys.forEach((key, i) => {
        api.g.fillStyle = i < h.done ? '#1f5a34' : i === h.done ? '#6a4a1a' : '#241a26';
        api.g.beginPath(); api.g.roundRect(start + i * step - 27, 215, 54, 54, 8); api.g.fill();
        drawArrow(start + i * step, 242, 17, key, i < h.done ? '#8af09a' : '#ffe3a0');
      });
      const w = 420, share = Math.max(0, h.left / h.limit);
      api.g.fillStyle = '#2a1e28'; api.g.fillRect(cx - w / 2, 300, w, 12);
      api.g.fillStyle = share < .3 ? '#ff4a3a' : '#ffb347'; api.g.fillRect(cx - w / 2, 300, w * share, 12);
      PAD_KEYS.forEach((key, i) => {
        const b = padBox(i);
        api.g.fillStyle = '#2a1820'; api.g.strokeStyle = h.flash < -.1 ? '#ff4a3a' : '#ffb347'; api.g.lineWidth = 2;
        api.g.beginPath(); api.g.roundRect(b.x, b.y, b.w, b.h, 12); api.g.fill(); api.g.stroke();
        drawArrow(b.x + b.w / 2, b.y + b.h / 2, 24, key, '#ffe3a0');
      });
    }
  }



  return { breathArrow, breathPointer, breathPress, breathTick, drawBreath, startBreath };
}
