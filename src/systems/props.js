// Đẩy thùng, cầu dao, lối tắt, phòng bí mật, màn rượt đuổi theo kịch bản
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { Sprites } from '../world/sprites.js';
import { Campus } from '../world/campus.js';
import { Story } from '../story/story.js';
import { SOUNDS, setMood, wantedMood } from '../audio/audio.js';

export function createProps(api) {
  // ---------- Đẩy thùng, cầu dao, phòng bí mật ----------
  function checkPlates() {
    if (!api.waiting || !api.waiting.ids.includes('push')) return;
    const plates = api.ents.filter(e => e.plate);
    if (!plates.length || !plates.every(p => api.ents.some(b => b.push && b.x === p.x && b.y === p.y))) return;
    const { resolve } = api.waiting;
    api.waiting = null; api.targets = []; api.objective('');
    SOUNDS.ok();
    resolve('push');
  }
  function resetCrates() {
    for (const b of api.ents) if (b.push && b.home) [b.x, b.y] = b.home;
    SOUNDS.knock(2);
    api.toast('Đã kéo các thùng về chỗ cũ.');
  }
  function updateEnt(id, change) { const e = api.ents.find(x => x.id === id); if (e) Object.assign(e, change); }
  // Bật đèn một khu
  // zone = 'all': cả trường
  function lightZone(zone, lit = true) {
    for (const z of zone === 'all' ? Object.keys(Campus.ZONES) : [zone]) api.zoneNight[z] = !lit;
    if (!api.campusMode) return;
    api.bg = Sprites.campus(Story.MAPS, api.nightOf);
    if (zone === 'all' || api.curZone === zone) { api.night = !lit; if (!(api.stalker && api.stalker.hunting)) setMood(api.danger() ? 'night' : 'day'); }
    if (lit) api.flash = .6;
  }

  // Phòng bí mật sau kệ sách thư viện: mở khi đủ manh mối phụ. Cảnh đang chơi được giữ nguyên.
  let secretBack = null;
  // Có điện lại: phản diện tan biến, hết bị săn cho tới cảnh sau
  function calmDown() {
    api.huntZones = []; api.stalker = null; api.spawnAt = 0; api.hidden = false;
    api.calmThreats();
    api.redFlash = 0;
    setMood(api.night ? 'night' : 'day');
  }

  function openSecret() {
    if (api.captive) { api.toast('Cứu bạn trước đã!'); return; }
    const found = (api.state.sides || []).length;
    if (found < Campus.SIDE_TOTAL) {
      api.say('', `📚 Kệ sách này đặt lệch, có gió lạnh lùa ra từ khe phía sau.\nTrên gáy kệ khắc: "Ai nhớ đủ chuyện cũ thì được vào."\n(Manh mối phụ: ${found}/${Campus.SIDE_TOTAL} — đi khắp trường tìm thêm)`);
      return;
    }
    secretBack = { grid: api.grid, bg: api.bg, ents: api.ents, campusMode: api.campusMode, mapName: api.mapName, night: api.night, huntZones: api.huntZones, targets: api.targets, curZone: api.curZone, comp: api.comp, guard: api.guard, x: api.player.x, y: api.player.y };
    const first = !(api.state.flags && api.state.flags.secret);
    api.state.flags = api.state.flags || {};
    api.state.flags.secret = true;
    api.campusMode = false; api.mapName = 'secret'; api.grid = Story.MAPS.secret; api.night = false; api.curZone = null;
    api.bg = Sprites.map('secret', api.grid, false);
    api.ents = [
      { id: 'sletter', kind: 'paper', name: 'Lá thư trên bàn', x: 9, y: 5, on: 'D', line: Story.SECRET_LETTER },
      { id: 'sexit', kind: 'door', name: 'Quay ra', x: 9, y: 7, exit: true },
    ];
    if (first) api.ents.push(
      { id: 'sd1', kind: 'disk', name: 'Đĩa lưu', x: 5, y: 4, pickup: 'disk', flat: true },
      { id: 'sd2', kind: 'disk', name: 'Đĩa lưu', x: 12, y: 4, pickup: 'disk', flat: true },
      { id: 'sm', kind: 'med', name: 'Hộp thuốc', x: 5, y: 7, pickup: 'med', flat: true },
      { id: 'sb', kind: 'battery', name: 'Pin đèn', x: 12, y: 7, pickup: 'battery', flat: true });
    api.player.x = 9; api.player.y = 6;
    api.targets = []; api.huntZones = []; api.stalker = null; api.spawnAt = 0; api.guard = null; api.comp = null; api.miniBase = null;
    api.held.clear(); api.snapCamera(); api.objective('Phòng bí mật của thầy Nghĩa'); setMood('title'); SOUNDS.ok();
    api.toast('🔓 Kệ sách trượt sang một bên... Bạn đã tìm ra phòng bí mật!', 4000);
  }
  function leaveSecret() {
    const b = secretBack;
    secretBack = null;
    ({ grid: api.grid, bg: api.bg, ents: api.ents, campusMode: api.campusMode, mapName: api.mapName, night: api.night, huntZones: api.huntZones, targets: api.targets, curZone: api.curZone, comp: api.comp, guard: api.guard } = b);
    api.player.x = b.x; api.player.y = b.y;
    api.miniBase = null; api.held.clear(); api.snapCamera(); setMood(api.night ? 'night' : 'day'); api.refreshObjective(); SOUNDS.open();
  }

  // Trả về id vật đã chạm tới, hoặc null nếu bị bắt / hết giờ. from tính theo ô trong khu zone (bỏ trống: theo cả bản đồ)
  function chase({ from, zone, ids, text, seconds = 30, speed = api.cfg().ke + 6 }) {
    return new Promise(resolve => {
      let left = seconds, tick;
      const before = wantedMood();
      setMood('chase');
      const finish = result => {
        clearInterval(tick); api.monster = null; api.waiting = null; api.targets = []; api.objective('');
        setMood(before);
        resolve(result);
      };
      const o = zone ? Campus.ZONES[zone] : { ox: 0, oy: 0 };
      api.monster = { x: from[0] + o.ox, y: from[1] + o.oy, next: performance.now() + 1500, speed, caught: () => { if (api.cheat.god) return; SOUNDS.scare(); finish(null); } };
      const show = () => api.objective(`${text} (${left}s)`);
      show();
      tick = setInterval(() => { if (api.busy() || api.cheat.god) return; if (--left <= 0) { SOUNDS.scare(); finish(null); } else show(); }, 1000);
      api.targets = ids;
      api.waiting = { ids, resolve: finish };
    });
  }

  const walkable = (x, y) => api.grid[y] && api.grid[y][x] === '.' && !api.ents.some(e => e.x === x && e.y === y && !e.flat && !(api.ignoreBars && e.bar));

  // Bước kế tiếp trên đường ngắn nhất từ a tới b (null nếu không có đường)
  // monsterWay: đường của quái, phải vòng tránh phòng an toàn chứ không đi xuyên
  // avoid: ô phải đi vòng qua (đi tuần thì không xuyên qua chỗ người chơi đang đứng)
  function pathStep(a, b, monsterWay, avoid) {
    const key = (x, y) => x + ',' + y, prev = new Map([[key(a.x, a.y), null]]);
    const queue = [[a.x, a.y]];
    while (queue.length) {
      const [x, y] = queue.shift();
      if (x === b.x && y === b.y) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (avoid && nx === avoid.x && ny === avoid.y) continue;
        if (prev.has(key(nx, ny)) || !((walkable(nx, ny) && !(monsterWay && api.safeAt(nx, ny))) || (nx === b.x && ny === b.y))) continue;
        prev.set(key(nx, ny), [x, y]);
        queue.push([nx, ny]);
      }
    }
    let step = [b.x, b.y];
    if (!prev.has(key(...step))) return null;
    api.pathLength = 0;
    for (let p = step; prev.get(key(...p)); p = prev.get(key(...p))) api.pathLength++;
    while (prev.get(key(...step)) && key(...prev.get(key(...step))) !== key(a.x, a.y)) step = prev.get(key(...step));
    return step;
  }

  function monsterStep(now) {
    if (!api.monster || now < api.monster.next) return;
    api.monster.next = now + api.monster.speed;
    const step = pathStep(api.monster, api.player);
    if (!step) return;
    [api.monster.x, api.monster.y] = step;
    SOUNDS.step();
    if (api.monster.x === api.player.x && api.monster.y === api.player.y) { api.closePanel(); api.monster.caught(); }
  }


  return { calmDown, chase, checkPlates, leaveSecret, lightZone, monsterStep, openSecret, pathStep, resetCrates, updateEnt, walkable };
}
