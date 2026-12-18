// Bộ máy game: vẽ bản đồ, di chuyển, hội thoại, câu đố, rượt đuổi.
import { Sprites } from '../world/sprites.js';
import { Campus } from '../world/campus.js';
import { Story } from '../story/story.js';
import { Puzzles } from '../story/puzzles.js';
import balance from '../data/balance.json' with { type: 'json' };
import { rankScore, rankOf } from '../logic/rank.js';
import { readStick } from '../logic/stick.js';
import * as Vision from '../logic/vision.js';
import * as Foes from '../logic/foes.js';
import { load, save, loadClear, loadNights, keepNight as keepNightState, recordClear } from './save.js';
import { settings, storeSettings } from './settings.js';
import { SOUNDS, EVENTS, tone, noise, voice, breath, setMood, applySettings, setThreatDistance, soundReady, wantedMood } from '../audio/audio.js';
import { rand, seed as seedRun, seedFromUrl, newSeed, currentSeed } from '../logic/rng.js';
import { createMenus } from '../ui/menus.js';
import { createScenes } from '../ui/scenes.js';
import { createBreath } from '../systems/breath.js';
import { createTouch } from '../ui/touch.js';
import { createVision } from '../systems/vision.js';
import { createFoes } from '../systems/foes.js';
import { createHotbar } from '../ui/hotbar.js';
import { createCompanion } from '../systems/companion.js';
import { createProps } from '../systems/props.js';
import { createNotebook } from '../ui/notebook.js';
import { createMinimap } from '../ui/minimap.js';

