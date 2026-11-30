// Phản diện: chọn chỗ xuất hiện, đi tuần, đuổi, lao tới, bóng trong gương, đánh trúng. Luật nhịp bước và máu ở src/logic/foes.js
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import balance from '../data/balance.json' with { type: 'json' };
import { Campus } from '../world/campus.js';
import * as Foes from '../logic/foes.js';
import { SOUNDS, voice, setMood, soundReady } from '../audio/audio.js';
import { rand } from '../logic/rng.js';

const AWAY = 8;          // sau khi lục hụt, điểm đi tuần phải cách chỗ núp ít nhất chừng này ô
const LISTEN_MS = 2000;  // đứng nghe ngóng trước khi đi

export function createFoes(api) {
  const floorTiles = zone => {
    const out = [];
    api.grid.forEach((row, y) => [...row].forEach((c, x) => { if ((!zone || Campus.zoneAt(x, y) === zone) && api.walkable(x, y)) out.push([x, y]); }));
    return out;
  };
  // Ô xa người chơi nhưng vẫn trong cùng khu. Người chơi đang ở phòng an toàn thì đưa nó ra khu khác.
  const farTile = () => {
    const t = floorTiles(api.campusMode && !api.safeHere() ? api.curZone : null).filter(([x, y]) => Math.abs(x - api.player.x) + Math.abs(y - api.player.y) >= 8 && !api.safeAt(x, y));
    return t.length ? t[rand() * t.length | 0] : null;
  };
  // Người chơi có đang ở khu có quái không
  // Đã thức thì nó đi khắp trường, không chỉ quanh quẩn ở một khu
  const huntHere = () => api.huntZones.find(h => !h.zone || h.zone === api.curZone) || (api.campusMode ? api.huntZones[0] : undefined);
  // Chỗ nó hiện ra: đâu đó trong trường, không quá gần mà cũng không quá xa, và đi tới được chỗ người chơi
  const spawnTile = () => {
    if (!api.campusMode) return farTile();
    const t = floorTiles(null).filter(([x, y]) => { const d = Math.abs(x - api.player.x) + Math.abs(y - api.player.y); return d >= 10 && d <= 24 && !api.safeAt(x, y); });
    for (let i = 0; i < 8 && t.length; i++) {
      const [x, y] = api.takeAny(t);
      if (api.pathStep({ x, y }, api.player)) return [x, y];
    }
    return farTile();
  };
  // Đi tuần: hơn nửa số lần mò về khu người chơi đang đứng, còn lại sang một khu bất kỳ
  const roamGoal = () => {
    let zone = null;
    if (api.campusMode) {
      const all = Object.keys(Campus.ZONES);
      zone = rand() < .55 ? api.curZone : all[rand() * all.length | 0];
      if (zone === 'room' && !api.huntZones.some(h => h.zone === 'room')) zone = 'nhaxe';
    }
    let t = floorTiles(zone);
    // Vừa lục xong chỗ bạn đang núp: đi tuần ra xa chỗ đó, không quanh quẩn lại
    if (api.hidden && performance.now() < api.searched) {
      const away = list => list.filter(([x, y]) => Math.abs(x - api.player.x) + Math.abs(y - api.player.y) >= AWAY);
      t = away(t).length ? away(t) : away(floorTiles(null));
      if (!t.length) t = floorTiles(zone);
    }
    return t[rand() * t.length | 0];
  };
  // Lục xong mà không thấy: nó đứng nghe ngóng một lát rồi đi tuần tiếp từ ngay chỗ đó (không biến đi đâu)
  function passBy() {
    api.searched = performance.now() + balance.recheckMs;
    if (!api.stalker) return;
    setHunting(false);
    for (const w of [api.stalker, api.twin]) {
      if (!w) continue;
      Object.assign(w, { hunting: false, memory: 0, lunge: null, sawHide: false, stunned: performance.now() + LISTEN_MS, goal: roamGoal() });
    }
  }
  const canHide = () => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'LDBMGPSHC'.includes((api.grid[api.player.y + dy] || '')[api.player.x + dx] || '#'));

  function setHunting(on) {
    if (!api.stalker || api.stalker.hunting === on) return;
    api.stalker.hunting = on;
    setMood(on ? 'chase' : 'night');
    if (on && api.stalker.type === 'blind') api.toast('NÓ NGHE THẤY BẠN! Đứng im, đi chậm, hoặc trốn (E cạnh kệ sách).');
    else if (on && api.stalker.type === 'mirror') api.toast('Bóng trong gương đang tiến lại! Quay mặt nhìn thẳng vào nó.');
    else if (on) api.toast('NÓ THẤY BẠN! Giữ Shift để chạy, hoặc bấm E cạnh tủ/bàn để trốn!');
  }

  function stalkerStep(now) {
    if (api.monster) return;   // đang có màn rượt đuổi theo kịch bản
    const here = huntHere();
    // Đã ra khỏi khu có quái và nó không còn đuổi thì nó biến mất
    if (api.stalker && !here && !api.stalker.hunting) { api.stalker = null; api.spawnAt = 0; return; }
    if (!api.stalker) {
      api.twin = null; api.twinAt = 0;
      if (!here) { api.spawnAt = 0; return; }
      if (!api.spawnAt) { api.spawnAt = now + api.huntDelay(); api.huntType = here.type; return; }
      if (now > api.spawnAt) {
        api.spawnAt = 0;
        const t = spawnTile();
        if (t) {
          api.stalker = { x: t[0], y: t[1], next: now + (api.hard() ? 500 : 900), hunting: false, stunned: 0, goal: null, type: api.huntType, look: api.huntType };
          SOUNDS.knock(3);
          if (api.nightNo() >= 3) setTimeout(() => api.toast('Nó nhanh hơn đêm trước... và đã biết lục chỗ trốn.', 3200), 4700);
          api.toast({ ke: 'Cộc... cộc... cộc... Có thứ gì đang đi quanh trường.',
            blind: 'Tiếng gõ... Thứ không có mắt đang đi khắp trường, lần theo tiếng bước chân. Đừng chạy!',
            mirror: 'Mặt gương nứt ra... Bóng trong gương đã bước ra ngoài. Giữ C để đi lùi mà vẫn nhìn nó.' }[api.huntType], 4500);
        }
      }
      return;
    }
    if (api.stalker.lunge) { lungeStep(now); return; }
    if (now < api.stalker.next) return;
    if (now < api.stalker.stunned) { api.stalker.next = now + 200; return; }
    const d = api.dist(api.stalker), running = now - api.lastRun < 500, type = api.stalker.type;
    // Kẻ Điểm Danh: nhìn thấy trong 5 ô, nghe tiếng chạy trong 9 ô
    // Tiếng gõ (mù): chỉ nghe tiếng chạy trong 10 ô, tiếng bước đi trong 3 ô
    // Bóng trong gương: luôn đuổi, nhưng đứng im khi bạn nhìn thẳng vào nó
    let aware;
    // Từ mức Vừa, Tiếng gõ nghe được cả hơi thở khi ở sát
    if (type === 'blind') aware = !api.hidden && ((running && d <= 10) || (now - api.lastStep < 350 && d <= 3) || d <= (api.tier() === 'easy' ? 1 : 2));
    else if (type === 'mirror') aware = !api.hidden && d <= 12;
    else aware = !api.hidden && (d <= api.cfg().sight || (running && d <= api.cfg().sight + 4));
    const distracted = type !== 'mirror' && d > 1 && api.lured(api.stalker, now, 14);
    if (distracted) { aware = false; api.stalker.memory = 0; }
    // Đã thấy bạn thì còn đuổi thêm một lúc, kể cả sang khu khác
    if (aware && type !== 'mirror') api.stalker.memory = now + (type === 'blind' ? api.cfg().memory / 2 : api.cfg().memory);
    if (api.safeHere()) { aware = false; api.stalker.memory = 0; }
    const chasing = aware || (!api.hidden && !distracted && now < (api.stalker.memory || 0));
    setHunting(chasing);
    // Chiêu tắt đèn pin
    if (chasing && d <= 5 && now > api.snuffReady && rand() < .3) {
      api.snuffUntil = now + api.cfg().snuff;
      api.snuffReady = now + api.cfg().snuffEvery;
      SOUNDS.bad();
      api.toast('Đèn pin phụt tắt!', 2200);
    }
    if (chasing && type === 'ke' && startLunge(now, d)) return;
    if (distracted) {
      api.stalker.next = now + 380;
      const to = api.pathStep(api.stalker, api.lure, true);
      if (to && !(to[0] === api.player.x && to[1] === api.player.y)) [api.stalker.x, api.stalker.y] = to;
      return;
    }
    if (type === 'mirror' && aware) {
      const [fx, fy] = api.player.dir;
      // Chỉ đứng im khi ở đủ gần để bạn thật sự nhìn thấy nó
      if (d <= 8 && fx * (api.stalker.x - api.player.x) + fy * (api.stalker.y - api.player.y) > 0) { api.stalker.next = now + 120; api.stalker.frozen = true; return; }
    }
    api.stalker.frozen = false;
    api.stalker.next = now + Foes.stepDelay(api.cfg(), type, api.stalker.hunting, api.evolve());
    let step;
    if (api.stalker.hunting) {
      step = api.pathStep(api.stalker, api.player, true);
      const around = step ? api.pathLength : Infinity;
      if (api.ents.some(e => e.bar)) {   // thùng chắn: đi vòng quá xa (hoặc hết đường) thì đập
        api.ignoreBars = true;
        const through = api.pathStep(api.stalker, api.player, true);
        api.ignoreBars = false;
        if (through && around - api.pathLength > 6) {
          step = through;
          const bar = api.ents.find(e => e.bar && e.x === step[0] && e.y === step[1]);
          if (bar) {
            api.stalker.next = now + 800;
            SOUNDS.knock(1);
            if (++bar.hits >= 3) { api.ents = api.ents.filter(e => e !== bar); api.toast('RẦM! Nó đã phá thùng chắn.', 2200); }
            return;
          }
        }
      }
    }
    else {
      if (!api.stalker.goal || (api.stalker.goal[0] === api.stalker.x && api.stalker.goal[1] === api.stalker.y) || rand() < .008) api.stalker.goal = roamGoal();
      // Đi tuần thì vòng qua chỗ người chơi; không thì đường ngắn nhất xuyên qua đó làm nó đứng khựng mãi cạnh chỗ trốn
      step = api.pathStep(api.stalker, { x: api.stalker.goal[0], y: api.stalker.goal[1] }, true, api.player);
      if (step && step[0] === api.player.x && step[1] === api.player.y) step = null;
    }
    if (!step || api.safeAt(...step) || api.ents.some(e => e.bar && e.x === step[0] && e.y === step[1])) { api.stalker.goal = null; return; }
    [api.stalker.x, api.stalker.y] = step;
    SOUNDS.step();
    if (api.stalker.x === api.player.x && api.stalker.y === api.player.y) hurt();
    else if (api.comp && !api.hidden && api.stalker.x === api.comp.x && api.stalker.y === api.comp.y) api.loseCompanion();
    if (api.comp && !api.stalker.hunting && d <= 6 && now - api.comp.lastWarn > 9000) {
      api.comp.lastWarn = now;
      api.toast(`${api.comp.name}: Suỵt... có thứ gì đang tới gần.`, 2500);
    }
  }

  // Chiêu lao tới (từ mức Vừa): co người báo trước rồi phóng thẳng. Bước sang ngang là né được.
  function startLunge(now, d) {
    const s = api.stalker, dx = api.player.x - s.x, dy = api.player.y - s.y;
    if (!api.cfg().lunge || now < api.lungeReady || (dx && dy) || d < 3 || d > 5) return false;
    const dir = [Math.sign(dx), Math.sign(dy)];
    for (let k = 1; k < d; k++) if (!api.walkable(s.x + dir[0] * k, s.y + dir[1] * k)) return false;
    s.lunge = { dir, left: d + 1, dashing: false };
    s.next = now + 750;
    api.lungeReady = now + api.cfg().lunge;
    if (soundReady()) voice({ type: 'sawtooth', from: 180, to: 900, vol: .12, attack: .5, dur: .85, filter: 900, q: 2 });
    api.toast('Nó co người lại... BƯỚC SANG BÊN!', 1500);
    return true;
  }
  function lungeStep(now) {
    const s = api.stalker, l = s.lunge;
    if (api.hidden || now < s.stunned) { s.lunge = null; return; }
    if (now < s.next) return;
    const x = s.x + l.dir[0], y = s.y + l.dir[1];
    if (l.left > 0 && api.walkable(x, y) && !api.safeAt(x, y)) {
      l.left--; l.dashing = true;
      s.x = x; s.y = y; s.next = now + 75;
      if (x === api.player.x && y === api.player.y) { s.lunge = null; hurt(); }
      else if (api.comp && !api.hidden && x === api.comp.x && y === api.comp.y) api.loseCompanion();
      return;
    }
    s.lunge = null;
    s.next = now + 850;   // lỡ đà, đứng khựng một lúc
  }

  // Mức Ác mộng, từ đêm 4: thêm một bóng thứ hai, chậm hơn một chút
  function twinStep(now) {
    if (!api.stalker || api.tier() !== 'nightmare' || api.nightNo() < 4) { api.twin = null; return; }
    if (!api.twin) {
      if (!api.twinAt) api.twinAt = now + 9000;
      else if (now > api.twinAt) {
        const t = spawnTile();
        if (t) { api.twin = { x: t[0], y: t[1], next: now + 900, stunned: 0, goal: null, type: api.stalker.type, look: api.stalker.type }; api.twinAt = 0; SOUNDS.knock(2); api.toast('...Có tới HAI đứa.', 3000); }
      }
      return;
    }
    if (now < api.twin.next || now < api.twin.stunned) return;
    const chasing = !api.hidden && !api.safeHere() && api.dist(api.twin) <= api.cfg().sight;
    api.twin.hunting = chasing;
    api.twin.next = now + (chasing ? api.cfg()[api.twin.type] + 6 : api.cfg().patrol * 1.2);
    if (chasing && api.twin.type === 'mirror' && api.dist(api.twin) <= 8 && api.player.dir[0] * (api.twin.x - api.player.x) + api.player.dir[1] * (api.twin.y - api.player.y) > 0) return;
    let step;
    if (chasing) step = api.pathStep(api.twin, api.player, true);
    else {
      if (!api.twin.goal || (api.twin.goal[0] === api.twin.x && api.twin.goal[1] === api.twin.y)) api.twin.goal = roamGoal();
      step = api.pathStep(api.twin, { x: api.twin.goal[0], y: api.twin.goal[1] }, true, api.player);
      if (step && step[0] === api.player.x && step[1] === api.player.y) step = null;
    }
    if (!step || api.safeAt(...step) || api.ents.some(e => e.bar && e.x === step[0] && e.y === step[1]) || (step[0] === api.stalker.x && step[1] === api.stalker.y)) { api.twin.goal = null; return; }
    [api.twin.x, api.twin.y] = step;
    if (api.twin.x === api.player.x && api.twin.y === api.player.y) hurt(api.twin);
    else if (api.comp && !api.hidden && api.twin.x === api.comp.x && api.twin.y === api.comp.y) api.loseCompanion();
  }

  function hurt(by) {
    if (api.cheat.god) return;
    const now = performance.now(), who = by || api.stalker;
    if (now < api.hurtUntil || !who) return;
    api.hurtUntil = now + api.P.hurtCooldownMs;
    if (api.stalker) { api.stalker.memory = 0; api.stalker.lunge = null; }
    api.state.hp = Foes.hpAfterHit(api.state.hp, api.cfg().dmg, !!(api.waiting && api.waiting.reject));
    api.redFlash = 1;
    SOUNDS.scare();
    api.refreshHud();
    // Nó lùi vào bóng tối rồi quay lại sau
    const t = farTile();
    if (t) [who.x, who.y] = t;
    who.stunned = now + 3000;
    setHunting(false);
    if (api.state.hp > 0) {
      api.held.clear();
      api.jumpscare(900).then(() => api.toast(`Một luồng lạnh buốt... thoáng thấy một căn kho tối. Máu còn ${api.state.hp} (Q: dùng thuốc).`, 3200));
      return;
    }
    api.caughtBy = who.type || 'ke';
    api.stalker = null; api.spawnAt = 0; api.calmThreats();
    const { reject } = api.waiting;
    api.waiting = null; api.targets = []; api.objective('');
    reject(new Error('GAMEOVER'));
  }


  return { canHide, farTile, huntHere, hurt, passBy, setHunting, stalkerStep, twinStep };
}
