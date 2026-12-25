// Chạy toàn bộ "Bảy đêm" với bộ máy giả: kiểm tra bản đồ, đường đi, vòng lặp và 4 kết thúc.
// Chạy: npm run test:story (mất vài phút vì chơi thử hơn 200 lượt)
// Muốn nhanh thì chạy song song hai phần: PHAN=1 (các tình huống) và PHAN=2 (150 lượt ngẫu nhiên)
import { Story } from '../../src/story/story.js';
import { Campus } from '../../src/world/campus.js';
const CG = Campus.grid(Story.MAPS);
if (CG.length !== Campus.H || CG.some(r => r.length !== Campus.W)) throw new Error('campus size');
for (const [n, m] of Object.entries(Story.MAPS))
  if (m.length !== 13 || m.some(r => r.length !== 20)) throw new Error('bad map size ' + n);

const RIGHT = {
  '[10]': 1, '[12]': 1,
  '[loc]': 0, 'Tiếng đập cửa': 1, 'Chạm vào': 0, '23:17': 0, '[vy1]': 0, '[sy]': 1, '[phat]': 1,
  'P:[p1]': 'weather', 'P:[p2]': 'lens', 'P:[p3]': 'huyphone_on',
  'P:[v1]': 'keylog', 'P:[v2]': 'resign', 'P:[v3]': 'video',
  'P:[p4]': 'resign', 'P:[p5]': 'ledger', 'P:[cua]': 'hamkey',
  'ĐIỂM DANH: "Trương': 2, 'ĐIỂM DANH: "Lâm': 1, 'ĐIỂM DANH: Thầy gập': 1, 'ĐIỂM DANH: "Đinh': 0, 'Ổ khóa đang xoay': 0,
};