(() => {
  const T = 48;
  // Cầu nối cho các module tách ra: đọc (và ghi) biến của engine lúc chạy, nên không bị lệch trạng thái
  const api = {
    get $() { return $; },
    get APP() { return APP; },
    get PHOTOS() { return PHOTOS; },
    get TOUCH() { return TOUCH; },
    get addButton() { return addButton; },
    get addClose() { return addClose; },
    get clock() { return clock; },
    set clock(v) { clock = v; },
    get guard() { return guard; },
    set guard(v) { guard = v; },
    get held() { return held; },
    get loadClear() { return loadClear; },
    get loadNights() { return loadNights; },
    get menuMode() { return menuMode; },
    set menuMode(v) { menuMode = v; },
    get saveSettings() { return saveSettings; },
    get setBeep() { return setBeep; },
    get setMap() { return setMap; },
    get showInventory() { return showInventory; },
    get showNotebook() { return showNotebook; },
    get $() { return $; },
    get closePanel() { return closePanel; },
    get closeScreen() { return closeScreen; },
    get mk() { return mk; },
    get rnd60() { return rnd60; },
    get tier() { return tier; },
    get VW() { return VW; },
    get breathAfter() { return breathAfter; },
    set breathAfter(v) { breathAfter = v; },
    get cv() { return cv; },
    get g() { return g; },
    get hidden() { return hidden; },
    set hidden(v) { hidden = v; },
    get searched() { return searched; },
    set searched(v) { searched = v; },
    get passBy() { return passBy; },
    get holding() { return holding; },
    set holding(v) { holding = v; },
    get hurt() { return hurt; },
    get hurtUntil() { return hurtUntil; },
    set hurtUntil(v) { hurtUntil = v; },
    get nightNo() { return nightNo; },
    get toast() { return toast; },
    get tx() { return tx; },
    get $() { return $; },
    get IOS() { return IOS; },
    get RADAR() { return RADAR; },
    get SAFE() { return SAFE; },
    get actionLabel() { return actionLabel; },
    get advance() { return advance; },
    get breathPress() { return breathPress; },
    get busy() { return busy; },
    get cDown() { return cDown; },
    set cDown(v) { cDown = v; },
    get comp() { return comp; },
    get cutscene() { return cutscene; },
    get dbgButton() { return dbgButton; },
    get dbgOpen() { return dbgOpen; },
    get giveMed() { return giveMed; },
    get goFull() { return goFull; },
    get grid() { return grid; },
    get hero() { return hero; },
    get interact() { return interact; },
    get items() { return items; },
    get lastMove() { return lastMove; },
    get pauseMenu() { return pauseMenu; },
    get player() { return player; },
    get queued() { return queued; },
    set queued(v) { queued = v; },
    get setView() { return setView; },
    get shiftDown() { return shiftDown; },
    set shiftDown(v) { shiftDown = v; },
    get slot() { return slot; },
    get slotList() { return slotList; },
    get snapCamera() { return snapCamera; },
    get stalker() { return stalker; },
    get stepByKey() { return stepByKey; },
    get stepWait() { return stepWait; },
    get tapAt() { return tapAt; },
    get twin() { return twin; },
    get useSlot() { return useSlot; },
    get H() { return H; },
    get T() { return T; },
    get W() { return W; },
    get badge() { return badge; },
    get camX() { return camX; },
    get camY() { return camY; },
    get castRay() { return castRay; },
    get dark() { return dark; },
    get dirName() { return dirName; },
    get dist() { return dist; },
    get gl() { return gl; },
    get glow() { return glow; },
    get layGloom() { return layGloom; },
    get loud() { return loud; },
    get monster() { return monster; },
    get nearThreat() { return nearThreat; },
    get opaque() { return opaque; },
    get poseOf() { return poseOf; },
    get roomLight() { return roomLight; },
    get shot() { return shot; },
    get snap() { return snap; },
    get snuffUntil() { return snuffUntil; },
    get sonar() { return sonar; },
    get state() { return state; },
    get waves() { return waves; },
    set waves(v) { waves = v; },
    get P() { return P; },
    get calmThreats() { return calmThreats; },
    get campusMode() { return campusMode; },
    get caughtBy() { return caughtBy; },
    set caughtBy(v) { caughtBy = v; },
    get cfg() { return cfg; },
    get cheat() { return cheat; },
    get curZone() { return curZone; },
    get ents() { return ents; },
    set ents(v) { ents = v; },
    get evolve() { return evolve; },
    get hard() { return hard; },
    get huntDelay() { return huntDelay; },
    get huntType() { return huntType; },
    set huntType(v) { huntType = v; },
    get huntZones() { return huntZones; },
    get ignoreBars() { return ignoreBars; },
    set ignoreBars(v) { ignoreBars = v; },
    get jumpscare() { return jumpscare; },
    get lastRun() { return lastRun; },
    get lastStep() { return lastStep; },
    get loseCompanion() { return loseCompanion; },
    get lungeReady() { return lungeReady; },
    set lungeReady(v) { lungeReady = v; },
    get lure() { return lure; },
    get lured() { return lured; },
    get objective() { return objective; },
    get pathLength() { return pathLength; },
    get pathStep() { return pathStep; },
    get redFlash() { return redFlash; },
    set redFlash(v) { redFlash = v; },
    get refreshHud() { return refreshHud; },
    get safeAt() { return safeAt; },
    get safeHere() { return safeHere; },
    get snuffReady() { return snuffReady; },
    set snuffReady(v) { snuffReady = v; },
    set snuffUntil(v) { snuffUntil = v; },
    get spawnAt() { return spawnAt; },
    set spawnAt(v) { spawnAt = v; },
    set stalker(v) { stalker = v; },
    get takeAny() { return takeAny; },
    get targets() { return targets; },
    set targets(v) { targets = v; },
    set twin(v) { twin = v; },
    get twinAt() { return twinAt; },
    set twinAt(v) { twinAt = v; },
    get waiting() { return waiting; },
    set waiting(v) { waiting = v; },
    get walkable() { return walkable; },
    get $() { return $; },
    get barBox() { return barBox; },
    set barBox(v) { barBox = v; },
    get barSig() { return barSig; },
    set barSig(v) { barSig = v; },
    get canHide() { return canHide; },
    get canSee() { return canSee; },
    get danger() { return danger; },
    get flashlight() { return flashlight; },
    get flying() { return flying; },
    get heal() { return heal; },
    get hide() { return hide; },
    get knockWall() { return knockWall; },
    get leaveSecret() { return leaveSecret; },
    get nearby() { return nearby; },
    get openSecret() { return openSecret; },
    get openShortcut() { return openShortcut; },
    get pcMenu() { return pcMenu; },
    get pickup() { return pickup; },
    get rescue() { return rescue; },
    get resetCrates() { return resetCrates; },
    get say() { return say; },
    get sideClue() { return sideClue; },
    get skill() { return skill; },
    get skillAt() { return skillAt; },
    set slot(v) { slot = v; },
    get throwCan() { return throwCan; },
    get unlockDoor() { return unlockDoor; },
    get CAN_MAX() { return CAN_MAX; },
    get captive() { return captive; },
    set captive(v) { captive = v; },
    get checkPlates() { return checkPlates; },
    set comp(v) { comp = v; },
    get deadline() { return deadline; },
    set deadline(v) { deadline = v; },
    get farTile() { return farTile; },
    get freeFloor() { return freeFloor; },
    get giveUpCaptive() { return giveUpCaptive; },
    set lure(v) { lure = v; },
    get objBase() { return objBase; },
    set objBase(v) { objBase = v; },
    get refreshObjective() { return refreshObjective; },
    get senseUntil() { return senseUntil; },
    set senseUntil(v) { senseUntil = v; },
    get setHunting() { return setHunting; },
    set skillAt(v) { skillAt = v; },
    get bg() { return bg; },
    set bg(v) { bg = v; },
    set campusMode(v) { campusMode = v; },
    set curZone(v) { curZone = v; },
    get flash() { return flash; },
    set flash(v) { flash = v; },
    set grid(v) { grid = v; },
    set huntZones(v) { huntZones = v; },
    get mapName() { return mapName; },
    set mapName(v) { mapName = v; },
    get miniBase() { return miniBase; },
    set miniBase(v) { miniBase = v; },
    set monster(v) { monster = v; },
    get night() { return night; },
    set night(v) { night = v; },
    get nightOf() { return nightOf; },
    set pathLength(v) { pathLength = v; },
    get zoneNight() { return zoneNight; },
    get $() { return $; },
    get focusKeys() { return focusKeys; },
    get guardSees() { return guardSees; },
    get openPanel() { return openPanel; },
    get puzzleGate() { return puzzleGate; },
    set puzzleGate(v) { puzzleGate = v; },
    get puzzleSolve() { return puzzleSolve; },
    set puzzleSolve(v) { puzzleSolve = v; },
    get savePoint() { return savePoint; },
    get showSchoolMap() { return showSchoolMap; },
    get tense() { return tense; },
    get thumpAt() { return thumpAt; },
    set thumpAt(v) { thumpAt = v; },
    get timeUp() { return timeUp; },
    set timeUp(v) { timeUp = v; },
    get beam() { return beam; },
    get hubTabs() { return hubTabs; },
  };
  const $ = id => document.getElementById(id);
  // iOS 15 trở về trước chưa có roundRect: tự vẽ, không thì cả khung hình bị lỗi
  const CanvasProto = CanvasRenderingContext2D.prototype;
  if (!CanvasProto.roundRect) CanvasProto.roundRect = function (x, y, w, h, r) {
    r = Math.min(r || 0, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
  const cv = $('cv'), g = cv.getContext('2d');
  const state = Story.newState();
  // Bề ngang khung vẽ. Máy tính luôn 960 (20 ô); điện thoại nới ra cho kín màn hình, chiều cao giữ 624.
  let VW = 960;
  // Chỗ trên khung bị tai thỏ, vạch Home, cột nút cảm ứng chiếm (tính theo điểm của khung). Máy tính đều là 0.
  const SAFE = { l: 0, r: 0, b: 0, act: 0 };

  // Màn hình cảm ứng: điện thoại, máy tính bảng. Thêm ?touch vào địa chỉ để thử trên máy tính.
  const TOUCH = matchMedia('(pointer: coarse)').matches || /[?&]touch\b/.test(location.search);
  // iPhone, iPad (iPad mới tự xưng là máy Mac). ?ios để thử trên máy tính.
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || /[?&]ios\b/.test(location.search);
  // Đã mở từ biểu tượng ngoài màn hình chính: vốn đã toàn màn hình
  const APP = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen) and (pointer: coarse)').matches;
  // Điện thoại không có phím: đổi tên phím trong lời nhắc thành tên nút trên màn hình. Xếp câu dài trước.
  const TOUCH_WORDS = [
    [/\(bấm E hoặc di chuyển để ra\)/giu, '(chạm nút to hoặc đẩy cần để ra)'],
    [/bấm E \/ Space/giu, 'bấm nút to'],
    [/bấm N để xem manh mối và hồ sơ giấy tờ, I để/giu, 'chạm 📓 để xem manh mối và hồ sơ giấy tờ, 🎒 để'],
    [/bấm (I|N) để đóng|bấm M hoặc Tab để đóng/giu, 'chạm ✕ để đóng'],
    [/bấm E(?![\p{L}\d])/giu, 'bấm nút to'],
    [/bấm F(?![\p{L}\d])/giu, 'bấm nút Dùng'],
    [/bấm R để ném/giu, 'chọn ô 🥫 rồi bấm Dùng để ném'],
    [/bấm Q để dùng/giu, 'chọn ô 💊 rồi bấm Dùng'],
    [/bấm Q:/giu, 'chọn ô 💊 rồi bấm Dùng:'],
    [/Q: dùng thuốc/gu, 'ô 💊 rồi Dùng: uống thuốc'],
    [/bấm N(?![\p{L}\d])/giu, 'chạm 📓'],
    [/bấm I(?![\p{L}\d])/giu, 'chạm 🎒'],
    [/bấm M(?![\p{L}\d])/giu, 'chạm 🗺'],
    [/\(phím M\)/gu, '(nút 🗺)'],
    [/\(phím I\)/gu, '(nút 🎒)'],
    [/\(phím T\)/gu, '(ô 👥)'],
    [/✕ hoặc Esc|Esc hoặc ✕/gu, '✕'],
    [/bấm Esc/giu, 'chạm ✕'],
    [/thả Shift để nghỉ/gu, 'đẩy cần nhẹ lại để nghỉ'],
    [/giữ Shift/giu, 'đẩy cần hết cỡ'],
    [/giữ (phím )?C khi di chuyển/giu, 'bật nút Đi lùi khi di chuyển'],
    [/giữ C để đi lùi/giu, 'bật nút Đi lùi'],
    [/T: nhờ kỹ năng\. G: đưa thuốc\./gu, 'Ô 👥 rồi Dùng: nhờ kỹ năng. Đưa thuốc: nút bên phải.'],
    [/\(F: gõ/gu, '(nút Dùng: gõ'],
    [/F để gõ/gu, 'Bấm Dùng để gõ'],
    [/ hoặc gõ phím, Enter để thử/gu, ' rồi bấm thử'],
    [/F {2}Gõ để nhìn xa · Shift chạy là rất ồn/gu, 'Nút Dùng: gõ để nhìn xa · Chạy là rất ồn'],
  ];
  function tx(text) {
    if (!TOUCH || !text) return text;
    return TOUCH_WORDS.reduce((t, [re, to]) => t.replace(re, m => (m[0] !== m[0].toLowerCase() ? to[0].toUpperCase() + to.slice(1) : to)), String(text));
  }

  let grid = Story.MAPS.room, night = false, ents = [], targets = [];
  const player = { x: 2, y: 2, dir: [0, 1], stepMs: 150, running: false };
  let waiting = null;   // { ids, resolve }
  let monster = null;   // { x, y, next, speed, caught }
  let advance = null;   // hàm đóng hộp thoại
  let lastMove = 0, queued = null, zigzag = false;
  const held = new Set();

  // Sinh tồn kiểu Nobihaza: máu, thể lực, pin đèn, thuốc. Ở các màn đêm có Kẻ Điểm Danh đi tuần.
  let stamina = 100, shiftDown = false, lastRun = 0, hidden = false;
  let exhausted = false;                 // hết thể lực: ngắt chạy cho tới khi nghỉ đủ
  let lure = null, flying = null;        // lon ném ra để dụ quái
  let hero = 'huy', dark = false;        // đoạn chơi vai Nhiên: đổi nhân vật, tối hơn
  // Nhìn bằng âm thanh: sonar bật thì chỉ thấy chỗ sóng âm lan tới. badge: tên người đang điều khiển
  let sonar = false, waves = [], loud = 0, keyAt = 0, dripAt = 0, knockAt = 0, drips = [], badge = '';
  const P = balance.player;
  const CAN_MAX = P.canMax;
  let holding = null, breathAfter = 0;    // nín thở khi bị lục chỗ trốn
  let searched = 0;                        // chỗ đang núp vừa bị lục hụt: chưa tới mốc này thì không lục lại (0: chưa lục)
  let captive = null;                    // bạn đồng hành đang bị kéo đi, còn cứu được
  let senseUntil = 0, skillAt = 0, beatAt = 0, ignoreBars = false;
  const nightNo = () => (lastSave ? lastSave.chapter + 1 : 1);
  // Đêm càng về sau quái càng nhanh
  const evolve = () => balance.nightSpeed[Math.min(nightNo(), balance.nightSpeed.length) - 1];
  const weak = () => (state.hp ?? 100) <= P.weakHp;
  // Vòng lặp: đồng hồ 21:30 -> 23:17, tiếng máy đo nhịp tim; bác Vinh đi tuần ở tầng hầm
  let clock = null, beepTimer = null, guard = null, lastFrame = 0, deathText = '';
  let lastStep = 0, cDown = false, huntType = 'ke';
  let hidSpot = null;   // đang núp trong chỗ trốn nào (null = nép tạm cạnh đồ đạc)
  let deathKind = '', caughtBy = 'ke';   // cảnh chết sẽ chiếu: theo bẫy, hoặc theo kẻ vừa bắt
  // Khu nhiều phòng nối bằng cửa; bạn đồng hành đi theo
  let world = null, roomName = null, objBase = '', followAt = null, comp = null;
  const hard = () => state.mode === 'nightmare';
  let stalker = null, spawnAt = 0, hurtUntil = 0, redFlash = 0, beam = 0, toastText = '', toastUntil = 0;
  const items = () => state.items || (state.items = { med: 0 });

  // ---------- Âm thanh: nhạc nền và hiệu ứng, tạo bằng Web Audio (không cần file nhạc) ----------
  let menuMode = false;
  // Mỗi bước mất bao nhiêu ms (nhỏ = nhanh). Đi bộ chậm hơn phản diện đang đuổi một chút,
  // chạy thì nhanh hơn nó một chút. Số trong TIERS phải luôn nằm giữa RUN_MS và WALK_MS.
  const WALK_MS = P.walkMs, RUN_MS = P.runMs;
  // Ba mức phản diện, chọn trong Cài đặt. Thử thách "Ác mộng" ở menu luôn dùng mức Ác mộng.
  // dmg: máu mất mỗi đòn; ke/blind/mirror: ms mỗi bước khi đuổi (nhỏ = nhanh); patrol: khi đi tuần
  // sight: tầm nhìn; memory: đuổi dai bao lâu; snuff: tắt đèn pin bao lâu / bao lâu một lần
  // lunge: hồi chiêu lao tới (0 = không có); guard: nhịp bước bác Vinh; eye: tầm đèn của ông; half: vùng nín thở
  const TIERS = balance.tiers;
  const tier = () => (state.mode === 'nightmare' ? 'nightmare' : TIERS[settings.difficulty] ? settings.difficulty : 'normal');
  const cfg = () => TIERS[tier()];
  let gloomLevel = 0, roomLight = 1;   // phủ đỏ sẫm (hành lang lặp), độ rộng quầng sáng của cảnh
  let twin = null, twinAt = 0, snuffUntil = 0, snuffReady = 0, lungeReady = 0, heartAt = 0, gaspAt = 0, duskAt = 0, glow = [];
  const calmThreats = () => { twin = null; twinAt = 0; snuffUntil = 0; lungeReady = 0; };
  // Khoảng cách tới kẻ gần nhất, để tim đập, đèn chớp
  const nearThreat = () => [stalker, twin, monster, guard].reduce((d, w) => (w ? Math.min(d, dist(w)) : d), 99);
  // Cài đặt lưu xong: chỉnh tiếng, vẽ lại thanh trên
  function saveSettings() {
    storeSettings();
    applySettings();
    refreshHud();
  }
  function toggleMute() { settings.sound = !settings.sound; saveSettings(); }
  setThreatDistance(() => (monster ? dist(monster) : stalker ? dist(stalker) : 8));

  // ---------- Giao diện ----------
  function refreshHud() {
    const box = $('stats');
    box.textContent = '';
    const chip = (title, parts, onClick) => {
      const el = document.createElement(onClick ? 'button' : 'span');
      el.className = 'chip'; el.title = title;
      for (const part of parts) {
        if (typeof part === 'string') { const t = document.createElement('span'); t.textContent = part; el.appendChild(t); }
        else el.appendChild(part);
      }
      if (onClick) el.onclick = () => { el.blur(); onClick(); };
      box.appendChild(el);
    };
    const key = k => { const e = document.createElement('kbd'); e.textContent = k; return e; };
    const meter = document.createElement('span'), fill = document.createElement('i');
    meter.className = 'meter'; fill.style.width = `${(state.trust || 0) * 10}%`; meter.appendChild(fill);
    const free = fn => () => { if (!busy() && !monster) fn(); };
    chip('Lòng tin', ['🤝', meter, String(state.trust)]);
    chip('Trang sổ của thầy Nghĩa', [`📜 ${(state.pages || []).length}/7`]);
    chip('Đĩa lưu', [`💾 ${state.saves || 0}`]);
    if (hard()) chip('Chế độ Ác mộng', ['☠']);
    chip('Túi đồ', [`🎒 ${invList().length}/${BAG()}`, key('I')], free(showInventory));
    const fresh = unreadCount();
    const parts = ['📓', key('N')];
    if (fresh) { const dot = document.createElement('b'); dot.className = 'newtag'; dot.textContent = fresh; parts.splice(1, 0, dot); }
    chip('Sổ tay manh mối', parts, free(showNotebook));
    chip('Bản đồ trường', ['🗺', key('M')], free(showSchoolMap));
    chip('Bật / tắt âm thanh', [settings.sound ? '🔊' : '🔇', key('V')], toggleMute);
  }
  const objective = text => { $('objective').textContent = text || ''; };

  // Ảnh thật lấy từ file dàn nhân vật (thư mục anh/), hiện bên phải hộp thoại.
  // [file ảnh, cỡ ảnh, vị trí] — ảnh chụp chung thì phóng to rồi chỉ lấy một bên.
  const PHOTOS = {
    nhien: ['nhien'], phu: ['phu'], phat: ['phat'], dung: ['dung'], loc: ['loc'], sy: ['sy'], huy: ['huy'],
    nguyen: ['nguyen'], duyanh: ['duyanh'], triet: ['triet'], long: ['long'], an: ['an'],
    tdung: ['tdung'], hung: ['hung'],
    nam: ['namphuc', '200% auto', '0% 65%'], phuc: ['namphuc', '200% auto', '100% 42%'],
    vy: ['vyan', 'auto 100%', '100% 50%'],
    kehuy: ['huy', 'cover', 'center', 'grayscale(1) sepia(1) hue-rotate(-50deg) saturate(5) brightness(.45) contrast(1.6)'],
  };
  const photo = $('photo');

  // Hộp thoại: ảnh người nói + chữ hiện dần
  const face = $('face'), fg = face.getContext('2d');
  fg.imageSmoothingEnabled = false;
  function say(who, text, look, tint) {
    text = tx(text);
    $('box').className = tint || '';
    look = look || Story.SPEAKERS[who];
    const pic = look && PHOTOS[look];
    photo.style.display = pic ? 'block' : 'none';
    if (pic) {
      photo.style.backgroundImage = `url("assets/anh/${pic[0]}.png")`;
      photo.style.backgroundSize = pic[1] || 'cover';
      photo.style.backgroundPosition = pic[2] || 'center';
      photo.style.filter = pic[3] || '';
    }
    // Nhân vật không có ảnh thì dùng hình pixel
    const showFace = !pic && look && Sprites.has(look);
    face.style.display = showFace ? 'block' : 'none';
    if (showFace) {
      fg.fillStyle = '#0d1017'; fg.fillRect(0, 0, 96, 84);
      fg.drawImage(Sprites.person(look, 'down'), 0, 0, 48, 42, 0, 0, 96, 84);
    }
    $('who').textContent = who || '';
    $('who').style.display = who ? 'inline-block' : 'none';
    $('box').style.display = 'flex';
    const el = $('text');
    el.textContent = '';
    return new Promise(resolve => {
      const opened = performance.now();
      let shown = settings.text ? 0 : text.length - 1;
      const typing = setInterval(() => {
        el.textContent = text.slice(0, ++shown);
        if (shown % 4 === 1) SOUNDS.blip();
        if (shown >= text.length) clearInterval(typing);
      }, Math.max(1, settings.text));
      advance = () => {
        if (performance.now() - opened < 150) return;
        if (shown < text.length) { shown = text.length; clearInterval(typing); el.textContent = text; return; }
        advance = null; $('box').style.display = 'none'; resolve();
      };
    });
  }
  $('box').onclick = () => advance && advance();

  function openPanel(title) {
    const p = $('panel');
    p.innerHTML = '';
    p.dataset.toggle = '';
    p.dataset.near = '';
    p.dismiss = null;
    p.typeKey = null;
    p.classList.remove('hub');
    puzzleGate = null;
    puzzleSolve = null;
    timeUp = null;
    p.classList.remove('rush');
    const h = document.createElement('div');
    h.style.whiteSpace = 'pre-line';
    h.style.paddingRight = '42px';
    h.textContent = title.replace(/^\[\w+\]\s*/, '');   // [mã] ở đầu chỉ để cốt truyện nhận ra câu hỏi
    p.appendChild(h);
    p.style.display = 'block';
    SOUNDS.open();
    return p;
  }
  const closePanel = () => { $('panel').style.display = 'none'; };
  // Dấu ✕ ở góc trên bên phải, dùng cho mọi bảng và màn hình đóng được (Esc làm y hệt)
  function addClose(parent, onClose) {
    const bar = mk('div', 'xbar'), b = mk('button', 'xclose', '✕');
    b.title = 'Đóng (Esc)';
    b.setAttribute('aria-label', 'Đóng');
    b.onclick = onClose;
    bar.append(b);
    parent.prepend(bar);
    parent.dismiss = onClose;
  }
  function addButton(parent, label, onClick) {
    const b = document.createElement('button');
    b.textContent = label; b.onclick = onClick; b.type = 'button';
    parent.appendChild(b);
    return b;
  }

  // Sổ tay manh mối và nút gợi ý, gắn vào cuối mỗi bảng câu đố
  let focusKeys = [];   // từ khóa của những manh mối cần cho nhiệm vụ hiện tại
  let puzzleSolve = null;
  let tense = null, timeUp = null, thumpAt = 0;
  let puzzleGate = null;
  // ---------- Bản đồ ----------
  // campusMode: đang ở bản đồ trường lớn. Ngược lại là một phòng riêng (tầng hầm, ảo giác...).
  let campusMode = false, curZone = null, sceneNight = false, zoneNight = {}, huntZones = [], camX = 0, camY = 0;
  const W = () => grid[0].length, H = () => grid.length;
  // Còn đang bị săn: kể cả khi đứng trong khu vừa bật đèn thì vẫn trốn được
  const danger = () => night || huntZones.length > 0;
  const zoneOf = e => (campusMode ? Campus.zoneAt(e.x, e.y) : null);
  const nightOf = z => (z in zoneNight ? zoneNight[z] : sceneNight);
  const huntDelay = () => cfg().delay;

  // Mép trái khung nhìn (tính theo ô). Phòng hẹp hơn khung thì đặt phòng vào giữa, hai bên tối.
  const viewX = fx => { const spare = W() - VW / T; return spare >= 0 ? Math.max(0, Math.min(spare, fx + .5 - VW / T / 2)) : spare / 2; };
  function snapCamera() {
    camX = viewX(player.x);
    camY = Math.max(0, Math.min(H() - 13, player.y - 6));
  }
  // ---------- Cắt cảnh: rung màn hình, nhân vật tự đi ----------
  let cutscene = 0, shakeUntil = 0, shakeSpan = 1, shakePow = 0;
  const sleep = ms => new Promise(done => setTimeout(done, ms));
  function shake(ms = 500, power = 8) {
    shakeSpan = ms; shakePow = power;
    shakeUntil = performance.now() + ms;
  }
  // Máy quay: lia theo một người rồi phóng to dần. shot.id = 'me' hoặc id trong ents
  let shot = null, emotes = [], recoil = null, blackUntil = 0;
  const ease = k => k * k * (3 - 2 * k);
  const actorOf = id => (id === 'me' ? player : ents.find(e => e.id === id));
  function shotOn(id, zoom = 1.7, wait = 500) {
    shot = { id, zoom, k: shot ? shot.k * .4 : 0, last: null, at: [50, 50] };
    return sleep(wait);
  }
  const shotEnd = () => { shot = null; };
  // Dấu "!", "...", "?" bật trên đầu; bubble là lời thoại ngắn
  function emote(id, text, ms = 900) {
    emotes.push({ id, text, born: performance.now(), ms });
    if (text === '!') { tone(880, .09, 'square', .07); tone(1320, .12, 'square', .05, .07); }
    return sleep(ms);
  }
  function bubble(id, text, ms = 1700) {
    emotes.push({ id, text, born: performance.now(), ms, bubble: true });
    SOUNDS.blip();
    return sleep(ms);
  }
  // Giật mình lùi lại (chỉ lùi hình, không đổi ô đang đứng)
  function flinch(fromId) {
    const from = actorOf(fromId);
    const dx = from ? Math.sign(player.x - from.x) : -player.dir[0], dy = from ? Math.sign(player.y - from.y) : -player.dir[1];
    recoil = { dx, dy: dx ? 0 : dy || 1, born: performance.now() };
    return sleep(450);
  }
  function thunder() {
    flash = 1;
    SOUNDS.thunder();
    shake(550, 9);
  }
  // Đèn phụt tắt rồi sấm chớp bật sáng lại
  async function blackout(ms = 650) {
    blackUntil = performance.now() + ms;
    SOUNDS.bad();
    await sleep(ms);
    thunder();
  }
  // Một màn cắt cảnh trọn vẹn: người chơi đứng yên, hết màn thì máy quay về chỗ cũ
  async function scene(play) {
    await cut(async () => {
      try { await play(); } finally { shot = null; emotes = []; recoil = null; }
    });
  }
  function drawEmotes(now, ox, oy) {
    emotes = emotes.filter(m => now - m.born < m.ms);
    for (const m of emotes) {
      const who = actorOf(m.id);
      if (!who) continue;
      const at = anim.get(who) || who, cx = at.x * T + T / 2 - ox, top = at.y * T - oy, age = now - m.born;
      g.textAlign = 'center';
      if (m.bubble) {
        const shown = m.text.slice(0, Math.ceil(age / 28));
        g.font = 'bold 12px "Segoe UI", sans-serif';
        const w = g.measureText(m.text).width + 18, x = Math.max(4, Math.min(VW - 4 - w, cx - w / 2)), y = top - 42;
        g.fillStyle = '#f6efe0'; g.beginPath(); g.roundRect(x, y, w, 24, 8); g.fill();
        g.beginPath(); g.moveTo(cx - 6, y + 23); g.lineTo(cx + 6, y + 23); g.lineTo(cx, y + 32); g.fill();
        g.fillStyle = '#1a0a0a'; g.fillText(shown, x + w / 2, y + 16);
      } else {
        const pop = Math.min(1, age / 130), y = top - 24 - 10 * pop;
        g.fillStyle = '#fffdf4'; g.beginPath(); g.roundRect(cx - 15, y - 17, 30, 28, 9); g.fill();
        g.strokeStyle = '#1a0a0a'; g.lineWidth = 2; g.stroke();
        g.fillStyle = m.text === '!' ? '#d0141c' : '#1a0a0a'; g.font = `900 ${Math.round(14 + 8 * pop)}px "Segoe UI", sans-serif`;
        g.fillText(m.text, cx, y + 5);
      }
    }
  }
  function applyCamera(now) {
    const k = Math.max(0, (shakeUntil - now) / shakeSpan) * shakePow;
    const jolt = salt => Math.round((rnd60(now, salt) - .5) * 2 * k);
    const zoom = shot ? 1 + (shot.zoom - 1) * ease(shot.k) : 1, parts = [];
    if (k > .4) parts.push(`translate(${jolt(9)}px, ${jolt(10)}px)`);
    const scale = Math.max(zoom, k > .4 ? 1.02 : 1);
    if (scale > 1.001) parts.push(`scale(${scale.toFixed(3)})`);
    cv.style.transform = parts.join(' ');
    cv.style.transformOrigin = shot ? `${shot.at[0]}% ${shot.at[1]}%` : '';
    $('wrap').classList.toggle('cine', cutscene > 0 && !menuMode);
  }
  // Trong lúc diễn, người chơi và quái đứng yên
  async function cut(play) {
    cutscene++;
    held.clear();
    try { await play(); } finally { cutscene--; }
  }
  async function walkPath(e, path, pace = 170) {
    for (const [x, y] of path) {
      e.x = x; e.y = y;
      SOUNDS.walk();
      await sleep(pace);
    }
  }
  // Các ô đi từ a tới sát b
  function pathTo(a, b) {
    const out = [];
    let cur = { x: a.x, y: a.y };
    for (let i = 0; i < 60; i++) {
      const s = pathStep(cur, b);
      if (!s || (s[0] === b.x && s[1] === b.y)) break;
      out.push(s);
      cur = { x: s[0], y: s[1] };
    }
    return out;
  }
  // Một ô sàn cách (x, y) chừng vài bước, đi tới được
  function spotAway(from, steps) {
    const seen = new Set([from.x + ',' + from.y]), queue = [[from.x, from.y, 0]], found = [];
    while (queue.length) {
      const [x, y, d] = queue.shift();
      if (d && !(x === player.x && y === player.y)) found.push([x, y, d]);
      if (d >= steps) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (x + dx) + ',' + (y + dy);
        if (!seen.has(k) && walkable(x + dx, y + dy)) { seen.add(k); queue.push([x + dx, y + dy, d + 1]); }
      }
    }
    const far = Math.max(0, ...found.map(f => f[2]));
    const ring = found.filter(f => f[2] >= far - 1).sort((p, q) => (Math.abs(q[0] - player.x) + Math.abs(q[1] - player.y)) - (Math.abs(p[0] - player.x) + Math.abs(p[1] - player.y)));
    return ring[0] || null;
  }
  // Một người bước vào, đi tới trước mặt người chơi. spec: { id, name, look }
  async function enter(spec, steps = 6, follow = false) {
    const at = spotAway(player, steps);
    if (!at) return;
    const who = { ...spec, x: at[0], y: at[1], stay: true };
    ents.push(who);
    await cut(async () => {
      if (follow) await shotOn(who.id, 1.7, 600);
      await sleep(250);
      await walkPath(who, pathTo(who, player), 200);
      who.dir = [Math.sign(player.x - who.x), Math.sign(player.y - who.y)];
      await sleep(250);
    });
  }
  // Người đó bỏ đi rồi biến khỏi cảnh
  async function leave(id, pace = 180) {
    const who = ents.find(e => e.id === id);
    if (!who) return;
    who.dir = null; who.hiding = false;
    const to = spotAway(who, 8);
    if (to) {
      const end = { x: to[0], y: to[1] };
      await cut(async () => { await walkPath(who, [...pathTo(who, end), to], pace); });
    }
    ents = ents.filter(e => e !== who);
  }
  // Trời tối: người đứng chơi, người giao việc đều tìm chỗ nấp. animate: diễn cảnh họ chạy đi
  const isFolk = e => !e.kind && !e.hiding && !e.tied && !e.stay && !e.captive && e.look !== 'ke' && !!(e.name || e.look);
  async function hideFolk(animate) {
    const folk = ents.filter(isFolk);
    if (!folk.length) return;
    const plans = Campus.folkHides(ents, campusMode ? Campus.grid(Story.MAPS) : grid, folk);
    const settle = p => {
      p.e.out = [p.e.x, p.e.y];
      if (p.spot) [p.e.x, p.e.y] = p.spot;
      p.e.hiding = true;
      p.e.nook = p.style;
    };
    const seen = animate ? plans.filter(p => Math.abs(p.e.x - player.x) <= Math.ceil(VW / T / 2) + 1 && Math.abs(p.e.y - player.y) <= 7) : [];
    for (const p of plans) if (!seen.includes(p)) settle(p);
    if (!seen.length) return;
    await cut(async () => {
      const near = [...seen].sort((p, q) => dist(p.e) - dist(q.e))[0];
      await shotOn(near.e.id, 1.5, 550);
      seen.forEach(p => emote(p.e.id, '!', 800));
      await sleep(800);
      await Promise.all(seen.map(async (p, i) => {
        await sleep(i * 220);
        await walkPath(p.e, p.path, 150);
        settle(p);
        SOUNDS.open();
      }));
      await sleep(600);
      shotEnd();
    });
  }

  function startScene() {
    cutscene = 0; shakeUntil = 0; cv.style.transform = ''; shot = null; emotes = []; recoil = null; blackUntil = 0;
    held.clear(); hidden = false; stalker = null; spawnAt = 0; guard = null; followAt = null;
    gloomLevel = 0; slot = 0;
    waves = []; loud = 0; keyAt = 0; dripAt = 0;
    calmThreats();
    lure = null; flying = null; stamina = 100; exhausted = false; holding = null; senseUntil = 0;
    curZone = zoneOf(player) || null;
    if (campusMode) {
      grid = Campus.grid(Story.MAPS);
      bg = Sprites.campus(Story.MAPS, nightOf);
      night = nightOf(curZone);
      mapName = curZone ? Campus.ZONES[curZone].map : mapName;
    }
    snapCamera();
    resetMotion();
    miniBase = null;
    setMood(night ? 'night' : 'day');
    if (comp) [comp.x, comp.y] = [player.x, player.y];
    refreshObjective();
  }

  // Rải vài lon rỗng ở nơi có quái, để có thứ mà ném
  function scatterCans(g_, zone, n) {
    const free = [];
    g_.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.' && (!zone || Campus.zoneAt(x, y) === zone) && Math.abs(x - player.x) + Math.abs(y - player.y) >= 3
        && !ents.some(e => e.x === x && e.y === y)) free.push([x, y]);
    }));
    for (let i = 0; i < n && free.length; i++) {
      const [x, y] = free.splice(rand() * free.length | 0, 1)[0];
      ents.push({ id: `can${x}_${y}`, kind: 'can', name: 'Lon rỗng', x, y, pickup: 'can', flat: true });
    }
  }
  const freeFloor = (g_, test) => {
    const out = [];
    g_.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.' && test(x, y) && !ents.some(e => e.x === x && e.y === y)) out.push([x, y]);
    }));
    return out;
  };
  const takeAny = list => list.splice(rand() * list.length | 0, 1)[0];
  // Bàn cũ đặt gần cửa của khu có quái: đẩy ra chắn lối để câu giờ
  function scatterBars(g_, zone) {
    const doorDist = (x, y) => Math.min(...Campus.PATHS.map(([a, b, c, d]) => Math.max(a - x, 0, x - c) + Math.max(b - y, 0, y - d)));
    const open = freeFloor(g_, (x, y) => Campus.zoneAt(x, y) === zone && doorDist(x, y) >= 3 && doorDist(x, y) <= 4
      && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => g_[y + dy] && g_[y + dy][x + dx] === '.')
      && Math.abs(x - player.x) + Math.abs(y - player.y) >= 3);
    for (let i = 0; i < 2 && open.length; i++) {
      const [x, y] = takeAny(open);
      ents.push({ id: `bar${x}_${y}`, kind: 'crate', name: 'Thùng chắn', x, y, push: true, bar: true, hits: 0 });
    }
  }
  // Cửa tắt cài then và chữ ẩn chỉ hiện dưới đèn pin
  function campusExtras() {
    for (const sc of Campus.SHORTCUTS) {
      if ((state.shortcuts || []).includes(sc.id)) continue;
      sc.cells.forEach(([x, y], i) => ents.push({ id: `${sc.id}_${i}`, kind: sc.kind, name: sc.kind.startsWith('door') ? 'Cửa cài then' : 'Cổng cài then', x, y, shortcut: sc.id, fixed: true }));
    }
    // Phòng an toàn luôn có máy tính để lưu
    const pc = ents.find(e => e.save);
    if (pc && Campus.zoneAt(pc.x, pc.y) !== 'room') {
      const o = Campus.ZONES.room;
      if (!ents.some(e => e.x === o.ox + 14 && e.y === o.oy + 7)) ents.push({ ...pc, id: pc.id + '_safe', x: o.ox + 14, y: o.oy + 7 });
    }
    Campus.HIDDEN.forEach(([zone, x, y, text], i) => {
      const z = Campus.ZONES[zone], e = { id: 'hid' + i, kind: 'wall', name: 'Chữ ẩn', x: z.ox + x, y: z.oy + y, line: text, flat: true, secretInk: true };
      if (!ents.some(o => o.x === e.x && o.y === e.y)) ents.push(e);
    });
  }
  const unseen = e => e.veiled || (e.secretInk && !(state.reveals || []).includes(e.id));
  // Rời cảnh khi bạn đồng hành còn bị kéo đi: coi như mất
  function giveUpCaptive() {
    if (!captive) return;
    state.lost = [...(state.lost || []), captive.name];
    ents = ents.filter(e => !e.captive);
    toast(`Không kịp nữa... ${captive.name} đã biến mất.`, 3500);
    captive = null;
  }

  // Cảnh nối tiếp (keep): Huy đứng yên tại chỗ. Chỉ nhích một ô nếu có người hay đồ vừa xuất hiện đúng chỗ đó.
  function stepAside(g_) {
    const busy = (x, y) => !g_[y] || g_[y][x] !== '.' || ents.some(e => e.x === x && e.y === y && !e.flat);
    if (!busy(player.x, player.y)) return;
    const step = [[0, 1], [1, 0], [-1, 0], [0, -1]].find(([dx, dy]) => !busy(player.x + dx, player.y + dy));
    if (step) { player.x += step[0]; player.y += step[1]; }
  }

  // Cổng trường ở mép trên sân trước. lit: đèn sáng xuyên bóng đêm; open: hai cánh đã mở. Sang cảnh mới thì tắt.
  let gateState = {};
  function setMap(name, opts) {
    gateState = {};
    giveUpCaptive();
    // Chỉ giữ chỗ đứng khi vẫn ở cùng một nơi: cùng bản đồ trường, hoặc cùng một phòng riêng
    const toCampus = !opts.solo && !!Campus.ZONES[name];
    const stay = opts.keep && (toCampus ? campusMode : !campusMode && mapName === name);
    world = null;
    hero = opts.hero || 'huy'; dark = !!opts.dark;
    sonar = !!opts.echo; badge = opts.badge || ''; drips = opts.drips || [];
    roomLight = opts.glow || 1;
    $('stats').style.display = hero === 'huy' ? '' : 'none';
    campusMode = toCampus;
    const off = zone => (campusMode ? Campus.ZONES[zone] : { ox: 0, oy: 0 });
    mapName = name;
    sceneNight = !!opts.night; zoneNight = {};
    if (!campusMode) { grid = Story.MAPS[name]; night = sceneNight; bg = Sprites.map(name, grid, night); }
    ents = opts.ents.map(e => { const o = off(e.zone || name); return { ...e, x: e.x + o.ox, y: e.y + o.oy }; });
    if (!stay) [player.x, player.y] = [opts.at[0] + off(name).ox, opts.at[1] + off(name).oy];
    huntZones = opts.hunt ? [{ zone: campusMode ? name : null, type: typeof opts.hunt === 'string' ? opts.hunt : 'ke' }] : [];
    if (campusMode) { campusExtras(); ents.push(...Campus.ambient(ents, huntZones.map(h => h.zone), [player.x, player.y])); }
    Campus.placeItems(ents, campusMode ? Campus.grid(Story.MAPS) : grid, [player.x, player.y]);
    if (stay) stepAside(campusMode ? Campus.grid(Story.MAPS) : grid);
    if (campusMode || opts.guard) ents.push(...Campus.hides(ents, campusMode ? Campus.grid(Story.MAPS) : grid, [player.x, player.y], opts.guard && opts.guard.path));
    for (const h of huntZones) scatterCans(campusMode ? Campus.grid(Story.MAPS) : grid, h.zone, 2);
    if (campusMode) for (const h of huntZones) scatterBars(Campus.grid(Story.MAPS), h.zone);
    if (opts.guard && hero === 'huy') scatterCans(grid, null, 3);
    startScene();
    if (opts.guard) guard = { x: opts.guard.path[0][0], y: opts.guard.path[0][1], path: opts.guard.path, i: 1,
      dir: [-1, 0], speed: (opts.guard.speed || cfg().guard) * (sonar ? 1.2 : 1), next: performance.now() + 2500, look: 'thinh', id: 'thinh' };
    if (sceneNight && !opts.solo && !menuMode) hideFolk(false);
  }

  // Cảnh trải trên nhiều khu: đi lại tự do khắp trường, chỉ cửa khóa mới chặn đường
  function setWorld(def) {
    giveUpCaptive();
    const stay = def.keep && campusMode;
    // Cả trường mặc định là ban ngày; trời tối thì nightfall() tắt đèn mọi khu
    world = true; campusMode = true; sceneNight = false; zoneNight = {}; huntZones = [];
    hero = 'huy'; dark = false; sonar = false; badge = ''; $('stats').style.display = '';
    ents = [];
    const zoneName = r => r.zone || r.map;
    for (const r of Object.values(def.rooms)) {
      const zone = zoneName(r), z = Campus.ZONES[zone];
      zoneNight[zone] = !!r.night;
      if (r.hunt) huntZones.push({ zone, type: typeof r.hunt === 'string' ? r.hunt : 'ke' });
      for (const e of r.ents) {
        if (e.to) continue;   // cửa thường đã thay bằng lối đi
        const o = e.zone ? Campus.ZONES[e.zone] : z;
        ents.push({ ...e, x: e.x + o.ox, y: e.y + o.oy });
      }
      for (const e of r.ents) if (e.to && e.lock) {
        const target = zoneName(def.rooms[e.to[0]]);
        (Campus.GATES[target] || []).forEach(([x, y, kind], i) => ents.push({ id: e.id + '_' + i, kind,
          name: e.name, x, y, lock: e.lock, consume: e.consume }));
      }
    }
    const [room, x, y] = def.start, start = Campus.ZONES[zoneName(def.rooms[room])];
    if (!stay) [player.x, player.y] = [x + start.ox, y + start.oy];
    campusExtras();
    ents.push(...Campus.ambient(ents, huntZones.map(h => h.zone), [player.x, player.y]));
    Campus.placeItems(ents, Campus.grid(Story.MAPS), [player.x, player.y]);
    if (stay) stepAside(Campus.grid(Story.MAPS));
    ents.push(...Campus.hides(ents, Campus.grid(Story.MAPS), [player.x, player.y]));
    for (const h of huntZones) { scatterCans(Campus.grid(Story.MAPS), h.zone, 2); scatterBars(Campus.grid(Story.MAPS), h.zone); }
    startScene();
  }

  // Trời chuyển từ ngày sang đêm ngay tại chỗ: tắt đèn, thả quái ở các khu trong hunts.
  // hunts = null: cảnh kế tiếp tự đặt đèn và quái. silent: tải lại điểm lưu lúc đã tối.
  async function nightfall(hunts, silent) {
    held.clear();
    if (!silent) {
      objBase = ''; objective('');
      if (soundReady()) EVENTS.boom();
      await title('TRỜI TỐI', 'Chuông trường reo một hồi dài rồi đứt giữa chừng.\nĐèn lần lượt tắt. Bây giờ chúng mới thức dậy.\n\nDùng những manh mối đã tìm được để đi tiếp.');
      duskAt = performance.now();
    }
    sceneNight = true; zoneNight = {};
    if (!hunts) {   // cảnh kế tiếp tự đặt đèn và quái, nhưng người ta vẫn kịp chạy đi nấp
      if (!silent) { bg = campusMode ? Sprites.campus(Story.MAPS, nightOf) : Sprites.map(mapName, grid, true); night = true; await scene(() => blackout(700)); await hideFolk(true); }
      return;
    }
    huntZones = hunts.map(h => ({ zone: campusMode ? h.zone : null, type: h.type || 'ke' }));
    const g_ = campusMode ? Campus.grid(Story.MAPS) : grid;
    for (const h of huntZones) { scatterCans(g_, h.zone, 2); if (campusMode) scatterBars(g_, h.zone); }
    bg = campusMode ? Sprites.campus(Story.MAPS, nightOf) : Sprites.map(mapName, grid, true);
    night = campusMode ? nightOf(curZone) : true;
    stalker = null; spawnAt = 0; calmThreats(); miniBase = null;
    setMood('night'); refreshObjective();
    if (!silent) await scene(() => blackout(700));
    await hideFolk(!silent);
  }

  // Người chơi bước sang khu khác
  function updateZone() {
    if (!campusMode) return;
    const z = zoneOf(player);
    if (!z || z === curZone) return;
    curZone = z;
    night = nightOf(z);
    mapName = Campus.ZONES[z].map;
    if (!(stalker && stalker.hunting)) setMood(danger() ? 'night' : 'day');
    toast(safeHere() && danger() ? '🕯 Phòng y tế: nó không vào được đây. Thở đi.' : `📍 ${Campus.ZONES[z].title}`, safeHere() ? 2600 : 1500);
    refreshObjective();
  }

  function openShortcut(e) {
    const sc = Campus.SHORTCUTS.find(s => s.id === e.shortcut);
    if (!sc.from(player.x, player.y)) { SOUNDS.bad(); toast('Cửa cài then từ phía bên kia. Đi đường vòng sang đó mới mở được.', 3000); return; }
    state.shortcuts = [...(state.shortcuts || []), sc.id];
    ents = ents.filter(x => x.shortcut !== sc.id);
    miniBase = null;
    SOUNDS.open();
    toast('🔓 Bạn rút then. Từ giờ lối tắt này luôn mở.', 3000);
  }
  // Giải xong câu đố thì then bật từ bên trong
  function popShortcut(id, message) {
    if ((state.shortcuts || []).includes(id)) return;
    state.shortcuts = [...(state.shortcuts || []), id];
    ents = ents.filter(x => x.shortcut !== id);
    miniBase = null;
    SOUNDS.open();
    toast(`🔓 ${message}`, 4500);
  }
  // "Có gì đó nằm sai chỗ": bàn nào trong lớp cũng xem được, chỉ một bàn khác
  function deskHunt(kind, pick) {
    const o = campusMode ? Campus.ZONES.classroom : { ox: 0, oy: 0 }, desks = [];
    for (const y of [4, 6, 8]) for (const x of [3, 6, 9, 12, 15]) {
      const at = [x + o.ox, y + o.oy];
      if (!ents.some(e => e.x === at[0] && e.y === at[1])) desks.push(at);
    }
    const odd = pick % desks.length;
    desks.forEach(([x, y], i) => ents.push({ id: 'odesk' + i, kind: i === odd ? kind : 'desk_plain', name: '', x, y, quiet: true, desk: true }));
    return { ids: desks.map((_, i) => 'odesk' + i), odd: 'odesk' + odd };
  }
  // Phòng y tế là phòng an toàn khi cảnh không đặt quái ở đó
  const safeAt = (x, y) => campusMode && Campus.zoneAt(x, y) === 'room' && !huntZones.some(h => h.zone === 'room');
  const safeHere = () => safeAt(player.x, player.y);
  function unlockDoor(e) {
    if (!(state.inv || []).includes(e.lock)) {
      SOUNDS.bad();
      say('Huy', e.lock === 'libcard' ? 'Cửa quẹt thẻ. Phải có thẻ thư viện của ai đó mới vào được.' : `Khóa rồi. Chắc phải có ${Story.ITEMS[e.lock] ? Story.ITEMS[e.lock][1].toLowerCase() : 'chìa'} mới mở được.`);
      return;
    }
    const lock = e.lock;
    if (e.consume) {
      state.inv = state.inv.filter(x => x !== lock);
      toast(`🔓 Đã mở khóa bằng ${Story.ITEMS[lock][1]}. Dùng xong rồi, bỏ lại cho nhẹ túi.`, 3000);
      refreshHud();
    } else toast(`🔓 Đã mở khóa bằng ${Story.ITEMS[lock][1]}.`, 2500);
    ents = ents.filter(x => x.lock !== lock);
    miniBase = null;
    SOUNDS.open();
  }

  function refreshObjective() {
    let text = objBase;
    if (waiting && campusMode) {
      const here = waiting.ids.some(id => ents.some(e => e.id === id && zoneOf(e) === curZone));
      const where = here ? '' : [...new Set(waiting.ids.map(id => ents.find(e => e.id === id)).filter(Boolean)
        .map(e => Campus.ZONES[zoneOf(e)]?.title).filter(Boolean))].join(', ');
      if (where) text = `${objBase} → ${where}`;
    }
    objective(text);
  }

  let miniBase = null;
  let deadline = null;   // { box: { left }, label, done }
  let pathLength = 0;
  // ---------- Nhìn bằng âm thanh (đoạn chơi bằng Nhiên) ----------
  function addWave(x, y, tiles, extra) {
    waves.push({ x: x * T + T / 2, y: y * T + T / 2, r: tiles * T, born: performance.now(), ...extra });
    if (waves.length > 24) waves.shift();
  }
  // level: độ ồn hiện trên thanh; see: sóng soi được mấy ô; hear: bác Vinh nghe thấy trong mấy ô
  function makeNoise(level, see, hear) {
    loud = Math.max(loud, level);
    addWave(player.x, player.y, see);
    if (!guard || hidden || dist(guard) > hear) return;
    const now = performance.now();
    if (!lure || now >= lure.until) { SOUNDS.keys(); toast('Ông ta nghe thấy rồi! Rời khỏi chỗ vừa gây tiếng động.', 2400); }
    lure = { x: player.x, y: player.y, until: now + 4000, quiet: true };   // ông ta đi tới chỗ phát ra tiếng
  }
  function knockWall() {
    const now = performance.now();
    if (now < knockAt) return;
    knockAt = now + 1500;
    SOUNDS.knock(1);
    makeNoise(90, 9, 9);
  }

  // ---------- Kẻ Điểm Danh đi tuần ----------
  function toast(text, ms = 2600) { toastText = tx(text); toastUntil = performance.now() + ms; }
  function flashlight() {
    // Đèn soi mực: không tốn pin, chỉ dùng ở mảng tường đang cần soi
    const ink = ents.find(e => e.uv && dist(e) <= 3);
    if (ink && (state.inv || []).includes('uvlamp') && waiting && waiting.ids.includes('uv')) {
      const { resolve } = waiting;
      waiting = null; targets = []; objective('');
      beam = 1; SOUNDS.ting();
      resolve('uv');
      return;
    }
    if (performance.now() < snuffUntil) { toast('Đèn pin chưa bật lại được!', 1500); SOUNDS.bad(); return; }
    if ((state.battery ?? 0) < P.flashCost) { toast('Pin yếu! Tìm pin đèn 🔋 để sạc.'); SOUNDS.bad(); return; }
    state.battery -= P.flashCost;
    beam = 1;
    tone(1800, .08, 'square', .04);
    for (const e of ents) if (unseen(e) && dist(e) <= 4 && canSee(player, e)) {
      state.reveals = [...(state.reveals || []), e.id];
      state.notes = state.notes || [];
      state.notes.push(`Chữ ẩn: ${e.line}`);
      refreshHud();
      SOUNDS.open();
      toast(`🔦 Chữ hiện ra: ${e.line}`, 5000);
    }
    if (twin && dist(twin) <= 4 && canSee(player, twin)) twin.stunned = performance.now() + 3500;
    if (stalker && dist(stalker) <= 4 && canSee(player, stalker)) {
      const s = stalker;
      s.lunge = null;
      s.stunned = s.dazed = performance.now() + 3500;   // dazed: lóa mắt, bạn chui đâu nó cũng không biết
      s.memory = 0;
      setHunting(false);
      SOUNDS.bad();
      toast('Ánh đèn làm nó choáng! Chạy đi!');
      setTimeout(() => { const t = farTile(); if (stalker === s && t) [s.x, s.y] = t; }, 1500);
    }
  }

  function throwCan() {
    if (hero !== 'huy' || monster || hidden || flying) return;
    if (!(items().can > 0)) { toast('Không có gì để ném. Nhặt lon rỗng 🥫 dưới đất.'); SOUNDS.bad(); return; }
    const [dx, dy] = player.dir;
    let x = player.x, y = player.y;
    for (let k = 0; k < 6 && walkable(x + dx, y + dy); k++) { x += dx; y += dy; }
    if (x === player.x && y === player.y) { toast('Vướng quá, quay hướng khác rồi ném.'); return; }
    items().can--;
    const from = { x: player.x, y: player.y }, flight = flying = { from, x, y, start: performance.now() };
    SOUNDS.open();
    setTimeout(() => {
      if (flying !== flight) return;   // đã đổi cảnh
      flying = null;
      lure = { x, y, until: performance.now() + (hard() ? 3500 : 5000) };
      SOUNDS.clang();
      if (stalker && stalker.type === 'mirror') toast('Keng! ...Bóng trong gương không hề quay đầu. Nó không nghe.');
    }, 280);
  }
  // Lon đang kêu và đủ gần để kẻ đó nghe thấy
  const lured = (who, now, range) => lure && now < lure.until && Math.abs(who.x - lure.x) + Math.abs(who.y - lure.y) <= range;

  function heal() {
    if (!items().med) { toast('Không còn thuốc 💊.'); return; }
    if ((state.hp ?? 100) >= 100) { toast('Máu đang đầy.'); return; }
    items().med--;
    state.hp = Math.min(100, (state.hp ?? 100) + 40);
    SOUNDS.ok();
    toast('Đã dùng thuốc: máu +40.');
  }

  function setBeep(level) {
    clearInterval(beepTimer);
    if (level > 0) beepTimer = setInterval(() => { if (!menuMode) SOUNDS.beep(.004 + .007 * level); }, 1150);
  }
  const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const END_MIN = 23 * 60 + 17;

  // Hết giờ hoặc bị bắt gặp: đêm bắt đầu lại (story.js bắt lỗi này)
  function breakNight(kind) {
    if (cheat.god) return false;
    if (!(waiting && waiting.reject)) return false;
    const { reject } = waiting;
    waiting = null; targets = []; objective('');
    stalker = null; guard = null; spawnAt = 0; clock = null;
    reject(new Error(kind));
    return true;
  }
  function clockTick(dt) {
    if (!clock) return;
    clock.acc += Math.min(dt, 100);
    if (clock.acc < (hard() ? 4000 : 5000)) return;
    clock.acc = 0;
    clock.min++;
    if (clock.min === 23 * 60 && !clock.warned) { clock.warned = true; toast('23:00... Còn 17 phút trước khi điện thoại reo.', 3500); }
    if (clock.min >= END_MIN && !breakNight('LOOP')) clock.min = END_MIN - 1;
  }

  function guardSees() {
    if (cheat.god || hidden || performance.now() < (guard.blind || 0)) return false;
    return Foes.guardSees(grid, guard, player, cfg().eye);
  }
  function guardStep(now) {
    if (!guard || monster) return;
    if (now >= guard.next) {
      guard.next = now + guard.speed;
      const noisy = lured(guard, now, 12);
      // Chiêu của bác Vinh (từ mức Vừa): nghe tiếng chạy thì đi chặn trước chỗ bạn đang cần tới
      if (cfg().block && !sonar && !noisy && now - lastRun < 600 && dist(guard) <= 9 && now > (guard.blockReady || 0) && targets.length) {
        const goal = ents.find(e => e.id === targets[0]);
        const spot = goal && [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => [goal.x + dx, goal.y + dy]).find(([x, y]) => walkable(x, y));
        if (spot) {
          guard.block = { x: spot[0], y: spot[1], until: now + 4500 };
          guard.blockReady = now + 14000;
          SOUNDS.keys();
          toast('Bác Vinh: "Chạy đi đâu đấy..." Ông ta đi chặn đường.', 3000);
        }
      }
      const blocking = !noisy && guard.block && now < guard.block.until;
      const [tx, ty] = noisy ? [lure.x, lure.y] : blocking ? [guard.block.x, guard.block.y] : guard.path[guard.i];
      if (guard.x === tx && guard.y === ty) { if (!noisy && !blocking) guard.i = (guard.i + 1) % guard.path.length; }
      else {
        const s = pathStep(guard, { x: tx, y: ty });
        if (s && !(s[0] === player.x && s[1] === player.y)) {
          guard.dir = [s[0] - guard.x, s[1] - guard.y];
          [guard.x, guard.y] = s;
        }
      }
      if (dist(guard) <= 6 && Math.random() < .45) SOUNDS.keys();
    }
    if (guardSees()) breakNight('GUARD');
  }

  // Lưu game: đầu mỗi đêm tự lưu; giữa đêm lưu bằng máy tính
  let lastSave = null;   // { chapter, stage, state: chuỗi JSON }
  function writeSave(chapter, stage) {
    lastSave = { chapter, stage, state: JSON.stringify(state) };
    save({ chapter, stage, state });
  }
  function savePoint(e) {
    if (hard()) { SOUNDS.bad(); toast('☠ Chế độ Ác mộng: máy tính đã hỏng, không lưu được.', 3000); return; }
    if (!(state.saves > 0)) { SOUNDS.bad(); toast('Hết đĩa lưu 💾. Tìm thêm đĩa rơi quanh trường.', 3000); return; }
    state.saves--;
    state.savesUsed = (state.savesUsed || 0) + 1;
    writeSave(e.save.night - 1, e.save.stage);
    SOUNDS.ok();
    refreshHud();
    toast(`💾 Đã lưu lúc ${hhmm(clock ? clock.min : 0)} (còn ${state.saves} đĩa). Bị bắt hay hết giờ sẽ chơi lại từ đây.`, 3500);
  }
  // Tài liệu sưu tầm: hiện nội dung ngay khi nhặt
  function showDoc(id) {
    const [name, text] = Story.DOCS[id];
    const p = openPanel(`📄 TÀI LIỆU: ${name}`);
    const d = document.createElement('div');
    d.className = 'toolout'; d.style.display = 'block'; d.textContent = text;
    p.appendChild(d);
    addClose(p, closePanel);
  }

  function pickup(e) {
    if (e.pickup === 'can' && (items().can || 0) >= CAN_MAX) { toast(`Chỉ cầm được ${CAN_MAX} lon.`, 1800); return; }
    ents = ents.filter(x => x !== e);
    if (e.pickup === 'can') {
      items().can = (items().can || 0) + 1;
      toast('Nhặt được lon rỗng 🥫. Bấm R để ném theo hướng đang nhìn.', 2800);
      SOUNDS.open();
      return;
    }
    if (e.pickup === 'disk') {
      state.saves = (state.saves || 0) + 1;
      toast(`💾 Nhặt được đĩa lưu (đang có ${state.saves}). Dùng ở máy tính để lưu game.`, 3200);
      refreshHud();
    } else if (e.pickup === 'doc') {
      state.docs = state.docs || [];
      if (!state.docs.includes(e.doc)) state.docs.push(e.doc);
      SOUNDS.open();
      showDoc(e.doc);
    } else if (e.pickup === 'page') {
      state.pages = state.pages || [];
      if (!state.pages.includes(e.page)) state.pages.push(e.page);
      toast(`📜 Nhặt được trang sổ ${e.page}/7 của thầy Nghĩa. Bấm N để đọc.`, 3500);
      refreshHud();
    } else if (e.pickup === 'med') { items().med++; toast('Nhặt được hộp thuốc 💊 (bấm Q để dùng).'); }
    else { state.battery = Math.min(100, (state.battery ?? 0) + 50); toast('Nhặt được pin 🔋: đèn pin +50.'); }
    SOUNDS.ok();
  }

  const busy = () => dbgOpen() || cutscene > 0 || holding || advance || $('panel').style.display === 'block' || $('screen').style.display === 'flex' || $('scare').style.display === 'block';

  function nearby() {
    const adj = e => Math.abs(e.x - player.x) + Math.abs(e.y - player.y) <= 1;
    const facing = e => e.x === player.x + player.dir[0] && e.y === player.y + player.dir[1];
    const list = ents.filter(e => adj(e) && !unseen(e) && !e.noisy);
    return list.find(e => facing(e) && targets.includes(e.id)) || list.find(e => targets.includes(e.id)) || list.find(facing) || list[0];
  }

  function hide(spot) {
    hidden = true;
    searched = 0;
    hidSpot = spot;
    if (stalker) {
      const now = performance.now();
      stalker.sawHide = Foes.sawHiding({ type: stalker.type, hunting: stalker.hunting, dist: dist(stalker), sight: cfg().sight,
        dazed: now < (stalker.dazed || 0) || !!lured(stalker, now, 14), clear: !safeHere() && canSee(stalker, player) });
    }
    if (comp) [comp.x, comp.y] = [player.x, player.y];   // bạn đồng hành nấp cùng chỗ
    SOUNDS.open();
    setHunting(false);
    toast(spot ? `Bạn chui vào ${spot.name.toLowerCase()}... (bấm E hoặc di chuyển để ra)` : 'Bạn nín thở nép vào chỗ tối... (bấm E hoặc di chuyển để ra)');
  }

  let slot = 0, barSig = '', barBox = null;
  // ---------- Điều khiển ----------
  const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  addEventListener('keydown', e => {
    if (dbgOpen()) { if (e.code === 'Escape' || e.code === 'Backquote') toggleDebug(false); e.preventDefault(); return; }
    if (DEBUG && e.code === 'Backquote') { e.preventDefault(); toggleDebug(true); return; }
    // Ổ khóa, bàn phím, đồng hồ... nhận phím gõ trước (kẻ cả chữ V, W, A, S, D, E)
    const pad = $('panel').style.display === 'block' && $('panel').typeKey;
    if (pad && e.key !== 'Escape' && !e.ctrlKey && !e.altKey && !e.metaKey && pad(e)) { e.preventDefault(); return; }
    if (e.code === 'KeyV') { toggleMute(); return; }
    if (holding) { if (!e.repeat) { if (['Space', 'Enter', 'KeyE'].includes(e.code)) breathPress(); else if (DIRS[e.code]) breathArrow(e.code); } e.preventDefault(); return; }
    // Bảng đang mở bằng phím nào thì bấm lại phím đó (hoặc Esc) để đóng
    if (e.code === 'KeyI' && $('panel').style.display === 'block' && $('panel').classList.contains('hub')) { e.preventDefault(); if (!e.repeat) ($('panel').dismiss || closePanel)(); return; }
    const open = $('panel').style.display === 'block' && $('panel').dataset.toggle;
    if (open && (e.code === open || e.code === 'Escape' || (open === 'Tab' && e.code === 'KeyM'))) { e.preventDefault(); if (!e.repeat) ($('panel').dismiss || closePanel)(); return; }
    if (e.code === 'Escape') {   // Esc = bấm ✕ của thứ đang mở
      const top = [['screen', 'flex'], ['panel', 'block']].map(([id, shown]) => $(id).style.display === shown && $(id)).find(Boolean);
      if (top && top.dismiss) { e.preventDefault(); if (!e.repeat) top.dismiss(); return; }
    }
    if (e.code === 'Escape') { if (!busy() && !menuMode) pauseMenu(); return; }
    if (e.code === 'KeyN' && !busy() && !monster && hero === 'huy') { showNotebook(); return; }
    if (e.code === 'KeyI' && !busy() && !monster && hero === 'huy') { showInventory(); return; }
    if ((e.code === 'Tab' || e.code === 'KeyM') && $('screen').style.display !== 'flex') { e.preventDefault(); if (!busy() && !monster && !menuMode && hero === 'huy') showSchoolMap(); return; }
    if (e.key === 'Shift') { shiftDown = true; return; }
    if (e.code === 'KeyC') { cDown = true; return; }
    if (e.code === 'KeyF' && !busy() && !menuMode) { if (!e.repeat) useSlot(); return; }
    const num = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
    if (num && !busy() && !menuMode) { pickSlot(num[1] - 1); return; }
    if (e.code === 'KeyR' && !busy() && !menuMode) { if (!e.repeat) throwCan(); return; }
    if (e.code === 'KeyQ' && !busy()) { heal(); return; }
    if (e.code === 'KeyT' && !busy() && !menuMode) { if (!e.repeat) skill(); return; }
    if (e.code === 'KeyG' && !busy() && !menuMode) { if (!e.repeat) giveMed(); return; }
    if (DIRS[e.code]) {
      e.preventDefault();
      held.add(e.code);
      // Bấm nhanh một lần vẫn đi được một bước
      if (!e.repeat && !busy()) {
        const now = performance.now();
        if (now - lastMove >= stepWait()) stepByKey(e.code, now);
        else queued = e.code;   // bấm sớm quá: để dành cho nhịp sau
      }
      return;
    }
    if (['Space', 'Enter', 'KeyE'].includes(e.code)) {
      if (advance) { e.preventDefault(); advance(); }
      else if (!busy()) { e.preventDefault(); interact(); }
      return;
    }
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (n && $('panel').style.display === 'block') {
      const b = $('panel').querySelectorAll('button:not(.xclose):not(.hubtab)')[n[1] - 1];
      if (b) b.click();
    }
  });
  addEventListener('keyup', e => { held.delete(e.code); if (e.key === 'Shift') shiftDown = false; if (e.code === 'KeyC') cDown = false; });
  addEventListener('blur', () => { held.clear(); shiftDown = false; cDown = false; });
  // Chuột / cảm ứng: bấm ô kề để đi, bấm vào người hoặc vật kề bên để xem
  cv.addEventListener('pointerdown', ev => {
    // Cú chạm đã dùng cho nín thở hay hội thoại thì dừng ở đây, kẻo cần gạt bắt tiếp rồi tự đi một bước
    if (holding) { ev.stopPropagation(); return breathPointer(ev); }
    if (advance) { ev.stopPropagation(); return advance(); }
    if (TOUCH && ev.clientX <= innerWidth / 2) return;   // nửa trái là cần gạt, chạm nhanh thì cần gạt gọi lại
    tapAt(ev);
  });
  function tapAt(ev) {
    if (busy()) return;
    const r = cv.getBoundingClientRect();
    const sx = (ev.clientX - r.left) / r.width * VW, sy = (ev.clientY - r.top) / r.height * 624;
    if (Math.hypot(sx - RADAR.x, sy - RADAR.y) < RADAR.r + 14 && !monster && hero === 'huy') return showSchoolMap();
    const x = Math.floor((ev.clientX - r.left) / r.width * (VW / T) + camX), y = Math.floor((ev.clientY - r.top) / r.height * 13 + camY);
    const dx = x - player.x, dy = y - player.y;
    if (!dx && !dy) return interact();
    const dir = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    const adjacent = Math.abs(dx) + Math.abs(dy) === 1;
    if (adjacent && ents.some(e => e.x === x && e.y === y && !e.flat)) { player.dir = dir; interact(); }
    else if (performance.now() - lastMove >= stepWait()) { lastMove = performance.now(); move(dir); }
  }

  // Đang chạy không, và bước kế tiếp phải cách bước trước bao lâu (máu thấp thì chậm lại)
  const sprinting = () => shiftDown && !exhausted && held.size > 0;
  const stepWait = () => (sprinting() ? RUN_MS * (weak() ? P.weakRun : 1) : WALK_MS * (weak() ? P.weakWalk : 1)) * (cheat.fast ? .5 : 1);
  // Đi một bước theo phím (code). Giữ thêm phím vuông góc thì xen kẽ ngang, dọc: đó là đi xéo.
  function stepByKey(code, now) {
    let dir = DIRS[code], face = null;
    const side = [...held].reverse().map(c => DIRS[c]).find(d => d && d[0] * dir[0] + d[1] * dir[1] === 0);
    if (side) {
      const pair = dir[0] ? [dir, side] : [side, dir];   // [ngang, dọc]
      face = pair[0];                                     // đi xéo thì nhìn ngang cho đỡ giật
      zigzag = !zigzag;
      dir = pair[zigzag ? 0 : 1];
      if (!walkable(player.x + dir[0], player.y + dir[1])) dir = pair[zigzag ? 1 : 0];   // vướng thì trượt theo hướng kia
    }
    lastMove = now;
    if (sprinting()) {
      stamina = Math.max(0, stamina - P.staminaRunCost);
      lastRun = now;
      if (!stamina) { exhausted = true; toast('Hết hơi! Đi chậm lại cho tới khi thở đều (thả Shift để nghỉ).', 2800); }
    }
    move(dir, face);
  }

  function move([dx, dy], face) {
    if (!cDown) player.dir = face || [dx, dy];
    hidden = false;
    // Đẩy thùng: ô phía sau thùng phải trống
    const box = ents.find(e => e.push && e.x === player.x + dx && e.y === player.y + dy);
    if (box && walkable(box.x + dx, box.y + dy)) {
      box.x += dx; box.y += dy;
      SOUNDS.knock(1);
    }
    if (walkable(player.x + dx, player.y + dy)) {
      if (comp) [comp.x, comp.y] = [player.x, player.y];
      player.x += dx; player.y += dy;
      // ghi nhớ nhịp bước để hình trượt đúng tốc độ
      player.running = shiftDown && !exhausted && held.size > 0;
      player.stepMs = stepWait() + 14;
      SOUNDS.walk();
      lastStep = performance.now();
      const it = ents.find(x => x.pickup && x.x === player.x && x.y === player.y);
      if (it) pickup(it);
      updateZone();
      if (box) checkPlates();
      if (sonar) {
        if (ents.some(e => e.noisy && e.x === player.x && e.y === player.y)) { SOUNDS.clang(); makeNoise(100, 6, 10); }
        else if (box) makeNoise(60, 5, 6);
        else if (player.running) makeNoise(70, 5.5, 7);
        else makeNoise(30, 2.8, 2);
      }
    }
    if (monster && monster.x === player.x && monster.y === player.y) monster.caught();
    if (stalker && stalker.x === player.x && stalker.y === player.y) hurt();
    if (twin && twin.x === player.x && twin.y === player.y) hurt(twin);
  }

  // ---------- Vẽ (hình pixel trong sprites.js) ----------
  g.imageSmoothingEnabled = false;
  let bg = null, mapName = 'room', flash = 0;
  const dirName = ([dx, dy]) => dx > 0 ? 'right' : dx < 0 ? 'left' : dy < 0 ? 'up' : 'down';
  const toward = (e, t) => dirName(Math.abs(t.x - e.x) >= Math.abs(t.y - e.y) ? [Math.sign(t.x - e.x), 0] : [0, Math.sign(t.y - e.y)]);
  const dist = e => Math.abs(e.x - player.x) + Math.abs(e.y - player.y);

  // Lớp nhiễu hạt kiểu băng VHS
  const grain = document.createElement('canvas');
  grain.width = 160; grain.height = 104;
  {
    const gg = grain.getContext('2d'), img = gg.createImageData(160, 104);
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.random() * 255;
      img.data[i + 3] = Math.random() < .3 ? 9 : 0;
    }
    gg.putImageData(img, 0, 0);
  }
  const drops = Array.from({ length: 90 }, () => ({ x: Math.random() * 1100, y: Math.random() * 624, v: 9 + Math.random() * 6 }));
  const makeVignette = () => {
    const v = g.createRadialGradient(VW / 2, 312, 230, VW / 2, 312, 620 * VW / 960);
    v.addColorStop(0, '#00000000'); v.addColorStop(1, '#000000b0');
    return v;
  };
  let vignette = makeVignette();

  // Số ngẫu nhiên 0..1 chỉ đổi 60 lần mỗi giây: rung, nhấp nháy giống nhau trên màn 60 Hz lẫn 144 Hz
  const rnd60 = (now, salt) => { const s = Math.sin(Math.floor(now * .06) * 12.9898 + salt * 78.233) * 43758.5453; return s - Math.floor(s); };

  // ---------- Chuyển động: trượt giữa các ô, khung bước, thở, dấu chân, đèn pin ----------
  // Luật chơi vẫn tính theo ô; đây chỉ là vị trí và dáng để vẽ.
  let anim = new WeakMap(), animGrid = null, prints = [], splashes = [], footSide = 1, lastDraw = 0;
  function resetMotion() { anim = new WeakMap(); prints = []; splashes = []; }

  function stepTime(e, now) {
    if (e === player || e === comp || e.push) return player.stepMs;
    return e.next > now ? Math.min(750, e.next - now + 16) : 160;   // quái và bác Vinh: theo nhịp bước của chúng
  }
  function motion(e, now) {
    let a = anim.get(e);
    if (!a) anim.set(e, a = { x: e.x, y: e.y, fx: e.x, fy: e.y, tx: e.x, ty: e.y, t0: -1e9, dur: 1, steps: 0, dir: null, fresh: false, at: -1 });
    if (a.at === now) return a;
    const seen = a.at;   // lần vẽ trước
    a.at = now;
    a.fresh = false;
    if (a.tx !== e.x || a.ty !== e.y) {
      if (Math.abs(e.x - a.tx) + Math.abs(e.y - a.ty) === 1) {
        a.dir = [e.x - a.tx, e.y - a.ty];
        // Tính bước mới từ khung trước, để khung này đã nhích chứ không đứng một nhịp
        a.t0 = now - seen < 50 ? seen : now;
        a.fx = a.x; a.fy = a.y; a.dur = stepTime(e, now) + (now - a.t0); a.steps++; a.fresh = true;
      } else { a.fx = e.x; a.fy = e.y; a.t0 = -1e9; }   // bị dời xa (lùi vào bóng tối, sang cảnh): không trượt
      a.tx = e.x; a.ty = e.y;
    }
    const k = Math.min(1, Math.max(0, (now - a.t0) / a.dur));
    a.x = a.fx + (a.tx - a.fx) * k;
    a.y = a.fy + (a.ty - a.fy) * k;
    a.moving = now < a.t0 + a.dur + 60;
    a.dist = Math.max(0, a.steps - 1 + k);
    return a;
  }
  function poseOf(e, a, now) {
    const me = e === player;
    if (a.moving) {
      const rate = me || e === comp ? 1.6 : 2.4;   // số khung trên mỗi ô
      return { step: Math.floor(a.dist * rate) % 4 + 1, run: me && player.running };
    }
    const tired = me && exhausted, seed = Math.abs(e.x * 7 + e.y * 13) % 20;
    return { step: 0, tired, breath: Math.floor((now + seed * 137) / (tired ? 230 : 900)) % 2 === 1, blink: (now + seed * 311) % 3200 < 130 };
  }
  // Ô -> điểm màn hình. Làm tròn tới từng điểm (không theo lưới 3 điểm) để đi và lia máy quay không giật
  const snap = v => Math.round(v * T);

  // Dấu chân ướt và bụi nước khi chạy
  function trackSteps(a, now) {
    if (!a.fresh || menuMode || hidden) return;
    const [dx, dy] = a.dir, fx = a.fx * T + T / 2, fy = a.fy * T + 42;
    footSide = -footSide;
    prints.push({ x: fx + (dy ? footSide * 7 : 0), y: fy + (dx ? footSide * 4 : 0), flat: !!dx, born: now });
    if (prints.length > 40) prints.shift();
    if (player.running) for (let i = 0; i < 4; i++)
      splashes.push({ x: fx - dx * 8 + Math.random() * 12 - 6, y: fy, vx: -dx * (40 + Math.random() * 60) + Math.random() * 40 - 20,
        vy: -dy * (30 + Math.random() * 40) - 50 - Math.random() * 50, life: 1 });
  }
  function drawPrints(now) {
    prints = prints.filter(f => now - f.born < 3200);
    for (const f of prints) {
      const left = 1 - (now - f.born) / 3200;
      g.fillStyle = night ? `rgba(150,195,235,${left * .5})` : `rgba(30,55,90,${left * .4})`;
      const w = f.flat ? 9 : 6, h = f.flat ? 6 : 9;
      g.fillRect(Math.round((f.x - w / 2) / 3) * 3, Math.round((f.y - h / 2) / 3) * 3, w, h);
    }
  }
  function drawSplashes(dt) {
    splashes = splashes.filter(s => (s.life -= dt * 2.6) > 0);
    for (const s of splashes) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt;
      g.fillStyle = `rgba(200,212,235,${s.life})`;
      g.fillRect(Math.round(s.x / 3) * 3, Math.round(s.y / 3) * 3, 3, 3);
    }
  }
  // Bóng đêm: quầng sáng quanh người, thêm vệt đèn pin theo hướng nhìn (còn pin mới sáng)
  // Lớp tối vẽ nhỏ bằng 1/3 (đúng cỡ một điểm ảnh của game) rồi phóng lên: nhẹ hơn 9 lần mà mắt không thấy khác
  const gloom = document.createElement('canvas');
  gloom.width = 320; gloom.height = 208;
  const gl = gloom.getContext('2d');
  gl.scale(1 / 3, 1 / 3);   // mã vẽ bên dưới vẫn tính theo khung 960 x 624
  const layGloom = () => { g.imageSmoothingEnabled = true; g.drawImage(gloom, 0, 0, gloom.width * 3, 624); g.imageSmoothingEnabled = false; };
  // Đổi bề ngang khung: đặt lại cỡ canvas (làm mất mọi thiết lập của nó nên phải đặt lại)
  function setView(width) {
    if (width === VW) return;
    VW = width;
    cv.width = VW;
    g.imageSmoothingEnabled = false;
    gloom.width = Math.ceil(VW / 3);
    gl.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0);
    vignette = makeVignette();
    for (const d of drops) d.x = Math.random() * (VW + 140);
  }
  // ---------- Tầm nhìn: tường, tủ, kệ và hàng cây chắn ánh sáng ----------
  const opaque = (x, y) => Vision.opaque(grid, x, y);
  const castRay = (x, y, a, max) => Vision.castRay(grid, x, y, a, max);
  // Cổng trường: hình, và ánh đèn lúc chạy trốn (trạng thái ở gateState, khai báo cạnh setMap)
  function gateAt() {
    const zone = campusMode ? Campus.ZONES.yard : mapName === 'yard' ? { ox: 0, oy: 0 } : null;
    return zone && { x: zone.ox * T, y: zone.oy * T };
  }
  function drawGate() {
    const at = gateAt();
    if (at) g.drawImage(Sprites.gate(gateState.open), at.x + Sprites.GATE.x * 3, at.y + Sprites.GATE.y * 3);
  }
  function drawGateLight(now, ox, oy) {
    const at = gateState.lit && gateAt();
    if (!at) return;
    g.save();
    g.translate(-ox, -oy);
    drawGate();   // vẽ lại trên bóng đêm để từ xa vẫn nhận ra
    g.globalCompositeOperation = 'lighter';
    const glowAt = (x, y, rad, a) => {
      const light = g.createRadialGradient(x, y, 2, x, y, rad);
      light.addColorStop(0, `rgba(255,214,120,${a})`); light.addColorStop(1, 'rgba(255,214,120,0)');
      g.fillStyle = light; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    };
    const flicker = .8 + .08 * Math.sin(now / 130);
    for (const [x, y] of Sprites.GATE.lamps) glowAt(at.x + (Sprites.GATE.x + x) * 3, at.y + (Sprites.GATE.y + y) * 3, 80, flicker);
    // Vệt đèn dưới đất, sáng đuổi nhau hướng về phía cổng
    Sprites.GATE.guide.forEach(([x, y], i) => {
      const wave = .45 + .4 * Math.max(0, Math.sin(now / 180 + i * 1.4));
      glowAt(at.x + x * 3, at.y + y * 3, 34, wave);
      g.fillStyle = `rgba(255,224,110,${wave + .15})`; g.fillRect(at.x + x * 3 - 5, at.y + y * 3 - 5, 10, 10);
    });
    g.restore();
  }
  function draw(now) {
    if (!bg) bg = Sprites.map(mapName, grid, night);
    if (animGrid !== grid) { resetMotion(); animGrid = grid; }
    const dt = Math.min(.05, (now - (lastDraw || now)) / 1000);
    const pace = dt * 60;   // số "khung 60 Hz" đã trôi qua: mọi thứ giảm dần, rơi xuống đều tính theo đây
    lastDraw = now;
    const mine = motion(player, now);
    trackSteps(mine, now);
    // Camera đi theo nhân vật
    let fx = mine.x, fy = mine.y;
    if (shot) {
      shot.k = Math.min(1, shot.k + dt * 2.2);
      const who = actorOf(shot.id);
      if (who) { const m = who === player ? mine : motion(who, now); shot.last = [m.x, m.y]; }
      if (shot.last) { fx += (shot.last[0] - fx) * ease(shot.k); fy += (shot.last[1] - fy) * ease(shot.k); }
    }
    camX = viewX(fx);
    camY = Math.max(0, Math.min(H() - 13, fy - 6));
    const ox = snap(camX), oy = snap(camY);
    if (shot) shot.at = [Math.max(0, Math.min(100, (fx * T + T / 2 - ox) / (VW / 100))), Math.max(0, Math.min(100, (fy * T + T / 2 - oy) / 6.24))];
    const sx0 = Math.max(0, ox), sy0 = Math.max(0, oy);
    const sw = Math.min(ox + VW, bg.width) - sx0, sh = Math.min(624, bg.height - sy0);
    if (ox < 0 || bg.width < VW) { g.fillStyle = '#05030a'; g.fillRect(0, 0, VW, 624); }
    if (sw > 0 && sh > 0) g.drawImage(bg, sx0, sy0, sw, sh, sx0 - ox, sy0 - oy, sw, sh);
    g.save();
    g.translate(-ox, -oy);

    const cursed = night && !menuMode && tier() === 'nightmare';
    glow = [];
    if (cursed) drawCurse();
    drawPrints(now);
    drawGate();
    // Vẽ từ trên xuống dưới để người đứng sau bị che đúng
    const list = ents.map(e => ({ e }));
    if (!menuMode) list.push({ e: player, me: true });
    if (monster) list.push({ e: monster, ke: true });
    if (stalker) list.push({ e: stalker, ke: true });
    if (twin) list.push({ e: twin, ke: true });
    // Chiêu của Bóng trong gương: tách thêm một ảo ảnh ở phía đối diện (chiếu đèn thì tan)
    if (stalker && stalker.type === 'mirror' && stalker.hunting && tier() !== 'easy' && beam <= 0) {
      const x = 2 * player.x - stalker.x, y = 2 * player.y - stalker.y;
      if (walkable(x, y)) list.push({ e: { x, y, look: 'mirror' }, ke: true, ghost: true });
    }
    if (guard) list.push({ e: guard });
    if (comp && !hidden && !(comp.x === player.x && comp.y === player.y)) list.push({ e: comp });
    for (const item of list) {
      const { e } = item;
      if (!e.kind || e.push || item.ke) item.a = motion(e, now);   // người, quái, thùng đẩy
      item.depth = (item.a ? item.a.y : e.y) - (e.plate ? .5 : 0);
    }
    list.sort((a, b) => a.depth - b.depth);
    for (const { e, me, ke, ghost, a } of list) {
      if (!me && unseen(e)) continue;
      if (me && hidden) continue;   // đã trốn: Huy biến mất (người đi cùng cũng vậy)
      let px = a ? snap(a.x) : e.x * T, py = a ? snap(a.y) : e.y * T;
      if (me && recoil && now - recoil.born < 450) {
        const hop = Math.sin(Math.PI * (now - recoil.born) / 450);
        px += recoil.dx * hop * 20; py += recoil.dy * hop * 20 - hop * 6;
      }
      if (ke || (!e.kind && e.look === 'ke')) { drawMonster(e, px, py, now, ox, oy, ghost); continue; }
      if (e === guard) { drawGuardBody(a, now, ox, oy); continue; }
      if (e.hiding) { drawHiding(e, px, py, now); continue; }
      if (e.noArt) continue;   // hình đã vẽ sẵn (cổng trường)
      if (e.kind) {
        // Đồ nằm trên mặt bàn, kệ, tủ: vẽ nhỏ lại và nhích lên cho giống đang đặt ở đó
        if (e.stand) {
          g.fillStyle = '#00000050'; g.fillRect(px + 6, py + 42, 36, 5);
          g.fillStyle = '#5a3c22'; g.fillRect(px + 9, py + 30, 5, 14); g.fillRect(px + 34, py + 30, 5, 14);
          g.fillStyle = '#8a5f38'; g.fillRect(px + 4, py + 24, 40, 10);
          g.fillStyle = '#a8784a'; g.fillRect(px + 4, py + 24, 40, 3);
        }
        if ((e.on && e.kind !== 'pc') || e.stand) g.drawImage(Sprites.object(e.kind), px + 8, py + (e.stand ? 1 : 4), 32, 32);
        else g.drawImage(Sprites.object(e.kind), px, e.kind === 'pc' && e.on ? py - 8 : py, T, T);
        if (e.pickup && Math.sin(now / 240 + e.x * 2) > .55) {   // lấp lánh để dễ nhận ra
          g.fillStyle = '#fff6c0'; g.fillRect(px + 33, py + 4, 3, 11); g.fillRect(px + 29, py + 8, 11, 3);
        }
        continue;
      }
      g.fillStyle = '#00000055';
      g.beginPath(); g.ellipse(px + 24, py + 44, 14, 4, 0, 0, 7); g.fill();
      const dir = me ? dirName(player.dir) : e.dir ? dirName(e.dir) : a.moving && a.dir ? dirName(a.dir) : dist(e) <= 2 ? toward(e, player) : 'down';
      const pose = poseOf(e, a, now);
      g.drawImage(Sprites.actor(me ? hero : e.look || e.id, dir, pose), px - 6, py - 9, 60, 60);
      g.globalAlpha = 1;
      const trait = !me && dir === 'down' && TRAITS[e.look || e.id];
      if (trait) trait(traitPen(px, py - 3), now);
      if (pose.tired) {   // thở dốc
        const k = (now % 620) / 620;
        g.fillStyle = `rgba(210,225,255,${.8 * (1 - k)})`;
        g.fillRect(px + 24 + player.dir[0] * (18 + k * 14), py + 18 + (player.dir[1] > 0 ? 6 + k * 6 : -k * 9), 6, 4);
      }
    }
    drawSplashes(dt);
    if (flying) {
      const k = Math.min(1, (now - flying.start) / 280);
      const fx = (flying.from.x + (flying.x - flying.from.x) * k) * T, fy = (flying.from.y + (flying.y - flying.from.y) * k) * T;
      g.drawImage(Sprites.object('can'), fx + 12, fy - Math.sin(k * Math.PI) * 30 + 8, 24, 24);
    }
    if (lure && now < lure.until && !lure.quiet) {
      const cx = lure.x * T + T / 2, cy = lure.y * T + T / 2, k = (now / 600) % 1;
      g.drawImage(Sprites.object('can'), cx - 12, cy - 6, 24, 24);
      g.strokeStyle = `rgba(255,220,120,${1 - k})`; g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, 8 + k * 34, 0, 7); g.stroke();
    }
    g.restore();

    if (campusMode ? !!Campus.ZONES[curZone]?.outdoor : mapName === 'yard') {
      g.strokeStyle = night ? '#9ab8f048' : '#b8ccf055'; g.lineWidth = 1.4;
      g.beginPath();
      for (const d of drops) {
        d.y += d.v * pace; d.x -= d.v * .28 * pace;
        if (d.y > 640) { d.y = -20; d.x = Math.random() * (VW + 140); }
        g.moveTo(d.x, d.y); g.lineTo(d.x + 4, d.y - 14);
      }
      g.stroke();
      // Gợn nước mưa li ti trên sân ướt
      for (let i = 0; i < 12; i++) {
        const phase = ((now * .0016 + i * .37) % 1);
        const rx = ((i * 193 + 71) % Math.max(200, VW - 40)) + 20;
        const ry = ((i * 131 + 53) % 560) + 32;
        g.strokeStyle = `rgba(175,205,245,${(.28 * (1 - phase)).toFixed(2)})`;
        g.lineWidth = 1;
        g.beginPath(); g.ellipse(rx, ry, 2 + phase * 10, 1 + phase * 4, 0, 0, 7); g.stroke();
      }
    }
    const psx = snap(mine.x) + T / 2 - ox, psy = snap(mine.y) + T / 2 - oy;   // vị trí nhân vật trên màn hình
    if (sonar && !menuMode && !cheat.bright && !shot) drawSonar(now, psx, psy, ox, oy);   // đang quay cận thì cho thấy
    else if (night && !cheat.bright) {
      drawNight(now, psx, psy);
      if (flash <= 0 && !busy() && Math.random() < pace / 1500) { flash = 1; SOUNDS.thunder(); }
    } else {
      if (!night && !menuMode) { g.fillStyle = 'rgba(14,24,42,.13)'; g.fillRect(0, 0, VW, 624); }
      g.fillStyle = vignette; g.fillRect(0, 0, VW, 624);
    }
    if (cursed) { g.fillStyle = 'rgba(130,8,24,.17)'; g.fillRect(0, 0, VW, 624); }
    drawGateLight(now, ox, oy);
    if (gloomLevel) { g.fillStyle = `rgba(60,0,12,${gloomLevel * .065})`; g.fillRect(0, 0, VW, 624); }
    // Hoàng hôn tắt dần lúc trời vừa tối
    const dusk = (now - duskAt) / 2600;
    if (duskAt && dusk < 1) { g.fillStyle = `rgba(235,95,30,${.55 * (1 - dusk)})`; g.fillRect(0, 0, VW, 624); }
    // Đèn pin chiếu, bị thương, bị phát hiện
    if (beam > 0) {
      const bx = psx + player.dir[0] * 2 * T, by = psy + player.dir[1] * 2 * T;
      const b = g.createRadialGradient(bx, by, 10, bx, by, 200);
      b.addColorStop(0, `rgba(255,250,220,${beam * .8})`); b.addColorStop(1, 'rgba(255,250,220,0)');
      g.save();
      sightPath(g, psx, psy, ox, oy); g.clip();
      g.fillStyle = b; g.fillRect(0, 0, VW, 624);
      g.restore();
      beam -= .04 * pace;
    }
    if (stalker && stalker.hunting) {
      g.strokeStyle = `rgba(200,0,0,${.35 + .25 * Math.sin(now / 110)})`;
      g.lineWidth = 18; g.strokeRect(0, 0, VW, 624);
    }
    if (redFlash > 0) { g.fillStyle = `rgba(160,0,0,${redFlash * .55})`; g.fillRect(0, 0, VW, 624); redFlash -= .025 * pace; }
    if (flash > 0) { g.fillStyle = `rgba(200,210,255,${flash * .45})`; g.fillRect(0, 0, VW, 624); flash -= .05 * pace; }
    if (settings.grain) g.drawImage(grain, -rnd60(now, 7) * 160, -rnd60(now, 8) * 104, VW + 160, 728);

    // Đèn pin của bác Vinh
    g.save();
    g.translate(-ox, -oy);
    if (guard && (!sonar || dist(guard) <= 6)) {
      const ga = motion(guard, now), cx = snap(ga.x) + T / 2, cy = snap(ga.y) + T / 2, [dx, dy] = guard.dir;
      const reach = cfg().eye + .5, fx = cx + dx * T * reach, fy = cy + dy * T * reach, sx = -dy * T * 1.6, sy = dx * T * 1.6;
      const cone = g.createRadialGradient(cx, cy, 10, cx, cy, T * (reach + .3));
      cone.addColorStop(0, 'rgba(255,240,190,.45)'); cone.addColorStop(1, 'rgba(255,240,190,0)');
      g.save();
      sightPath(g, cx, cy, 0, 0, reach + 1); g.clip();
      g.fillStyle = cone;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(fx + sx, fy + sy); g.lineTo(fx - sx, fy - sy); g.closePath(); g.fill();
      g.restore();
      if (dist(guard) <= (sonar ? 2 : 5) && (sonar || canSee(player, guard))) drawGuardBody(ga, now, ox, oy);
    }
    g.restore();
    // Vệt đỏ báo trước đường nó sắp lao tới (vẽ sau bóng tối để luôn thấy)
    if (stalker && stalker.lunge && !stalker.lunge.dashing) {
      const { dir, left } = stalker.lunge;
      g.fillStyle = `rgba(235,30,30,${.28 + .18 * Math.sin(now / 60)})`;
      for (let k = 1; k <= left; k++) g.fillRect((stalker.x + dir[0] * k) * T + 6 - ox, (stalker.y + dir[1] * k) * T + 6 - oy, T - 12, T - 12);
    }
    // Mắt sáng xuyên bóng tối chỉ còn ở trang chủ và cắt cảnh. Lúc chơi thì dò chúng bằng radar.
    if (menuMode || cutscene > 0) {
      g.save();
      g.shadowBlur = 14;
      for (const [x, y, w, color] of glow) { g.shadowColor = color; g.fillStyle = color; g.fillRect(x, y, w, 3); }
      g.restore();
    }
    // Đồng hồ vòng lặp
    if (clock && !menuMode) {
      const late = clock.min >= 23 * 60, blink = late && clock.min >= 23 * 60 + 10 && Math.sin(now / 150) > 0;
      g.textAlign = 'center'; g.font = 'bold 22px Consolas, monospace';
      g.fillStyle = '#000000b8'; g.fillRect(VW / 2 - 50, 34, 100, 30);
      g.fillStyle = blink ? '#ff6060' : late ? '#ff3a3a' : '#e8e2d8';
      g.fillText(hhmm(clock.min), VW / 2, 57);
    }
    $('objective').style.opacity = psx < 420 && psy < 100 ? .25 : 1;
    $('stats').style.opacity = psx > VW - 540 && psy < 80 ? .3 : 1;
    if ((night || state.hp < 100) && !menuMode && hero === 'huy' && !cutscene) {
      // Điện thoại chữ to hơn: khung nhiệm vụ cao thì đẩy thanh máu xuống dưới nó
      const drop = TOUCH ? Math.max(0, $('objective').offsetHeight + 16 - 80) : 0;
      g.globalAlpha = psx < 240 + SAFE.l && psy < 225 + drop ? .22 : 1;
      g.save(); g.translate(SAFE.l, drop);
      drawBars();
      g.restore();
      g.globalAlpha = 1;
    }
    // Máu thấp: viền đỏ đập theo nhịp tim
    if (weak() && !menuMode) {
      const k = .22 + .2 * Math.max(0, Math.sin(now / 150));
      const edge = g.createRadialGradient(VW / 2, 312, 200, VW / 2, 312, 560 * VW / 960);
      edge.addColorStop(0, 'rgba(120,0,0,0)'); edge.addColorStop(1, `rgba(150,0,0,${k + .25})`);
      g.fillStyle = edge; g.fillRect(0, 0, VW, 624);
    }
    // Phú nghe ngóng: thấy kẻ đang săn dù trong bóng tối
    if (now < senseUntil) for (const who of [stalker, guard]) if (who) {
      const sx = Math.max(24, Math.min(VW - 24, who.x * T + T / 2 - ox)), sy = Math.max(80, Math.min(600, who.y * T + T / 2 - oy));
      g.strokeStyle = '#ff4040'; g.lineWidth = 3;
      g.beginPath(); g.arc(sx, sy, 16 + 4 * Math.sin(now / 120), 0, 7); g.stroke();
    }
    if (captive) {
      g.textAlign = 'center'; g.font = 'bold 20px "Segoe UI", sans-serif'; g.fillStyle = '#000000b8'; g.fillRect(VW / 2 - 150, 66, 300, 30);
      g.fillStyle = '#ff7060'; g.fillText(`CỨU ${captive.name.toUpperCase()}!  ${Math.ceil(captive.left / 1000)}s`, VW / 2, 87);
    }
    if (deadline) {
      g.textAlign = 'center'; g.font = 'bold 18px "Segoe UI", sans-serif'; g.fillStyle = '#000000b8'; g.fillRect(VW / 2 - 120, captive ? 100 : 66, 240, 28);
      g.fillStyle = '#ffd24a'; g.fillText(`${deadline.label}  ${Math.ceil(deadline.box.left)}s`, VW / 2, captive ? 120 : 86);
    }
    if (comp && SKILLS[comp.look] && !menuMode) {
      const wait = Math.ceil((skillAt - now) / 1000);
      const label = `👥 ${comp.name}${comp.shield ? ' 💊' : ''}  ·  ${TOUCH ? '' : 'T '}${SKILLS[comp.look][0]}${wait > 0 ? ` (${wait}s)` : ''}${TOUCH ? '' : '  ·  G đưa thuốc'}`;
      g.font = 'bold 13px "Segoe UI", sans-serif'; g.textAlign = 'left';
      const w = g.measureText(label).width + 20;
      g.fillStyle = '#120d17e0'; g.beginPath(); g.roundRect(8 + SAFE.l, 590 - SAFE.b, w, 26, 13); g.fill();
      g.fillStyle = '#ffe3a0'; g.fillText(label, 18 + SAFE.l, 608 - SAFE.b);
    }
    if (now < blackUntil) { g.fillStyle = '#000000f5'; g.fillRect(0, 0, VW, 624); }
    drawEmotes(now, ox, oy);
    if (holding) drawBreath();
    if (hidden && !holding && !cutscene) {
      g.textAlign = 'center'; g.font = 'bold 20px "Segoe UI", sans-serif'; g.fillStyle = '#9ad0ff';
      g.fillText('ĐANG TRỐN', VW / 2, 150);
    }
    if (now < toastUntil) {
      g.textAlign = 'center'; g.font = 'bold 16px "Segoe UI", sans-serif';
      const w = g.measureText(toastText).width + 30;
      g.fillStyle = '#120d17ee'; g.strokeStyle = '#6a4a2a'; g.lineWidth = 1.5;
      const ty = advance ? 420 : 520;   // đang có hộp thoại thì đưa thông báo lên trên
      g.beginPath(); g.roundRect(VW / 2 - w / 2, ty, w, 32, 16); g.fill(); g.stroke();
      g.fillStyle = '#ffe3a0'; g.fillText(toastText, VW / 2, ty + 21);
    }
    if (!menuMode && hero === 'huy' && !cutscene && !holding) drawRadar(now);
    if (badge && !menuMode && !cutscene) { g.save(); g.translate(SAFE.l, -SAFE.b); drawBadge(); g.restore(); }
    // Mục tiêu ngoài màn hình: mũi tên ở mép chỉ hướng
    for (const e of ents) if (targets.includes(e.id) && !e.quiet && !cutscene) {
      const sx = e.x * T + T / 2 - ox, sy = e.y * T + T / 2 - oy;
      if (sx > 0 && sx < VW && sy > 0 && sy < 624) continue;
      let ax = Math.max(30 + SAFE.l, Math.min(VW - 30 - SAFE.r, sx)), ay = Math.max(70, Math.min(594, sy));
      if (ax < 230 && ay < 180) ay = 180;
      if (ax > RADAR.x - 82 && ay > RADAR.y - 84) ay = RADAR.y - 84;
      const ang = Math.atan2(sy - ay, sx - ax);
      g.save(); g.translate(ax, ay); g.rotate(ang);
      g.fillStyle = '#ffd24a'; g.strokeStyle = '#1a0a00'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(18, 0); g.lineTo(-8, -11); g.lineTo(-8, 11); g.closePath(); g.stroke(); g.fill();
      g.restore();
    }
    // Gợi ý phím E khi đứng cạnh thứ tương tác được (màn cảm ứng thì chữ nằm trên nút to)
    if (!menuMode && !busy() && !hidden && !TOUCH) {
      let label = actionLabel();
      if (label) {
        label = 'E  ' + label;
        const cx = psx, cy = psy + T / 2 + 4;
        g.font = 'bold 13px "Segoe UI", sans-serif'; g.textAlign = 'center';
        const w = g.measureText(label).width + 18;
        g.fillStyle = '#120d17e8'; g.strokeStyle = '#ffb347'; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect(cx - w / 2, cy, w, 20, 10); g.fill(); g.stroke();
        g.fillStyle = '#ffe3a0'; g.fillText(label, cx, cy + 14);
      }
    }
    // Tên và dấu "!" vẽ sau bóng tối để luôn đọc được
    g.save();
    g.translate(-ox, -oy);
    g.textAlign = 'center'; g.font = 'bold 13px "Segoe UI", sans-serif';
    for (const e of cutscene ? [] : ents) {
      const at = anim.get(e) || e, cx = at.x * T + T / 2, top = at.y * T;
      if (e.name && !e.noArt && dist(e) <= (e.hiding ? 2 : 3) && !unseen(e) && (!night || e.hiding || canSee(player, e))) {
        const label = e.hiding ? `${e.name} (đang trốn)` : e.name;
        const w = g.measureText(label).width + 10;
        g.fillStyle = '#000000b0'; g.fillRect(cx - w / 2, top - 21, w, 17);
        g.fillStyle = '#f2e8d8'; g.fillText(label, cx, top - 8);
      }
      if (targets.includes(e.id) && !e.quiet) {
        if (e.kind) drawGlint(cx + 12, top + 8, now, 1);          // đồ vật: lấp lánh
        else {                                                      // người: dấu !
          const y = Math.round(top - 46 + Math.sin(now / 200) * 3);
          g.fillStyle = '#1a0a00'; g.fillRect(cx - 5, y - 2, 10, 22);
          g.fillStyle = '#ffd24a'; g.fillRect(cx - 3, y, 6, 11); g.fillRect(cx - 3, y + 14, 6, 4);
        }
      } else if (e.side && !(state.sides || []).includes(e.id) && dist(e) <= 5 && (!night || canSee(player, e))) drawGlint(cx + 12, top + 10, now, .6);
    }
    g.restore();
  }

  // Mỗi người một món đồ riêng, thấy cả ban ngày lẫn lúc đang nấp: nhìn là nhận ra ai.
  // r(x, y, rộng, cao, màu) tính theo điểm ảnh của hình 16 x 16.
  const TRAITS = {
    laocong: r => { r(7, -1, 2, 1, '#c8b070'); r(5, 0, 6, 1, '#f0e0a8'); r(3, 1, 10, 1, '#f0e0a8'); r(1, 2, 14, 1, '#b89a60'); },   // nón lá
    yta: r => { r(7, 0, 2, 3, '#d0232c'); r(6, 1, 4, 1, '#d0232c'); },                                  // mũ y tá chữ thập đỏ
    baove: r => { r(13, 8, 2, 5, '#1a1a1a'); r(13, 7, 2, 1, '#fff6a0'); },                              // đèn pin cầm tay
    sv1: r => { r(4, 0, 8, 1, '#ffffff'); r(3, 1, 1, 5, '#ffffff'); r(12, 1, 1, 5, '#ffffff'); r(2, 4, 2, 3, '#e8a030'); r(12, 4, 2, 3, '#e8a030'); },   // tai nghe
    thuthu: r => { r(10, 10, 6, 4, '#2b5a8a'); r(11, 11, 4, 1, '#f4f4f4'); r(11, 13, 3, 1, '#f4f4f4'); },   // ôm cuốn sách
    dung: r => { r(4, 1, 8, 2, '#f4f4f4'); r(10, 1, 2, 2, '#c0282d'); },                               // đầu băng trắng
    duyanh: r => { r(14, 1, 1, 11, '#8a6a3a'); r(13, 12, 3, 3, '#e8c040'); },                          // cây chổi trực nhật
    vy: r => { r(10, 2, 3, 3, '#ff8ac0'); r(11, 3, 1, 1, '#fff2a0'); },                                // hoa cài mũ trùm
    an: r => { r(0, 9, 5, 4, '#f0ead8'); r(1, 10, 3, 1, '#777777'); r(1, 11, 2, 1, '#777777'); },       // cuốn vở
    thay: r => { r(7, 9, 2, 5, '#8a1828'); r(13, 9, 1, 4, '#ffffff'); },                                // cà vạt và viên phấn
    hung: (r, now) => { r(11, 8, 5, 7, '#111111'); r(12, 9, 3, 4, '#2a4a6a'); if (now % 900 < 500) r(14, 9, 1, 1, '#ff2a2a'); },   // điện thoại đang quay
    phat: r => { r(0, 9, 6, 4, '#5ab860'); r(1, 10, 4, 2, '#8ae090'); r(2, 10, 2, 2, '#2a6a34'); },      // xấp tiền
    sy: r => { r(12, 8, 3, 3, '#e8c040'); r(13, 9, 1, 1, '#3a2a10'); r(13, 11, 1, 4, '#e8c040'); r(14, 13, 1, 1, '#e8c040'); },   // chùm chìa
    loc: r => { r(0, 12, 4, 3, '#a8a098'); r(4, 13, 3, 3, '#8a847a'); r(1, 10, 3, 2, '#8a847a'); },       // mấy hòn đá
    long: r => { r(12, 8, 3, 3, '#e8c040'); r(13, 11, 1, 3, '#e8c040'); r(11, 13, 5, 3, '#c0282d'); },   // móc chìa "HẦM C"
    triet: r => { r(3, 5, 1, 6, '#ffffff'); r(2, 4, 2, 2, '#ffffff'); },                                // dây tai nghe
    tdung: r => { r(10, 10, 6, 4, '#d8d8e8'); r(10, 11, 6, 1, '#2a4a8a'); },                             // thẻ ngân hàng
    nam: (r, now) => { r(5, 4, 3, 1, '#ffffff'); r(8, 4, 3, 1, '#ffffff'); if (now % 1400 < 200) r(10, 3, 1, 3, '#ffffff'); },   // kính gọng bạc lóe sáng
    phu: r => { r(2, 11, 3, 1, '#f0d040'); r(11, 11, 3, 1, '#f0d040'); },                                // vòng tay vàng
  };
  const traitPen = (left, top) => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(left + x * 3, top + y * 3, w * 3, h * 3); };
  // Người đang nấp: đồ che phía trước, đầu và món đồ riêng vẫn lộ ra
  function drawHiding(e, px, py, now) {
    const look = e.look || e.id, bob = (now + e.x * 977) % 2800 < 1400 ? 0 : 1;
    const r = traitPen(px, py);
    // Phần đầu (và vai) của đúng người đó; sx, sw: chỉ lộ một dải dọc qua khe
    const peek = (dy, rows = 11, sx = 0, sw = 16) => {
      g.drawImage(Sprites.person(look, 'down'), sx * 3, 0, sw * 3, rows * 3, px + sx * 3, py + dy * 3, sw * 3, rows * 3);
      return dy;
    };
    let head = 0;
    if (e.nook === 'bed') {
      r(0, 4, 16, 12, '#8f9aa2'); r(1, 5, 14, 10, '#f7f9fb');
      head = peek(bob);
      r(0, 8, 16, 8, '#6fb6c8'); r(0, 8, 16, 2, '#e8f4f6'); r(2, 11, 12, 1, '#5a9cae'); r(7, 10, 1, 6, '#5a9cae');
    } else if (e.nook === 'shelf') {
      r(0, 0, 16, 16, '#3e2414'); r(1, 1, 14, 14, '#0e0704');
      head = peek(1 + bob);
      [['#8a2b2b', 1, 4], ['#2b5a8a', 3, 3], ['#a8843a', 11, 4], ['#2b6a3a', 13, 3]].forEach(([c, x, h]) => r(x, 15 - h, 2, h, c));
      r(5, 13, 6, 2, '#c8c0a8'); r(0, 15, 16, 1, '#5a3620');
    } else if (e.nook === 'bin') {
      head = peek(1 + bob);
      r(2, 9, 12, 7, '#4a6a4a'); r(1, 8, 14, 2, '#6a8a6a'); r(4, 11, 1, 4, '#35503a'); r(11, 11, 1, 4, '#35503a'); r(14, 6, 2, 9, '#6a8a6a');
    } else if (e.nook === 'bush') {
      head = peek(1 + bob);
      r(1, 10, 14, 6, '#1e4a1c'); r(0, 11, 4, 5, '#265a22'); r(4, 9, 3, 3, '#2f6a2a'); r(10, 8, 5, 5, '#265a22'); r(6, 12, 5, 3, '#2f6a2a'); r(12, 13, 4, 3, '#3a7a32');
    } else if (e.nook === 'box') {
      head = peek(1 + bob);
      r(1, 9, 14, 7, '#a87c48'); r(1, 9, 14, 1, '#c89c62'); r(0, 7, 3, 2, '#c89c62'); r(13, 7, 3, 2, '#c89c62'); r(7, 10, 2, 6, '#6a4a28');
    } else if (e.nook === 'bike') {
      head = peek(bob);
      r(0, 11, 5, 5, '#141414'); r(11, 11, 5, 5, '#141414'); r(1, 12, 3, 3, '#6a6a6a'); r(12, 12, 3, 3, '#6a6a6a');
      r(2, 9, 12, 3, '#2a4a8a'); r(5, 8, 6, 1, '#1e1e1e'); r(12, 5, 1, 5, '#9a9a9a');
    } else if (e.nook === 'desk') {
      r(1, 5, 14, 11, '#120a06');
      head = peek(5 + bob, 10);
      r(0, 2, 16, 3, '#8a5f38'); r(0, 2, 16, 1, '#a8784a'); r(0, 5, 2, 11, '#5a3c22'); r(14, 5, 2, 11, '#5a3c22');
    } else if (e.nook === 'curtain') {
      r(0, 0, 16, 16, '#5a2438'); for (const x of [1, 4, 12, 14]) r(x, 0, 1, 16, '#7a3450'); r(5, 1, 7, 15, '#0c0406');
      head = peek(2 + bob, 12, 5, 7);
      r(0, 0, 5, 16, '#6a2c44'); r(12, 0, 4, 16, '#6a2c44'); r(2, 0, 1, 16, '#8a3c5a');
    } else {   // tủ hé cửa
      r(1, 0, 14, 16, '#4c5a66'); r(5, 1, 8, 14, '#08060a');
      head = peek(2 + bob, 12, 5, 8);
      r(1, 1, 4, 14, '#6f7f8c'); r(4, 7, 1, 2, '#c8a24a'); r(13, 1, 2, 14, '#5f6f7c');
    }
    if (TRAITS[look]) TRAITS[look](traitPen(px, py + head * 3), now);
  }

  // Ngôi sao bốn cánh chớp tắt trên đồ có manh mối
  function drawGlint(x, y, now, size) {
    const k = Math.max(0, Math.sin(now / 300 + x * .05 + y * .03)), s = Math.round((4 + 8 * k) * size);
    g.fillStyle = '#1a0a0090'; g.fillRect(x - 2, y - s - 1, 5, s * 2 + 3); g.fillRect(x - s - 1, y - 2, s * 2 + 3, 5);
    g.fillStyle = '#ffd24a'; g.fillRect(x - 1, y - s, 3, s * 2 + 1); g.fillRect(x - s, y - 1, s * 2 + 1, 3);
    g.fillStyle = '#fffdf0'; g.fillRect(x - 2, y - 2, 5, 5);
  }

  // Thanh máu, thể lực, pin đèn
  function drawBars() {
    const y = 80;
    g.fillStyle = '#0b0d14eb'; g.strokeStyle = '#2d3242'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(8, y, 200, 64, 4); g.fill(); g.stroke();
    g.fillStyle = '#b51e28'; g.fillRect(8, y + 4, 3, 56);
    g.textAlign = 'left';
    const row = (i, icon, v, from, to, text) => {
      const ry = y + 8 + i * 18;
      g.font = '12px "Segoe UI", sans-serif'; g.fillStyle = '#ede6d6'; g.fillText(icon, 16, ry + 11);
      g.fillStyle = '#1b1f2b'; g.beginPath(); g.roundRect(36, ry + 2, 126, 9, 2); g.fill();
      const w = 126 * Math.max(0, Math.min(100, v)) / 100;
      if (w > 2) {
        const grad = g.createLinearGradient(36, 0, 162, 0);
        grad.addColorStop(0, from); grad.addColorStop(1, to);
        g.fillStyle = grad; g.beginPath(); g.roundRect(36, ry + 2, w, 9, 2); g.fill();
      }
      g.font = 'bold 10px Consolas, monospace'; g.fillStyle = '#d4cbb8'; g.fillText(text, 168, ry + 10);
    };
    const hp = state.hp ?? 100, bat = state.battery ?? 0;
    row(0, '❤', hp, '#7e121a', '#e04242', String(hp));
    row(1, '⚡', stamina, exhausted ? '#4a4a4a' : '#1f6a34', exhausted ? '#9a9a9a' : '#64ce78', exhausted ? 'Mệt' : TOUCH ? 'Chạy' : 'Shift');
    row(2, '🔦', bat, '#8a6414', '#ecc25a', TOUCH ? '' : 'F');
  }

  function loop(now) {
    const dt = now - (lastFrame || now);
    lastFrame = now;
    if (!menuMode && $('screen').style.display !== 'flex') state.playMs = (state.playMs || 0) + Math.min(dt, 100);
    if (!busy() && !menuMode) clockTick(dt);
    if (holding && !menuMode) {
      breathTick(Math.min(dt, 50));
    }
    if (!busy()) {
      if (weak() && !menuMode && now > beatAt) { beatAt = now + 950; tone(52, .16, 'sine', .22); tone(46, .14, 'sine', .16, .18); }
      if (captive) {
        captive.left -= Math.min(dt, 100);
        if (captive.left <= 0) giveUpCaptive();
      }
      // Quái tới lục chỗ trốn
      if (hidden && now >= searched && stalker && stalker.type !== 'mirror' && now > breathAfter && now > stalker.stunned
        && dist(stalker) <= (hidSpot ? (stalker.sawHide ? 4 : tier() === 'nightmare' ? 2 : 1)
          : stalker.sawHide ? 5 : nightNo() >= 3 ? 3 : 2)) startBreath();
      if (deadline) {
        deadline.box.left -= Math.min(dt, 100) / 1000;
        if (deadline.box.left <= 0) { const done = deadline.done; deadline = null; done(); }
      }
      const code_ = [...held].pop() || queued;
      const running = shiftDown && held.size > 0 && !exhausted;
      if (code_ && now - lastMove > stepWait()) {
        queued = null;
        stepByKey(code_, now);
      }
      if (!running) stamina = Math.min(100, stamina + Math.min(dt, 100) * (held.size ? P.staminaRegenWalk : P.staminaRegenIdle));   // đang đi: 5/giây, đứng yên: 9/giây
      if (exhausted && stamina >= P.staminaRecover && !shiftDown) exhausted = false;
      if (cheat.fast) { stamina = 100; exhausted = false; }
    }
    // Đang giải đố hay đọc giấy trong cảnh có quái: thời gian không dừng
    const solving = !!puzzleGate && !menuMode && !holding && !dbgOpen() && !cheat.freeze && !cheat.god && $('panel').style.display === 'block' && $('screen').style.display !== 'flex' && !!(stalker || guard || twin || spawnAt);
    if ((!busy() || solving) && !cheat.freeze) {
      if (sonar && !menuMode) {
        loud = Math.max(0, loud - Math.min(dt, 100) * .07);
        if (guard && now > keyAt) {
          keyAt = now + 1500;
          addWave(guard.x, guard.y, 3, { red: true, dir: [...guard.dir] });
          if (dist(guard) <= 10) SOUNDS.keys();
        }
        if (drips.length && now > dripAt) {   // nước nhỏ giọt: thỉnh thoảng soi giúp một góc
          dripAt = now + 2600;
          for (const [x, y] of drips) addWave(x, y, 4.5);
          if (soundReady()) EVENTS.drip();
        }
      }
      monsterStep(now);
      stalkerStep(now);
      twinStep(now);
      guardStep(now);
      // Tim đập và tiếng thở khi nó tới gần
      if (danger() && !menuMode) {
        const near = nearThreat();
        if (near <= 8 && now > heartAt) {
          heartAt = now + 260 + near * 100;
          if (soundReady()) { const v = .24 - near * .022; tone(55, .14, 'sine', v); tone(46, .13, 'sine', v * .75, .16); }
        }
        if (near <= 4 && now > gaspAt) { gaspAt = now + 2300; if (soundReady()) breath(900, 280, 1.1, .2, 0, 2); }
      }
    } else {
      if (guard) guard.next = Math.max(guard.next, now + 300);
      if (monster) monster.next = now + monster.speed;
      if (stalker) stalker.next = Math.max(stalker.next, now + 300);
      if (twin) twin.next = Math.max(twin.next, now + 300);
    }
    if (solving && puzzleGate) watchPuzzle();
    tickTension(now, dt);
    applyCamera(now);
    updateHotbar();
    updateTouch();
    draw(now);
    requestAnimationFrame(loop);
  }

  // ---------- Lưu game ----------
  const keepNight = i => keepNightState(i, state);

  // ---------- Các module tách ra: tạo sau khi engine đã khai báo xong mọi thứ chúng cần ----------
  const { DEATHS, deathScene, jumpscare, phoneCall } = createScenes(api);
  const { closeScreen, goFull, mainMenu, mk, pauseMenu } = createMenus(api);
  const { breathArrow, breathPointer, breathPress, breathTick, drawBreath, startBreath } = createBreath(api);
  const { canHide, farTile, huntHere, hurt, passBy, setHunting, stalkerStep, twinStep } = createFoes(api);
  const { fitTouch, setupTouch, updateTouch } = createTouch(api);
  const { canSee, drawBadge, drawCurse, drawGuardBody, drawMonster, drawNight, drawSonar, sightPath } = createVision(api);
  const { BAG, choose, code, hubTabs, invList, order, pcMenu, present, react, readFile, rhythm, showInventory, showNotebook, tickTension, title, unreadCount, watchPuzzle } = createNotebook(api);
  const { SKILLS, backOff, giveMed, loseCompanion, rescue, setCompanion, skill, waitFor } = createCompanion(api);
  const { calmDown, chase, checkPlates, leaveSecret, lightZone, monsterStep, openSecret, pathStep, resetCrates, updateEnt, walkable } = createProps(api);
  const { actionLabel, interact, pickSlot, slotList, updateHotbar, useSlot } = createHotbar(api);
  const { RADAR, drawRadar, showSchoolMap, sideClue } = createMinimap(api);

  const E = {
    state, say, choose, code, order, react, rhythm, title, setMap, waitFor, chase,
    file: readFile, phoneCall,
    // Nhận ra mấu chốt: chữ đổi màu, tiếng ting và tim đập. tint: 'insight' (vàng) hoặc 'dread' (đỏ)
    insight: (text, tint = 'insight') => { if (tint === 'insight') SOUNDS.ting(); SOUNDS.heart(); return say('Huy', text, null, tint); },
    deskHunt,
    openShortcut: popShortcut,
    god: () => cheat.god,
    mark: id => { marked = id; },
    sound: (name, arg) => SOUNDS[name](arg),
    mood: setMood,
    refresh: refreshHud,
    remove: id => { ents = ents.filter(e => e.id !== id); },
    add: e => { ents.push({ ...e }); },
    setWorld,
    focus: keys => { focusKeys = keys; },
    update: updateEnt,
    light: lightZone,
    calm: calmDown,
    companion: setCompanion,
    checkpoint: chapter => { writeSave(chapter, 0); keepNight(chapter); },
    nightfall,
    autosave: (chapter, stage, message = '🌙 Trời đã tối. Game vừa tự lưu.') => { writeSave(chapter, stage); toast(message, 3500); },
    level: () => tier(),
    gloom: value => { gloomLevel = value; },
    lastSave: () => lastSave,
    resave: () => { if (lastSave) writeSave(lastSave.chapter, lastSave.stage); },
    present,
    gameOver: async kind => {
      stalker = null; guard = null; spawnAt = 0; hidden = false; clock = null; calmThreats();
      const again = ['↻  Tải lại điểm lưu gần nhất', '⌂  Về menu chính'];
      let pick;
      setMood('night');
      cv.style.transform = '';
      if (kind === 'LOOP') {
        SOUNDS.ring();
        pick = await title('GAME OVER', 'Mọi thứ chìm vào bóng tối.', again);
      } else {
        const scene = kind === 'TRAP' ? (DEATHS[deathKind] ? deathKind : 'ke')
          : kind === 'GUARD' ? (hero === 'nhien' ? 'guard_nhien' : 'guard') : (DEATHS[caughtBy] ? caughtBy : 'ke');
        const [heading, ending] = DEATHS[scene];
        const words = kind === 'TRAP' ? deathText : ending;
        await deathScene(scene, kind === 'TRAP' ? deathText : '');
        pick = await title(heading, `${words}\n\nGAME OVER.`, again);
      }
      if (pick === 1) location.reload();
    },
    clock: {
      start: () => { clock = null; },   // đã bỏ đồng hồ vòng lặp
      set: () => {},
      stop: () => { clock = null; },
    },
    beep: setBeep,
    toast,
    jumpscare,
    setDeath: (text, scene) => { deathText = text; deathKind = scene || ''; },
    ghost: on => { hidden = !!on; },
    gate: change => { Object.assign(gateState, change); },
    shake, enter, leave, scene, shot: shotOn, shotEnd, emote, bubble, flinch, blackout, thunder,
    pressure: risk => { tense = risk; },
    tense: () => danger() && !safeHere(),
    foe: () => (guard ? 'guard' : (stalker && stalker.type) || (huntHere() || {}).type || 'ke'),
    drain: n => { state.hp = Math.max(1, (state.hp ?? 100) - n); redFlash = 1; refreshHud(); },
    // Kết thúc game: ghi nhận đã phá đảo, tính xếp hạng
    finish: n => {
      const docs = (state.docs || []).length, total = Object.keys(Story.DOCS).length;
      const mins = Math.round((state.playMs || 0) / 60000);
      const score = rankScore({ deaths: state.deaths, saves: state.savesUsed, docs, ending: n, secret: !!(state.flags && state.flags.secret), mins, nightmare: hard() });
      const rank = rankOf(score);
      const clear = recordClear({ ending: n, rank, pages: state.pages, docs: state.docs });
      return `XẾP HẠNG: ${rank}${hard() ? '  ☠ Ác mộng' : ''}\nThời gian ${mins} phút · Chết ${state.deaths || 0} lần · Lưu ${state.savesUsed || 0} lần · Tài liệu ${docs}/${total} · Trang sổ ${(state.pages || []).length}/7\nĐã mở ${clear.endings.length}/4 kết thúc. Menu chính đã mở New Game+ và chế độ Ác mộng.`;
    },
  };

  // ---------- Debug / cheat ----------
  // Hiện khi chơi trên máy (mở file hoặc localhost). Trên web phải thêm ?debug vào địa chỉ (?debug=0 để tắt).
  const DEBUG = (() => {
    try {
      const q = new URLSearchParams(location.search);
      if (q.has('debug')) localStorage.setItem('songhan-debug', q.get('debug') === '0' ? '0' : '1');
      const saved = localStorage.getItem('songhan-debug');
      if (saved !== null) return saved === '1';
    } catch (e) { /* bỏ qua */ }
    return location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  })();
  // Chỉ khi bật debug (máy mình, ?debug): cho bộ thử trình duyệt gọi thẳng vài cảnh khó kích hoạt bằng tay
  if (DEBUG) window.__dev = { DEATHS, deathScene, jumpscare, startBreath, busy: () => !!holding, pos: () => [player.x, player.y], dark: () => setSky(true), hit: () => hurt(), hp: () => state.hp, setMap, gate: change => Object.assign(gateState, change), foe: () => (stalker ? [stalker.x, stalker.y, stalker.type] : null), hide: () => hide(null), isHidden: () => hidden, breath: () => holding, stalker: () => stalker, canSearch: () => performance.now() >= searched };
  const JUMP = 'songhan-jump';
  const cheat = { god: false, freeze: false, fast: false, bright: false };
  let marked = null, warpAt = 0, dbgBox = null, dbgButton = null;
  const dbgOpen = () => !!dbgBox && dbgBox.style.display === 'block';

  // Tới cạnh mục tiêu hiện tại (nếu cốt truyện đã đánh dấu đáp án thì tới đúng chỗ đó)
  function warp() {
    if (targets.includes('push')) {
      const boxes = ents.filter(e => e.push);
      for (const p of ents.filter(e => e.plate)) {
        const b = boxes.find(x => x.y === p.y);
        if (b) [b.x, b.y] = [p.x, p.y];
      }
      checkPlates();
      return 'Đã đẩy thùng vào chỗ.';
    }
    const list = targets.map(id => ents.find(e => e.id === id)).filter(Boolean);
    if (!list.length) return 'Lúc này không có mục tiêu nào để tới.';
    const e = list.find(x => x.id === marked) || list[warpAt++ % list.length];
    const spot = [[0, 1], [0, -1], [1, 0], [-1, 0], [0, 0]].map(([dx, dy]) => [e.x + dx, e.y + dy]).find(([x, y]) => walkable(x, y));
    if (!spot) return 'Không tìm được chỗ đứng cạnh mục tiêu.';
    [player.x, player.y] = spot;
    if (e.x !== player.x || e.y !== player.y) player.dir = [Math.sign(e.x - player.x), Math.sign(e.y - player.y)];
    hidden = false;
    if (comp) [comp.x, comp.y] = spot;
    updateZone(); snapCamera(); resetMotion();
    return '';
  }
  // Đổi trời ngay tại cảnh đang đứng; sang cảnh mới thì lại theo cốt truyện
  function setSky(wantNight) {
    if (menuMode) return 'Vào game rồi mới đổi trời được.';
    held.clear();
    ents = ents.filter(e => !e.bar && e.pickup !== 'can');   // đồ rải ra lúc trời tối
    if (wantNight) {
      const hunts = huntZones.length ? huntZones : [{ zone: curZone, type: 'ke' }];
      nightfall(hunts, true);
      return '';
    }
    sceneNight = false; zoneNight = {}; huntZones = []; stalker = null; spawnAt = 0; calmThreats();
    for (const e of ents) if (e.hiding) {   // người đang nấp bước ra
      if (e.out) [e.x, e.y] = e.out;
      e.hiding = false;
    }
    night = false;
    bg = campusMode ? Sprites.campus(Story.MAPS, nightOf) : Sprites.map(mapName, grid, false);
    miniBase = null; redFlash = 0;
    setMood('day'); refreshObjective();
    return '';
  }
  function jumpNight(n) {
    const next = Story.debugState(n);
    if (state.mode) next.mode = state.mode;
    save({ chapter: n, stage: 0, state: next });
    try { sessionStorage.setItem(JUMP, JSON.stringify(cheat)); } catch (e) { /* bỏ qua */ }
    location.reload();
  }
  // Vừa nhảy đêm xong: giữ nguyên các cheat đang bật và vào game luôn, bỏ qua menu
  function takeJump() {
    try {
      const kept = sessionStorage.getItem(JUMP);
      sessionStorage.removeItem(JUMP);
      if (!DEBUG || !kept) return false;
      Object.assign(cheat, JSON.parse(kept));
      return true;
    } catch (e) { return false; }
  }

  function drawDebug(message = '') {
    dbgBox.textContent = '';
    dbgButton.classList.toggle('on', Object.values(cheat).some(Boolean));
    const head = t => dbgBox.append(mk('h4', '', t));
    const btn = (label, fn, on, parent = dbgBox) => {
      const b = mk('button', on ? 'on' : '', label);
      b.type = 'button';
      b.onclick = () => { b.blur(); fn(); };
      parent.append(b);
    };
    const flag = (key, label) => btn(`${cheat[key] ? '☑' : '☐'} ${label}`, () => { cheat[key] = !cheat[key]; drawDebug(); }, cheat[key]);
    const act = (label, fn) => btn(label, () => { const text = fn(); if (text === '') toggleDebug(false); else drawDebug(text); });

    dbgBox.append(mk('div', 'note', 'Phím ` mở / đóng. Game tạm dừng khi bảng này mở.'));
    if (message) dbgBox.append(mk('div', 'ans', message));
    head('BẬT / TẮT');
    flag('god', 'Bất tử (không bị bắt, không chết)');
    flag('freeze', 'Quái đứng yên, không xuất hiện thêm');
    flag('fast', 'Đi nhanh gấp đôi, không hết hơi');
    flag('bright', 'Sáng toàn màn hình');
    head(`TRỜI (đang ${night ? 'tối' : 'sáng'})`);
    act('☀ Trời sáng (quái ngủ, người ra khỏi chỗ nấp)', () => setSky(false));
    act('🌙 Trời tối (quái thức, người đi nấp)', () => setSky(true));
    dbgBox.append(mk('div', 'note', 'Chỉ đổi cảnh đang đứng. Sang cảnh mới thì lại theo cốt truyện.'));
    head('LÀM NGAY');
    act('📍 Dịch chuyển tới mục tiêu', warp);
    act('🧩 Giải câu đố đang mở', () => {
      if (!puzzleSolve) return 'Mở bảng câu đố trước, rồi bấm ` và chọn mục này.';
      toggleDebug(false);
      puzzleSolve();
      return '';
    });
    act('❤ Đầy máu, pin, thuốc, lon, đĩa lưu', () => {
      state.hp = 100; state.battery = 100; state.saves = 9; items().med = 9; items().can = CAN_MAX; stamina = 100;
      refreshHud();
      return 'Đã nạp đầy.';
    });
    act('📜 Đủ 7 trang sổ, Lòng tin 10', () => {
      state.pages = [1, 2, 3, 4, 5, 6, 7]; state.trust = 10;
      refreshHud();
      return 'Đủ trang sổ và lòng tin.';
    });
    act('🔓 Mở mọi lối tắt và phòng bí mật', () => {
      state.shortcuts = Campus.SHORTCUTS.map(s => s.id);
      ents = ents.filter(e => !e.shortcut);
      state.sides = Campus.AMBIENT.map((a, i) => (a[6] ? 'amb' + i : null)).filter(Boolean);
      miniBase = null;
      return 'Lối tắt đã mở. Phòng bí mật: kệ sách lạ trong thư viện.';
    });
    head('NHẢY TỚI ĐÊM');
    const nights = mk('div', 'grid');
    for (let n = 0; n < 7; n++) btn(String(n + 1), () => jumpNight(n), false, nights);
    dbgBox.append(nights, mk('div', 'note', 'Tải lại trang và ghi đè bản lưu hiện tại.'));
    head('SEED LƯỢT NÀY');
    dbgBox.append(mk('p', 'seed', `Seed ${state.seed ?? '?'} · đang chạy ${currentSeed()}. Mở lại với ?seed=${state.seed ?? ''} để chơi đúng lượt này.`));
    head('ĐÁP ÁN LƯỢT NÀY');
    btn('👁 Hiện đáp án', () => {
      const text = Story.answers(state).map(([n, t]) => `${n}\n${t}`).join('\n\n');
      dbgBox.append(mk('div', 'ans', text));
      dbgBox.lastChild.scrollIntoView({ block: 'nearest' });
    });
  }
  function toggleDebug(open = !dbgOpen()) {
    if (!dbgBox) return;
    held.clear(); shiftDown = false;
    if (open) drawDebug();
    dbgBox.style.display = open ? 'block' : 'none';
    dbgButton.classList.toggle('on', Object.values(cheat).some(Boolean));
  }
  function setupDebug() {
    if (!DEBUG) return;
    dbgButton = mk('button', '', '🛠 Debug');
    dbgButton.id = 'dbgbtn';
    dbgButton.type = 'button';
    dbgButton.onclick = () => { dbgButton.blur(); toggleDebug(); };
    dbgBox = mk('div');
    dbgBox.id = 'dbg';
    $('wrap').append(dbgButton, dbgBox);
  }

  async function main() {
    setupDebug();
    setupTouch();
    if (TOUCH) {
      fitTouch();
      addEventListener('resize', fitTouch);
      addEventListener('orientationchange', () => setTimeout(fitTouch, 300));   // iPhone báo cỡ cũ ngay lúc vừa xoay
    }
    let jumping = takeJump();
    if (dbgButton) dbgButton.classList.toggle('on', Object.values(cheat).some(Boolean));
    requestAnimationFrame(loop);
    for (;;) {
      const saved = load();
      const pick = jumping && saved ? 'continue' : await mainMenu(saved);
      jumping = false;
      const replay = typeof pick === 'object' ? pick.night : null;
      Object.keys(state).forEach(k => delete state[k]);
      Object.assign(state, pick === 'continue' ? saved.state : (replay && loadNights()[replay]) || Story.newState(seedFromUrl(location.search) ?? newSeed()));
      if (state.seed === undefined) state.seed = newSeed();   // bản lưu cũ chưa có seed
      if (pick === 'ngplus' || pick === 'nightmare') {
        const c = loadClear();
        state.pages = [...(c.pages || [])];
        state.docs = [...(c.docs || [])];
        if (pick === 'nightmare') state.mode = 'nightmare';
      }
      // File lưu cũ: chuyển giấy tờ từ túi đồ sang hồ sơ chứng cứ
      state.clues = state.clues || [];
      for (const key of ['inv', 'box']) for (const id of [...(state[key] || [])]) if (Story.ITEMS[id] && Story.ITEMS[id][3] === 'clue') {
        state[key] = state[key].filter(x => x !== id);
        if (!state.clues.includes(id)) state.clues.push(id);
      }
      lastSave = pick === 'continue' ? { chapter: saved.chapter, stage: saved.stage || 0, state: JSON.stringify(saved.state) } : null;
      refreshHud();
      const from = pick === 'continue' ? saved.chapter : replay || 0, fromStage = pick === 'continue' ? saved.stage || 0 : 0;
      // Dãy random của lối chơi: cùng seed, cùng chỗ bắt đầu thì phản diện, nín thở... ra giống nhau
      seedRun(state.seed + from * 1000 + fromStage);
      await Story.run(E, from, fromStage);
      save(null);
    }
  }
  main();
})();
