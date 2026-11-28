// Mỗi câu đố một kiểu thao tác: ổ khóa, bàn phím, đồng hồ, thẻ xếp chỗ, soi cận cảnh...
// Chỉ đổi cách bấm; câu hỏi và đáp án vẫn do story.js quyết định.
// build(host, ui, { submit, sound, portrait, items, options }) trả về hàm nhận phím (hoặc null).
const Puzzles = (() => {
  const el = (tag, cls, text) => {
    const x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text !== undefined) x.textContent = text;
    return x;
  };
  const button = (cls, text, label, onClick) => {
    const b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.onclick = () => { b.blur(); onClick(); };
    return b;
  };
  const svg = (w, h, body) => {
    const d = el('div', 'pz-art');
    d.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
    return d;
  };
  const row = (...kids) => { const r = el('div', 'pz-row'); r.append(...kids); return r; };
  const confirm = (text, onClick) => button('pz-go', text, null, onClick);

  // ---------- Câu số và chữ ----------

  // Ổ khóa bánh xoay: mỗi bánh một chữ số hoặc một chữ cái
  function wheels(host, count, alphabet, goText, h) {
    const at = Array(count).fill(0), faces = [];
    let cursor = 0;
    const paint = i => { faces[i].textContent = alphabet[at[i]]; };
    const turn = (i, step) => { at[i] = (at[i] + step + alphabet.length) % alphabet.length; paint(i); h.sound('tick'); };
    const bar = el('div', 'pz-row pz-lock');
    for (let i = 0; i < count; i++) {
      const w = el('div', 'pz-wheel'), face = el('b', '', alphabet[0]);
      faces.push(face);
      w.append(button('pz-arrow', '▲', `Bánh ${i + 1} tăng`, () => turn(i, 1)), face, button('pz-arrow', '▼', `Bánh ${i + 1} giảm`, () => turn(i, -1)));
      bar.append(w);
    }
    const value = () => at.map(k => alphabet[k]).join('');
    host.append(bar, confirm(goText, () => h.submit(value())), el('div', 'pz-tip', 'Bấm ▲ ▼ hoặc gõ phím, Enter để thử'));
    // Gõ phím: điền lần lượt từng bánh
    return e => {
      if (e.key === 'Enter') { h.submit(value()); return true; }
      if (e.key === 'Backspace') { cursor = Math.max(0, cursor - 1); at[cursor] = 0; paint(cursor); return true; }
      const k = alphabet.indexOf(e.key.toUpperCase());
      if (e.key.length !== 1 || k < 0) return false;
      at[cursor % count] = k;
      paint(cursor % count);
      h.sound('tick');
      cursor = (cursor + 1) % count;
      return true;
    };
  }

  // Bàn phím số của tủ hồ sơ
  function keypad(host, count, h) {
    let typed = '';
    const screen = el('div', 'pz-screen');
    const paint = () => { screen.textContent = (typed + '____').slice(0, count).split('').join(' '); };
    const press = d => { if (typed.length < count) { typed += d; h.sound('tick'); paint(); } };
    const del = () => { typed = typed.slice(0, -1); paint(); };
    const go = () => { if (typed.length === count) h.submit(typed); else h.sound('bad'); };
    const pad = el('div', 'pz-pad');
    for (const d of '123456789') pad.append(button('pz-key', d, null, () => press(d)));
    pad.append(button('pz-key', '⌫', 'Xóa một số', del), button('pz-key', '0', null, () => press('0')), button('pz-key pz-ok', '✔', 'Xác nhận', go));
    paint();
    host.append(screen, pad);
    return e => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') del();
      else if (e.key === 'Enter') go();
      else return false;
      return true;
    };
  }

  // Vòng khóa tròn: mười chữ số xếp quanh vòng, số trên đỉnh là số đang chọn
  function ring(host, count, h) {
    const at = Array(count).fill(0), dials = [];
    const paint = i => {
      let body = '<circle cx="48" cy="48" r="45" fill="#6a6f78" stroke="#2a2d33" stroke-width="4"/><circle cx="48" cy="48" r="20" fill="#3a3e46"/>';
      for (let d = 0; d < 10; d++) {
        const a = (d - at[i]) * Math.PI / 5, top = d === at[i];
        body += `<text x="${48 + Math.sin(a) * 32}" y="${53 - Math.cos(a) * 32}" text-anchor="middle" font-size="${top ? 17 : 11}" font-weight="${top ? 700 : 400}" fill="${top ? '#ffd24a' : '#16181c'}">${d}</text>`;
      }
      body += '<path d="M48 0 l6 9 h-12 z" fill="#d0282c"/>';
      dials[i].innerHTML = `<svg width="96" height="96" viewBox="0 0 96 96">${body}</svg>`;
    };
    const turn = (i, step) => { at[i] = (at[i] + step + 10) % 10; paint(i); h.sound('tick'); };
    const bar = el('div', 'pz-row');
    for (let i = 0; i < count; i++) {
      const box = el('div', 'pz-wheel'), dial = el('div', 'pz-art');
      dials.push(dial);
      box.append(dial, row(button('pz-arrow', '⟲', `Vòng ${i + 1} lùi`, () => turn(i, -1)), button('pz-arrow', '⟳', `Vòng ${i + 1} tiến`, () => turn(i, 1))));
      bar.append(box);
      paint(i);
    }
    host.append(bar, confirm('Kéo then', () => h.submit(at.join(''))));
    return e => { if (e.key === 'Enter') { h.submit(at.join('')); return true; } return false; };
  }

  const dialFace = (ticks, majors) => {
    let body = '<circle cx="80" cy="80" r="74" fill="#e8dfc4" stroke="#6a4a2a" stroke-width="7"/>';
    for (let i = 0; i < ticks; i++) {
      const a = i * 2 * Math.PI / ticks, big = i % majors === 0, r = big ? 56 : 62;
      body += `<line x1="${80 + Math.sin(a) * r}" y1="${80 - Math.cos(a) * r}" x2="${80 + Math.sin(a) * 67}" y2="${80 - Math.cos(a) * 67}" stroke="#2a2418" stroke-width="${big ? 3 : 1}"/>`;
    }
    return body;
  };
  const hand = (turns, length, width, color) =>
    `<line x1="80" y1="80" x2="${80 + Math.sin(turns * 2 * Math.PI) * length}" y2="${80 - Math.cos(turns * 2 * Math.PI) * length}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

  // Đồng hồ chỉnh kim (kiểu 24 giờ). Trả về "HHMM".
  function clock(host, h) {
    let total = 12 * 60;
    const face = el('div', 'pz-art'), screen = el('div', 'pz-screen');
    const two = n => String(n).padStart(2, '0');
    const paint = () => {
      const hh = total / 60 | 0, mm = total % 60;
      face.innerHTML = `<svg width="160" height="160" viewBox="0 0 160 160">${dialFace(60, 5)}${hand((hh % 12 + mm / 60) / 12, 38, 6, '#16181c')}${hand(mm / 60, 60, 3, '#8a1018')}<circle cx="80" cy="80" r="5" fill="#16181c"/></svg>`;
      screen.textContent = `${two(hh)}:${two(mm)}`;
    };
    const move = d => { total = (total + d + 1440) % 1440; paint(); h.sound('tick'); };
    const go = () => h.submit(`${two(total / 60 | 0)}${two(total % 60)}`);
    const side = el('div', 'pz-col');
    side.append(screen,
      row(button('pz-key', '−1 giờ', null, () => move(-60)), button('pz-key', '+1 giờ', null, () => move(60))),
      row(button('pz-key', '−5 phút', null, () => move(-5)), button('pz-key', '+5 phút', null, () => move(5))),
      row(button('pz-key', '−1 phút', null, () => move(-1)), button('pz-key', '+1 phút', null, () => move(1))),
      confirm('Chốt giờ này', go));
    paint();
    host.append(row(face, side));
    return e => { if (e.key === 'Enter') { go(); return true; } return false; };
  }

  // Đồng hồ bấm giờ: chỉnh số phút
  function stopwatch(host, h) {
    let value = 0;
    const face = el('div', 'pz-art'), screen = el('div', 'pz-screen');
    const paint = () => {
      face.innerHTML = `<svg width="160" height="160" viewBox="0 0 160 160">${dialFace(60, 5)}${hand((value % 60) / 60, 62, 4, '#8a1018')}<circle cx="80" cy="80" r="6" fill="#16181c"/></svg>`;
      screen.textContent = `${value} phút`;
    };
    const move = d => { value = Math.max(0, Math.min(120, value + d)); paint(); h.sound('tick'); };
    const side = el('div', 'pz-col');
    side.append(screen,
      row(button('pz-key', '−10', null, () => move(-10)), button('pz-key', '+10', null, () => move(10))),
      row(button('pz-key', '−1', null, () => move(-1)), button('pz-key', '+1', null, () => move(1))),
      confirm('Bấm dừng', () => h.submit(String(value))));
    paint();
    host.append(row(face, side));
    return e => { if (e.key === 'Enter') { h.submit(String(value)); return true; } return false; };
  }

  // Vali: khoanh dòng đáng ngờ trên sao kê (để tự cộng), rồi vặn khóa hai số
  function suitcase(host, ui, h) {
    const paper = el('div', 'pz-paper');
    paper.append(el('div', 'pz-tip', 'Bấm vào dòng để khoanh đỏ'));
    for (const line of ui.lines) {
      const b = button('pz-line', line, null, () => { b.classList.toggle('on'); h.sound('tick'); });
      paper.append(b);
    }
    host.append(paper);
    return wheels(host, 2, '0123456789', 'Mở khóa vali', { ...h, submit: text => h.submit(String(Number(text))) });
  }

  // ---------- Xếp thẻ ----------

  // Cầm một thẻ rồi đặt vào một chỗ; bấm chỗ đã có thẻ để gỡ ra
  function slots(host, items, names, slotClass, before, after, h) {
    const placed = Array(items.length).fill(null);
    let held = null;
    const pool = el('div', 'pz-row'), line = el('div', 'pz-row pz-slots');
    const draw = () => {
      pool.textContent = '';
      line.textContent = '';
      items.forEach((text, i) => {
        if (placed.includes(i)) return;
        pool.append(button('pz-card' + (held === i ? ' on' : ''), text, null, () => { held = held === i ? null : i; h.sound('tick'); draw(); }));
      });
      if (!pool.children.length) pool.append(el('div', 'pz-tip', 'Đã xếp đủ. Bấm vào chỗ để gỡ ra.'));
      line.append(el('span', 'pz-end', before));
      placed.forEach((item, i) => {
        const s = button(slotClass + (item === null ? '' : ' full'), item === null ? names[i] : items[item], names[i], () => {
          if (held !== null) { placed[i] = held; held = null; } else placed[i] = null;
          h.sound('tick');
          draw();
        });
        line.append(s);
      });
      line.append(el('span', 'pz-end', after));
    };
    draw();
    host.append(pool, line, row(
      button('pz-key', '↺ Xếp lại', null, () => { placed.fill(null); held = null; draw(); }),
      confirm('Xong', () => { if (placed.includes(null)) h.sound('bad'); else h.submit([...placed]); })));
    return null;
  }

  // ---------- Chọn có suy luận ----------

  // Đánh dấu từng lời khai Đúng / Sai, rồi chỉ mặt người cầm chìa
  function suspects(host, ui, h) {
    const marks = ['?', 'Đúng', 'Sai'];
    for (const claim of ui.claims) {
      let k = 0;
      const mark = button('pz-mark', marks[0], 'Đánh dấu lời khai', () => { k = (k + 1) % 3; mark.textContent = marks[k]; mark.dataset.k = k; h.sound('tick'); });
      const line = el('div', 'pz-claim');
      line.append(el('span', '', claim), mark);
      host.append(line);
    }
    let chosen = null;
    const faces = el('div', 'pz-row');
    h.options.forEach((name, i) => {
      const b = button('pz-face', '', name, () => {
        chosen = i;
        [...faces.children].forEach((c, k) => c.classList.toggle('on', k === i));
        h.sound('tick');
      });
      b.append(h.portrait(ui.looks[name]), el('span', '', name));
      faces.append(b);
    });
    host.append(faces, confirm('Người này cầm chìa', () => { if (chosen === null) h.sound('bad'); else h.submit(chosen); }));
    return null;
  }

  // Soi cánh cửa kho: bấm vào từng thứ để xem, rồi chọn cách làm
  const THINGS = {
    rock: '<path d="M8 40 L18 18 L38 12 L56 22 L60 40 Z" fill="#7a746a" stroke="#2a2622" stroke-width="2"/><path d="M20 22 L30 30 L44 20" stroke="#9a948a" stroke-width="2" fill="none"/>',
    cabinet: '<rect x="14" y="0" width="38" height="44" fill="#5f6f7c" stroke="#2c343c" stroke-width="2"/><line x1="33" y1="2" x2="33" y2="42" stroke="#2c343c" stroke-width="2"/><rect x="27" y="22" width="3" height="8" fill="#c8a24a"/><rect x="36" y="22" width="3" height="8" fill="#c8a24a"/>',
    keys: '<circle cx="26" cy="18" r="12" fill="none" stroke="#d8b03a" stroke-width="4"/><path d="M34 26 L54 40 M46 35 L42 41 M52 39 L48 44" stroke="#d8b03a" stroke-width="4" fill="none"/>',
    wire: '<path d="M8 36 C20 6 30 46 40 22 S54 16 60 10" fill="none" stroke="#c0c6ce" stroke-width="3"/>',
  };
  const thingOf = text => (/đá/.test(text) ? 'rock' : /tủ sắt/.test(text) ? 'cabinet' : /giữ chìa/.test(text) ? 'keys' : 'wire');
  function door(host, h) {
    let chosen = null;
    const note = el('div', 'pz-screen pz-small', 'Soi từng thứ quanh cánh cửa');
    const scene = el('div', 'pz-scene');
    scene.append(svg(120, 150, '<rect x="8" y="4" width="104" height="146" fill="#3a2414" stroke="#1a0e06" stroke-width="4"/><rect x="20" y="16" width="80" height="52" fill="#4a3020"/><rect x="20" y="82" width="80" height="56" fill="#4a3020"/><rect x="84" y="72" width="20" height="16" fill="#8a8a8a" stroke="#2a2a2a" stroke-width="2"/><path d="M88 72 v-7 a6 6 0 0 1 12 0 v7" fill="none" stroke="#8a8a8a" stroke-width="3"/>'));
    const spots = h.options.map((text, i) => {
      const b = button(`pz-spot pz-spot${i}`, '', text, () => {
        chosen = i;
        spots.forEach(s => s.classList.toggle('on', s === b));
        note.textContent = text;
        h.sound('tick');
      });
      b.append(svg(68, 46, THINGS[thingOf(text)]));
      scene.append(b);
      return b;
    });
    host.append(scene, note, confirm('Làm cách này', () => { if (chosen === null) h.sound('bad'); else h.submit(chosen); }));
    return null;
  }

  // Đàn organ: nghe một đoạn rồi đàn lại. Phím sáng theo tiếng để tắt âm vẫn chơi được. Trả về chuỗi số phím.
  const KEYS = ['Đồ', 'Rê', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  function organ(host, ui, h) {
    let typed = [], busy = false;
    const screen = el('div', 'pz-screen'), bar = el('div', 'pz-row pz-organ');
    const paint = () => { screen.textContent = ui.notes.map((_, i) => (i < typed.length ? '●' : '○')).join(' '); };
    const light = i => { keys[i].classList.add('on'); h.note(i); setTimeout(() => keys[i].classList.remove('on'), 330); };
    const press = i => {
      if (busy) return;
      light(i);
      typed.push(i);
      paint();
      if (typed.length < ui.notes.length) return;
      const text = typed.join('');
      setTimeout(() => h.submit(text), 380);
    };
    const play = () => {
      if (busy) return;
      busy = true; typed = []; paint();
      ui.notes.forEach((n, i) => setTimeout(() => { if (bar.isConnected) light(n); }, i * 520));
      setTimeout(() => { busy = false; }, ui.notes.length * 520);
    };
    const keys = KEYS.map((name, i) => button('pz-pkey', name, `Phím ${name}`, () => press(i)));
    bar.append(...keys);
    paint();
    host.append(screen, bar, row(confirm('🔊 Nghe', play), button('pz-key', '↺ Đàn lại', null, () => { typed = []; paint(); })),
      el('div', 'pz-tip', 'Bấm phím đàn hoặc gõ 1 - 7'));
    return e => {
      const i = '1234567'.indexOf(e.key);
      if (e.key.length !== 1 || i < 0) return false;
      if (!e.repeat) press(i);
      return true;
    };
  }

  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function build(host, ui, h) {
    host.classList.add('pz');
    switch (ui.type) {
      case 'lock': return wheels(host, ui.digits, '0123456789', 'Giật ổ khóa', h);
      case 'wheels': return wheels(host, ui.length, ALPHABET, 'Chốt chữ', h);
      case 'keypad': return keypad(host, ui.digits, h);
      case 'ring': return ring(host, ui.digits, h);
      case 'clock': return clock(host, h);
      case 'stopwatch': return stopwatch(host, h);
      case 'suitcase': return suitcase(host, ui, h);
      case 'seats': return slots(host, h.items, ['Ghế 1', 'Ghế 2', 'Ghế 3', 'Ghế 4', 'Ghế 5'], 'pz-seat', '🪟 Cửa sổ', '🚪 Cửa ra vào', h);
      case 'timeline': return slots(host, h.items, ['1', '2', '3', '4'], 'pz-time', 'Trước', '→ Sau', h);
      case 'suspects': return suspects(host, ui, h);
      case 'door': return door(host, h);
      case 'organ': return organ(host, ui, h);
      default: throw new Error('Không có kiểu câu đố: ' + ui.type);
    }
  }
  return { build };
})();
