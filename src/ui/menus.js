// Menu chính, tạm dừng, hướng dẫn, cài đặt, trang phần thưởng sau khi phá đảo, toàn màn hình
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { Sprites } from '../world/sprites.js';
import { Story } from '../story/story.js';
import { settings } from '../core/settings.js';
import { SOUNDS, setMood } from '../audio/audio.js';

export function createMenus(api) {
  // ---------- Menu chính, tạm dừng, hướng dẫn, cài đặt ----------
  function mk(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function page(build, cls = 'page') {
    const s = api.$('screen');
    s.innerHTML = ''; s.className = cls; s.dismiss = null;
    build(s);
    s.style.display = 'flex';
    const b = s.querySelector('button:not(.xclose)');
    if (b) b.focus({ preventScroll: true });
    s.scrollTop = 0;
  }
  const closeScreen = () => { api.$('screen').style.display = 'none'; api.$('screen').className = ''; api.$('screen').dismiss = null; };

  // Hướng dẫn chia thẻ, mỗi thẻ vừa một màn hình. Mỗi ô: [biểu tượng, tên, các ý ngắn]
  const GUIDE = [
    ['🎯 Bắt đầu', [
      ['🧑', 'Bạn là Huy', ['Đêm nào cũng mơ về đêm Nhiên mất tích.', 'Đi hết 7 đêm, tìm sự thật.']],
      ['💡', 'Đèn còn sáng', ['Không có quái. Hỏi chuyện, tìm manh mối.', 'Ngủ dậy máu đầy lại.']],
      ['🌙', 'Trời tối', ['Đủ manh mối thì tối, game tự lưu.', 'Quái thức, người ta đi nấp.']],
      ['💾', 'Lưu game', ['Máy tính trong phòng (tốn 1 đĩa lưu).', 'Phòng y tế là chỗ an toàn.']],
    ]],
    ['⌨ Phím bấm', 'KEYS'],
    ['🏃 Sinh tồn', [
      ['🚪', 'Trốn', ['Đứng cạnh tủ, bàn, bụi cây rồi bấm E.', 'Nó tới lục: qua một trò nín thở, mỗi lần một khác.']],
      ['🔦', 'Đèn pin', ['Làm quái choáng, tốn 25 pin.', 'Chỉ có tác dụng khi bạn nhìn thấy nó.']],
      ['🥫', 'Ném lon', ['Tiếng keng dụ quái đi chỗ khác.', 'Bóng trong gương không nghe.']],
      ['👟', 'Chạy', ['Giữ Shift, nhưng hết hơi thì đi chậm.', 'Chạy gây tiếng động.']],
      ['👥', 'Bạn đồng hành', ['T: nhờ kỹ năng. G: đưa thuốc.', 'Bị kéo đi thì chạy tới bấm E.']],
      ['⚙', 'Độ khó', ['Dễ: gục sau 4 đòn. Vừa: 3. Ác mộng: 2.', 'Đổi trong Cài đặt.']],
    ]],
    ['🔎 Điều tra', [
      ['✨', 'Manh mối', ['Đồ lấp lánh để xem, người có dấu ! để hỏi.', 'Đầu đêm: tìm thứ nằm sai chỗ trong lớp.']],
      ['📓', 'Sổ tay (I)', ['Việc cần làm, manh mối, hồ sơ giấy tờ.', 'Mật mã thường ghép từ hai nơi.']],
      ['🎒', 'Túi đồ', ['Tối đa 6 món, thừa thì vào rương.', 'Bấm Ghép ở hai món để ghép.']],
      ['⏳', 'Giải đố trong đêm', ['Có giờ đếm. Sai ba lần là chết.', 'Quái vẫn đi: nghe tiếng chân thì bấm Esc.']],
      ['🤝', 'Lòng tin', ['Trình đúng chứng cứ, nói thật thì tăng.', 'Đủ cao nhân chứng mới đưa bằng chứng.']],
      ['⚠', 'Bẫy', ['Có lựa chọn chết người.', 'Nhớ kỹ lời đồn và lời người ta dặn.']],
    ]],
    ['👁 Quái vật', [
      ['👤', 'Kẻ Điểm Danh', ['Thấy trong 5 ô, nghe chạy trong 9 ô.', 'Trốn hoặc chiếu đèn.']],
      ['🔔', 'Tiếng gõ', ['Mù, săn theo tiếng.', 'Đừng chạy. Nó gần thì đứng im.']],
      ['🪞', 'Bóng trong gương', ['Nhìn thẳng thì đứng im, quay lưng là tới.', 'Giữ C để đi lùi.']],
      ['🔑', 'Bác Vinh', ['Cầm đèn đi tuần, bị chiếu trúng là thua.', 'Nghe chùm chìa leng keng thì nấp.']],
      ['👂', 'Chơi bằng Nhiên', ['Không đèn: nhìn bằng tiếng động. F để gõ.', 'Chạy, giẫm kính là ồn.']],
      ['📡', 'Dò trên radar', ['Đỏ: Điểm Danh. Tím: Tiếng gõ.', 'Xanh: Gương. Ô cam: bác Vinh.']],
    ]],
    ['🏁 Kết thúc', [
      ['4️⃣', 'Bốn kết', ['Có một kết bí mật.', 'Lựa chọn của bạn đổi đoạn kết.']],
      ['⭐', 'Kết thật', ['Đủ 7 trang sổ, đủ bằng chứng.', 'Đối chất bác Vinh, không mất ai.']],
      ['🏆', 'Xếp hạng', ['Số lần chết, lần lưu, tài liệu, thời gian.', 'Phá đảo mở New Game+, Ác mộng, Chọn đêm.']],
      ['📚', 'Bí mật', ['8 tài liệu rải rác.', 'Đủ 7 manh mối phụ mở phòng bí mật.']],
    ]],
  ];
  // [phím, việc làm]: nhóm chính hiện to, nhóm phụ hiện nhỏ
  const KEYS_MAIN = [
    [['↑', '←', '↓', '→'], 'Di chuyển (W A S D hoặc bấm chuột)'], [['Shift'], 'Chạy'],
    [['E'], 'Một nút cho mọi việc: xem, nhặt, nói, trốn'], [['1', '2', '3', '4'], 'Chọn đèn, thuốc, lon, bạn đồng hành'],
    [['F'], 'Dùng món đang chọn'], [['I'], 'Túi đồ, sổ tay, bản đồ'], [['Esc'], 'Đóng bảng, tạm dừng'],
  ];
  const KEYS_MORE = [['N', 'Sổ tay'], ['M', 'Bản đồ'], ['R', 'Ném lon'], ['Q', 'Uống thuốc'], ['T', 'Kỹ năng bạn'], ['G', 'Đưa thuốc'], ['C', 'Đi lùi'], ['V', 'Âm thanh']];

  const TOUCH_GUIDE = [
    ['🕹', 'Đi và chạy', ['Đặt ngón ở nửa trái, kéo theo hướng muốn đi.', 'Kéo xa hết cỡ là chạy.']],
    ['✋', 'Nút to', ['Chữ trên nút đổi theo việc làm được: xem, nhặt, nói, trốn.', 'Hội thoại: bấm để sang câu.']],
    ['🔦', 'Dùng đồ', ['Chạm ô đồ để chọn, rồi bấm Dùng.', 'Chạm lại ô đang chọn cũng là dùng.']],
    ['☰', 'Menu', ['☰ để tạm dừng. Túi đồ, sổ tay, bản đồ ở thanh trên.', 'Gặp Bóng trong gương sẽ hiện nút Đi lùi.']],
  ];
  function guidePage() {
    return new Promise(resolve => page(s => {
      const tabs = mk('div', 'gtabs'), body = mk('div', 'gbody'), hint = mk('div', 'ghint', api.TOUCH ? 'Chạm thẻ để đổi · ✕ để đóng' : '← → đổi thẻ · Esc đóng');
      let at = 0;
      const show = i => {
        at = (i + GUIDE.length) % GUIDE.length;
        [...tabs.children].forEach((t, k) => t.classList.toggle('on', k === at));
        body.textContent = '';
        const content = api.TOUCH && GUIDE[at][1] === 'KEYS' ? TOUCH_GUIDE : GUIDE[at][1];
        if (content === 'KEYS') {
          const list = mk('div', 'gkeys');
          for (const [keys, what] of KEYS_MAIN) {
            const row = mk('div', 'gkey'), caps = mk('span', 'caps');
            for (const k of keys) caps.append(mk('kbd', '', k));
            row.append(caps, mk('span', '', what));
            list.append(row);
          }
          const more = mk('div', 'gmore');
          for (const [k, what] of KEYS_MORE) {
            const chip = mk('span');
            chip.append(mk('kbd', '', k), document.createTextNode(' ' + what));
            more.append(chip);
          }
          body.append(list, mk('div', 'gsmall', 'Phím tắt thêm'), more);
          return;
        }
        const grid = mk('div', 'gcards');
        for (const [icon, name, lines] of content) {
          const card = mk('div', 'gcard'), head = mk('div', 'ghead');
          head.append(mk('i', '', icon), mk('b', '', name));
          card.append(head);
          for (const line of lines) card.append(mk('p', '', line));
          grid.append(card);
        }
        body.append(grid);
      };
      GUIDE.forEach(([label], i) => {
        const b = mk('button', 'gtab', api.TOUCH && GUIDE[i][1] === 'KEYS' ? '👆 Điều khiển' : label);
        b.type = 'button';
        b.onclick = () => { show(i); SOUNDS.blip(); };
        tabs.append(b);
      });
      s.append(mk('h2', '', 'HƯỚNG DẪN CHƠI'), tabs, body, hint);
      s.onkeydown = e => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault(); e.stopPropagation();
        show(at + step); tabs.children[at].focus(); SOUNDS.blip();
      };
      api.addClose(s, () => { s.onkeydown = null; closeScreen(); resolve(); });
      show(0);
      setTimeout(() => tabs.children[0].focus({ preventScroll: true }), 0);
    }));
  }

  function settingsPage() {
    return new Promise(resolve => page(s => {
      s.append(mk('h2', '', 'CÀI ĐẶT'));
      const box = mk('div', 'sheet');
      const row = (label, control) => { const r = mk('div', 'row'); r.append(mk('span', '', label), control); box.append(r); };
      const toggle = (key, on, off) => {
        const b = mk('button', 'toggle');
        const show = () => { b.textContent = settings[key] ? on : off; b.classList.toggle('off', !settings[key]); };
        b.onclick = () => { settings[key] = !settings[key]; api.saveSettings(); show(); if (key === 'sound' && settings.sound) SOUNDS.ok(); };
        show();
        return b;
      };
      const slider = key => {
        const w = mk('span', 'slider'), i = mk('input'), v = mk('span', 'val', settings[key] + '%');
        i.type = 'range'; i.min = 0; i.max = 100; i.value = settings[key];
        i.oninput = () => { settings[key] = +i.value; v.textContent = i.value + '%'; api.saveSettings(); };
        i.onchange = () => SOUNDS.ok();
        w.append(i, v);
        return w;
      };
      const choice = (key, opts) => {
        const w = mk('span', 'choices');
        const mark = () => w.querySelectorAll('button').forEach((x, k) => x.classList.toggle('on', opts[k][1] === settings[key]));
        for (const [label, val] of opts) {
          const b = mk('button', 'choice', label);
          b.onclick = () => { settings[key] = val; api.saveSettings(); mark(); };
          w.append(b);
        }
        mark();
        return w;
      };
      row('Phản diện (độ khó)', choice('difficulty', [['🙂 Dễ', 'easy'], ['😨 Vừa', 'normal'], ['☠ Ác mộng', 'nightmare']]));
      row('Âm thanh', toggle('sound', '🔊 Bật', '🔇 Tắt'));
      row('Tự vào toàn màn hình', toggle('autoFull', 'Bật', 'Tắt'));
      row('Phong cách nhạc', choice('style', [['🎹 Piano ma mị', 'piano'], ['👻 Rùng rợn', 'ambient'], ['🕹 8-bit', 'chip']]));
      row('Nhạc nền', slider('music'));
      row('Hiệu ứng âm thanh', slider('sfx'));
      row('Tốc độ chữ', choice('text', [['Chậm', 35], ['Vừa', 18], ['Nhanh', 6], ['Hiện ngay', 0]]));
      row('Nhiễu hình VHS', toggle('grain', 'Bật', 'Tắt'));
      s.append(box);
      api.addClose(s, () => { closeScreen(); resolve(); });
    }));
  }

  // Chọn đêm: chỉ những đêm đã đi qua mới có ảnh chụp trạng thái
  function nightPage() {
    const kept = api.loadNights();
    return new Promise(resolve => page(s => {
      s.append(mk('h2', '', 'CHỌN ĐÊM'));
      const nav = mk('nav', 'menu-list');
      for (let i = 0; i < 7; i++) {
        const open = i === 0 || kept[i];
        const b = api.addButton(nav, open ? `🌙  Đêm ${i + 1}` : `🔒  Đêm ${i + 1} (chưa ghi lại, hãy chơi qua một lần)`,
          () => { closeScreen(); resolve({ night: i }); });
        b.disabled = !open;
      }
      s.append(nav, mk('div', 'foot', 'Chơi lại một đêm sẽ thay điểm "Chơi tiếp" hiện tại.'));
      api.addClose(s, () => { closeScreen(); resolve(null); });
    }));
  }
  function galleryPage() {
    return new Promise(resolve => page(s => {
      s.append(mk('h2', '', 'PHÒNG ẢNH'));
      const grid_ = mk('div', 'gallery');
      const names = {};   // một người có thể được gọi hai cách: lấy cách đầy đủ hơn
      for (const [name, look] of Object.entries(Story.SPEAKERS)) if (!names[look] || name.length > names[look].length) names[look] = name;
      for (const [look, name] of Object.entries(names)) {
        const card = mk('figure'), pic = api.PHOTOS[look];
        let art;
        if (pic) {
          art = mk('div', 'portrait');
          art.style.backgroundImage = `url("assets/anh/${pic[0]}.png")`;
          art.style.backgroundSize = pic[1] || 'cover';
          art.style.backgroundPosition = pic[2] || 'center';
        } else {
          art = mk('canvas', 'portrait');
          art.width = art.height = 96;
          const c = art.getContext('2d');
          c.imageSmoothingEnabled = false;
          c.drawImage(Sprites.person(look, 'down'), 0, 0, 96, 96);
        }
        card.append(art, mk('figcaption', '', name));
        grid_.append(card);
      }
      s.append(grid_);
      api.addClose(s, () => { closeScreen(); resolve(); });
    }));
  }
  function endingsPage() {
    const seen = api.loadClear().endings || [];
    return new Promise(resolve => page(s => {
      s.append(mk('h2', '', 'CÁC KẾT THÚC'));
      const box = mk('div', 'sheet');
      for (const [n, name] of Object.entries(Story.ENDING_TITLES))
        box.append(mk('h3', '', seen.includes(+n) ? `✔ ENDING ${n} · ${name}` : `🔒 ENDING ${n} · ???`));
      box.append(mk('p', '', `Đã mở ${seen.length}/4 · Hạng cao nhất ${api.loadClear().best || '-'}`));
      s.append(box);
      api.addClose(s, () => { closeScreen(); resolve(); });
    }));
  }

  // Trình duyệt chỉ cho vào toàn màn hình từ một lần chạm hay bấm, không cho vào ngay khi mở trang.
  // Điện thoại thì khóa luôn chiều ngang. Trả về undefined nếu máy không cho (iPhone).
  const goFull = () => document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })
    .then(() => { if (api.TOUCH) screen.orientation?.lock?.('landscape').catch(() => {}); });
  // Máy tính: chỉ một lần, ai đã thoát ra thì không bị kéo vào lại.
  // Điện thoại: hễ đang ở ngoài (lỡ vuốt, vừa chuyển ứng dụng) thì lần chạm kế tiếp vào lại. Tắt trong Cài đặt.
  let triedFull = false, askedAt = -1e9;
  function autoFull(e) {
    if (e.key === 'Escape' || e.key === 'F11' || e.target?.closest?.('input, #install, #tc-full')) return;
    if (triedFull && !api.TOUCH) return;
    triedFull = true;
    if (!settings.autoFull || api.APP || document.fullscreenElement || performance.now() - askedAt < 700) return;   // một cái chạm chỉ xin một lần
    askedAt = performance.now();
    goFull()?.catch(() => {});
  }
  addEventListener('click', autoFull, true);
  addEventListener('keydown', autoFull, true);
  // Cần gạt và nút cảm ứng không sinh ra 'click' nên nghe cả lúc nhấc ngón
  addEventListener('pointerup', e => { if (api.TOUCH && e.pointerType !== 'mouse') autoFull(e); }, true);
  async function rewardPage() {
    for (;;) {
      const what = await new Promise(resolve => page(s => {
        s.append(mk('h2', '', 'PHẦN THƯỞNG PHÁ ĐẢO'));
        const nav = mk('nav', 'menu-list');
        for (const [label, v] of [['🌙  Chọn đêm', 'night'], ['🖼  Phòng ảnh', 'photo'], ['🏁  Các kết thúc', 'end']])
          api.addButton(nav, label, () => resolve(v));
        s.append(nav);
        api.addClose(s, () => resolve(null));
      }));
      if (!what) { closeScreen(); return null; }
      if (what === 'photo') await galleryPage();
      else if (what === 'end') await endingsPage();
      else { const pick = await nightPage(); if (pick) return pick; }
    }
  }

  function mainMenu(saved) {
    api.menuMode = true;
    api.clock = null; api.guard = null; api.setBeep(0);
    api.$('hud').style.display = 'none';
    api.setMap('classroom', { at: [10, 7], night: true, ents: [
      { id: 'menu-ke', look: 'ke', x: 13, y: 4 }, { id: 'menu-chair', kind: 'chair', x: 7, y: 5 },
    ] });
    setMood('title');
    return new Promise(resolve => {
      const done = v => { closeScreen(); api.menuMode = false; api.$('hud').style.display = ''; resolve(v); };
      // Một mục menu: biểu tượng, tên, dòng mô tả nhỏ
      const item = (nav, icon, label, desc, fn, main) => {
        const b = api.addButton(nav, '', fn);
        b.className = 'mi' + (main ? ' main' : '');
        const tx = mk('span', 'tx', label);
        if (desc) tx.append(mk('small', '', desc));
        b.append(mk('span', 'ic', icon), tx);
        return b;
      };
      const show = () => page(s => {
        const logo = mk('h1', 'logo', 'BẢY ĐÊM');
        logo.dataset.text = 'BẢY ĐÊM';
        for (const [left, delay] of [[38, 0], [128, 1.7], [262, .8], [372, 2.6]]) {
          const d = mk('span', 'drip');
          d.style.left = left + 'px'; d.style.animationDelay = delay + 's';
          logo.append(d);
        }
        const sub = mk('div', 'sub');
        sub.append(mk('b', '', 'Sông Hàn, 14/11. '), document.createTextNode('Đêm nào cũng mưa. Đêm nào cũng có một người vắng mặt, và Kẻ Điểm Danh chưa gọi xong tên.'));
        s.append(mk('div', 'kicker', 'TRINH THÁM · KINH DỊ · SINH TỒN'), logo, sub);
        const resume = saved && (saved.chapter > 0 || saved.stage > 0);
        if (resume) {
          const card = mk('div', 'savecard'), bar = mk('div', 'nights');
          card.append(mk('div', 't', 'BẢN LƯU'), mk('div', 'v', `Đêm ${saved.chapter + 1}${saved.stage ? ` · điểm lưu ${saved.stage}` : ' · đầu đêm'}`));
          bar.append(document.createTextNode('Đêm'));
          for (let i = 0; i < 7; i++) bar.append(mk('i', i < saved.chapter ? 'done' : i === saved.chapter ? 'now' : ''));
          card.append(bar);
          s.append(card);
        }
        const nav = mk('nav', 'menu-list');
        if (resume) item(nav, '▶', 'Chơi tiếp', 'Quay lại đúng chỗ đã lưu', () => done('continue'), true);
        item(nav, '✚', 'Chơi mới', resume ? 'Bắt đầu lại từ đêm thứ nhất (xóa bản lưu)' : 'Bắt đầu đêm thứ nhất', () => done('new'), !resume);
        const clear = api.loadClear();
        if (clear.endings && clear.endings.length) {
          item(nav, '↻', 'New Game+', 'Giữ trang sổ và tài liệu đã tìm', () => done('ngplus'));
          item(nav, '☠', 'Thử thách Ác mộng', 'Phản diện mạnh nhất, không có máy tính lưu', () => done('nightmare'));
          item(nav, '🏆', 'Chọn đêm, phòng ảnh, kết thúc', '', async () => { const pick = await rewardPage(); if (pick) done(pick); else show(); });
        }
        item(nav, '📖', 'Hướng dẫn', `${api.TOUCH ? 'Điều khiển' : 'Phím bấm'}, cách trốn, cách giải đố`, async () => { await guidePage(); show(); });
        item(nav, '⚙', 'Cài đặt', 'Độ khó, âm thanh, tốc độ chữ', async () => { await settingsPage(); show(); });
        // Mũi tên lên xuống để chọn mục, Enter để vào
        nav.onkeydown = e => {
          const list = [...nav.querySelectorAll('button')], i = list.indexOf(document.activeElement);
          const step = e.key === 'ArrowDown' || e.key === 's' ? 1 : e.key === 'ArrowUp' || e.key === 'w' ? -1 : 0;
          if (!step) return;
          e.preventDefault(); e.stopPropagation();
          list[(i + step + list.length) % list.length].focus();
          SOUNDS.blip();
        };
        const c = api.loadClear(), foot = mk('div', 'foot');
        foot.append(mk('span', '', 'Mọi tình tiết đều là hư cấu'), mk('span', '', '🎧 Nên đeo tai nghe'));
        const keys = mk('span');
        keys.append(mk('kbd', '', '↑↓'), document.createTextNode(' chọn  '), mk('kbd', '', 'Enter'), document.createTextNode(' vào'));
        if (!api.TOUCH) foot.append(keys);
        if (c.endings && c.endings.length) foot.append(mk('span', '', `Kết thúc ${c.endings.length}/4 · Hạng cao nhất ${c.best}`));
        s.append(nav, foot);
        // Sổ điểm danh 2010: dòng cuối bị đóng dấu VẮNG
        const roll = mk('div', 'roll');
        roll.append(mk('div', 'h', 'SỔ ĐIỂM DANH · 14/11/2010'));
        for (const [name, mark] of [['Đinh Phùng Duy Huy', 'có'], ['Trương Đình Nhiên', '?'], ['Võ Xuân Phú', 'có'], ['Nguyễn Thành Long', '?'], ['Phạm Trọng Nghĩa', '']]) {
          const row = mk('div', mark ? '' : 'miss');
          row.append(mk('span', '', name), mk('span', '', mark || '...'));
          roll.append(row);
        }
        const stamp = mk('span', 'stamp', 'VẮNG');
        roll.append(stamp);
        setTimeout(() => { if (stamp.isConnected) { stamp.classList.add('on'); SOUNDS.knock(1); } }, 1300);
        s.append(roll);
      }, 'page menu');
      show();
    });
  }

  async function pauseMenu() {
    api.held.clear();
    for (;;) {
      const pick = await new Promise(resolve => page(s => {
        s.append(mk('h2', '', 'TẠM DỪNG'));
        const nav = mk('nav', 'menu-list');
        for (const [label, v] of [['🎒  Túi đồ', 'inv'], ['📓  Sổ tay manh mối', 'notes'], ['📖  Hướng dẫn', 'guide'], ['⚙  Cài đặt', 'settings'],['⌂  Về menu chính', 'quit']])
          api.addButton(nav, label, () => resolve(v));
        s.append(nav, mk('div', 'foot', 'Bấm ✕ hoặc Esc để chơi tiếp. Về menu chính sẽ mất tiến độ từ lần tự lưu gần nhất.'));
        api.addClose(s, () => resolve('back'));
      }));
      if (pick === 'guide') await guidePage();
      else if (pick === 'settings') await settingsPage();
      else {
        closeScreen();
        if (pick === 'notes') api.showNotebook();
        if (pick === 'inv') api.showInventory();
        if (pick === 'quit') location.reload();
        return;
      }
    }
  }

  return { closeScreen, goFull, mainMenu, mk, pauseMenu };
}
