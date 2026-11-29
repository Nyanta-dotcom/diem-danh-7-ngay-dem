// Bạn đồng hành: đi theo, kỹ năng riêng, bị kéo đi và cứu lại, đưa thuốc
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { Campus } from '../world/campus.js';
import { SOUNDS } from '../audio/audio.js';
import { rand } from '../logic/rng.js';

export function createCompanion(api) {
  // ---------- Bạn đồng hành ----------
  function setCompanion(look, name) {
    if (!look) api.giveUpCaptive();
    api.comp = look ? { look, name, x: api.player.x, y: api.player.y, id: 'comp', lastWarn: 0 } : null;
  }
  function backOff() {
    if (!api.stalker) return;
    const t = api.farTile();
    if (t) [api.stalker.x, api.stalker.y] = t;
    api.stalker.stunned = performance.now() + 3000;
    api.stalker.memory = 0;
    api.stalker.lunge = null;
    api.twin = null; api.twinAt = 0;
    api.setHunting(false);
  }
  function loseCompanion() {
    if (api.cheat.god) return;
    SOUNDS.scare(); api.redFlash = 1;
    if (api.comp.shield) {
      api.comp.shield = false;
      api.toast(`${api.comp.name} vùng ra được nhờ hộp thuốc bạn đưa!`, 3500);
      backOff();
      return;
    }
    // Bị kéo đi: còn 25 giây để chạy tới kéo lại
    const zone = api.campusMode ? api.curZone : null;
    const spots = api.freeFloor(api.grid, (x, y) => (!zone || Campus.zoneAt(x, y) === zone) && api.dist({ x, y }) >= 4 && api.dist({ x, y }) <= 9
      && !!api.pathStep(api.player, { x, y }));
    if (!spots.length) { api.state.lost = [...(api.state.lost || []), api.comp.name]; api.toast(`${api.comp.name} bị kéo vào bóng tối!`, 4000); }
    else {
      const [x, y] = api.takeAny(spots);
      api.captive = { look: api.comp.look, name: api.comp.name, left: 25000 };
      api.ents.push({ id: 'captive', name: `${api.comp.name} (đang bị kéo đi!)`, look: api.comp.look, x, y, captive: true });
      api.toast(`${api.comp.name} bị kéo đi! Chạy tới và bấm E trong 25 giây!`, 4500);
    }
    api.comp = null;
    backOff();
  }
  function rescue(e) {
    api.ents = api.ents.filter(x => x !== e);
    api.comp = { look: api.captive.look, name: api.captive.name, x: api.player.x, y: api.player.y, id: 'comp', lastWarn: 0 };
    api.toast(`Bạn kéo ${api.captive.name} lại được!`, 3000);
    api.captive = null;
    SOUNDS.ok();
  }
  // Kỹ năng riêng của từng người (phím T)
  const SKILLS = {
    phu: ['Nghe ngóng', () => {
      if (!api.stalker && !api.guard) { api.toast('Phú: Im ắng lắm, chưa thấy gì.'); return false; }
      api.senseUntil = performance.now() + 7000;
      api.toast('Phú: Suỵt... nó ở đằng kia. (thấy được vị trí 7 giây)', 3000);
      return true;
    }],
    phuc: ['Cạy tủ', () => {
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'LCBDS'.includes((api.grid[api.player.y + dy] || '')[api.player.x + dx] || '#'))) {
        api.toast('Phúc: Đứng cạnh tủ, bàn hay buồng nào đó tao mới cạy được.'); return false;
      }
      const roll = rand();
      if (roll < .34 && (api.items().can || 0) < api.CAN_MAX) { api.items().can = (api.items().can || 0) + 1; api.toast('Phúc cạy ra được một lon rỗng 🥫.'); }
      else if (roll < .67) { api.items().med++; api.toast('Phúc cạy ra được một hộp thuốc 💊.'); }
      else { api.state.battery = Math.min(100, (api.state.battery ?? 0) + 40); api.toast('Phúc cạy ra được pin 🔋 (+40).'); }
      SOUNDS.open();
      return true;
    }],
    loc: ['Ném đá', () => {
      const threat = api.guard || api.stalker;
      if (!threat) { api.toast('Lộc: Có ai đâu mà dụ.'); return false; }
      const spots = api.freeFloor(api.grid, (x, y) => api.dist({ x, y }) >= 5 && Math.abs(x - threat.x) + Math.abs(y - threat.y) <= 11);
      if (!spots.length) { api.toast('Lộc: Không có chỗ ném.'); return false; }
      spots.sort((a, b) => api.dist({ x: b[0], y: b[1] }) - api.dist({ x: a[0], y: a[1] }));
      const [x, y] = spots[0];
      api.lure = { x, y, until: performance.now() + 5500 };
      SOUNDS.clang();
      api.toast('Lộc ném đá về phía xa. Đi ngay!', 2500);
      return true;
    }],
  };
  function skill() {
    if (!api.comp || !SKILLS[api.comp.look]) { api.toast('Không có ai đi cùng để nhờ.'); return; }
    const wait = Math.ceil((api.skillAt - performance.now()) / 1000);
    if (wait > 0) { api.toast(`${api.comp.name} cần nghỉ thêm ${wait} giây.`); return; }
    if (SKILLS[api.comp.look][1]()) api.skillAt = performance.now() + 25000;
  }
  function giveMed() {
    if (!api.comp) { api.toast('Không có ai đi cùng.'); return; }
    if (api.comp.shield) { api.toast(`${api.comp.name} đã có thuốc phòng thân.`); return; }
    if (!api.items().med) { api.toast('Không còn thuốc 💊 để đưa.'); SOUNDS.bad(); return; }
    api.items().med--;
    api.comp.shield = true;
    SOUNDS.ok();
    api.toast(`Bạn đưa thuốc cho ${api.comp.name}: nếu bị tóm, ${api.comp.name} sẽ thoát được một lần.`, 3500);
  }

  function waitFor(ids, text, limit) {
    api.objBase = text;
    api.targets = ids;
    api.deadline = null;
    return new Promise((resolve, reject) => {
      const finish = v => { api.deadline = null; resolve(v); };
      api.waiting = { ids, resolve: finish, reject: err => { api.deadline = null; reject(err); } };
      if (limit) api.deadline = { box: limit, label: limit.label || 'Còn', done: () => { api.waiting = null; api.targets = []; api.objective(''); finish('timeout'); } };
      api.refreshObjective();
      if (ids.includes('push')) setTimeout(api.checkPlates, 50);   // có thể đã đẩy xong từ trước
    });
  }


  return { SKILLS, backOff, giveMed, loseCompanion, rescue, setCompanion, skill, waitFor };
}
