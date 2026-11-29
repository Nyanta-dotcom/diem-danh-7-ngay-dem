// Điều khiển cảm ứng: cần gạt nổi bên trái, nút bên phải, khung toàn viền, hướng dẫn cài trên iPhone. Hướng cần gạt ở src/logic/stick.js
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { readStick } from '../logic/stick.js';

export function createTouch(api) {
  // ---------- Điều khiển cảm ứng: cần gạt nổi bên trái, nút bên phải ----------
  let pads = null, stick = null, padSig = '';
  function setupTouch() {
    if (!api.TOUCH) return;
    document.body.classList.add('touch');
    const box = api.mk('div');
    box.id = 'touch';
    const button = (id, text, press) => {
      const b = api.mk('button', 'tc', text);
      b.id = id;
      b.type = 'button';
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); press(); });
      box.append(b);
      return b;
    };
    const free = fn => () => { if (!api.busy() && !api.menuMode) fn(); };
    pads = {
      act: button('tc-act', '', () => { if (api.holding) api.breathPress(); else if (api.advance) api.advance(); else if (!api.busy() && !api.menuMode) api.interact(); }),
      use: button('tc-use', 'Dùng', free(api.useSlot)),
      back: button('tc-back', 'Đi lùi', () => { api.cDown = !api.cDown; }),
      give: button('tc-give', 'Đưa thuốc', free(api.giveMed)),
      menu: button('tc-menu', '☰', free(api.pauseMenu)),
      full: button('tc-full', '⛶', () => {}),
    };
    // Trình duyệt chỉ cho mở toàn màn hình từ sự kiện click. iPhone không cho: chỉ cách thêm vào màn hình chính.
    pads.full.onclick = () => {
      const entering = api.goFull();
      if (entering) entering.catch(() => { if (api.IOS) installHelp(); });
      else installHelp();
    };
    // Máy cho toàn màn hình: đang cầm dọc thì một cái chạm là vào và tự xoay ngang
    if (document.documentElement.requestFullscreen && !api.IOS && !api.APP)
      api.$('rotate').lastElementChild.textContent = 'Chạm vào đây để chơi toàn màn hình, hoặc xoay ngang điện thoại';
    // iPhone không cho trang web tự vào toàn màn hình: chỉ cách cài ngay lần đầu vào
    if (api.IOS && !api.APP && !document.documentElement.requestFullscreen) {
      let seen = false;
      try { seen = !!localStorage.getItem(INSTALL_SEEN); } catch (e) { /* bỏ qua */ }
      if (!seen) installHelp();
    }
    pads.full.addEventListener('pointerdown', ev => ev.stopImmediatePropagation(), true);
    // Chặn phóng to bằng hai ngón và kéo cả trang (Safari bỏ qua lời dặn trong thẻ viewport)
    document.addEventListener('gesturestart', ev => ev.preventDefault());
    document.addEventListener('touchmove', ev => {
      if (!ev.target.closest?.('#panel, #screen, #dbg, #install, input')) ev.preventDefault();
    }, { passive: false });
    // Bàn phím điện thoại che nửa dưới: đang gõ thì đẩy khung game lên đầu
    document.addEventListener('focusin', ev => { if (ev.target.matches?.('#panel input:not([type=range])')) document.body.classList.add('typing'); });
    document.addEventListener('focusout', () => document.body.classList.remove('typing'));
    pads.base = api.mk('div');
    pads.base.id = 'tc-stick';
    pads.base.append(pads.knob = api.mk('i'));
    box.append(pads.base);
    document.body.append(box);
    // Chữ nhắc phím nằm trong bảng, màn hình, thanh trên: đổi ngay khi vừa hiện ra
    const retext = node => {
      if (node.nodeType === 3) { const t = api.tx(node.data); if (t !== node.data) node.data = t; }
      else for (const child of node.childNodes) retext(child);
    };
    new MutationObserver(list => {
      for (const m of list) if (m.type === 'characterData') retext(m.target); else m.addedNodes.forEach(retext);
    }).observe(api.$('wrap'), { childList: true, subtree: true, characterData: true });

    addEventListener('pointerdown', ev => {
      if (stick || api.menuMode || api.busy() || ev.clientX > innerWidth / 2 || ev.target.closest('button, input, #panel, #screen, #box, #dbg, #scare')) return;
      stick = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, at: performance.now(), moved: false, code: null, run: false, from: ev };
      pads.base.style.left = `${ev.clientX}px`;
      pads.base.style.top = `${ev.clientY}px`;
      pads.base.style.display = 'block';
      pads.knob.style.transform = '';
    });
    addEventListener('pointermove', ev => {
      if (!stick || ev.pointerId !== stick.id) return;
      const { code, run, knob } = readStick(ev.clientX - stick.x, ev.clientY - stick.y);
      pads.knob.style.transform = `translate(${knob[0]}px, ${knob[1]}px)`;
      if (code) stick.moved = true;
      stick.run = run;
      api.shiftDown = stick.run;
      pads.base.classList.toggle('run', stick.run);
      if (code === stick.code) return;
      if (stick.code) api.held.delete(stick.code);
      stick.code = code;
      if (!code) return;
      api.held.add(code);
      const now = performance.now();
      if (api.busy()) return;
      if (now - api.lastMove >= api.stepWait()) api.stepByKey(code, now); else api.queued = code;
    });
    const lift = ev => {
      if (!stick || ev.pointerId !== stick.id) return;
      const { moved, at, from } = stick;
      dropStick();
      // Chạm nhanh không kéo vào khung game: xem, nói chuyện, đi một ô như trước
      if (ev.type === 'pointerup' && !moved && performance.now() - at < 300 && from.target === api.cv) api.tapAt(from);
    };
    addEventListener('pointerup', lift);
    addEventListener('pointercancel', lift);
    addEventListener('blur', () => stick && dropStick());
  }
  const INSTALL_SEEN = 'songhan-ios-help';
  function installHelp() {
    if (api.$('install')) return;
    const box = api.mk('div');
    box.id = 'install';
    const card = api.mk('div');
    card.append(api.mk('b', '', 'Chơi toàn màn hình trên iPhone'));
    for (const line of ['iPhone không cho trang web tự phóng to. Cài một lần, từ đó mở là toàn màn hình.', '1. Mở game bằng Safari (đang ở trong Zalo, Messenger thì bấm ⋯ rồi mở bằng trình duyệt).', '2. Bấm nút Chia sẻ (ô vuông có mũi tên lên).', '3. Chọn "Thêm vào MH chính", rồi "Thêm".', '4. Mở game từ biểu tượng Bảy Đêm và xoay ngang.',
      'Lưu ý: bản lưu trong biểu tượng tách riêng với bản lưu trong Safari. Nên cài trước khi chơi.']) card.append(api.mk('p', '', line));
    const close = api.mk('button', '', 'Đã hiểu');
    close.type = 'button';
    close.onclick = () => {
      box.remove();
      try { localStorage.setItem(INSTALL_SEEN, '1'); } catch (e) { /* bỏ qua */ }
    };
    card.append(close);
    box.append(card);
    document.body.append(box);
  }
  // Điện thoại cầm ngang: cao đúng màn hình, bề ngang khung nới theo tỉ lệ máy (hình không méo, chỉ thấy rộng hơn)
  function fitTouch() {
    if (!api.TOUCH || innerWidth <= innerHeight) return;   // cầm dọc đã có màn nhắc xoay
    const css = getComputedStyle(document.documentElement), inset = name => parseFloat(css.getPropertyValue(name)) || 0;
    const width = Math.min(1700, Math.max(960, Math.ceil(624 * innerWidth / innerHeight)));   // 1700: iPhone lớn còn thanh Safari rất dẹt
    const scale = Math.min(innerWidth / width, innerHeight / 624);
    api.setView(width);
    const wrap = api.$('wrap'), edge = Math.max(8, inset('--sar') - 12);   // khoảng cách nút tới mép phải, khớp CSS
    wrap.style.width = `${width}px`;
    document.documentElement.style.setProperty('--scale', scale);
    api.SAFE.l = inset('--sal') / scale;
    api.SAFE.r = inset('--sar') / scale;
    api.SAFE.b = inset('--sab') / scale;
    api.SAFE.act = (edge + 86 + 8) / scale;
    for (const [name, value] of [['--il', api.SAFE.l], ['--ir', api.SAFE.r], ['--ib', api.SAFE.b], ['--act', api.SAFE.act], ['--tr', (edge + 104) / scale]])
      wrap.style.setProperty(name, `${Math.round(value)}px`);
    api.RADAR.r = 60;   // màn nhỏ: radar to hơn để còn nhận ra các chấm
    api.RADAR.x = width - api.SAFE.act - 70;
    api.RADAR.y = 548 - api.SAFE.b;
    if (api.grid && api.player) api.snapCamera();
  }
  function dropStick() {
    if (stick.code) api.held.delete(stick.code);
    stick = null;
    api.shiftDown = false;
    pads.base.style.display = 'none';
  }
  // Mỗi khung hình: nút nào hiện, chữ gì. Chỉ đụng vào trang khi có thay đổi.
  function updateTouch() {
    if (!pads) return;
    if (stick && api.menuMode) dropStick();
    if (api.dbgButton) api.dbgButton.style.display = api.holding ? 'none' : '';   // màn nhỏ: nút debug đè lên chữ nín thở
    if (stick && stick.code && !api.busy()) { api.held.add(stick.code); api.shiftDown = stick.run; }   // sang cảnh mới vẫn đi tiếp
    const shown = id => api.$(id).style.display !== 'none' && api.$(id).style.display !== '';
    const play = !api.menuMode && !shown('screen') && !shown('scare') && !api.dbgOpen();
    const free = play && !api.busy();
    const mirror = free && [api.stalker, api.twin].some(w => w && w.type === 'mirror');
    if (!mirror && api.cDown && play) api.cDown = false;
    const label = api.holding ? 'Nín thở' : api.advance ? 'Tiếp' : !free ? '' : api.hidden ? 'Ra' : api.actionLabel();
    const item = free ? api.slotList()[api.slot] || api.slotList()[0] : null;
    const view = {
      act: play && !shown('panel') && (!!api.advance || (!!api.holding && api.holding.kind !== 'arrows') || (free && !api.cutscene)),
      use: free && !api.hidden, back: mirror, menu: free,
      give: free && api.hero === 'huy' && !!api.comp && !api.comp.shield && (api.items().med || 0) > 0,
      full: !api.APP && !document.fullscreenElement && (api.IOS || !!document.documentElement.requestFullscreen) && (api.menuMode || free) && !(shown('screen') && api.$('screen').dismiss),
    };
    const sig = JSON.stringify([view, label, item && item.icon, api.cDown]);
    if (sig === padSig) return;
    padSig = sig;
    for (const [key, on] of Object.entries(view)) pads[key].style.display = on ? 'flex' : 'none';
    pads.act.textContent = label || '✋';
    pads.act.classList.toggle('idle', !label);
    pads.use.textContent = item ? `${item.icon} Dùng` : 'Dùng';
    pads.back.classList.toggle('on', api.cDown);
  }


  return { fitTouch, setupTouch, updateTouch };
}