const stands = new Set();
const seenAnswers = {};
const oddSeen = new Set();
let night3Order = '';
const seen_ = (n, a) => ((seenAnswers[n] ||= new Set()).add(String(a)), a);
const hm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const grab = (heard, re) => { for (let i = heard.length - 1; i >= 0; i--) { const m = re.exec(heard[i]); if (m) return m; } throw new Error('clue never shown: ' + re); };
const holderFrom = heard => {
  const text = grab(heard, /Sỹ kể thêm[^]*/)[0];
  const claims = [...text.matchAll(/• (.+?): "(.+?)"/g)].map(([, who, what]) => {
    let m;
    if ((m = /^(\S+) cầm chìa cổng phụ/.exec(what))) return h => h === m[1];
    if ((m = /Tao không cầm, thằng (\S+) cầm/.exec(what))) { const other = m[1]; return h => h !== who && h === other; }
    if (/là bịa/.test(what)) return h => h !== who;
    throw new Error('unknown claim ' + what);
  });
  const fits = ['Nam', 'Phát', 'Lộc', 'Sỹ'].filter(h => claims.filter(c => c(h)).length === 2);
  if (fits.length !== 1) throw new Error('puzzle 10 not unique: ' + fits);
  return fits[0];
};
const solveCode = (q, heard, state, ui) => {
  if (q.startsWith('[dan]')) return seen_('dan', ui.notes.join(''));
  if (q.startsWith('[tudo]')) { const m = grab(heard, /Giường số (\d)\. Đưa vào lúc 23:(\d\d)/); return seen_('tu', m[1] + m[2]); }
  const n = +/^\[(\d+)\]/.exec(q)[1];
  if (n === 2) { const d = hm(grab(heard, /bắt đầu mưa lúc (\d\d:\d\d)/)[1]) - hm(grab(heard, /lúc (\d\d:\d\d)\. Sân trường còn khô/)[1]); return seen_(2, String(d / 60 | 0).padStart(2, '0') + String(d % 60).padStart(2, '0')); }
  if (n === 3) return seen_(3, [.../"(.+?)"/.exec(q)[1].replace(/ /g, '')].reverse().map(c => String.fromCharCode((c.charCodeAt(0) - 66 + 26) % 26 + 65)).join(''));
  if (n === 4) return seen_(4, [...state.codes.staff].reverse().join(''));
  if (n === 5) { const m = +grab(heard, /kim dài chỉ số (\d+)/)[1] * 5; return seen_(5, '22' + String(60 - m).padStart(2, '0')); }
  if (n === 8) return seen_(8, hm('23:19') - hm(grab(heard, /L\.Q\.V — kho cũ dãy C — (\d\d:\d\d)/)[1]));
  if (n === 9) return seen_(9, +grab(heard, /Nguyễn Bá Phát: (\d+) triệu/)[1] + +grab(heard, /N\.B\.P: (\d+) triệu/)[1]);
  if (n === 13) {
    const rule = grab(heard, /Ngày thầy không về\. (.+?)"/)[1];
    let a = /^Tháng/.test(rule) ? '1114' : '1411';
    if (/đọc ngược/.test(rule)) a = [...a].reverse().join('');
    return seen_(13, a);
  }
  throw new Error('no solver for ' + q);
};
const solveOrder = (q, items, heard) => {
  if (q.startsWith('[msg]')) return seen_('msg', ['nóng quá', 'kỷ yếu', 'đừng đi', 'Chờ tao'].map(k => items.findIndex(x => x.includes(k)))).slice();
  if (q.startsWith('[1]')) {
    const [, a, b] = grab(heard, /"(.+?) thích ngồi chỗ nhìn được mưa\. (.+?) dùng chung/);
    const c = grab(heard, /"(.+?) đòi ngồi cách đều/)[1], e = grab(heard, /reo là (.+?) ra khỏi/)[1];
    const d = items.find(x => ![a, b, c, e].includes(x));
    return seen_(1, [a, b, c, d, e].map(x => items.indexOf(x)));
  }
  return seen_(7, ['gặp Nhiên', 'khóa cổng phụ', 'Cổng kẽo kẹt', 'trèo tường'].map(k => items.findIndex(x => x.includes(k)))).slice();
};
const codesSeen = new Set(), hideCounts = new Set(), unreachableHides = new Set();
let routeInfo = '';
async function play(over = {}, opt = {}) {
  const plan = { ...RIGHT, ...over };
  const state = opt.from ? Story.debugState(opt.from) : Story.newState();
  let dusks = 0, resumedDark = 0, autos = 0, kept = 0, onCampus = false, grid, ents, at, mapName, steps = 0, loops = 0, sayCount = 0, last = null, resumed = 0;
  const reach = ids => {
    const free = (x, y) => grid[y]?.[x] === '.' && !ents.some(e => e.x === x && e.y === y && !e.flat);
    const seen = new Set([at.join()]), q = [at];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]])
        if (free(x+dx, y+dy) && !seen.has([x+dx, y+dy].join())) { seen.add([x+dx, y+dy].join()); q.push([x+dx, y+dy]); }
    }
    const check = e => [[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy]) => seen.has([e.x+dx, e.y+dy].join()));
    for (const id of ids) {
      const e = ents.find(v => v.id === id);
      if (!e) throw new Error('missing entity ' + id + ' on ' + mapName);
      if (!check(e)) throw new Error('unreachable ' + id + ' on ' + mapName + ' at ' + e.x + ',' + e.y);
    }
    if (!ents.some(e => e.lock)) for (const e of ents.filter(e => e.pickup)) if (!check(e)) throw new Error('unreachable pickup ' + e.id + ' on ' + mapName);
  };
  // Người chơi ảo: tự ghép đồ khi đủ hai món
  const autoCombine = () => { const all = () => [...state.inv, ...state.box]; for (const [a, b, r] of Story.RECIPES) if (all().includes(a) && all().includes(b)) { state.inv = state.inv.filter(x => x !== a && x !== b); state.box = state.box.filter(x => x !== a && x !== b); if (state.inv.length >= Story.BAG) state.box.push(state.inv.shift()); state.inv.push(r); combos++; } };
  let escapes = 0, sonarScenes = 0;
  const quietRoutes = new Set();
  // Đường ngắn nhất tới cổng, tính theo số ô, so với thời gian cho phép và tốc độ quái
  const route = (from, id, seconds, speed) => {
    const goal = ents.find(e => e.id === id);
    const free = (x, y) => grid[y]?.[x] === '.' && !ents.some(e => e.x === x && e.y === y && !e.flat);
    const len = start => { const d = new Map([[start.join(), 0]]), q = [start]; while (q.length) { const [x, y] = q.shift(); if (Math.abs(x - goal.x) + Math.abs(y - goal.y) <= 1) return d.get([x, y].join()); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const k = [x+dx, y+dy].join(); if (free(x+dx, y+dy) && !d.has(k)) { d.set(k, d.get([x,y].join()) + 1); q.push([x+dx, y+dy]); } } } return -1; };
    const mine = len(at), his = len(from);
    if (mine < 0 || his < 0) throw new Error('no route to gate ' + mine + ' ' + his);
    routeInfo = `player ${mine} tiles (${(mine * .14).toFixed(1)}s walking), monster ${his} tiles (${(1.5 + his * speed / 1000).toFixed(1)}s), limit ${seconds}s`;
  };
  let knocks = 0, limitSeen = 0, closes = 0;
  const closed = new Set(), heard = [];
  let deathsSeen = 0;
  let loopRef = '', loopTimeouts = 0, loopDied = false;
  let mirrorTry = 0, wrongSw = 0;
  const order3 = [];
  let scenes = 0, calls = 0, traps = 0, pressured = 0, drains = 0;
  let nooks = 0; const inPlace = new Set();
  let oddDesk = '', desks = 0, uvs = 0, files = 0, insights = 0;
  let pushes = 0, switches = 0, combos = 0, nulls = 0, world = null, worldRoom = null, worlds = 0;
  const entered = new Set();
  // Giống engine: trời tối thì người đứng chơi chạy đi nấp
  const hide = () => {
    const folk = ents.filter(e => !e.kind && !e.hiding && !e.tied && !e.stay && !e.captive && !e.lock && !e.hide && !e.pickup && e.look !== 'ke' && !!(e.name || e.look));
    for (const p of Campus.folkHides(ents, grid, folk)) {
      if (p.spot) { [p.e.x, p.e.y] = p.spot; nooks++; } else inPlace.add(p.e.name || p.e.id);
      p.e.hiding = true;
    }
  };
  const nudge = () => {
    const busy = (x, y) => grid[y]?.[x] !== '.' || ents.some(e => e.x === x && e.y === y && !e.flat);
    if (!busy(at[0], at[1])) return;
    const s = [[0,1],[1,0],[-1,0],[0,-1]].find(([dx,dy]) => !busy(at[0]+dx, at[1]+dy));
    if (s) at = [at[0]+s[0], at[1]+s[1]];
  };
  const walkTo = id => {
    const e = ents.find(v => v.id === id);
    if (!e) return;
    const free = (x, y) => grid[y]?.[x] === '.' && !ents.some(o => o.x === x && o.y === y && !o.flat);
    const seen = new Set([at.join()]), q = [at];
    while (q.length) {
      const [x, y] = q.shift();
      if (Math.abs(x - e.x) + Math.abs(y - e.y) <= 1) { at = [x, y]; return; }
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]])
        if (free(x+dx, y+dy) && !seen.has([x+dx, y+dy].join())) { seen.add([x+dx, y+dy].join()); q.push([x+dx, y+dy]); }
    }
  };
  const place = o => {
    if (grid === CG) ents.push(...Campus.ambient(ents, mapName === 'world' ? ['library', 'vesinh'] : o.hunt ? [mapName] : [], at));
    if (!o.stay && (grid[at[1]]?.[at[0]] !== '.' || ents.some(e => e.x === at[0] && e.y === at[1] && !e.flat))) throw new Error('bad start ' + mapName + ' ' + at);
    Campus.placeItems(ents, grid, at);
    if (o.stay) { nudge(); kept++; }
    if (grid === CG || o.guard) {
      const flood = () => {
        const seen = new Set([at.join()]), q = [at];
        while (q.length) {
          const [x, y] = q.shift();
          for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
            const k = [x+dx, y+dy].join();
            if (grid[y+dy]?.[x+dx] === '.' && !seen.has(k) && !ents.some(e => e.x === x+dx && e.y === y+dy && !e.flat && !e.lock)) { seen.add(k); q.push([x+dx, y+dy]); }
          }
        }
        return seen;
      };
      const before = flood(), spots = Campus.hides(ents, grid, at, o.guard && o.guard.path);
      ents.push(...spots);
      const after = flood(), taken = new Set(spots.map(e => e.x + ',' + e.y));
      for (const k of before) if (!after.has(k) && !taken.has(k)) throw new Error('hide spot blocks the way on ' + mapName + ' at ' + k);
      for (const s of spots) if (![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy]) => after.has([s.x+dx, s.y+dy].join()))) unreachableHides.add(mapName + ':' + s.id);
      hideCounts.add(spots.length);
    }
    for (const e of ents) if (e.stand && !e.flat && e.kind !== 'pc') stands.add(mapName + ':' + e.id + ' ' + e.name);
    else if (e.stand) stands.add(mapName + ':' + e.id + ' ' + e.name);
    for (const e of ents) if (!e.id.startsWith('lp_') && (!grid[e.y]?.[e.x] || '#GWR~P'.includes(grid[e.y][e.x]))) throw new Error('entity in wall ' + mapName + ' ' + e.id + ' ' + e.x + ',' + e.y);
    if (grid === CG) for (const e of ents) if (!e.flat && !e.lock && !e.fixed && !e.push && !e.on && e.id !== 'odd')
      for (const [x1, y1, x2, y2] of Campus.PATHS) if (Math.max(x1 - e.x, 0, e.x - x2) + Math.max(y1 - e.y, 0, e.y - y2) <= 2) throw new Error('blocks doorway ' + mapName + ' ' + e.id + ' ' + e.x + ',' + e.y);
    if (o.night && !o.solo) hide();
    const cells = ents.map(e => e.x + ',' + e.y);
    if (new Set(cells).size !== cells.length) throw new Error('overlap ' + mapName + ' ' + ents.map(e => e.id + '@' + e.x + ',' + e.y).join(' '));
    if (o.guard) for (const [x, y] of o.guard.path) if (grid[y][x] !== '.' || ents.some(e => e.x === x && e.y === y)) throw new Error('guard path blocked ' + x + ',' + y);
    for (const e of ents) {
      if (e.save && opt.usePc) last = { chapter: e.save.night - 1, stage: e.save.stage, state: JSON.stringify(state) };
      if (e.pickup === 'doc' && !state.docs.includes(e.doc)) state.docs.push(e.doc);
      if (e.pickup === 'page' && !opt.skipPages && !state.pages.includes(e.page)) state.pages.push(e.page);
    }
  };
  const E = {
    phoneCall: async o => { if (!o.beats.every(b => b.ms > 0)) throw new Error('beat without time'); },
    state,
    say: async (who, text) => { heard.push(String(text)); if (++steps > 5000) throw new Error('stuck'); },
    title: async (h, b) => { if (String(b).startsWith('Tiếp tục từ điểm lưu')) resumed++; return 0; },
    setMap: (n, o) => {
      const campus = !o.solo && !!Campus.ZONES[n];
      const stay = !!(o.keep && (campus ? onCampus : !onCampus && mapName === n));
      onCampus = campus;
      mapName = n; grid = campus ? CG : Story.MAPS[n];
      if (o.echo) { sonarScenes++; if (!o.badge || o.hero !== 'nhien') throw new Error('bad sonar scene ' + n); }
      const off = z => campus ? Campus.ZONES[z] : { ox: 0, oy: 0 };
      ents = o.ents.map(e => ({ ...e, x: e.x + off(e.zone || n).ox, y: e.y + off(e.zone || n).oy }));
      if (!stay) at = [o.at[0] + off(n).ox, o.at[1] + off(n).oy];
      place({ ...o, stay });
    },
    setWorld: def => {
      const stay = !!(def.keep && onCampus);
      onCampus = true;
      mapName = 'world'; grid = CG; ents = [];
      for (const r of Object.values(def.rooms)) {
        const z = r.zone || r.map;
        for (const e of r.ents) if (!e.to) { const q = Campus.ZONES[e.zone || z]; ents.push({ ...e, x: e.x + q.ox, y: e.y + q.oy }); }
        for (const e of r.ents) if (e.to && e.lock) { const t = def.rooms[e.to[0]].zone || def.rooms[e.to[0]].map; Campus.GATES[t].forEach(([x, y], i) => ents.push({ id: e.id + '_' + i, x, y, lock: e.lock })); }
      }
      const [room, x, y] = def.start, q = Campus.ZONES[def.rooms[room].zone || def.rooms[room].map];
      if (!stay) at = [x + q.ox, y + q.oy];
      worlds++;
      place({ stay });
    },
    companion: (look, name) => { if (look && opt.loseBuddy === name) state.lost.push(name); },
    waitFor: async (ids, text, limit) => {
      if (opt.timeout && limit && ids.includes('tlong')) { limitSeen++; return 'timeout'; }
      autoCombine();
      if (opt.novideo && ids.includes('sodiemdanh')) state.clues = state.clues.filter(c => c !== 'video');
      ents = ents.filter(e => !(e.lock && state.inv.includes(e.lock)));
      if (ids.includes('push')) {
        // Mỗi thùng phải đẩy thẳng được tới tấm sàn cùng hàng
        for (const [c, p] of ents.some(e => e.id === 'ncrate') ? [['ncrate', 'nplate']] : [['crate1', 'plate1'], ['crate2', 'plate2']]) {
          const b = ents.find(e => e.id === c), q = ents.find(e => e.id === p), dir = Math.sign(q.x - b.x);
          if (b.y !== q.y) throw new Error('crate not aligned ' + c);
          const free = (x, y) => grid[y][x] === '.' && !ents.some(e => e.x === x && e.y === y && !e.flat && e.id !== c);
          if (!free(b.x - dir, b.y)) throw new Error('no room to stand behind ' + c);
          for (let x = b.x + dir; x !== q.x + dir; x += dir) if (!free(x, b.y)) throw new Error('push path blocked ' + c + ' at ' + x + ',' + b.y);
          b.x = q.x;
        }
        pushes++;
        return 'push';
      }
      if (opt.abandon && ids.includes('tlong') && ids.includes('tusat')) return 'tusat';
      if (ids.includes('sw_r') && order3[order3.length - 1] !== 'cau dao') order3.push('cau dao');
      if (ids.includes('m1') && order3[order3.length - 1] !== 'guong') order3.push('guong');
      if (ids.includes('clock') && /đồng hồ vỡ/.test(text)) order3.push('dong ho');
      if (ids.includes('sw_r')) { reach(ids); const id = opt.wrongBreaker && !wrongSw++ ? state.codes.order[2] : state.codes.order[switches++ % 3]; walkTo(id); return id; }
      if (ids.includes('uv')) { reach(['tuonguv']); if (!state.inv.includes('uvlamp')) throw new Error('uv wall without lamp'); uvs++; return 'uv'; }
      reach(ids);
      for (const id of ids) if (ents.find(e => e.id === id)?.veiled) throw new Error('waiting for a hidden thing ' + id);
      if (ids[0].startsWith('odesk')) { desks++; walkTo(oddDesk); return oddDesk; }
      if (ents.some(e => e.noisy)) {
        // Phải có đường tới đích mà không giẫm mảnh kính nào
        const goal = ents.find(v => v.id === ids[0]);
        const free = (x, y) => grid[y]?.[x] === '.' && !ents.some(o => o.x === x && o.y === y && (!o.flat || o.noisy));
        const seen = new Set([at.join()]), q = [at];
        let ok = false;
        while (q.length && !ok) {
          const [x, y] = q.shift();
          if (Math.abs(x - goal.x) + Math.abs(y - goal.y) <= 1) { ok = true; break; }
          for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const k = [x+dx, y+dy].join(); if (free(x+dx, y+dy) && !seen.has(k)) { seen.add(k); q.push([x+dx, y+dy]); } }
        }
        if (!ok) throw new Error('no quiet way to ' + ids[0] + ' from ' + at);
        quietRoutes.add(ids[0]);
      }
      walkTo(ids.includes('fwd') || ids.includes('m1') ? null : ids[0]);
      if (opt.failOnce && ids.includes(opt.failOnce) && loops === 0) { loops++; throw new Error(opt.kind || 'LOOP'); }
      if (ids.includes('fwd')) {
        const look = ents.filter(e => e.id.startsWith('lp_')).map(e => e.kind + '@' + e.x + ',' + e.y).sort().join(' ');
        if (!ids.includes('back')) { loopRef = look; return 'fwd'; }
        const odd = look !== loopRef;
        if (odd) oddSeen.add(look.split(' ').filter(s => !loopRef.split(' ').includes(s)).join(' ') || 'mat do');
        if (opt.loopSlow && limit && loopTimeouts < 2) { loopTimeouts++; return 'timeout'; }
        if (opt.loopWrong && !loopDied) { return odd ? 'fwd' : 'back'; }
        return odd ? 'back' : 'fwd';
      }
      if (ids.includes('m1')) return ids[mirrorTry++ % 3];
      return ids[0];
    },
    present: async q => { const k = Object.keys(plan).find(k => k.startsWith('P:') && q.startsWith(k.slice(2))); if (!k) throw new Error('no present plan: ' + q); const want = plan[k]; if (opt.nullFirst && !opt.nulled) { opt.nulled = 1; nulls++; return null; } if (state.box.includes(want)) { state.box = state.box.filter(x => x !== want); if (state.inv.length >= Story.BAG) state.box.push(state.inv.shift()); state.inv.push(want); } if (!state.inv.includes(want) && !state.clues.includes(want)) { if (++nulls > 50) throw new Error('never got ' + want); return null; } return want; },
    checkpoint: ch => { last = { chapter: ch, stage: 0, state: JSON.stringify(state) }; }, lastSave: () => last, resave: () => {},
    setDeath: () => {}, finish: n => 'rank',
    file: async (title, body) => { heard.push(String(body)); files++; if (!state.files.some(f => f[0] === title)) state.files.push([title, body]); },
    insight: async () => { insights++; },
    god: () => false, mark: () => {},
    openShortcut: id => { if (!Campus.SHORTCUTS.some(s => s.id === id)) throw new Error('no shortcut ' + id); },
    deskHunt: (kind, pick) => {
      const o = grid === CG ? Campus.ZONES.classroom : { ox: 0, oy: 0 }, list = [];
      for (const y of [4, 6, 8]) for (const x of [3, 6, 9, 12, 15]) {
        if (grid[y + o.oy][x + o.ox] !== 'D') throw new Error('desk is not a desk ' + x + ',' + y);
        if (!ents.some(e => e.x === x + o.ox && e.y === y + o.oy)) list.push([x + o.ox, y + o.oy]);
      }
      if (list.length < 8) throw new Error('too few desks ' + list.length);
      list.forEach(([x, y], i) => ents.push({ id: 'odesk' + i, x, y }));
      oddDesk = 'odesk' + (pick % list.length);
      seen_('desk', pick % list.length);
      return { ids: list.map((_, i) => 'odesk' + i), odd: oddDesk };
    },
    gate: () => {},
    nightfall: async (hunts, silent) => {
      if (silent) resumedDark++; else dusks++;
      for (const h of hunts || []) if (grid === CG && !Campus.ZONES[h.zone]) throw new Error('bad hunt zone ' + h.zone);
      hide();
    },
    shake: () => {},
    scene: async play => { scenes++; await play(); },
    shot: async id => { if (id !== 'me' && !ents.some(e => e.id === id)) throw new Error('shot: nobody ' + id); },
    shotEnd: () => {}, ghost: () => {}, thunder: () => {}, blackout: async () => {}, flinch: async () => {},
    emote: async id => { if (id !== 'me' && !ents.some(e => e.id === id)) throw new Error('emote: nobody ' + id); },
    bubble: async id => { if (id !== 'me' && !ents.some(e => e.id === id)) throw new Error('bubble: nobody ' + id); },
    tense: () => !opt.day, pressure: r => { if (r) pressured++; }, foe: () => 'ke', drain: n => { drains++; },
    enter: async spec => { ents.push({ ...spec, x: at[0], y: at[1], stay: true, flat: true }); entered.add(spec.id); },
    leave: async id => { if (!ents.some(e => e.id === id)) throw new Error('leave: nobody ' + id); ents = ents.filter(e => e.id !== id); },
    autosave: (chapter, stage) => { autos++; last = { chapter, stage, state: JSON.stringify(state) }; },
    rhythm: async (h, beats) => { if (!/^[CT]{5}$/.test(beats)) throw new Error('bad beats ' + beats); if (opt.closeEach && !closed.has(h)) { closed.add(h); return null; } knocks++; return true; },
    choose: async (q, options, hint) => { if (opt.closeEach && hint && !closed.has(q)) { closed.add(q); closes++; return null; } if (q.startsWith('Cào chữ')) return options.indexOf('"Huy ơi"');
      if (q.startsWith('[10]')) return seen_(10, options.indexOf(holderFrom(heard)));
      if (q.startsWith('[12]')) return seen_(12, options.findIndex(o => o.includes('then cài giấu')));
      if (q.startsWith('Chạm vào')) { const good = heard[heard.length - 1].includes('gọng đen'); if (good) seen_(6, mirrorTry % 3); return good ? 0 : 1; }
      if (q.startsWith('[vy2]') || q.startsWith('[hung]')) return opt.lie ? 1 : 0;
      if (opt.trapOnce && q.startsWith(opt.trapOnce) && !opt.trapped) { opt.trapped = 1; return 0; }
      if (q.startsWith('[call]')) { calls++; return opt.call ?? 1; }
      if (q.startsWith('[keep]')) return seen_('keep', options.findIndex(o => o.startsWith('Cuống vé')));
      if (q.startsWith('[tu]')) { traps++; const k = options.findIndex(o => o.startsWith('Cài then')); return k >= 0 ? k : options.findIndex(o => o.startsWith(opt.ask ? 'Hỏi' : 'Gõ')); }
      if (q.startsWith('[goi]')) { traps++; const m = options.findIndex(o => o.startsWith('Liếc')); return m >= 0 ? m : options.indexOf('Đi tiếp'); }
      if (q.startsWith('[giong]')) { traps++; return options.findIndex(o => o.startsWith('Đứng im')); } if (opt.trapOnce && q.startsWith(opt.trapOnce) && !opt.trapped) { opt.trapped = 1; return 0; } const k = Object.keys(plan).find(k => q.startsWith(k)); if (k === undefined) throw new Error('no plan for: ' + q); return plan[k]; },
    code: async (q, hint, ui) => { if (opt.closeEach && !closed.has(q)) { closed.add(q); closes++; return null; } if (opt.wrong && q.startsWith(opt.wrong.q) && opt.wrong.n > 0) { opt.wrong.n--; return opt.wrong.late ? Story.TIMEOUT : '0000x'; } return String(solveCode(q, heard, state, ui)); },
    order: async (q, items) => (opt.closeEach && !closed.has(q) && (closed.add(q), closes++, true)) ? null : solveOrder(q, items, heard),
    react: async q => q.startsWith('Ổ khóa') ? (opt.badNhien && !opt.caught ? (opt.caught = 1, 1) : 0) : q.includes('"Huy') ? 0 : q.includes('"Nhiên') ? 1 : -1,
    chase: async ({ from, zone, ids, seconds, speed = 270 }) => { const z = Campus.ZONES[zone]; reach(ids); escapes++; route([from[0] + z.ox, from[1] + z.oy], ids[0], seconds, speed); return opt.slow && !opt.slowed ? (opt.slowed = 1, null) : ids[0]; },
    level: () => 'normal', gloom: () => {},
    calm: () => { order3.push('calm'); },
    focus: () => {}, update: (id, change) => { const e = ents.find(v => v.id === id); if (e) Object.assign(e, change); }, light: () => {}, sound: () => {}, mood: () => {}, refresh: () => {}, beep: () => {}, toast: () => {},
    jumpscare: async () => {}, gameOver: async () => { loopDied = true; deathsSeen++; },
    clock: { start() {}, set() {}, stop() {} },
    remove: id => { ents = ents.filter(e => e.id !== id); }, add: ({ zone, ...e }) => { const o = grid === CG && zone ? Campus.ZONES[zone] : { ox: 0, oy: 0 }; ents.push({ ...e, x: e.x + o.ox, y: e.y + o.oy }); },
  };
  await Story.run(E, opt.from || 0);
  if (!opt.failOnce && !opt.closeEach && !opt.trapOnce) night3Order = order3.join(' > ');
  codesSeen.add(state.codes.staff + state.codes.order.join(''));
  return `knock ${knocks}, esc ${escapes}, long ${state.flags.long}, loc ${state.flags.loc}, push ${pushes}, sw ${switches}, worlds ${worlds}, lost ${state.lost.length}, combos ${combos}, box ${state.box.length}, nulls ${nulls}, resumed ${resumed}, ending ${state.flags.ending}, inv ${state.inv.length}, clues ${state.clues.length}, docs ${state.docs.length}, closes ${closes}, dusks ${dusks}, autos ${autos}, resumedDark ${resumedDark}, kept ${kept}, deaths ${state.deaths}, sonar ${sonarScenes}, quiet ${[...quietRoutes].join('/')}, pages ${state.pages.length}, trust ${state.trust}, loops ${state.loops}, notes ${state.notes.length}, desks ${desks}, uv ${uvs}, files ${files}, insights ${insights}, scenes ${scenes}, calls ${calls}, traps ${traps}, pressured ${pressured}, drains ${drains}, nooks ${nooks}, inPlace ${[...inPlace].join('/')}`;
}

