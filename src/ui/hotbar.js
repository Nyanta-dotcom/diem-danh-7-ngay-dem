// Thanh đồ nhanh: chọn đèn, thuốc, lon, kỹ năng bạn đồng hành (1-4), dùng bằng F
// Tách từ engine.js. Biến dùng chung với engine đọc qua api (xem phần api trong engine.js).
import { SOUNDS } from '../audio/audio.js';

export function createHotbar(api) {
  // ---------- Thanh đồ nhanh (1-4 chọn, F dùng) ----------
  const slotList = () => {
    if (api.sonar) return [{ icon: '✊', name: 'Gõ tường', info: '', use: api.knockWall }];
    const wait = Math.ceil((api.skillAt - performance.now()) / 1000), meds = api.items().med || 0, cans = api.items().can || 0;
    return [
      { icon: '🔦', name: 'Đèn', info: String(api.state.battery ?? 0), empty: (api.state.battery ?? 0) < 25, use: api.flashlight },
      { icon: '💊', name: 'Thuốc', info: `×${meds}`, empty: !meds, use: api.heal },
      { icon: '🥫', name: 'Lon', info: `×${cans}`, empty: !cans, use: api.throwCan },
      { icon: '👥', name: api.comp ? api.comp.name : 'Bạn', info: !api.comp ? '-' : wait > 0 ? `${wait}s` : 'sẵn', empty: !api.comp || wait > 0,
        use: () => (api.comp ? api.skill() : api.toast('Chưa có ai đi cùng.')) },
    ];
  };
  function useSlot() {
    const list = slotList();
    (list[api.slot] || list[0]).use();
  }
  function pickSlot(i) {
    if (i >= slotList().length) return;
    api.slot = i;
    SOUNDS.blip();
  }
  function updateHotbar() {
    if (!api.barBox) {
      api.barBox = api.mk('div');
      api.barBox.id = 'hotbar';
      api.$('wrap').append(api.barBox);
    }
    const show = !api.menuMode && !api.cutscene && !api.advance && !api.holding && api.$('panel').style.display !== 'block' && api.$('screen').style.display !== 'flex';
    const list = show ? slotList() : [], on = Math.min(api.slot, list.length - 1);
    const sig = JSON.stringify([show, on, list.map(s => [s.icon, s.name, s.info, !!s.empty])]);
    if (sig === api.barSig) return;
    api.barSig = sig;
    api.barBox.textContent = '';
    api.barBox.style.display = show ? 'flex' : 'none';
    list.forEach((s, i) => {
      const b = api.mk('button', (i === on ? 'on' : '') + (s.empty ? ' empty' : ''));
      b.type = 'button';
      b.title = `${s.name} (phím ${i + 1})`;
      b.append(api.mk('b', '', String(i + 1)), api.mk('i', '', s.icon), api.mk('span', '', `${s.name.slice(0, 8)} ${s.info}`));
      b.onclick = () => { b.blur(); if (api.busy()) return; if (i === on) useSlot(); else pickSlot(i); };
      api.barBox.append(b);
    });
    if (show) api.barBox.append(api.mk('span', 'use', 'F: dùng'));
  }
  // Nút E khi không có gì để xem ngay trước mặt: tự chọn việc hợp với tình huống. Trả về [nhãn, việc làm].
  const inkNear = () => (api.state.inv || []).includes('uvlamp') && api.waiting && api.waiting.ids.includes('uv') && api.ents.some(e => e.uv && api.dist(e) <= 3);
  function smartAction() {
    if (api.hero !== 'huy' || api.menuMode || api.hidden || api.monster) return null;
    if (inkNear()) return ['Soi đèn tím', api.flashlight];
    if (api.danger() && api.canHide()) return ['Trốn', () => api.hide(null)];
    const now = performance.now();
    if (api.stalker && api.dist(api.stalker) <= 4 && api.canSee(api.player, api.stalker) && now > api.stalker.stunned && now >= api.snuffUntil && (api.state.battery ?? 0) >= 25) return ['Rọi đèn làm choáng', api.flashlight];
    if ((api.state.hp ?? 100) <= 40 && api.items().med > 0) return ['Uống thuốc', api.heal];
    if (api.stalker && api.stalker.hunting && api.stalker.type !== 'mirror' && api.dist(api.stalker) <= 8 && api.items().can > 0 && !api.flying) return ['Ném lon dụ nó đi', api.throwCan];
    return null;
  }

  // Chữ cho nút hành động: việc sẽ làm nếu bấm lúc này ('' = không có gì)
  function actionLabel() {
    if (inkNear()) return 'Soi đèn tím';
    const e = api.nearby();
    const usable = e && (e.captive || e.shortcut || e.bar || e.pickup || e.save || e.lock || e.side || e.line || e.exit || e.secret || e.reset || (e.hide && api.danger()) || api.targets.includes(e.id));
    if (!usable) return (smartAction() || [''])[0];
    return e.hide ? 'Trốn' : e.captive ? 'Kéo lại!' : e.shortcut ? 'Rút then' : e.bar ? 'Dẹp đi' : e.pickup ? 'Nhặt' : e.save ? 'Máy tính' : e.lock ? 'Mở khóa' : e.reset ? 'Đặt lại thùng'
      : e.exit ? 'Ra ngoài' : e.lever ? 'Gạt cầu dao' : e.hiding ? 'Thì thầm' : e.line && !e.kind ? 'Nói chuyện' : 'Xem';
  }

  function interact() {
    if (api.busy()) return;
    if (api.hidden) { api.hidden = false; api.toast('Bạn rời chỗ trốn.'); return; }
    const e = api.nearby();
    if (inkNear()) { api.flashlight(); return; }
    if (e && e.captive) { api.rescue(e); return; }
    if (e && e.shortcut) { api.openShortcut(e); return; }
    if (e && e.bar) { api.ents = api.ents.filter(x => x !== e); SOUNDS.open(); api.toast('Bạn dẹp thùng sang bên.'); return; }
    if (e && e.pickup) { api.pickup(e); return; }
    if (e && e.exit) { api.leaveSecret(); return; }
    if (e && e.secret) { api.openSecret(); return; }
    if (e && e.reset) { api.resetCrates(); return; }
    if (e && e.save) { api.pcMenu(e); return; }
    if (e && e.lock) { api.unlockDoor(e); return; }
    if (e && e.side) { api.sideClue(e); return; }
    if (e && e.lever && !(api.waiting && api.waiting.ids.includes(e.id))) { api.toast('Cầu dao. Lúc này chưa cần đụng tới.', 2000); return; }
    if (e && e.hide) {
      if (api.danger()) api.hide(e); else api.toast(`${e.name}: trốn được ở đây khi trời tối.`, 2200);
      return;
    }
    if (!e || (!(api.waiting && api.waiting.ids.includes(e.id)) && !e.line)) {
      const act = smartAction();
      if (act) act[1]();
      return;
    }
    if (api.waiting && api.waiting.ids.includes(e.id)) {
      const { resolve } = api.waiting;
      api.waiting = null; api.targets = []; api.objective('');
      resolve(e.id);
    } else if (e.line && !api.monster) {
      if (e.kind) {   // giấy ghi chú: lưu vào sổ tay để xem lại
        const note = `${e.name}: ${e.line}`;
        api.state.notes = api.state.notes || [];
        if (!api.state.notes.includes(note)) { api.state.notes.push(note); api.refreshHud(); }
      }
      api.say(e.name, e.line, e.look || e.id);
    }
  }


  return { actionLabel, interact, pickSlot, slotList, updateHotbar, useSlot };
}
