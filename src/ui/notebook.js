// Sổ tay manh mối, hồ sơ chứng cứ, túi đồ, rương, bảng câu đố và trình chứng cứ
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { Sprites } from '../world/sprites.js';
import { Campus } from '../world/campus.js';
import { Story } from '../story/story.js';
import { Puzzles } from '../story/puzzles.js';
import { SOUNDS, tone, noise, soundReady } from '../audio/audio.js';

export function createNotebook(api) {
  // ---------- Sổ tay: chia thẻ, mới nhất lên đầu, mục chưa đọc có nhãn MỚI ----------
  const needed = e => api.focusKeys.some(k => `${e.title}: ${e.body}`.toLowerCase().includes(k.toLowerCase()));
  const BOOK_TABS = [['now', '🎯 Nhiệm vụ'], ['clue', '🔍 Manh mối'], ['side', '🔎 Phụ'], ['page', '📜 Trang sổ'], ['doc', '📄 Hồ sơ']];
  function bookEntries() {
    const out = { now: [], clue: [], side: [], page: [], doc: [] };
    for (const note of api.state.notes || []) {
      const side = note.startsWith('Manh mối phụ — '), proof = note.startsWith('Chứng cứ: ');
      const text = side ? note.slice('Manh mối phụ — '.length) : proof ? note.slice('Chứng cứ: '.length) : note;
      const cut = proof ? -1 : text.indexOf(': ');
      const named = cut > 0 && cut < 45 && !text.slice(0, cut).includes('"');
      out[side ? 'side' : 'clue'].unshift({ key: note, icon: proof ? '✅' : side ? '🔎' : '🔍',
        title: proof ? 'Chứng cứ' : named ? text.slice(0, cut) : '', body: named ? text.slice(cut + 2) : text, proof });
    }
    for (const n of [...(api.state.pages || [])].sort((x, y) => x - y)) out.page.push({ key: 'page:' + n, icon: '📜', title: `Trang ${n}/7`, body: Story.PAGES[n] });
    for (const id of (api.state.docs || []).filter(d => Story.DOCS[d])) out.doc.unshift({ key: 'doc:' + id, icon: '📄', title: Story.DOCS[id][0], body: Story.DOCS[id][1] });
    for (const [title, body] of api.state.files || []) out.doc.unshift({ key: 'file:' + title, icon: '📄', title, body });
    out.now = [...out.clue, ...out.page, ...out.doc].filter(needed);
    return out;
  }
  const unreadCount = () => {
    const seen = new Set(api.state.seen || []);
    return Object.values(bookEntries()).flat().filter(e => !seen.has(e.key)).length;
  };
  function buildNotebook() {
    const entries = bookEntries(), seen = new Set(api.state.seen || []);
    const unread = new Set(Object.values(entries).flat().filter(e => !seen.has(e.key)).map(e => e.key));
    const wrap = document.createElement('div'), tabs = document.createElement('div'), list = document.createElement('div');
    wrap.className = 'book'; tabs.className = 'booktabs'; list.className = 'booklist';
    const el = (cls, text) => { const x = document.createElement('div'); x.className = cls; x.textContent = text; return x; };
    const show = kind => {
      [...tabs.children].forEach(t => t.classList.toggle('on', t.dataset.kind === kind));
      list.textContent = '';
      list.scrollTop = 0;
      if (kind === 'now') {
        // Việc đang phải làm, rồi tới đúng những manh mối cần cho việc đó
        const goal = el('goalcard', '');
        goal.append(el('goalhead', 'VIỆC CẦN LÀM BÂY GIỜ'), el('goaltext', api.$('objective').textContent || 'Đi tiếp theo câu chuyện.'));
        list.appendChild(goal);
        list.appendChild(el('muted', entries.now.length ? `Manh mối cần dùng cho việc này (${entries.now.length}):`
          : 'Chưa có manh mối cho việc này. Hãy tới chỗ có đốm lấp lánh hoặc dấu ! (xem radar hoặc bấm M).'));
      } else if (!entries[kind].length) list.appendChild(el('muted', 'Chưa tìm được gì ở mục này.'));
      // Mục cần cho nhiệm vụ đứng trước, rồi tới mục mới
      const rank = e => (needed(e) ? 2 : 0) + (unread.has(e.key) ? 1 : 0);
      const sorted = [...entries[kind]].sort((x, y) => rank(y) - rank(x));
      for (const e of sorted) {
        const use = needed(e);
        const card = el('card' + (unread.has(e.key) ? ' fresh' : '') + (e.proof ? ' proof' : '') + (use ? ' need' : '')
          + (kind !== 'now' && !use && api.focusKeys.length ? ' old' : ''), '');
        const head = el('cardhead', `${e.icon} ${e.title || 'Ghi chú'}`);
        const addTag = (cls, text) => { const tag = document.createElement('span'); tag.className = cls; tag.textContent = text; head.appendChild(tag); };
        if (use && kind !== 'now') addTag('needtag', '🎯 ĐANG CẦN');
        if (unread.has(e.key)) addTag('newtag', 'MỚI');
        card.append(head, el('cardbody', e.body));
        list.appendChild(card);
        seen.add(e.key);
      }
      api.state.seen = [...seen];
      api.refreshHud();
    };
    for (const [kind, label] of BOOK_TABS) {
      const t = document.createElement('button');
      const fresh = kind === 'now' ? 0 : entries[kind].filter(e => unread.has(e.key)).length;
      const count = kind === 'now' ? String(entries.now.length) : kind === 'page' ? `${entries.page.length}/7` : kind === 'doc' ? String(entries.doc.length)
        : kind === 'side' ? `${entries.side.length}/${Campus.SIDE_TOTAL}` : String(entries.clue.length);
      t.className = 'booktab'; t.dataset.kind = kind;
      t.textContent = `${label} (${count})`;
      if (fresh) { const dot = document.createElement('span'); dot.className = 'newtag'; dot.textContent = '+' + fresh; t.appendChild(dot); }
      t.onclick = () => show(kind);
      tabs.appendChild(t);
    }
    wrap.append(tabs, list);
    show('now');   // luôn mở thẳng vào việc đang phải làm
    return wrap;
  }
  function addTools(p, hint) {
    const row = document.createElement('div'), out = document.createElement('div');
    row.className = 'tools'; out.className = 'toolout';
    let open = '';
    const tool = (label, text) => {
      const b = document.createElement('button');
      b.className = 'tool'; b.textContent = label;
      b.onclick = () => {
        open = open === label ? '' : label;
        out.textContent = '';
        if (open) {
          const content = text();
          if (typeof content === 'string') out.textContent = content;
          else out.appendChild(content);
        }
        out.classList.toggle('plain', !!open && text === buildNotebook);
        out.style.display = open ? 'block' : 'none';
      };
      row.appendChild(b);
    };
    tool('📓 Sổ tay', buildNotebook);
    if (hint) tool('💡 Gợi ý', () => hint);
    p.append(row, out);
  }
  // Túi đồ: các vật phẩm/chứng cứ đã nhặt
  const invList = () => (api.state.inv || []).filter(id => Story.ITEMS[id]);
  const clueList = () => (api.state.clues || []).filter(id => Story.ITEMS[id]);
  const BAG = () => Story.BAG || 8;
  const box = () => api.state.box || (api.state.box = []);
  function itemRow(parent, id, actions) {
    const [ic, nm, ds] = Story.ITEMS[id];
    const row = document.createElement('div');
    row.className = 'itemrow';
    const t = document.createElement('div');
    t.className = 'itemtext';
    t.textContent = `${ic} ${nm} — ${ds}`;
    row.appendChild(t);
    const back = Story.BACKS[id];
    if (back) actions = [...actions, ['🔄 Lật', () => {
      if (row.nextSibling && row.nextSibling.className === 'backside') { row.nextSibling.remove(); return; }
      SOUNDS.open();
      row.after(api.mk('div', 'backside', `Mặt sau: ${back}`));
      api.state.notes = api.state.notes || [];
      const note = `Mặt sau của ${nm}: ${back}`;
      if (!api.state.notes.includes(note)) { api.state.notes.push(note); api.refreshHud(); }
    }]];
    for (const [label, fn, on] of actions) {
      const b = document.createElement('button');
      b.className = 'tool' + (on ? ' on' : '');
      b.textContent = label; b.onclick = fn;
      row.appendChild(b);
    }
    parent.appendChild(row);
  }
  // Ghép hai món theo công thức trong story.js
  function combine(a, b) {
    const r = (Story.RECIPES || []).find(([x, y]) => (x === a && y === b) || (x === b && y === a));
    if (!r) { SOUNDS.bad(); api.toast('Hai món này không ghép được với nhau.'); return; }
    api.state.inv = api.state.inv.filter(id => id !== a && id !== b);
    api.state.inv.push(r[2]);
    SOUNDS.ok();
    api.toast(`🔧 ${r[3]}`, 4000);
    api.refreshHud();
  }
  function hubTabs(p, active) {
    p.classList.add('hub');
    const bar = api.mk('div', 'hubbar');
    for (const [id, label, open] of [['inv', '🎒 Túi đồ', showInventory], ['book', '📓 Sổ tay', showNotebook], ['map', '🗺 Bản đồ', api.showSchoolMap]]) {
      const b = api.mk('button', 'hubtab' + (id === active ? ' on' : ''), label);
      b.type = 'button';
      b.onclick = () => { b.blur(); if (id !== active) open(); };
      bar.append(b);
    }
    p.prepend(bar);
  }
  function showInventory() {
    return new Promise(resolve => {
      let pick = null;
      const render = () => {
        const p = api.openPanel(`🎒 TÚI ĐỒ (${invList().length}/${BAG()})   ·   bấm I để đóng\nBấm "Ghép" lần lượt ở hai món để thử ghép chúng.`);
        p.dataset.toggle = 'KeyI';
        hubTabs(p, 'inv');
        if (!invList().length) { const e = api.mk('div', 'muted', 'Túi đồ đang trống.'); p.appendChild(e); }
        for (const id of invList()) itemRow(p, id, [[pick === id ? 'Đang chọn' : 'Ghép', () => {
          if (!pick) pick = id;
          else if (pick === id) pick = null;
          else { combine(pick, id); pick = null; }
          render();
        }, pick === id]]);
        if (box().length) p.appendChild(api.mk('div', 'muted', `Rương ở máy tính đang giữ ${box().length} món.`));
        p.appendChild(api.mk('div', 'muted', `📁 HỒ SƠ CHỨNG CỨ (${clueList().length}) · giấy tờ, ảnh chụp, lời khai · không chiếm chỗ trong túi`));
        for (const id of clueList()) {
          const [ic, nm, ds] = Story.ITEMS[id];
          if (Story.BACKS[id]) itemRow(p, id, []);
          else p.appendChild(api.mk('div', 'cluerow', `${ic} ${nm} — ${ds}`));
        }
        api.addClose(p, () => { api.closePanel(); resolve(); });
      };
      render();
    });
  }
  // Máy tính: lưu game hoặc mở rương đồ
  function pcMenu(e) {
    const p = api.openPanel('💻 MÁY TÍNH');
    api.addButton(p, `💾 Lưu game (tốn 1 đĩa, đang có ${api.state.saves || 0})`, () => { api.closePanel(); api.savePoint(e); });
    api.addButton(p, `📦 Mở rương đồ (${box().length} món)`, () => { api.closePanel(); showBox(); });
    api.addClose(p, api.closePanel);
  }
  function showBox() {
    const render = () => {
      const p = api.openPanel(`📦 RƯƠNG ĐỒ · Túi ${invList().length}/${BAG()} · Rương ${box().length}`);
      p.appendChild(api.mk('div', 'muted', 'Trong túi:'));
      for (const id of invList()) itemRow(p, id, [['Cất →', () => { api.state.inv = api.state.inv.filter(x => x !== id); box().push(id); render(); }]]);
      p.appendChild(api.mk('div', 'muted', 'Trong rương:'));
      if (!box().length) p.appendChild(api.mk('div', 'muted', '(trống)'));
      for (const id of box()) itemRow(p, id, [['← Lấy', () => {
        if (invList().length >= BAG()) { SOUNDS.bad(); api.toast('Túi đầy! Cất bớt đồ trước.'); return; }
        api.state.box = box().filter(x => x !== id); api.state.inv.push(id); render();
      }]]);
      api.addClose(p, () => { api.closePanel(); api.refreshHud(); });
    };
    render();
  }
  // Chọn một món trong túi đồ để trình ra. Trả về id món đã chọn.
  // Bảng câu đố đóng bằng dấu ✕ thì trả về null: cốt truyện chờ người chơi quay lại đúng chỗ bấm E
  // puzzleSolve: nút debug gọi để coi như đã giải đúng
  // Căng thẳng khi giải đố trong đêm: tense = { left, max, strikes, limit } do cốt truyện đưa vào
  function addTension(p, done) {
    const box = api.mk('div', 'tense'), bar = api.mk('div', 'tbar'), steps = api.mk('span', 'steps', 'Nó ');
    bar.append(api.mk('i'));
    for (let i = 0; i < api.tense.limit; i++) steps.append(api.mk('b', i < api.tense.strikes ? 'on' : ''));
    box.append(api.mk('span', 'heart', '❤'), bar, steps);
    p.insertBefore(box, p.children[1] || null);
    bar.firstChild.style.width = `${100 * api.tense.left / api.tense.max}%`;
    api.timeUp = () => done(Story.TIMEOUT);
  }
  // Mỗi khung hình khi bảng đang mở: trừ giờ, tim đập nhanh dần
  function tickTension(now, dt) {
    if (!api.timeUp || !api.tense || api.$('panel').style.display !== 'block' || api.menuMode || api.dbgOpen()) return;
    if (!api.cheat.god) api.tense.left -= Math.min(dt, 100) / 1000;
    const k = Math.max(0, api.tense.left / api.tense.max), fill = api.$('panel').querySelector('.tbar i');
    if (fill) fill.style.width = `${100 * k}%`;
    api.$('panel').classList.toggle('rush', k < .3);
    if (now > api.thumpAt) {
      api.thumpAt = now + 320 + 900 * k;
      if (soundReady()) { tone(58, .13, 'sine', .22); tone(48, .12, 'sine', .16, .16); }
    }
    if (api.tense.left <= 0) { const out = api.timeUp; api.timeUp = null; out(); }
  }
  // puzzleGate: bảng câu đố / tờ giấy đang mở. Quái vẫn đi lại, tới sát thì gọi nó để bạn buông tay.
  function closable(canClose, build) {
    return new Promise(resolve => {
      const done = v => { api.puzzleGate = null; api.puzzleSolve = null; api.timeUp = null; api.closePanel(); resolve(v); };
      const p = build(done);
      if (canClose) {
        api.addClose(p, () => done(null));
        p.insertBefore(api.mk('div', 'pzwarn'), p.children[1] || null);
        api.puzzleGate = () => done(null);
        api.puzzleSolve = () => done(Story.SKIP);
        if (api.tense) addTension(p, done);
      }
    });
  }
  // Đọc một tờ giấy: hiện nguyên văn và cất vào Hồ sơ để đối chiếu bất cứ lúc nào
  function readFile(title, body) {
    api.state.files = api.state.files || [];
    if (!api.state.files.some(f => f[0] === title)) { api.state.files.push([title, body]); api.refreshHud(); }
    return closable(true, done => {
      const p = api.openPanel(`📄 ${title}`);
      p.append(api.mk('div', 'paper', body), api.mk('div', 'muted', 'Đã cất vào Sổ tay → 📄 Hồ sơ. Bấm N để đọc lại bất cứ lúc nào.'));
      api.addButton(p, 'Gấp lại', () => done(true));
      p.typeKey = e => { if (!['Enter', ' ', 'e', 'E'].includes(e.key)) return false; if (!e.repeat) done(true); return true; };
      return p;
    });
  }
  // Đang giải đố mà trong cảnh có kẻ đi săn: báo tiếng chân, tới sát thì buộc buông tay
  function watchPuzzle() {
    const close = (api.guard && (api.dist(api.guard) <= 3 || api.guardSees())) || (api.stalker && (api.dist(api.stalker) <= 2 || api.stalker.lunge)) || (api.twin && api.dist(api.twin) <= 2);
    if (close) {
      const out = api.puzzleGate;
      api.puzzleGate = null;
      out();
      const now = performance.now();
      for (const who of [api.guard, api.stalker, api.twin]) if (who) who.next = Math.max(who.next, now + 1600);   // đủ kịp bấm E để trốn
      if (api.guard) api.guard.blind = now + 1600;
      SOUNDS.bad();
      api.toast('Bước chân ngay sát bên! Bạn buông tay. Trốn (E cạnh tủ, bàn) hoặc chạy đi!', 3500);
      return;
    }
    const near = api.nearThreat(), level = near <= 7 ? 2 : near <= 13 ? 1 : 0;
    const warn = api.$('panel').querySelector('.pzwarn');
    if (warn) warn.textContent = ['', '👣 Có tiếng bước chân đâu đó... (✕ hoặc Esc để buông tay)', '⚠ NÓ ĐANG TỚI GẦN. Bấm Esc rồi trốn!'][level];
    api.$('panel').dataset.near = String(level);
  }
  function present(title, hint) {
    return closable(true, resolve => {
      const p = api.openPanel(title);
      const list = [...clueList(), ...invList()];
      if (!list.length) { const d = document.createElement('div'); d.textContent = '(Chưa có chứng cứ hay đồ vật nào)'; p.appendChild(d); }
      list.forEach((id, i) => {
        const [ic, nm, ds] = Story.ITEMS[id];
        api.addButton(p, `${i + 1}. ${ic} ${nm} — ${ds}`, () => resolve(id));
      });
      addTools(p, hint);
      return p;
    });
  }

  function showNotebook() {
    const p = api.openPanel('📓 SỔ TAY MANH MỐI   ·   bấm N để đóng');
    p.dataset.toggle = 'KeyN';
    hubTabs(p, 'book');
    p.appendChild(buildNotebook());
    api.addClose(p, api.closePanel);
  }

  // Bảng câu đố có kiểu thao tác riêng (puzzles.js). items: thẻ cần xếp; options: các lựa chọn.
  function custom(title, ui, hint, canClose, extra) {
    return closable(canClose, resolve => {
      const p = api.openPanel(title), host = api.mk('div');
      p.append(host);
      let done = false;
      p.typeKey = Puzzles.build(host, ui, {
        ...extra,
        submit: value => { if (!done) { done = true; resolve(value); } },
        sound: name => (name === 'bad' ? SOUNDS.bad() : soundReady() && tone(1300, .03, 'square', .035)),
        note: i => soundReady() && tone([262, 294, 330, 349, 392, 440, 494][i], .42, 'triangle', .13),
        portrait,
      });
      if (hint) addTools(p, hint);
      return p;
    });
  }
  // Chân dung nhỏ: ảnh thật của bạn bè nếu có, không thì hình pixel
  function portrait(look) {
    const pic = api.PHOTOS[look];
    if (pic) {
      const d = api.mk('div', 'pz-pic');
      d.style.backgroundImage = `url("assets/anh/${pic[0]}.png")`;
      d.style.backgroundSize = pic[1] || 'cover';
      d.style.backgroundPosition = pic[2] || 'center';
      return d;
    }
    const c = api.mk('canvas', 'pz-pic');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(Sprites.person(look, 'down'), 0, 0, 64, 64);
    return c;
  }

  function choose(title, options, hint, ui) {
    if (ui) return custom(title, ui, hint, !!hint, { options });
    return closable(!!hint, resolve => {   // lựa chọn cốt truyện (không có gợi ý) thì phải trả lời ngay
      const p = api.openPanel(title);
      options.forEach((o, i) => api.addButton(p, `${i + 1}. ${o}`, () => resolve(i)));
      if (hint) addTools(p, hint);
      return p;
    });
  }

  function code(title, hint, ui) {
    if (ui) return custom(title, ui, hint, true, {});
    return closable(true, resolve => {
      const p = api.openPanel(title);
      const input = document.createElement('input');
      input.maxLength = 8; input.autocomplete = 'off'; input.enterKeyHint = 'done';
      p.appendChild(input);
      const done = () => resolve(input.value.trim());
      input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(); if (e.key === 'Escape' && p.dismiss) p.dismiss(); };
      api.addButton(p, 'Xác nhận', done);
      addTools(p, hint);
      if (!api.TOUCH) setTimeout(() => input.focus(), 0);   // điện thoại: chạm vào ô thì bàn phím mới bật
      return p;
    });
  }

  // Bấm lần lượt theo thứ tự muốn xếp
  function order(title, items, hint, ui) {
    if (ui) return custom(title, ui, hint, !!hint, { items });
    return closable(!!hint, resolve => {
      const p = api.openPanel(title), picked = [];
      const out = document.createElement('div');
      out.textContent = 'Đã xếp: (trống)';
      p.appendChild(out);
      const buttons = items.map((label, i) => api.addButton(p, label, () => {
        picked.push(i); buttons[i].disabled = true;
        out.textContent = 'Đã xếp: ' + picked.map(k => items[k].split('.')[0]).join(' → ');
        if (picked.length === items.length) { p.dismiss = null; p.querySelector('.xbar')?.remove(); setTimeout(() => resolve(picked), 400); }
      }));
      api.addButton(p, '↺ Xếp lại', () => {
        picked.length = 0; buttons.forEach(b => { b.disabled = false; });
        out.textContent = 'Đã xếp: (trống)';
      });
      addTools(p, hint);
      return p;
    });
  }

  // Phản xạ có giới hạn thời gian; trả về -1 nếu không bấm gì
  function rhythm(heading, beats, hint) {
    return closable(true, resolve => {
      const p = api.openPanel(heading);
      const show = api.mk('div', 'beats', '○ '.repeat(beats.length).trim()), typed_ = api.mk('div', 'muted', 'Bấm "Nghe" rồi gõ lại đúng thứ tự.');
      p.append(show, typed_);
      let at = 0, playing = 0;
      const knock = c => { tone(c === 'C' ? 320 : 120, .16, 'square', .16); noise(.07, c === 'C' ? 1600 : 500, .25); };
      const play = () => {
        if (playing) return;
        playing = 1; at = 0; typed_.textContent = 'Đang nghe...';
        [...beats].forEach((c, i) => setTimeout(() => {
          knock(c);
          show.textContent = [...beats].map((x, k) => (k === i ? (x === 'C' ? '▲' : '▼') : '○')).join(' ');
        }, i * 650));
        setTimeout(() => { playing = 0; show.textContent = '○ '.repeat(beats.length).trim(); typed_.textContent = 'Tới lượt bạn gõ.'; }, beats.length * 650);
      };
      const tap = c => {
        if (playing) return;
        knock(c);
        if (beats[at] !== c) { at = 0; SOUNDS.bad(); typed_.textContent = 'Sai nhịp. Nghe lại rồi gõ từ đầu.'; return; }
        at++;
        typed_.textContent = `Đúng ${at}/${beats.length}`;
        if (at === beats.length) { SOUNDS.ok(); resolve(true); }
      };
      api.addButton(p, '🔊 Nghe', play);
      api.addButton(p, '▲ Gõ cao', () => tap('C'));
      api.addButton(p, '▼ Gõ trầm', () => tap('T'));
      if (hint) p.appendChild(api.mk('div', 'muted', hint));
      return p;
    });
  }
  function react(title, options, ms) {
    return new Promise(resolve => {
      const p = api.openPanel(title);
      let timer;
      const done = i => { clearTimeout(timer); api.closePanel(); resolve(i); };
      options.forEach((o, i) => api.addButton(p, `${i + 1}. ${o}`, () => done(i)));
      const bar = document.createElement('div');
      bar.id = 'bar';
      p.appendChild(bar);
      bar.animate([{ width: '100%' }, { width: '0%' }], { duration: ms, fill: 'forwards' });
      timer = setTimeout(() => done(-1), ms);
    });
  }

  // Màn sang đêm: tên đêm bên trái, trang sổ điểm danh bên phải, đêm nay bị khoanh đỏ. Đêm chưa tới để trống.
  const NIGHTS = ['Ghế trống', 'Thư viện', 'Hai cái bóng', 'Người sống sót', 'Sổ nợ', 'Kho cũ', 'Điểm danh'];
  function nightPage(s, h, p, n, body) {
    s.className = 'night';
    const [name, ...rest] = body.split('\n\n'), left = api.mk('div', 'nleft'), sheet = api.mk('div', 'nsheet');
    p.textContent = '';
    p.append(api.mk('b', '', name), '\n', api.mk('span', '', rest.join('\n')));
    left.append(h, p);
    sheet.append(api.mk('div', 'h', 'SỔ ĐIỂM DANH'));
    NIGHTS.forEach((label, i) => {
      const k = i + 1, row = api.mk('div', 'nrow' + (k < n ? ' done' : k === n ? ' now' : ''));
      row.append(api.mk('span', '', `Đêm ${k}`), api.mk('span', 'nm', k <= n ? label : ''), api.mk('span', 'mk', k < n ? 'có mặt' : k === n ? '?' : ''));
      if (k === n) row.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true"><path d="M8 27C-6 8 90 1 160 2c80 1 136 8 134 20-3 14-90 17-160 16C60 37-4 34 1 18 5 6 60 1 126 0"/></svg>');
      sheet.append(row);
    });
    s.append(left, sheet);
  }
  function title(heading, body, buttons = ['Tiếp tục'], opts = {}) {
    return new Promise(resolve => {
      const s = api.$('screen');
      s.innerHTML = ''; s.className = opts.cg ? 'page ending' : ''; s.dismiss = null;
      const h = document.createElement('h1'); h.textContent = heading;
      const p = document.createElement('p'); p.textContent = body; p.style.whiteSpace = 'pre-line';
      s.append(h);
      const night = /^ĐÊM ([1-7])$/.exec(heading);
      if (night) { nightPage(s, h, p, +night[1], body); }
      if (opts.cg) {
        const img = document.createElement('img');
        img.className = 'ending-cg'; img.src = opts.cg; img.alt = heading;
        s.append(img);
      }
      if (!night) s.append(p);
      buttons.forEach((label, i) => api.addButton(night ? s.querySelector('.nleft') : s, label, () => { s.style.display = 'none'; resolve(i); }));
      s.style.display = 'flex';
      s.querySelector('button').focus();
    });
  }



  return { BAG, choose, code, hubTabs, invList, order, pcMenu, present, react, readFile, rhythm, showInventory, showNotebook, tickTension, title, unreadCount, watchPuzzle };
}