const PART = process.env.PHAN || '';
(async () => {
  if (PART !== '2') {
  const smart = new Proxy(RIGHT, { get: (t, k) => k === k === 'unused' ? 0 : t[k] });
  console.log('true      :', await play(smart));
  console.log('lose Phú  :', await play({}, { loseBuddy: 'Phú' }));
  console.log('lose Phúc :', await play({}, { loseBuddy: 'Phúc' }));
  console.log('leave Long:', await play({}, { abandon: true }));
  console.log('scold Lộc :', await play({ '[loc]': 1 }));
  console.log('stay      :', await play({ 'ĐIỂM DANH: "Đinh': 1 }));
  console.log('blame     :', await play({ '[phat]': 0 }));
  console.log('no pages  :', await play({}, { skipPages: true }));
  console.log('wrong ans :', await play({ 'ĐIỂM DANH: "Lâm': 0 }));
  console.log('loop retry:', await play({}, { failOnce: 'k2' }));
  console.log('guard     :', await play({}, { failOnce: 'tusat', kind: 'GUARD' }));
  console.log('guard+save:', await play({}, { failOnce: 'tusat', kind: 'GUARD', usePc: true }));
  console.log('cancel pres:', await play({}, { nullFirst: true }));
  console.log('trap death:', await play({}, { trapOnce: '[goi]', usePc: true }));
  console.log('loop+save :', await play({}, { failOnce: 'k2', usePc: true }));
  console.log('nhien caught:', await play({}, { badNhien: true }));
  console.log('slow escape:', await play({}, { slow: true }));
  console.log('route:', routeInfo);
  console.log('loop slow :', await play({}, { loopSlow: true }));
  console.log('loop wrong:', await play({}, { loopWrong: true }));
  console.log('night 3 order:', night3Order);
  console.log('wrong sw  :', await play({}, { wrongBreaker: true }));
  console.log('close each:', await play({}, { closeEach: true }));
  // Thư viện khóa thì không được có đường vòng nào lọt vào
  const locked = new Set(Campus.GATES.library.map(([x, y]) => x + ',' + y)), seen = new Set(['36,10']), q = [[36, 10]];
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const k = (x+dx) + ',' + (y+dy); if (CG[y+dy]?.[x+dx] === '.' && !locked.has(k) && !seen.has(k)) { seen.add(k); q.push([x+dx, y+dy]); } } }
  if ([...seen].some(k => { const [x, y] = k.split(',').map(Number); return Campus.zoneAt(x, y) === 'library'; })) throw new Error('library can be entered without the card');
  console.log('locked library: no way around');
  for (const [name, id] of [['die night1', 'desk'], ['die night2', 'anhgv'], ['die night3', 'm1'], ['die night4', 'sac'], ['die night5', 'balo'], ['die night6', 'cuaham']])
    console.log(name.padEnd(10) + ':', await play({}, { failOnce: id, kind: 'GAMEOVER' }));
  for (const id of ['khe', 'phuy1', 'nap', 'phuy2', 'cauthang'])
    console.log(('caught ' + id).padEnd(12) + ':', await play({}, { failOnce: id, kind: 'GUARD' }));
  for (let k = 1; k < 7; k++) console.log('jump night ' + (k + 1) + ':', await play({}, { from: k }));
  console.log('wrong x2  :', await play({}, { wrong: { q: '[5]', n: 2 } }));
  console.log('wrong x3  :', await play({}, { wrong: { q: '[13]', n: 3 } }));
  console.log('timeout x3:', await play({}, { wrong: { q: '[4]', n: 3, late: true } }));
  console.log('day wrong :', await play({}, { wrong: { q: '[3]', n: 5 }, day: true }));
  console.log('open tu   :', await play({}, { trapOnce: '[tu]' }));
  console.log('open voice:', await play({}, { trapOnce: '[giong]' }));
  console.log('ask first :', await play({}, { ask: true }));
  console.log('loc outside:', await play({ '[loc]': 1 }));
  for (const c of [0, 2]) console.log('call ' + c + '    :', await play({}, { call: c }));
  console.log('no video  :', await play({}, { novideo: true }));
  console.log('lie       :', await play({}, { lie: true }));
  console.log('too slow  :', await play({}, { timeout: true }));
  // Lối tắt: đứng đúng phía thì tới được cửa, và hai phía vẫn thông bằng đường vòng
  for (const sc of Campus.SHORTCUTS) for (const [x, y] of sc.cells) if (CG[y][x] !== '.') throw new Error('shortcut cell is wall ' + sc.id);
  for (const [zone, x, y] of Campus.HIDDEN) { const z = Campus.ZONES[zone]; if (CG[z.oy + y][z.ox + x] !== '.') throw new Error('hidden ink not on floor ' + zone + ' ' + x + ',' + y); }
  }
  if (PART === '1') return;
  for (let i = 0; i < 30; i++) await play();
  console.log('code variants seen:', codesSeen.size);
  console.log('different hallway oddities seen:', oddSeen.size);
  for (let i = 0; i < 120; i++) await play();
  console.log('different answers per puzzle:', Object.keys(seenAnswers).sort((a, b) => a - b).map(n => `${n}:${seenAnswers[n].size}`).join(' '));
  console.log('30 random runs ok');
  console.log('hide spots per scene:', [...hideCounts].sort((a, b) => a - b).join(' '), '| behind locked doors:', unreachableHides.size);
  console.log('items without furniture:', [...stands].join(' | '));
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
