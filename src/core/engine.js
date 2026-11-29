// Bộ máy game: vẽ bản đồ, di chuyển, hội thoại, câu đố, rượt đuổi.
import { Sprites } from '../world/sprites.js';
import { Campus } from '../world/campus.js';
import { Story } from '../story/story.js';
import { Puzzles } from '../story/puzzles.js';
import { rand, seed as seedRun, seedFromUrl, newSeed, currentSeed } from '../logic/rng.js';

(() => {
  const T = 48;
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
  const CAN_MAX = 3;
  let holding = null, breathAfter = 0;    // nín thở khi bị lục chỗ trốn
  let captive = null;                    // bạn đồng hành đang bị kéo đi, còn cứu được
  let senseUntil = 0, skillAt = 0, beatAt = 0, ignoreBars = false;
  const nightNo = () => (lastSave ? lastSave.chapter + 1 : 1);
  // Đêm càng về sau quái càng nhanh
  const evolve = () => (nightNo() >= 5 ? .84 : nightNo() >= 3 ? .92 : 1);
  const weak = () => (state.hp ?? 100) <= 40;
  // Vòng lặp: đồng hồ 21:30 -> 23:17, tiếng máy đo nhịp tim; bác Vinh đi tuần ở tầng hầm
  let clock = null, beepTimer = null, guard = null, lastFrame = 0, deathText = '';
  let lastStep = 0, cDown = false, huntType = 'ke';
  // Khu nhiều phòng nối bằng cửa; bạn đồng hành đi theo
  let world = null, roomName = null, objBase = '', followAt = null, comp = null;
  const hard = () => state.mode === 'nightmare';
  let stalker = null, spawnAt = 0, hurtUntil = 0, redFlash = 0, beam = 0, toastText = '', toastUntil = 0;
  const items = () => state.items || (state.items = { med: 0 });

  // ---------- Âm thanh: nhạc nền và hiệu ứng, tạo bằng Web Audio (không cần file nhạc) ----------
  const SOUND_KEY = 'songhan-am-thanh';
  // Cài đặt, lưu trong trình duyệt: âm thanh, âm lượng, tốc độ chữ, nhiễu hình
  const SET_KEY = 'songhan-cai-dat';
  const settings = { sound: true, music: 60, sfx: 100, text: 18, grain: true, style: 'piano', autoFull: true, difficulty: 'normal' };
  try {
    Object.assign(settings, JSON.parse(localStorage.getItem(SET_KEY)) || {});
    if (localStorage.getItem(SOUND_KEY) === 'off') settings.sound = false;
  } catch (e) { /* bỏ qua */ }
  let muted = !settings.sound, menuMode = false;
  // Mỗi bước mất bao nhiêu ms (nhỏ = nhanh). Đi bộ chậm hơn phản diện đang đuổi một chút,
  // chạy thì nhanh hơn nó một chút. Số trong TIERS phải luôn nằm giữa RUN_MS và WALK_MS.
  const WALK_MS = 150, RUN_MS = 112;
  // Ba mức phản diện, chọn trong Cài đặt. Thử thách "Ác mộng" ở menu luôn dùng mức Ác mộng.
  // dmg: máu mất mỗi đòn; ke/blind/mirror: ms mỗi bước khi đuổi (nhỏ = nhanh); patrol: khi đi tuần
  // sight: tầm nhìn; memory: đuổi dai bao lâu; snuff: tắt đèn pin bao lâu / bao lâu một lần
  // lunge: hồi chiêu lao tới (0 = không có); guard: nhịp bước bác Vinh; eye: tầm đèn của ông; half: vùng nín thở
  const TIERS = {
    easy: { dmg: 25, ke: 140, blind: 140, mirror: 140, patrol: 700, sight: 5, memory: 6000, delay: 7000, snuff: 2500, snuffEvery: 22000, lunge: 0, guard: 500, eye: 4, block: false },
    normal: { dmg: 34, ke: 135, blind: 135, mirror: 135, patrol: 600, sight: 6, memory: 8000, delay: 5500, snuff: 3500, snuffEvery: 15000, lunge: 9000, guard: 440, eye: 5, block: true },
    nightmare: { dmg: 50, ke: 128, blind: 128, mirror: 128, patrol: 480, sight: 7, memory: 11000, delay: 3500, snuff: 4500, snuffEvery: 10000, lunge: 5500, guard: 370, eye: 6, block: true },
  };
  const tier = () => (state.mode === 'nightmare' ? 'nightmare' : TIERS[settings.difficulty] ? settings.difficulty : 'normal');
  const cfg = () => TIERS[tier()];
  let gloomLevel = 0, roomLight = 1;   // phủ đỏ sẫm (hành lang lặp), độ rộng quầng sáng của cảnh
  let twin = null, twinAt = 0, snuffUntil = 0, snuffReady = 0, lungeReady = 0, heartAt = 0, gaspAt = 0, duskAt = 0, glow = [];
  const calmThreats = () => { twin = null; twinAt = 0; snuffUntil = 0; lungeReady = 0; };
  // Khoảng cách tới kẻ gần nhất, để tim đập, đèn chớp
  const nearThreat = () => [stalker, twin, monster, guard].reduce((d, w) => (w ? Math.min(d, dist(w)) : d), 99);
  let audio = null, master, musicBus, sfxBus, rainGain, noiseBuf;
  let mood = null, wanted = null, timers = [], moodGen = 0;

  // Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm phím hoặc chuột
  function ctx() {
    // iOS còn có trạng thái 'interrupted' sau khi chuyển ứng dụng hay có cuộc gọi
    if (audio) { if (audio.state !== 'running' && audio.state !== 'closed') audio.resume(); return audio; }
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    master = audio.createGain(); master.gain.value = muted ? 0 : 1; master.connect(audio.destination);
    musicBus = audio.createGain(); musicBus.gain.value = settings.music / 100; musicBus.connect(master);
    sfxBus = audio.createGain(); sfxBus.gain.value = settings.sfx / 100; sfxBus.connect(master);
    noiseBuf = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Tiếng mưa chạy liên tục, to nhỏ tùy cảnh
    const rain = audio.createBufferSource(), lp = audio.createBiquadFilter();
    rain.buffer = noiseBuf; rain.loop = true;
    lp.type = 'lowpass'; lp.frequency.value = 1400;
    rainGain = audio.createGain(); rainGain.gain.value = 0;
    rain.connect(lp).connect(rainGain).connect(musicBus);
    rain.start();
    return audio;
  }

  function tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, bus = sfxBus) {
    if (!audio) return;
    const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + delay;
    o.type = type; o.frequency.value = freq;
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v).connect(bus);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, freq, vol, delay = 0, bus = sfxBus) {
    if (!audio) return;
    const s = audio.createBufferSource(), f = audio.createBiquadFilter(), v = audio.createGain(), t = audio.currentTime + delay;
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    v.gain.setValueAtTime(vol, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(v).connect(bus);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  const SOUNDS = {
    buzz: () => [0, .25, .5].forEach(d => tone(150, .18, 'square', .06, d)),
    ring: () => [0, .15, .3, .9, 1.05, 1.2].forEach(d => { tone(880, .12, 'triangle', .07, d); tone(1320, .12, 'sine', .03, d); }),
    knock: n => { for (let i = 0; i < n; i++) { tone(85, .14, 'square', .18, i * .35); noise(.08, 600, .3, i * .35); } },
    ok: () => { tone(523, .15, 'sine', .07); tone(659, .15, 'sine', .07, .1); tone(784, .3, 'sine', .07, .2); },
    bad: () => { tone(110, .45, 'sawtooth', .08); tone(116, .45, 'sawtooth', .06); },
    scare: () => { [70, 233, 247, 610, 1250].forEach(f => tone(f, 1.3, 'sawtooth', .1)); noise(1.2, 4000, .5); },
    step: () => { tone(55, .15, 'triangle', .22); noise(.1, 300, .3); },       // bước chân Kẻ Điểm Danh
    walk: () => noise(.05, 900 + Math.random() * 300, .06),                   // bước chân người chơi
    blip: () => tone(420 + Math.random() * 60, .05, 'square', .015),          // mở hộp thoại
    scream: () => {
      if (!audio) return;
      const t = audio.currentTime;
      [220, 233, 311, 466].forEach(f => {
        const o = audio.createOscillator(), v = audio.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f * 2, t); o.frequency.exponentialRampToValueAtTime(f * .5, t + 1.4);
        v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.16, t + .03); v.gain.exponentialRampToValueAtTime(.0001, t + 1.5);
        o.connect(v).connect(sfxBus); o.start(t); o.stop(t + 1.6);
      });
      noise(1.4, 6000, .7);
    },
    keys: () => [0, .06, .13, .2].forEach(d => tone(2000 + Math.random() * 1400, .06, 'triangle', .035, d)),
    beep: v => tone(980, .08, 'sine', v),
    thunder: () => { noise(2.4, 160, .6, .7); noise(1.2, 500, .3, .6); },
    hiss: () => noise(1.6, 2600, .07),                                        // máy bắt đầu ghi lời nhắn
    hangup: () => [0, .5, 1].forEach(d => tone(425, .28, 'sine', .07, d)),    // tút... tút... tút
    open: () => { tone(300, .08, 'triangle', .04); tone(450, .1, 'triangle', .03, .05); },
    ting: () => { tone(1568, .5, 'sine', .09); tone(2349, .6, 'sine', .05, .06); },
    heart: () => [0, .55].forEach(d => { tone(55, .14, 'sine', .22, d); tone(46, .13, 'sine', .17, d + .16); }),
    clang: () => [0, .11, .19].forEach((d, i) => { tone(1500 - i * 260, .09, 'square', .07 - i * .02, d); noise(.07, 3200, .22 - i * .06, d); }),
  };

  // Nhạc nền kinh dị: tiếng ù trầm, dàn dây rít, thì thầm, hộp nhạc hỏng... tất cả vang như trong hầm.
  const MOODS = {
    title: { rain: .05, drone: [43.7, 46.2, 87.3], droneVol: .04, every: [1700, 2600], events: ['box', 'box', 'box', 'strings', 'boom'] },
    day:   { rain: .015, drone: [55, 58.3], droneVol: .022, every: [3500, 7000], events: ['drip', 'drip', 'strings', 'box', 'creak'] },
    night: { rain: .07, drone: [36.7, 38.9, 55, 77.8], droneVol: .045, every: [2200, 6000], events: ['whisper', 'scrape', 'boom', 'knocks', 'hum', 'drip', 'strings', 'creak'] },
    chase: { rain: .02, drone: [32.7, 34.6, 65.4], droneVol: .07, near: true },
  };

  // Tiếng vang: tạo một "căn hầm" bằng nhiễu tắt dần
  let echo = null;
  function reverb() {
    if (echo) return echo;
    const len = audio.sampleRate * 3.2 | 0, buf = audio.createBuffer(2, len, audio.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buf.getChannelData(c);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
    }
    const conv = audio.createConvolver(), wet = audio.createGain();
    conv.buffer = buf; wet.gain.value = .55;
    echo = audio.createGain();
    echo.connect(musicBus);
    echo.connect(conv).connect(wet).connect(musicBus);
    return echo;
  }
  // Một giọng: dạng sóng, tần số đầu/cuối, thời gian lên/xuống, có thể rung và lọc
  function voice({ type = 'sine', from, to = from, vol, attack = .05, dur, delay = 0, vibrato = 0, rate = 5, filter, q = 1 }) {
    const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    if (vibrato) {
      const l = audio.createOscillator(), lg = audio.createGain();
      l.frequency.value = rate; lg.gain.value = vibrato;
      l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur);
    }
    let out = o;
    if (filter) { const f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filter; f.Q.value = q; out = o.connect(f); }
    out.connect(g).connect(reverb());
    o.start(t); o.stop(t + dur + .05);
  }
  // Tiếng gió / hơi thở: nhiễu lọc dải, quét tần số
  function breath(from, to, dur, vol, delay = 0, q = 8) {
    const t = audio.currentTime + delay, src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    src.buffer = noiseBuf; src.loop = true;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .4); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f).connect(g).connect(reverb());
    src.start(t, Math.random()); src.stop(t + dur + .05);
  }

  const anyOf = list => list[Math.random() * list.length | 0];
  let boxStep = 0;
  const EVENTS = {
    // Hộp nhạc hỏng: giai điệu ru con, thỉnh thoảng lạc nốt
    box: () => {
      const tune = [880, 1046, 988, 880, 1318, 1244, 880, 831];
      const f = tune[boxStep++ % tune.length] * (Math.random() < .2 ? .944 : 1);
      voice({ from: f, to: f * .985, vol: .05, attack: .01, dur: 2.2 });
      voice({ from: f * 2.76, vol: .008, attack: .01, dur: .8 });
    },
    // Dàn dây căng: ba nốt sát nhau dâng lên rồi rít
    strings: () => {
      const base = anyOf([220, 311, 415, 466]);
      for (const k of [1, 1.059, 1.414]) voice({ type: 'sawtooth', from: base * k, to: base * k * 1.04, vol: .03, attack: 2.4, dur: 4.5, vibrato: 4, rate: 6, filter: base * 2.5, q: .8 });
    },
    boom: () => { voice({ from: 70, to: 28, vol: .35, attack: .02, dur: 2.5 }); breath(180, 60, 1.6, .25, 0, 1); },
    scrape: () => { const f = anyOf([900, 1300, 1800]); voice({ type: 'sawtooth', from: f, to: f * .55, vol: .045, attack: .5, dur: 2.2, vibrato: 60, rate: 23, filter: f, q: 6 }); },
    // Tiếng thì thầm: vài hơi ngắn liên tiếp như đang đọc tên
    whisper: () => { let d = 0; for (let i = 0; i < 4 + Math.random() * 4; i++) { breath(anyOf([1400, 2100, 2800]), anyOf([900, 1800, 3200]), .16 + Math.random() * .14, .16, d, 9); d += .18 + Math.random() * .16; } },
    knocks: () => { for (const d of [0, .55, 1.22]) voice({ from: 110, to: 60, vol: .22, attack: .005, dur: .25, delay: d }); },
    // Giọng trẻ ngân nga ở rất xa
    hum: () => { for (const [f, d] of [[523, 0], [494, .9], [523, 1.8], [392, 2.7]]) voice({ type: 'triangle', from: f, to: f * .97, vol: .025, attack: .25, dur: 1.1, delay: d, vibrato: 6 }); },
    drip: () => voice({ from: 1500 + Math.random() * 500, to: 500, vol: .05, attack: .004, dur: .18 }),
    creak: () => voice({ type: 'sawtooth', from: 90, to: 150, vol: .06, attack: .3, dur: 1.4, vibrato: 18, rate: 17, filter: 620, q: 7 }),
  };

  // Tiếng ù trầm nền: các nốt sát nhau tạo nhịp phách rờn rợn
  let hum = [];
  function setDrone(m) {
    const t = audio.currentTime;
    hum.forEach(n => { n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, .5); n.o.stop(t + 2.5); n.l.stop(t + 2.5); });
    hum = [];
    for (const [i, f] of ((m && m.drone) || []).entries()) {
      const o = audio.createOscillator(), lp = audio.createBiquadFilter(), g = audio.createGain(), l = audio.createOscillator(), lg = audio.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 240;
      g.gain.value = 0; g.gain.setTargetAtTime(m.droneVol, t, 1.8);
      l.frequency.value = .06 + i * .037; lg.gain.value = m.droneVol * .7;
      l.connect(lg).connect(g.gain);
      o.connect(lp).connect(g).connect(reverb());
      o.start(); l.start();
      hum.push({ o, g, l });
    }
  }

  // ---------- Hai phong cách có giai điệu: piano ma mị và 8-bit ----------
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const seq = text => text.trim().split(/\s+/).map(n => {
    const m = /^([A-G])(#?)(\d)$/.exec(n);
    return m ? 440 * 2 ** ((SEMI[m[1]] + (m[2] ? 1 : 0) + (+m[3] - 4) * 12 - 9) / 12) : 0;
  });
  // Mỗi chuỗi là một vòng lặp, "." là nghỉ
  const TUNES = {
    piano: {
      title: { step: 420, rain: .05,
        lead: seq(`E5 . . B4 C5 . B4 . A4 . . . . . . .  E5 . . B4 C5 . D5 . D#5 . . . . . . .`),
        bass: seq(`A2 . E3 . A3 . E3 . F2 . C3 . F3 . C3 .  A2 . E3 . A3 . E3 . B1 . F#2 . B2 . . .`) },
      day: { step: 460, rain: .015,
        lead: seq(`. . A4 . C5 . B4 . . . . . E4 . . .  . . A4 . C5 . E5 . D#5 . . . . . . .`),
        bass: seq(`A2 . . . E3 . . . F2 . . . C3 . . .  D2 . . . A2 . . . E2 . . . B2 . . .`) },
      night: { step: 560, rain: .07, drone: [55, 58.3], droneVol: .022,
        lead: seq(`E5 . . . . . D#5 . . . . . . . . .  B4 . . . . . . . A#4 . . . . . . .`),
        bass: seq(`A1 . . . . . . . . . . . . . . .  F1 . . . . . . . E1 . . . . . . .`) },
      chase: { step: 150, rain: .02, near: true,
        lead: seq(`E5 . F5 . E5 . D#5 . E5 . F5 . G5 F#5 F5 .`),
        bass: seq(`A1 A1 E2 A1 A#1 A1 E2 A1 A1 A1 F2 A1 A#1 A1 E2 G#1`) },
    },
    chip: {
      title: { step: 340, rain: .06, lead: seq(`A4 . . E5 . . D#5 . . . C5 . B4 . . .  A#4 . . . A4 . . . G#4 . . . . . . .`), bass: seq(`A1 . . . . . . . D#2 . . . . . . .  A#1 . . . . . . . E1 . . . . . . .`) },
      day: { step: 380, rain: .02, lead: seq(`E4 . . . F4 . . . . . B3 . . . . .  E4 . . . G4 . F#4 . . . . . . . . .`), bass: seq(`E2 . . . . . . . F2 . . . . . . .  E2 . . . . . . . A#1 . . . . . . .`) },
      night: { step: 420, rain: .08, drone: [41.2, 43.7], droneVol: .03, lead: seq(`. . . . A#4 . . . . . . . . . . .  E4 . . . . . . . . . D#4 . . . . .`), bass: seq(`A1 . . . . . . . . . . . . . . .  G#1 . . . . . . . . . . . . . . .`) },
      chase: { step: 125, rain: .03, near: true, lead: seq(`A4 A#4 A4 D#5 A4 A#4 A4 E5 A4 A#4 A4 D#5 E5 D#5 D5 C#5`), bass: seq(`A1 A1 . A1 A#1 . A1 . G#1 G#1 . G#1 A1 . G#1 .`) },
    },
  };
  function playNote(style, f, len, bass, near) {
    if (style === 'piano') {
      voice({ from: f, vol: bass ? .12 : .09, attack: .006, dur: near ? .5 : 2.8 });
      voice({ type: 'triangle', from: f * 2.002, vol: bass ? .02 : .018, attack: .004, dur: near ? .25 : 1.1 });
      voice({ from: f * 3.01, vol: .006, attack: .004, dur: .5 });
    } else {
      tone(f, len * (near ? 1.2 : 2.4), bass ? 'triangle' : 'square', bass ? .1 : .034, 0, musicBus);
      if (!bass) tone(f * .972, len * 2, 'square', .012, len * 1.5, musicBus);
    }
  }
  function playTune(style, m, gen) {
    let i = 0;
    const beat = () => {
      if (gen !== moodGen) return;
      const lead = m.lead[i % m.lead.length], bass = m.bass[i % m.bass.length];
      if (lead) playNote(style, lead, m.step / 1000, false);
      if (bass) playNote(style, bass, m.step / 1000, true);
      i++;
      timers = [setTimeout(beat, m.step)];
    };
    beat();
  }
  // Nhạc rượt đuổi (chung cho mọi phong cách): trống dồn, bass giật, còi rít; càng gần càng gấp
  function chaseLoop(gen) {
    let i = 0;
    const beat = () => {
      if (gen !== moodGen) return;
      const d = monster ? dist(monster) : stalker ? dist(stalker) : 8, close = d <= 4;
      const step = Math.max(82, Math.min(140, 72 + d * 8)), len = step / 1000;
      const s = i % 16;
      if (s % 4 === 0 || s === 14) {   // trống trầm như tim đập loạn
        voice({ from: 110, to: 34, vol: .5, attack: .004, dur: .2 });
        noise(.05, 180, .3, 0, musicBus);
      }
      if (s % 8 === 4) noise(.11, 1800, .28, 0, musicBus);                      // trống con
      noise(.025, 7000, s % 2 ? .07 : .11, 0, musicBus);                        // tích tắc dồn
      if (close) noise(.02, 8000, .08, len / 2, musicBus);
      tone([55, 55, 58.3, 55, 65.4, 55, 58.3, 51.9][i % 8], len * .9, 'sawtooth', .11, 0, musicBus);   // bass giật
      if (s % 2 === 0) {   // hai nốt nghịch nhau lặp gấp
        const f = (s % 4 ? 659 : 622) * (close ? 1.5 : 1);
        tone(f, len * .8, 'square', close ? .045 : .028, 0, musicBus);
        tone(f * 1.059, len * .8, 'square', .018, 0, musicBus);
      }
      if (i % 32 === 0) voice({ type: 'sawtooth', from: 300, to: 1250, vol: .045, attack: 1.2, dur: len * 30, filter: 1100, q: 2 });   // còi dâng
      if (i % 32 === 16) EVENTS.scrape();
      if (i % 8 === 0) breath(500, 1700, .32, .12, 0, 3);                       // tiếng thở gấp
      i++;
      timers = [setTimeout(beat, step)];
    };
    beat();
  }
  // Đổi phong cách thì phát lại ngay để nghe thử
  let playing = null;
  function restyle() {
    if (!audio || playing === settings.style) return;
    mood = null;
    applyMood();
  }

  function applyMood() {
    if (!audio || mood === wanted) return;
    mood = wanted;
    const gen = ++moodGen, t = audio.currentTime;
    timers.forEach(clearTimeout); timers = [];
    playing = settings.style;
    const tune = TUNES[settings.style];
    const m = tune ? tune[mood] : MOODS[mood];
    rainGain.gain.setTargetAtTime(m ? m.rain : 0, t, 1.2);
    setDrone(m);
    if (!m) return;
    if (m.near) { chaseLoop(gen); return; }
    if (tune) { playTune(settings.style, m, gen); return; }
    const next = first => {
      if (gen !== moodGen) return;
      if (!first) EVENTS[anyOf(m.events)]();
      const [lo, hi] = m.every;
      timers = [setTimeout(next, first ? 900 : lo + Math.random() * (hi - lo))];
    };
    next(true);
  }
  function setMood(name) { wanted = name; applyMood(); }

  function saveSettings() {
    muted = !settings.sound;
    try {
      localStorage.setItem(SET_KEY, JSON.stringify(settings));
      localStorage.setItem(SOUND_KEY, muted ? 'off' : 'on');
    } catch (e) { /* bỏ qua */ }
    if (audio) {
      const t = audio.currentTime;
      master.gain.setTargetAtTime(muted ? 0 : 1, t, .05);
      musicBus.gain.setTargetAtTime(settings.music / 100, t, .05);
      sfxBus.gain.setTargetAtTime(settings.sfx / 100, t, .05);
    }
    restyle();
    refreshHud();
  }
  function toggleMute() { settings.sound = !settings.sound; saveSettings(); }
  const unlock = () => { if (ctx()) applyMood(); };
  addEventListener('pointerdown', unlock, true);
  // Điện thoại (nhất là iPhone) chỉ cho phát tiếng từ lúc nhấc ngón lên
  addEventListener('pointerup', unlock, true);
  addEventListener('touchend', unlock, true);
  addEventListener('click', unlock, true);
  // Nút gạt im lặng của iPhone mặc định tắt luôn tiếng game: xin kiểu phát như xem phim (iOS 16.4 trở lên)
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  addEventListener('keydown', unlock, true);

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
    chip('Bật / tắt âm thanh', [muted ? '🔇' : '🔊', key('V')], toggleMute);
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
      fg.fillStyle = '#1a1420'; fg.fillRect(0, 0, 96, 84);
      fg.drawImage(Sprites.person(look, 'down'), 0, 0, 16, 14, 0, 0, 96, 84);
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
  // ---------- Sổ tay: chia thẻ, mới nhất lên đầu, mục chưa đọc có nhãn MỚI ----------
  let focusKeys = [];   // từ khóa của những manh mối cần cho nhiệm vụ hiện tại
  const needed = e => focusKeys.some(k => `${e.title}: ${e.body}`.toLowerCase().includes(k.toLowerCase()));
  const BOOK_TABS = [['now', '🎯 Nhiệm vụ'], ['clue', '🔍 Manh mối'], ['side', '🔎 Phụ'], ['page', '📜 Trang sổ'], ['doc', '📄 Hồ sơ']];
  function bookEntries() {
    const out = { now: [], clue: [], side: [], page: [], doc: [] };
    for (const note of state.notes || []) {
      const side = note.startsWith('Manh mối phụ — '), proof = note.startsWith('Chứng cứ: ');
      const text = side ? note.slice('Manh mối phụ — '.length) : proof ? note.slice('Chứng cứ: '.length) : note;
      const cut = proof ? -1 : text.indexOf(': ');
      const named = cut > 0 && cut < 45 && !text.slice(0, cut).includes('"');
      out[side ? 'side' : 'clue'].unshift({ key: note, icon: proof ? '✅' : side ? '🔎' : '🔍',
        title: proof ? 'Chứng cứ' : named ? text.slice(0, cut) : '', body: named ? text.slice(cut + 2) : text, proof });
    }
    for (const n of [...(state.pages || [])].sort((x, y) => x - y)) out.page.push({ key: 'page:' + n, icon: '📜', title: `Trang ${n}/7`, body: Story.PAGES[n] });
    for (const id of (state.docs || []).filter(d => Story.DOCS[d])) out.doc.unshift({ key: 'doc:' + id, icon: '📄', title: Story.DOCS[id][0], body: Story.DOCS[id][1] });
    for (const [title, body] of state.files || []) out.doc.unshift({ key: 'file:' + title, icon: '📄', title, body });
    out.now = [...out.clue, ...out.page, ...out.doc].filter(needed);
    return out;
  }
  const unreadCount = () => {
    const seen = new Set(state.seen || []);
    return Object.values(bookEntries()).flat().filter(e => !seen.has(e.key)).length;
  };
  function buildNotebook() {
    const entries = bookEntries(), seen = new Set(state.seen || []);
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
        goal.append(el('goalhead', 'VIỆC CẦN LÀM BÂY GIỜ'), el('goaltext', $('objective').textContent || 'Đi tiếp theo câu chuyện.'));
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
          + (kind !== 'now' && !use && focusKeys.length ? ' old' : ''), '');
        const head = el('cardhead', `${e.icon} ${e.title || 'Ghi chú'}`);
        const addTag = (cls, text) => { const tag = document.createElement('span'); tag.className = cls; tag.textContent = text; head.appendChild(tag); };
        if (use && kind !== 'now') addTag('needtag', '🎯 ĐANG CẦN');
        if (unread.has(e.key)) addTag('newtag', 'MỚI');
        card.append(head, el('cardbody', e.body));
        list.appendChild(card);
        seen.add(e.key);
      }
      state.seen = [...seen];
      refreshHud();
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
  const invList = () => (state.inv || []).filter(id => Story.ITEMS[id]);
  const clueList = () => (state.clues || []).filter(id => Story.ITEMS[id]);
  const BAG = () => Story.BAG || 8;
  const box = () => state.box || (state.box = []);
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
      row.after(mk('div', 'backside', `Mặt sau: ${back}`));
      state.notes = state.notes || [];
      const note = `Mặt sau của ${nm}: ${back}`;
      if (!state.notes.includes(note)) { state.notes.push(note); refreshHud(); }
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
    if (!r) { SOUNDS.bad(); toast('Hai món này không ghép được với nhau.'); return; }
    state.inv = state.inv.filter(id => id !== a && id !== b);
    state.inv.push(r[2]);
    SOUNDS.ok();
    toast(`🔧 ${r[3]}`, 4000);
    refreshHud();
  }
  function hubTabs(p, active) {
    p.classList.add('hub');
    const bar = mk('div', 'hubbar');
    for (const [id, label, open] of [['inv', '🎒 Túi đồ', showInventory], ['book', '📓 Sổ tay', showNotebook], ['map', '🗺 Bản đồ', showSchoolMap]]) {
      const b = mk('button', 'hubtab' + (id === active ? ' on' : ''), label);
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
        const p = openPanel(`🎒 TÚI ĐỒ (${invList().length}/${BAG()})   ·   bấm I để đóng\nBấm "Ghép" lần lượt ở hai món để thử ghép chúng.`);
        p.dataset.toggle = 'KeyI';
        hubTabs(p, 'inv');
        if (!invList().length) { const e = mk('div', 'muted', 'Túi đồ đang trống.'); p.appendChild(e); }
        for (const id of invList()) itemRow(p, id, [[pick === id ? 'Đang chọn' : 'Ghép', () => {
          if (!pick) pick = id;
          else if (pick === id) pick = null;
          else { combine(pick, id); pick = null; }
          render();
        }, pick === id]]);
        if (box().length) p.appendChild(mk('div', 'muted', `Rương ở máy tính đang giữ ${box().length} món.`));
        p.appendChild(mk('div', 'muted', `📁 HỒ SƠ CHỨNG CỨ (${clueList().length}) · giấy tờ, ảnh chụp, lời khai · không chiếm chỗ trong túi`));
        for (const id of clueList()) {
          const [ic, nm, ds] = Story.ITEMS[id];
          if (Story.BACKS[id]) itemRow(p, id, []);
          else p.appendChild(mk('div', 'cluerow', `${ic} ${nm} — ${ds}`));
        }
        addClose(p, () => { closePanel(); resolve(); });
      };
      render();
    });
  }
  // Máy tính: lưu game hoặc mở rương đồ
  function pcMenu(e) {
    const p = openPanel('💻 MÁY TÍNH');
    addButton(p, `💾 Lưu game (tốn 1 đĩa, đang có ${state.saves || 0})`, () => { closePanel(); savePoint(e); });
    addButton(p, `📦 Mở rương đồ (${box().length} món)`, () => { closePanel(); showBox(); });
    addClose(p, closePanel);
  }
  function showBox() {
    const render = () => {
      const p = openPanel(`📦 RƯƠNG ĐỒ · Túi ${invList().length}/${BAG()} · Rương ${box().length}`);
      p.appendChild(mk('div', 'muted', 'Trong túi:'));
      for (const id of invList()) itemRow(p, id, [['Cất →', () => { state.inv = state.inv.filter(x => x !== id); box().push(id); render(); }]]);
      p.appendChild(mk('div', 'muted', 'Trong rương:'));
      if (!box().length) p.appendChild(mk('div', 'muted', '(trống)'));
      for (const id of box()) itemRow(p, id, [['← Lấy', () => {
        if (invList().length >= BAG()) { SOUNDS.bad(); toast('Túi đầy! Cất bớt đồ trước.'); return; }
        state.box = box().filter(x => x !== id); state.inv.push(id); render();
      }]]);
      addClose(p, () => { closePanel(); refreshHud(); });
    };
    render();
  }
  // Chọn một món trong túi đồ để trình ra. Trả về id món đã chọn.
  // Bảng câu đố đóng bằng dấu ✕ thì trả về null: cốt truyện chờ người chơi quay lại đúng chỗ bấm E
  // puzzleSolve: nút debug gọi để coi như đã giải đúng
  let puzzleSolve = null;
  // Căng thẳng khi giải đố trong đêm: tense = { left, max, strikes, limit } do cốt truyện đưa vào
  let tense = null, timeUp = null, thumpAt = 0;
  function addTension(p, done) {
    const box = mk('div', 'tense'), bar = mk('div', 'tbar'), steps = mk('span', 'steps', 'Nó ');
    bar.append(mk('i'));
    for (let i = 0; i < tense.limit; i++) steps.append(mk('b', i < tense.strikes ? 'on' : ''));
    box.append(mk('span', 'heart', '❤'), bar, steps);
    p.insertBefore(box, p.children[1] || null);
    bar.firstChild.style.width = `${100 * tense.left / tense.max}%`;
    timeUp = () => done(Story.TIMEOUT);
  }
  // Mỗi khung hình khi bảng đang mở: trừ giờ, tim đập nhanh dần
  function tickTension(now, dt) {
    if (!timeUp || !tense || $('panel').style.display !== 'block' || menuMode || dbgOpen()) return;
    if (!cheat.god) tense.left -= Math.min(dt, 100) / 1000;
    const k = Math.max(0, tense.left / tense.max), fill = $('panel').querySelector('.tbar i');
    if (fill) fill.style.width = `${100 * k}%`;
    $('panel').classList.toggle('rush', k < .3);
    if (now > thumpAt) {
      thumpAt = now + 320 + 900 * k;
      if (audio) { tone(58, .13, 'sine', .22); tone(48, .12, 'sine', .16, .16); }
    }
    if (tense.left <= 0) { const out = timeUp; timeUp = null; out(); }
  }
  // puzzleGate: bảng câu đố / tờ giấy đang mở. Quái vẫn đi lại, tới sát thì gọi nó để bạn buông tay.
  let puzzleGate = null;
  function closable(canClose, build) {
    return new Promise(resolve => {
      const done = v => { puzzleGate = null; puzzleSolve = null; timeUp = null; closePanel(); resolve(v); };
      const p = build(done);
      if (canClose) {
        addClose(p, () => done(null));
        p.insertBefore(mk('div', 'pzwarn'), p.children[1] || null);
        puzzleGate = () => done(null);
        puzzleSolve = () => done(Story.SKIP);
        if (tense) addTension(p, done);
      }
    });
  }
  // Đọc một tờ giấy: hiện nguyên văn và cất vào Hồ sơ để đối chiếu bất cứ lúc nào
  function readFile(title, body) {
    state.files = state.files || [];
    if (!state.files.some(f => f[0] === title)) { state.files.push([title, body]); refreshHud(); }
    return closable(true, done => {
      const p = openPanel(`📄 ${title}`);
      p.append(mk('div', 'paper', body), mk('div', 'muted', 'Đã cất vào Sổ tay → 📄 Hồ sơ. Bấm N để đọc lại bất cứ lúc nào.'));
      addButton(p, 'Gấp lại', () => done(true));
      p.typeKey = e => { if (!['Enter', ' ', 'e', 'E'].includes(e.key)) return false; if (!e.repeat) done(true); return true; };
      return p;
    });
  }
  // Đang giải đố mà trong cảnh có kẻ đi săn: báo tiếng chân, tới sát thì buộc buông tay
  function watchPuzzle() {
    const close = (guard && (dist(guard) <= 3 || guardSees())) || (stalker && (dist(stalker) <= 2 || stalker.lunge)) || (twin && dist(twin) <= 2);
    if (close) {
      const out = puzzleGate;
      puzzleGate = null;
      out();
      const now = performance.now();
      for (const who of [guard, stalker, twin]) if (who) who.next = Math.max(who.next, now + 1600);   // đủ kịp bấm E để trốn
      if (guard) guard.blind = now + 1600;
      SOUNDS.bad();
      toast('Bước chân ngay sát bên! Bạn buông tay. Trốn (E cạnh tủ, bàn) hoặc chạy đi!', 3500);
      return;
    }
    const near = nearThreat(), level = near <= 7 ? 2 : near <= 13 ? 1 : 0;
    const warn = $('panel').querySelector('.pzwarn');
    if (warn) warn.textContent = ['', '👣 Có tiếng bước chân đâu đó... (✕ hoặc Esc để buông tay)', '⚠ NÓ ĐANG TỚI GẦN. Bấm Esc rồi trốn!'][level];
    $('panel').dataset.near = String(level);
  }
  function present(title, hint) {
    return closable(true, resolve => {
      const p = openPanel(title);
      const list = [...clueList(), ...invList()];
      if (!list.length) { const d = document.createElement('div'); d.textContent = '(Chưa có chứng cứ hay đồ vật nào)'; p.appendChild(d); }
      list.forEach((id, i) => {
        const [ic, nm, ds] = Story.ITEMS[id];
        addButton(p, `${i + 1}. ${ic} ${nm} — ${ds}`, () => resolve(id));
      });
      addTools(p, hint);
      return p;
    });
  }

  function showNotebook() {
    const p = openPanel('📓 SỔ TAY MANH MỐI   ·   bấm N để đóng');
    p.dataset.toggle = 'KeyN';
    hubTabs(p, 'book');
    p.appendChild(buildNotebook());
    addClose(p, closePanel);
  }

  // Bảng câu đố có kiểu thao tác riêng (puzzles.js). items: thẻ cần xếp; options: các lựa chọn.
  function custom(title, ui, hint, canClose, extra) {
    return closable(canClose, resolve => {
      const p = openPanel(title), host = mk('div');
      p.append(host);
      let done = false;
      p.typeKey = Puzzles.build(host, ui, {
        ...extra,
        submit: value => { if (!done) { done = true; resolve(value); } },
        sound: name => (name === 'bad' ? SOUNDS.bad() : audio && tone(1300, .03, 'square', .035)),
        note: i => audio && tone([262, 294, 330, 349, 392, 440, 494][i], .42, 'triangle', .13),
        portrait,
      });
      if (hint) addTools(p, hint);
      return p;
    });
  }
  // Chân dung nhỏ: ảnh thật của bạn bè nếu có, không thì hình pixel
  function portrait(look) {
    const pic = PHOTOS[look];
    if (pic) {
      const d = mk('div', 'pz-pic');
      d.style.backgroundImage = `url("assets/anh/${pic[0]}.png")`;
      d.style.backgroundSize = pic[1] || 'cover';
      d.style.backgroundPosition = pic[2] || 'center';
      return d;
    }
    const c = mk('canvas', 'pz-pic');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(Sprites.person(look, 'down'), 0, 0, 64, 64);
    return c;
  }

  function choose(title, options, hint, ui) {
    if (ui) return custom(title, ui, hint, !!hint, { options });
    return closable(!!hint, resolve => {   // lựa chọn cốt truyện (không có gợi ý) thì phải trả lời ngay
      const p = openPanel(title);
      options.forEach((o, i) => addButton(p, `${i + 1}. ${o}`, () => resolve(i)));
      if (hint) addTools(p, hint);
      return p;
    });
  }

  function code(title, hint, ui) {
    if (ui) return custom(title, ui, hint, true, {});
    return closable(true, resolve => {
      const p = openPanel(title);
      const input = document.createElement('input');
      input.maxLength = 8; input.autocomplete = 'off'; input.enterKeyHint = 'done';
      p.appendChild(input);
      const done = () => resolve(input.value.trim());
      input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(); if (e.key === 'Escape' && p.dismiss) p.dismiss(); };
      addButton(p, 'Xác nhận', done);
      addTools(p, hint);
      if (!TOUCH) setTimeout(() => input.focus(), 0);   // điện thoại: chạm vào ô thì bàn phím mới bật
      return p;
    });
  }

  // Bấm lần lượt theo thứ tự muốn xếp
  function order(title, items, hint, ui) {
    if (ui) return custom(title, ui, hint, !!hint, { items });
    return closable(!!hint, resolve => {
      const p = openPanel(title), picked = [];
      const out = document.createElement('div');
      out.textContent = 'Đã xếp: (trống)';
      p.appendChild(out);
      const buttons = items.map((label, i) => addButton(p, label, () => {
        picked.push(i); buttons[i].disabled = true;
        out.textContent = 'Đã xếp: ' + picked.map(k => items[k].split('.')[0]).join(' → ');
        if (picked.length === items.length) { p.dismiss = null; p.querySelector('.xbar')?.remove(); setTimeout(() => resolve(picked), 400); }
      }));
      addButton(p, '↺ Xếp lại', () => {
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
      const p = openPanel(heading);
      const show = mk('div', 'beats', '○ '.repeat(beats.length).trim()), typed_ = mk('div', 'muted', 'Bấm "Nghe" rồi gõ lại đúng thứ tự.');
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
      addButton(p, '🔊 Nghe', play);
      addButton(p, '▲ Gõ cao', () => tap('C'));
      addButton(p, '▼ Gõ trầm', () => tap('T'));
      if (hint) p.appendChild(mk('div', 'muted', hint));
      return p;
    });
  }
  function react(title, options, ms) {
    return new Promise(resolve => {
      const p = openPanel(title);
      let timer;
      const done = i => { clearTimeout(timer); closePanel(); resolve(i); };
      options.forEach((o, i) => addButton(p, `${i + 1}. ${o}`, () => done(i)));
      const bar = document.createElement('div');
      bar.id = 'bar';
      p.appendChild(bar);
      bar.animate([{ width: '100%' }, { width: '0%' }], { duration: ms, fill: 'forwards' });
      timer = setTimeout(() => done(-1), ms);
    });
  }

  function title(heading, body, buttons = ['Tiếp tục']) {
    return new Promise(resolve => {
      const s = $('screen');
      s.innerHTML = ''; s.className = ''; s.dismiss = null;
      const h = document.createElement('h1'); h.textContent = heading;
      const p = document.createElement('p'); p.textContent = body; p.style.whiteSpace = 'pre-line';
      s.append(h, p);
      buttons.forEach((label, i) => addButton(s, label, () => { s.style.display = 'none'; resolve(i); }));
      s.style.display = 'flex';
      s.querySelector('button').focus();
    });
  }

  // ---------- Mở đầu: cuộc gọi đổ chuông, không ai bắt, rồi lời nhắn thoại ----------
  // beats: ring = đổ chuông; status = đổi dòng trạng thái; text là câu hiện ra, không có who là tiếng động
  function phoneCall({ time, caller, look, status, beats }) {
    return new Promise(resolve => {
      const s = $('screen');
      s.innerHTML = ''; s.className = 'call';
      const ava = mk('div', 'ava'), state_ = mk('div', 'st', status), line = mk('div', 'line');
      ava.style.backgroundImage = `url("assets/anh/${PHOTOS[look][0]}.png")`;
      line.setAttribute('aria-live', 'polite');
      const skip = mk('button', 'skip', 'Bỏ qua ▸▸');
      skip.type = 'button';
      s.append(mk('div', 'time', time), ava, mk('h2', '', caller), state_, line, skip);
      let at = -1, since = 0, timer = 0;
      const done = () => {
        clearTimeout(timer);
        s.onkeydown = s.onclick = s.dismiss = null;
        s.removeAttribute('tabindex');
        closeScreen();
        resolve();
      };
      const next = () => {
        clearTimeout(timer);
        // Đang cầm dọc điện thoại hay đang ở thẻ khác thì chờ, kẻo lời nhắn trôi mất
        if (document.hidden || (TOUCH && innerHeight > innerWidth)) { timer = setTimeout(next, 400); return; }
        const beat = beats[++at];
        if (!beat) return done();
        since = performance.now();
        s.classList.toggle('ringing', !!beat.ring);
        if (beat.status !== undefined) state_.textContent = beat.status;
        if (beat.ring) { SOUNDS.ring(); if (TOUCH && navigator.vibrate) navigator.vibrate([320, 140, 320]); }
        if (beat.sound) SOUNDS[beat.sound](beat.arg);
        line.textContent = '';
        if (beat.text) {
          const p = mk('p', beat.who ? '' : 'sfx', beat.text);
          if (beat.who) p.prepend(mk('b', '', beat.who));
          line.append(p);
        }
        timer = setTimeout(next, beat.ms);
      };
      skip.onclick = ev => { ev.stopPropagation(); done(); };
      // Chạm, bấm chuột, E hay Space: sang câu kế. Esc: bỏ qua cả đoạn.
      const hurry = () => { if (performance.now() - since > 350) next(); };
      s.onclick = hurry;
      s.onkeydown = e => {
        if (e.target === skip || !['Space', 'Enter', 'KeyE'].includes(e.code)) return;
        e.preventDefault(); e.stopPropagation();
        if (!e.repeat) hurry();
      };
      s.dismiss = done;
      s.tabIndex = -1;
      s.style.display = 'flex';
      s.focus({ preventScroll: true });
      next();
    });
  }

  // ---------- Cảnh hù khi chết: khuôn mặt Kẻ Điểm Danh lao thẳng vào màn hình ----------
  const scareFace = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'), p = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    // Vẽ hình bầu dục theo từng hàng điểm ảnh
    const oval = (cx, cy, rx, ry, col, jag = 0) => {
      for (let y = -ry; y <= ry; y++) {
        const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2))) + (jag ? (Math.random() * jag | 0) : 0);
        p(cx - w, cy + y, w * 2, 1, col);
      }
    };
    oval(32, 31, 27, 31, '#2a2026');            // tóc / bóng đen quanh mặt
    oval(32, 33, 22, 28, '#b8b0a8');            // mặt tái nhợt
    oval(32, 35, 20, 25, '#cfc8bf');
    p(18, 12, 6, 1, '#8a8078'); p(40, 14, 8, 1, '#8a8078');   // vết nứt trán
    p(23, 13, 1, 4, '#8a8078'); p(44, 15, 1, 3, '#8a8078');
    for (const ex of [22, 42]) {
      oval(ex, 27, 7, 6, '#0a0508');            // hốc mắt sâu hoắm
      oval(ex, 27, 5, 4, '#000');
      p(ex - 1, 26, 2, 2, '#ff1a1a'); p(ex, 26, 1, 1, '#ffd0d0');   // đồng tử đỏ rực
      p(ex - 1, 33, 2, 9, '#7a0008'); p(ex, 42, 1, 6, '#5a0006');    // máu chảy
    }
    p(30, 34, 4, 5, '#9a928a');                 // mũi
    oval(32, 50, 15, 8, '#000');                // miệng há rộng
    oval(32, 51, 12, 6, '#3a0006');
    for (let i = 0; i < 7; i++) {               // răng nhọn
      const tx = 19 + i * 4;
      p(tx, 43, 3, 2, '#e8e0cc'); p(tx + 1, 45, 1, 2, '#e8e0cc');
      p(tx + 1, 56, 3, 2, '#d8d0bc'); p(tx + 2, 54, 1, 2, '#d8d0bc');
    }
    return c;
  })();

  function jumpscare(ms = 1400) {
    return new Promise(resolve => {
      const el = $('scare'), x = el.getContext('2d');
      el.style.display = 'block';
      x.imageSmoothingEnabled = false;
      closePanel();
      SOUNDS.scream();
      const start = performance.now();
      // Từ mức Vừa: thường là gương mặt đeo mặt nạ lao vào, lắc đầu liên hồi
      const mask = tier() !== 'easy' && Math.random() < .75 ? Sprites.monster('ke', tier(), 1) : null;
      const frame = now => {
        const t = Math.min(1, (now - start) / ms);
        x.fillStyle = rnd60(now, 11) < .15 ? '#5a0000' : '#000';
        x.fillRect(0, 0, 960, 624);
        const size = 300 + 900 * Math.min(1, t * 1.6) ** 2;
        const sx = (rnd60(now, 12) - .5) * 40, sy = (rnd60(now, 13) - .5) * 40;
        if (mask) {
          const [hx, hy, hw, hh] = mask.head, w = size * 1.05, h = w * hh / hw;
          x.save();
          x.translate(480 + sx, 312 + sy);
          x.rotate(Math.sin(now / 35) * .12);
          x.drawImage(mask.c, hx, hy, hw, hh, -w / 2, -h / 2, w, h);
          x.fillStyle = '#ff2020';
          for (const [ex, ey] of mask.eyes.slice(0, 2)) x.fillRect((ex - hx) / hw * w - w / 2, (ey - hy) / hh * h - h / 2, w / hw, h / hh);
          x.restore();
        } else x.drawImage(scareFace, 480 - size / 2 + sx, 312 - size / 2 + sy, size, size);
        if (rnd60(now, 14) < .3) { x.fillStyle = 'rgba(255,0,0,.25)'; x.fillRect(0, 0, 960, 624); }
        x.fillStyle = 'rgba(255,255,255,.08)';
        for (let i = 0; i < 6; i++) x.fillRect(0, rnd60(now, 15 + i) * 624, 960, 2 + rnd60(now, 21 + i) * 6);
        if (t < 1) { requestAnimationFrame(frame); return; }
        x.fillStyle = '#000'; x.fillRect(0, 0, 960, 624);
        setTimeout(() => { el.style.display = 'none'; resolve(); }, 350);
      };
      requestAnimationFrame(frame);
    });
  }

  // ---------- Cảnh chết theo từng tình huống ----------
  // Mỗi cảnh: [tiêu đề, lời kết, hàm vẽ(x, t, now) với t chạy từ 0 tới 1, danh sách [thời điểm, âm thanh]]
  let deathKind = '', caughtBy = 'ke';
  const clamp = v => Math.max(0, Math.min(1, v));
  const box_ = (x, a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const who_ = (x, look, dir, cx, foot, size, step = 0) => x.drawImage(Sprites.actor(look, dir, { step }), cx - size / 2, foot - size, size, size);
  const foe_ = (x, type, cx, foot, scale, frame = 1) => {
    const m = Sprites.monster(type, tier(), frame), w = m.w * scale, h = m.h * scale;
    x.drawImage(m.c, cx - w / 2, foot - h, w, h);
    if (m.eyeColor) { x.fillStyle = m.eyeColor; for (const [ex, ey, n] of m.eyes) x.fillRect(cx - w / 2 + ex * scale, foot - h + ey * scale, n * scale, scale); }
  };
  const eyes_ = (x, cx, cy, gap, size, c = '#ff2a2a') => { box_(x, cx - gap - size, cy, size, size * .6, c); box_(x, cx + gap, cy, size, size * .6, c); };
  const face_ = (x, k) => { const s = 200 + 900 * k * k; x.drawImage(scareFace, 480 - s / 2, 312 - s / 2, s, s); };
  function keys_(x, cx, cy, swing) {
    x.save(); x.translate(cx, cy); x.rotate(Math.sin(swing) * .5);
    x.strokeStyle = '#d8b03a'; x.lineWidth = 5; x.beginPath(); x.arc(0, 20, 20, 0, 7); x.stroke();
    for (const a of [-.5, 0, .5]) { x.save(); x.translate(0, 38); x.rotate(a); box_(x, -3, 0, 6, 42, '#d8b03a'); box_(x, 3, 30, 10, 5, '#d8b03a'); box_(x, 3, 20, 7, 5, '#d8b03a'); x.restore(); }
    x.restore();
  }
  // Bị đèn pin rọi rồi chùm chìa giơ lên (dùng cho bác Vinh)
  function guardScene(x, t, now, look) {
    box_(x, 0, 0, 960, 624, '#05040a'); box_(x, 0, 470, 960, 154, '#15111a');
    const walk = clamp(t / .6), gx = 120 + 420 * walk;
    const beam_ = x.createLinearGradient(gx, 0, 760, 0);
    beam_.addColorStop(0, 'rgba(255,240,190,.55)'); beam_.addColorStop(1, 'rgba(255,240,190,.12)');
    x.fillStyle = beam_; x.beginPath(); x.moveTo(gx, 380); x.lineTo(860, 220); x.lineTo(860, 520); x.closePath(); x.fill();
    who_(x, look, 'left', 720, 500, 190);
    who_(x, 'thinh', 'right', gx, 520, 260, walk < 1 ? 1 + (now / 160 | 0) % 4 : 0);
    if (t > .5) keys_(x, gx + 90, 330 - 150 * clamp((t - .5) / .25), now / 90);
    if (t > .82) box_(x, 0, 0, 960, 624, `rgba(255,255,255,${1 - clamp((t - .82) / .1)})`);
    if (t > .92) box_(x, 0, 0, 960, 624, '#000');
  }
  const DEATHS = {
    ke: ['ĐÃ ĐIỂM DANH', 'Phấn tự viết lên bảng tên Huy, kèm một chữ: VẮNG.', (x, t, now) => {
      box_(x, 0, 0, 960, 624, '#120c10'); box_(x, 0, 430, 960, 194, '#2a1c14');
      box_(x, 180, 60, 600, 220, '#5a3c22'); box_(x, 192, 72, 576, 196, '#1f3a2c');
      x.font = 'bold 34px Consolas, monospace'; x.textAlign = 'center'; x.fillStyle = '#e8eee0';
      const name = 'ĐINH PHÙNG DUY HUY';
      x.fillText(name.slice(0, Math.floor(name.length * clamp(t / .45))), 480, 150);
      if (t > .5) { x.fillStyle = '#d83030'; x.font = 'bold 54px Consolas, monospace'; x.fillText('VẮNG', 480, 230); }
      foe_(x, 'ke', 480, 560, 5 + 9 * clamp((t - .2) / .7), now / 140 | 0 & 3);
      who_(x, 'huy', 'up', 480, 560, 170);
      if (t > .82) face_(x, clamp((t - .82) / .18));
    }, [[.0, 'knock'], [.5, 'bad'], [.82, 'scream']]],
    blind: ['NÓ NGHE THẤY BẠN', 'Tiếng gõ dừng lại ngay bên tai Huy.', (x, t) => {
      box_(x, 0, 0, 960, 624, '#020207');
      who_(x, 'huy', 'down', 480, 400, 170);
      x.lineWidth = 5;
      [0, .22, .4, .54, .65].forEach((at, i) => {
        const age = t - at;
        if (age < 0 || age > .3) return;
        const from = 440 - i * 90;
        x.strokeStyle = `rgba(150,190,255,${1 - age / .3})`;
        x.beginPath(); x.arc(480 + from * (i % 2 ? 1 : -1), 320, 30 + age * 500, 0, 7); x.stroke();
      });
      if (t > .72) {
        x.strokeStyle = '#d0141c'; x.lineWidth = 16;
        const k = clamp((t - .72) / .12);
        for (const dx of [-110, 0, 110]) { x.beginPath(); x.moveTo(380 + dx, 80); x.lineTo(380 + dx + 260 * k, 80 + 460 * k); x.stroke(); }
      }
      if (t > .88) face_(x, clamp((t - .88) / .12));
    }, [[0, 'knock'], [.22, 'knock'], [.4, 'knock'], [.54, 'knock'], [.65, 'knock'], [.74, 'scream']]],
    mirror: ['KẺ TRONG GƯƠNG', 'Trong gương, một Huy khác mỉm cười. Huy thật thì không cử động nữa.', (x, t, now) => {
      box_(x, 0, 0, 960, 624, '#0a1014');
      box_(x, 290, 50, 380, 480, '#8a8f99'); box_(x, 306, 66, 348, 448, '#5a7a8c');
      const grow = 1 + 1.4 * clamp((t - .65) / .3);
      who_(x, 'huy', 'down', 480, 470 + 90 * (grow - 1), 300 * grow);
      if (t > .3) eyes_(x, 480, 470 + 90 * (grow - 1) - 300 * grow * .58, 14 * grow, 22 * grow);
      x.strokeStyle = '#e8f4ff'; x.lineWidth = 3;
      const k = clamp((t - .45) / .3);
      for (const [a, len] of [[.3, 300], [1.4, 260], [2.2, 330], [3.5, 280], [4.4, 340], [5.5, 250]]) {
        x.beginPath(); x.moveTo(480, 260); x.lineTo(480 + Math.cos(a) * len * k * .6, 260 + Math.sin(a) * len * k * .6 + 12); x.lineTo(480 + Math.cos(a) * len * k, 260 + Math.sin(a) * len * k); if (k) x.stroke();
      }
      if (t > .93) box_(x, 0, 0, 960, 624, '#000');
    }, [[.3, 'bad'], [.45, 'clang'], [.65, 'scream']]],
    guard: ['BỊ PHÁT HIỆN', '"Cháu làm gì dưới này giờ này?"', (x, t, now) => guardScene(x, t, now, 'huy'), [[0, 'keys'], [.4, 'keys'], [.82, 'clang']]],
    guard_nhien: ['BỊ PHÁT HIỆN', '"Còn dám ra ngoài à?"\nMột người bị bắt là cả hai phải làm lại.', (x, t, now) => guardScene(x, t, now, 'nhien'), [[0, 'keys'], [.4, 'keys'], [.82, 'clang']]],
    voice: ['GIỌNG NÓI HIỀN TỪ', '', (x, t, now) => {
      guardScene(x, t, now, 'huy');
      if (t < .5) { x.font = 'italic 28px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ffe3a0'; x.fillText('"Lại đây, bác dẫn ra..."', 360, 200); }
    }, [[.4, 'keys'], [.82, 'clang']]],
    cabinet: ['CÁNH TỦ', '', (x, t) => {
      box_(x, 0, 0, 960, 624, '#16101a'); box_(x, 0, 500, 960, 124, '#241a22');
      box_(x, 310, 90, 340, 420, '#05040a');
      const open = clamp(t / .3) * (1 - clamp((t - .82) / .08));
      if (t > .15) eyes_(x, 480, 220, 20, 26);
      const reach = clamp((t - .32) / .2), pull = clamp((t - .55) / .25);
      const hx = 720 - 250 * pull;
      who_(x, 'huy', 'left', hx, 500, 210 * (1 - .35 * pull));
      if (reach) { const end = 420 + (hx - 420) * reach * (1 - .2 * pull); box_(x, 420, 330, end - 420, 26, '#b8c8c0'); for (const k of [-16, 4, 24]) box_(x, end - 4, 330 + k, 34, 9, '#b8c8c0'); }
      const w = 170 * (1 - open);
      box_(x, 310, 90, w + 12, 420, '#5f6f7c'); box_(x, 638 - w, 90, w + 12, 420, '#5f6f7c');
      for (const k of [140, 170, 200]) { box_(x, 330, k, w * .7, 8, '#3c4650'); box_(x, 650 - w, k, w * .7, 8, '#3c4650'); }
      if (t > .9) box_(x, 0, 0, 960, 624, '#000');
    }, [[0, 'open'], [.32, 'bad'], [.55, 'scream'], [.88, 'clang']]],
    whisper: ['ĐỪNG NGOẢNH LẠI', '', (x, t) => {
      box_(x, 0, 0, 960, 624, '#08060c');
      const near = clamp(t / .55);
      x.globalAlpha = near;
      const s = 150 + 180 * near;
      x.drawImage(scareFace, 560 - 60 * near - s / 2, 230 - s / 2, s, s);
      x.globalAlpha = 1;
      who_(x, 'huy', t > .6 ? 'right' : 'down', 440, 600, 380);
      if (t < .55) { x.font = 'italic 30px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#c8d0e8'; x.fillText('"Huy..."', 700, 120 + 8 * Math.sin(t * 40)); }
      if (t > .74) face_(x, clamp((t - .74) / .2));
      if (t > .95) box_(x, 0, 0, 960, 624, '#000');
    }, [[0, 'knock'], [.6, 'bad'], [.74, 'scream']]],
    kho: ['CÒN THỨC À?', '', (x, t) => {
      box_(x, 0, 0, 960, 624, '#030306');
      const open = clamp(t / .35) * (1 - clamp((t - .8) / .08));
      box_(x, 600, 100, 220 * open, 400, '#ffe9b0');
      const light = x.createLinearGradient(600, 0, 120, 0);
      light.addColorStop(0, `rgba(255,233,176,${.5 * open})`); light.addColorStop(1, 'rgba(255,233,176,0)');
      x.fillStyle = light; x.beginPath(); x.moveTo(600, 100); x.lineTo(80, 560); x.lineTo(600, 500); x.closePath(); x.fill();
      who_(x, 'nhien', 'right', 260, 520, 200);
      if (t > .25) { x.globalAlpha = open; who_(x, 'thinh', 'left', 660 - 220 * clamp((t - .4) / .4), 520, 300 + 90 * clamp((t - .4) / .4)); x.globalAlpha = 1; }
      if (t > .55 && t < .8) keys_(x, 430, 200, t * 40);
    }, [[0, 'open'], [.35, 'keys'], [.55, 'keys'], [.8, 'clang']]],
    hall: ['HÀNH LANG KHÔNG LỐI RA', '', (x, t) => {
      box_(x, 0, 0, 960, 624, '#10080c');
      for (let i = 0; i < 6; i++) {
        const k = i / 6, w = 900 * (1 - k * .85), h = 560 * (1 - k * .85), dim = t > .1 + (5 - i) * .1;
        x.strokeStyle = dim ? '#1c1014' : '#6a4a52'; x.lineWidth = 6; x.strokeRect(480 - w / 2, 312 - h / 2, w, h);
        box_(x, 480 - w * .08, 312 - h / 2, w * .16, h * .04, dim ? '#22161a' : '#fff2b0');
      }
      const come = clamp(t / .8) ** 2;
      foe_(x, 'ke', 480, 350 + 300 * come, 2 + 20 * come);
      if (t > .85) face_(x, clamp((t - .85) / .15));
    }, [[.1, 'knock'], [.35, 'knock'], [.6, 'knock'], [.85, 'scream']]],
  };
  function deathScene(kind, note = '', ms = 3600) {
    const [, , paint, cues] = DEATHS[kind];
    return new Promise(resolve => {
      const el = $('scare'), x = el.getContext('2d');
      el.style.display = 'block';
      x.imageSmoothingEnabled = false;
      closePanel();
      const start = performance.now(), todo = [...cues].sort((p, q) => p[0] - q[0]);
      const frame = () => {
        const now = performance.now(), t = clamp((now - start) / ms);
        while (todo.length && t >= todo[0][0]) { const [, name] = todo.shift(); SOUNDS[name](name === 'knock' ? 2 : undefined); }
        const jolt = t > .7 ? 16 * (t - .7) / .3 : 0;
        x.setTransform(1, 0, 0, 1, (rnd60(now, 27) - .5) * jolt * 2, (rnd60(now, 28) - .5) * jolt * 2);
        paint(x, t, now);
        x.setTransform(1, 0, 0, 1, 0, 0);
        if (note && t < .8) { box_(x, 0, 556, 960, 68, '#000000d0'); x.font = '18px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#e8ded0'; x.fillText(note.length > 100 ? note.slice(0, note.lastIndexOf(' ', 100)) + '...' : note, 480, 596); }
        if (t < 1) { requestAnimationFrame(frame); return; }
        box_(x, 0, 0, 960, 624, '#000');
        setTimeout(() => { el.style.display = 'none'; resolve(); }, 300);
      };
      requestAnimationFrame(frame);
    });
  }

  // ---------- Menu chính, tạm dừng, hướng dẫn, cài đặt ----------
  function mk(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function page(build, cls = 'page') {
    const s = $('screen');
    s.innerHTML = ''; s.className = cls; s.dismiss = null;
    build(s);
    s.style.display = 'flex';
    const b = s.querySelector('button:not(.xclose)');
    if (b) b.focus({ preventScroll: true });
    s.scrollTop = 0;
  }
  const closeScreen = () => { $('screen').style.display = 'none'; $('screen').className = ''; $('screen').dismiss = null; };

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
      const tabs = mk('div', 'gtabs'), body = mk('div', 'gbody'), hint = mk('div', 'ghint', TOUCH ? 'Chạm thẻ để đổi · ✕ để đóng' : '← → đổi thẻ · Esc đóng');
      let at = 0;
      const show = i => {
        at = (i + GUIDE.length) % GUIDE.length;
        [...tabs.children].forEach((t, k) => t.classList.toggle('on', k === at));
        body.textContent = '';
        const content = TOUCH && GUIDE[at][1] === 'KEYS' ? TOUCH_GUIDE : GUIDE[at][1];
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
        const b = mk('button', 'gtab', TOUCH && GUIDE[i][1] === 'KEYS' ? '👆 Điều khiển' : label);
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
      addClose(s, () => { s.onkeydown = null; closeScreen(); resolve(); });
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
        b.onclick = () => { settings[key] = !settings[key]; saveSettings(); show(); if (key === 'sound' && settings.sound) SOUNDS.ok(); };
        show();
        return b;
      };
      const slider = key => {
        const w = mk('span', 'slider'), i = mk('input'), v = mk('span', 'val', settings[key] + '%');
        i.type = 'range'; i.min = 0; i.max = 100; i.value = settings[key];
        i.oninput = () => { settings[key] = +i.value; v.textContent = i.value + '%'; saveSettings(); };
        i.onchange = () => SOUNDS.ok();
        w.append(i, v);
        return w;
      };
      const choice = (key, opts) => {
        const w = mk('span', 'choices');
        const mark = () => w.querySelectorAll('button').forEach((x, k) => x.classList.toggle('on', opts[k][1] === settings[key]));
        for (const [label, val] of opts) {
          const b = mk('button', 'choice', label);
          b.onclick = () => { settings[key] = val; saveSettings(); mark(); };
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
      addClose(s, () => { closeScreen(); resolve(); });
    }));
  }

  // Chọn đêm: chỉ những đêm đã đi qua mới có ảnh chụp trạng thái
  function nightPage() {
    const kept = loadNights();
    return new Promise(resolve => page(s => {
      s.append(mk('h2', '', 'CHỌN ĐÊM'));
      const nav = mk('nav', 'menu-list');
      for (let i = 0; i < 7; i++) {
        const open = i === 0 || kept[i];
        const b = addButton(nav, open ? `🌙  Đêm ${i + 1}` : `🔒  Đêm ${i + 1} (chưa ghi lại, hãy chơi qua một lần)`,
          () => { closeScreen(); resolve({ night: i }); });
        b.disabled = !open;
      }
      s.append(nav, mk('div', 'foot', 'Chơi lại một đêm sẽ thay điểm "Chơi tiếp" hiện tại.'));
      addClose(s, () => { closeScreen(); resolve(null); });
    }));
  }
  function galleryPage() {
    return new Promise(resolve => page(s => {
      s.append(mk('h2', '', 'PHÒNG ẢNH'));
      const grid_ = mk('div', 'gallery');
      const names = {};   // một người có thể được gọi hai cách: lấy cách đầy đủ hơn
      for (const [name, look] of Object.entries(Story.SPEAKERS)) if (!names[look] || name.length > names[look].length) names[look] = name;
      for (const [look, name] of Object.entries(names)) {
        const card = mk('figure'), pic = PHOTOS[look];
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
      addClose(s, () => { closeScreen(); resolve(); });
    }));
  }
  function endingsPage() {
    const seen = loadClear().endings || [];
    return new Promise(resolve => page(s => {
      s.append(mk('h2', '', 'CÁC KẾT THÚC'));
      const box = mk('div', 'sheet');
      for (const [n, name] of Object.entries(Story.ENDING_TITLES))
        box.append(mk('h3', '', seen.includes(+n) ? `✔ ENDING ${n} · ${name}` : `🔒 ENDING ${n} · ???`));
      box.append(mk('p', '', `Đã mở ${seen.length}/4 · Hạng cao nhất ${loadClear().best || '-'}`));
      s.append(box);
      addClose(s, () => { closeScreen(); resolve(); });
    }));
  }

  // Trình duyệt chỉ cho vào toàn màn hình từ một lần chạm hay bấm, không cho vào ngay khi mở trang.
  // Điện thoại thì khóa luôn chiều ngang. Trả về undefined nếu máy không cho (iPhone).
  const goFull = () => document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })
    .then(() => { if (TOUCH) screen.orientation?.lock?.('landscape').catch(() => {}); });
  // Máy tính: chỉ một lần, ai đã thoát ra thì không bị kéo vào lại.
  // Điện thoại: hễ đang ở ngoài (lỡ vuốt, vừa chuyển ứng dụng) thì lần chạm kế tiếp vào lại. Tắt trong Cài đặt.
  let triedFull = false, askedAt = -1e9;
  function autoFull(e) {
    if (e.key === 'Escape' || e.key === 'F11' || e.target?.closest?.('input, #install, #tc-full')) return;
    if (triedFull && !TOUCH) return;
    triedFull = true;
    if (!settings.autoFull || APP || document.fullscreenElement || performance.now() - askedAt < 700) return;   // một cái chạm chỉ xin một lần
    askedAt = performance.now();
    goFull()?.catch(() => {});
  }
  addEventListener('click', autoFull, true);
  addEventListener('keydown', autoFull, true);
  // Cần gạt và nút cảm ứng không sinh ra 'click' nên nghe cả lúc nhấc ngón
  addEventListener('pointerup', e => { if (TOUCH && e.pointerType !== 'mouse') autoFull(e); }, true);
  async function rewardPage() {
    for (;;) {
      const what = await new Promise(resolve => page(s => {
        s.append(mk('h2', '', 'PHẦN THƯỞNG PHÁ ĐẢO'));
        const nav = mk('nav', 'menu-list');
        for (const [label, v] of [['🌙  Chọn đêm', 'night'], ['🖼  Phòng ảnh', 'photo'], ['🏁  Các kết thúc', 'end']])
          addButton(nav, label, () => resolve(v));
        s.append(nav);
        addClose(s, () => resolve(null));
      }));
      if (!what) { closeScreen(); return null; }
      if (what === 'photo') await galleryPage();
      else if (what === 'end') await endingsPage();
      else { const pick = await nightPage(); if (pick) return pick; }
    }
  }

  function mainMenu(saved) {
    menuMode = true;
    clock = null; guard = null; setBeep(0);
    $('hud').style.display = 'none';
    setMap('classroom', { at: [10, 7], night: true, ents: [
      { id: 'menu-ke', look: 'ke', x: 13, y: 4 }, { id: 'menu-chair', kind: 'chair', x: 7, y: 5 },
    ] });
    setMood('title');
    return new Promise(resolve => {
      const done = v => { closeScreen(); menuMode = false; $('hud').style.display = ''; resolve(v); };
      // Một mục menu: biểu tượng, tên, dòng mô tả nhỏ
      const item = (nav, icon, label, desc, fn, main) => {
        const b = addButton(nav, '', fn);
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
        const clear = loadClear();
        if (clear.endings && clear.endings.length) {
          item(nav, '↻', 'New Game+', 'Giữ trang sổ và tài liệu đã tìm', () => done('ngplus'));
          item(nav, '☠', 'Thử thách Ác mộng', 'Phản diện mạnh nhất, không có máy tính lưu', () => done('nightmare'));
          item(nav, '🏆', 'Chọn đêm, phòng ảnh, kết thúc', '', async () => { const pick = await rewardPage(); if (pick) done(pick); else show(); });
        }
        item(nav, '📖', 'Hướng dẫn', `${TOUCH ? 'Điều khiển' : 'Phím bấm'}, cách trốn, cách giải đố`, async () => { await guidePage(); show(); });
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
        const c = loadClear(), foot = mk('div', 'foot');
        foot.append(mk('span', '', 'Mọi tình tiết đều là hư cấu'), mk('span', '', '🎧 Nên đeo tai nghe'));
        const keys = mk('span');
        keys.append(mk('kbd', '', '↑↓'), document.createTextNode(' chọn  '), mk('kbd', '', 'Enter'), document.createTextNode(' vào'));
        if (!TOUCH) foot.append(keys);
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
    held.clear();
    for (;;) {
      const pick = await new Promise(resolve => page(s => {
        s.append(mk('h2', '', 'TẠM DỪNG'));
        const nav = mk('nav', 'menu-list');
        for (const [label, v] of [['🎒  Túi đồ', 'inv'], ['📓  Sổ tay manh mối', 'notes'], ['📖  Hướng dẫn', 'guide'], ['⚙  Cài đặt', 'settings'],['⌂  Về menu chính', 'quit']])
          addButton(nav, label, () => resolve(v));
        s.append(nav, mk('div', 'foot', 'Bấm ✕ hoặc Esc để chơi tiếp. Về menu chính sẽ mất tiến độ từ lần tự lưu gần nhất.'));
        addClose(s, () => resolve('back'));
      }));
      if (pick === 'guide') await guidePage();
      else if (pick === 'settings') await settingsPage();
      else {
        closeScreen();
        if (pick === 'notes') showNotebook();
        if (pick === 'inv') showInventory();
        if (pick === 'quit') location.reload();
        return;
      }
    }
  }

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

  function setMap(name, opts) {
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
      if (audio) EVENTS.boom();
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

  // ---------- Bản đồ nhỏ ----------
  let miniBase = null;
  function buildMini(scale) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(W() * scale); c.height = Math.ceil(H() * scale);
    const x = c.getContext('2d');
    for (let j = 0; j < H(); j++) for (let i = 0; i < W(); i++) {
      const ch = grid[j][i], z = campusMode ? Campus.zoneAt(i, j) : null;
      x.fillStyle = ch === '.' ? (z ? Campus.ZONES[z].color : '#7a746a') : ch === '#' ? '#0c0a10' : '#2a2430';
      x.fillRect(Math.floor(i * scale), Math.floor(j * scale), Math.ceil(scale), Math.ceil(scale));
    }
    for (const e of ents) if (e.hide) { x.fillStyle = '#3ce07a'; x.fillRect(e.x * scale, e.y * scale, scale, scale); }
    for (const e of ents) if (e.lock) { x.fillStyle = '#ff3030'; x.fillRect(e.x * scale - 1, e.y * scale - 1, scale + 2, scale + 2); }
    if (campusMode) {
      x.font = `bold ${Math.max(8, Math.round(scale * 2.7))}px "Segoe UI", sans-serif`; x.textAlign = 'center';
      for (const z of Object.values(Campus.ZONES)) {
        x.fillStyle = '#000000a0';
        x.fillText(z.short, (z.ox + 10) * scale + 1, (z.oy + 7) * scale + 1);
        x.fillStyle = '#f2ead8';
        x.fillText(z.short, (z.ox + 10) * scale, (z.oy + 7) * scale);
      }
    }
    return c;
  }
  // Nút radar nhỏ ở góc dưới phải: chấm vàng chỉ hướng mục tiêu, bấm Tab để mở bản đồ
  const RADAR = { x: 902, y: 564, r: 46 };   // điện thoại: fitTouch() dời sang trái cột nút
  function drawRadar(now) {
    const { x, y, r } = RADAR;
    const circle = (rr, fill, stroke, width = 1) => {
      g.beginPath(); g.arc(x, y, rr, 0, 7);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
    };
    g.save();
    circle(r + 5, '#140a0cd8', '#4a1a20', 5);
    circle(r, '#0b1a10ee', '#7a3a34', 2);
    // Vệt quét: càng gần tia chính càng sáng
    const a = now / 700;
    for (let i = 0; i < 14; i++) {
      g.fillStyle = `rgba(80,230,120,${.2 * (1 - i / 14)})`;
      g.beginPath(); g.moveTo(x, y); g.arc(x, y, r - 2, a - (i + 1) * .09, a - i * .09); g.closePath(); g.fill();
    }
    for (const k of [.28, .52, .76]) circle(r * k, null, '#2f7a4a90');
    g.strokeStyle = '#2f7a4a90';
    g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
    g.strokeStyle = '#b8ffc8'; g.lineWidth = 2; g.setLineDash([3, 2]);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); g.stroke();
    g.setLineDash([]);
    // Chấm vàng: hướng mục tiêu. Ô đỏ ở giữa: người chơi
    for (const e of ents) if (targets.includes(e.id) && !e.quiet) {
      const dx = e.x - player.x, dy = e.y - player.y, ang = Math.atan2(dy, dx), d = Math.min(r - 7, Math.hypot(dx, dy) * 1.8);
      const size = 6 + Math.round(Math.sin(now / 180));
      g.fillStyle = '#ffd24a'; g.fillRect(x + Math.cos(ang) * d - size / 2, y + Math.sin(ang) * d - size / 2, size, size);
    }
    drawRadarFoes(now, a);
    g.fillStyle = '#ffffff'; g.fillRect(x - 3, y - 3, 6, 6);   // người chơi
    // Nhãn phím (màn cảm ứng thì không có)
    if (TOUCH) { g.restore(); return; }
    g.fillStyle = '#171019'; g.strokeStyle = '#8a7a6a'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(x + r - 16, y + r - 15, 24, 22, 5); g.fill(); g.stroke();
    g.font = 'bold 13px Consolas, monospace'; g.textAlign = 'center'; g.fillStyle = '#ffe3a0'; g.fillText('M', x + r - 4, y + r + 1);
    g.restore();
  }
  // Kẻ đang săn trong vòng 14 ô. Mỗi loại một dấu: đỏ Kẻ Điểm Danh, tím Tiếng gõ, xanh lơ Bóng trong gương, ô cam bác Vinh.
  const FOE_DOT = { ke: '#ff3a3a', blind: '#c77dff', mirror: '#5fe8ff', guard: '#ff9a1f' };
  function drawRadarFoes(now, sweep) {
    const { x, y, r } = RADAR, reach = 14, k = (r - 7) / reach, turn = Math.PI * 2;
    const foes = [stalker, twin, monster, guard].filter(Boolean).map(w => ({ w, x: w.x, y: w.y,
      kind: w === guard ? 'guard' : w.look === 'blind' || w.look === 'mirror' ? w.look : 'ke' }));
    // Ảo ảnh của Bóng trong gương cũng lên radar, để nó vẫn lừa được người chơi
    if (stalker && stalker.type === 'mirror' && stalker.hunting && tier() !== 'easy' && beam <= 0)
      foes.push({ w: stalker, x: 2 * player.x - stalker.x, y: 2 * player.y - stalker.y, kind: 'mirror' });
    for (const foe of foes) {
      const dx = foe.x - player.x, dy = foe.y - player.y;
      if (Math.hypot(dx, dy) > reach) continue;
      const px = x + dx * k, py = y + dy * k, angry = foe.w.hunting || foe.w === monster;
      const since = ((sweep - Math.atan2(dy, dx)) % turn + turn) % turn;   // tia quét qua bao lâu rồi
      g.globalAlpha = angry ? 1 : Math.max(.45, 1 - since / 5);
      g.fillStyle = FOE_DOT[foe.kind];
      if (foe.kind === 'guard') g.fillRect(px - 4.5, py - 4.5, 9, 9);
      else { g.beginPath(); g.arc(px, py, 5, 0, 7); g.fill(); }
      if (angry) {   // đã phát hiện bạn: vòng đỏ lan ra
        const pulse = (now % 600) / 600;
        g.strokeStyle = `rgba(255,60,60,${1 - pulse})`; g.lineWidth = 2;
        g.beginPath(); g.arc(px, py, 5 + pulse * 9, 0, 7); g.stroke();
      }
      g.globalAlpha = 1;
    }
  }
  function drawMiniMarks(x, left, top, scale, now) {
    x.fillStyle = '#ffd24a';
    for (const e of ents) if (targets.includes(e.id) && !e.quiet) {
      const r = Math.max(3, scale) + Math.sin(now / 200);
      x.fillRect(left + (e.x + .5) * scale - r / 2, top + (e.y + .5) * scale - r / 2, r, r);
    }
    x.fillStyle = '#ffffff';
    x.strokeStyle = '#2a7aff'; x.lineWidth = 2;
    x.beginPath(); x.arc(left + (player.x + .5) * scale, top + (player.y + .5) * scale, Math.max(4, scale * .8), 0, 7); x.fill(); x.stroke();
  }
  // Phím Tab: xem bản đồ trường cỡ lớn
  function showSchoolMap() {
    const p = openPanel('🗺 BẢN ĐỒ TRƯỜNG   ·   bấm M hoặc Tab để đóng');
    p.dataset.toggle = 'Tab';
    hubTabs(p, 'map');
    const scale = Math.min(660 / W(), 429 / H()), base = buildMini(scale);
    const c = document.createElement('canvas');
    c.width = base.width; c.height = base.height;
    c.style.cssText = 'width:100%;max-width:660px;display:block;margin:8px auto';
    const x = c.getContext('2d');
    x.drawImage(base, 0, 0);
    drawMiniMarks(x, 0, 0, scale, performance.now());
    p.appendChild(c);
    p.appendChild(mk('div', 'muted', 'Chấm trắng xanh: bạn · Ô vàng: mục tiêu · Ô đỏ: cửa đang khóa · Ô xanh lá: chỗ trốn'));
    addClose(p, closePanel);
  }

  // Manh mối phụ: không bắt buộc, kể thêm chuyện, ghi vào sổ tay
  function sideClue(e) {
    state.sides = state.sides || [];
    const fresh = !state.sides.includes(e.id);
    if (fresh) {
      state.sides.push(e.id);
      state.notes = state.notes || [];
      state.notes.push(`Manh mối phụ — ${e.name}: ${e.side}`);
      refreshHud();
    }
    say('', `🔎 ${e.name}\n${e.side}${fresh ? `\n(Manh mối phụ ${state.sides.length}/${Campus.SIDE_TOTAL})` : ''}`);
  }

  // ---------- Bạn đồng hành ----------
  function setCompanion(look, name) {
    if (!look) giveUpCaptive();
    comp = look ? { look, name, x: player.x, y: player.y, id: 'comp', lastWarn: 0 } : null;
  }
  function backOff() {
    if (!stalker) return;
    const t = farTile();
    if (t) [stalker.x, stalker.y] = t;
    stalker.stunned = performance.now() + 3000;
    stalker.memory = 0;
    stalker.lunge = null;
    twin = null; twinAt = 0;
    setHunting(false);
  }
  function loseCompanion() {
    if (cheat.god) return;
    SOUNDS.scare(); redFlash = 1;
    if (comp.shield) {
      comp.shield = false;
      toast(`${comp.name} vùng ra được nhờ hộp thuốc bạn đưa!`, 3500);
      backOff();
      return;
    }
    // Bị kéo đi: còn 25 giây để chạy tới kéo lại
    const zone = campusMode ? curZone : null;
    const spots = freeFloor(grid, (x, y) => (!zone || Campus.zoneAt(x, y) === zone) && dist({ x, y }) >= 4 && dist({ x, y }) <= 9
      && !!pathStep(player, { x, y }));
    if (!spots.length) { state.lost = [...(state.lost || []), comp.name]; toast(`${comp.name} bị kéo vào bóng tối!`, 4000); }
    else {
      const [x, y] = takeAny(spots);
      captive = { look: comp.look, name: comp.name, left: 25000 };
      ents.push({ id: 'captive', name: `${comp.name} (đang bị kéo đi!)`, look: comp.look, x, y, captive: true });
      toast(`${comp.name} bị kéo đi! Chạy tới và bấm E trong 25 giây!`, 4500);
    }
    comp = null;
    backOff();
  }
  function rescue(e) {
    ents = ents.filter(x => x !== e);
    comp = { look: captive.look, name: captive.name, x: player.x, y: player.y, id: 'comp', lastWarn: 0 };
    toast(`Bạn kéo ${captive.name} lại được!`, 3000);
    captive = null;
    SOUNDS.ok();
  }
  // Kỹ năng riêng của từng người (phím T)
  const SKILLS = {
    phu: ['Nghe ngóng', () => {
      if (!stalker && !guard) { toast('Phú: Im ắng lắm, chưa thấy gì.'); return false; }
      senseUntil = performance.now() + 7000;
      toast('Phú: Suỵt... nó ở đằng kia. (thấy được vị trí 7 giây)', 3000);
      return true;
    }],
    phuc: ['Cạy tủ', () => {
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'LCBDS'.includes((grid[player.y + dy] || '')[player.x + dx] || '#'))) {
        toast('Phúc: Đứng cạnh tủ, bàn hay buồng nào đó tao mới cạy được.'); return false;
      }
      const roll = rand();
      if (roll < .34 && (items().can || 0) < CAN_MAX) { items().can = (items().can || 0) + 1; toast('Phúc cạy ra được một lon rỗng 🥫.'); }
      else if (roll < .67) { items().med++; toast('Phúc cạy ra được một hộp thuốc 💊.'); }
      else { state.battery = Math.min(100, (state.battery ?? 0) + 40); toast('Phúc cạy ra được pin 🔋 (+40).'); }
      SOUNDS.open();
      return true;
    }],
    loc: ['Ném đá', () => {
      const threat = guard || stalker;
      if (!threat) { toast('Lộc: Có ai đâu mà dụ.'); return false; }
      const spots = freeFloor(grid, (x, y) => dist({ x, y }) >= 5 && Math.abs(x - threat.x) + Math.abs(y - threat.y) <= 11);
      if (!spots.length) { toast('Lộc: Không có chỗ ném.'); return false; }
      spots.sort((a, b) => dist({ x: b[0], y: b[1] }) - dist({ x: a[0], y: a[1] }));
      const [x, y] = spots[0];
      lure = { x, y, until: performance.now() + 5500 };
      SOUNDS.clang();
      toast('Lộc ném đá về phía xa. Đi ngay!', 2500);
      return true;
    }],
  };
  function skill() {
    if (!comp || !SKILLS[comp.look]) { toast('Không có ai đi cùng để nhờ.'); return; }
    const wait = Math.ceil((skillAt - performance.now()) / 1000);
    if (wait > 0) { toast(`${comp.name} cần nghỉ thêm ${wait} giây.`); return; }
    if (SKILLS[comp.look][1]()) skillAt = performance.now() + 25000;
  }
  function giveMed() {
    if (!comp) { toast('Không có ai đi cùng.'); return; }
    if (comp.shield) { toast(`${comp.name} đã có thuốc phòng thân.`); return; }
    if (!items().med) { toast('Không còn thuốc 💊 để đưa.'); SOUNDS.bad(); return; }
    items().med--;
    comp.shield = true;
    SOUNDS.ok();
    toast(`Bạn đưa thuốc cho ${comp.name}: nếu bị tóm, ${comp.name} sẽ thoát được một lần.`, 3500);
  }

  // ---------- Nín thở: bị lục chỗ trốn ----------
  // Bị lục chỗ trốn: mỗi lần một trò khác. bar = thanh lực, rings = vòng củ hành, arrows = bấm mũi tên.
  const BREATHS = ['bar', 'rings', 'arrows'];
  // Chỉnh cho người chơi khoảng 18 tuổi. Cặp số là [lần đầu, lần cuối]: lần sau khó hơn lần trước.
  // need: số lần phải trúng (mức Vừa thêm một từ đêm 5); spare: được sai mấy lần; ready: lúc chuẩn bị (ms); limit: hết giờ (ms)
  // half: nửa vùng xanh (vòng tròn thì tính theo cả vòng); ms: vạch chạy hết thanh, chấm chạy hết một vòng
  const BREATH = {
    easy: { need: 3, spare: 2, ready: 900, limit: 30000, bar: { half: [.15, .11], ms: [1500, 1200] }, rings: { half: [.1, .07], ms: [2100, 1600] }, arrows: { len: [3, 4, 5], each: 900 } },
    normal: { need: 3, spare: 1, ready: 800, limit: 22000, bar: { half: [.13, .09], ms: [1250, 950] }, rings: { half: [.085, .06], ms: [1750, 1350] }, arrows: { len: [4, 5, 6, 7], each: 650 } },
    nightmare: { need: 4, spare: 1, ready: 700, limit: 20000, bar: { half: [.11, .07], ms: [1000, 800] }, rings: { half: [.07, .05], ms: [1500, 1150] }, arrows: { len: [5, 6, 7, 8], each: 500 } },
  };
  let lastBreath = '';
  function startBreath(kind) {
    held.clear();
    const left = BREATHS.filter(b => b !== lastBreath);
    lastBreath = BREATHS.includes(kind) ? kind : left[rand() * left.length | 0];
    const rule = BREATH[tier()], need = rule.need + (tier() === 'normal' && nightNo() >= 5 ? 1 : 0);
    holding = { kind: lastBreath, rule, t: 0, wait: rule.ready, hits: 0, miss: 0, need, flash: 0, phase: 0, angle: -Math.PI / 2, mid: .5, half: 0 };
    nextStage();
    SOUNDS.knock(2);
  }
  // Độ khó tăng dần: k đi từ 0 (lần đầu) tới 1 (lần cuối)
  const breathK = () => (holding.need > 1 ? holding.hits / (holding.need - 1) : 1);
  const breathMix = ([first, last]) => first + (last - first) * breathK();
  function nextStage() {
    const h = holding;
    if (h.kind === 'bar') {
      h.half = breathMix(h.rule.bar.half);   // vùng xanh nhỏ dần, lần cuối bé nhất
      // Lần đầu ở giữa, sau đó lệch qua trái, phải
      h.mid = h.hits ? .5 + (h.mid < .5 ? 1 : h.mid > .5 ? -1 : rand() < .5 ? 1 : -1) * (.16 + rand() * (.3 - h.half - .02)) : .5;
    } else if (h.kind === 'rings') {
      h.half = breathMix(h.rule.rings.half);
      h.mid = rand() * Math.PI * 2;
    } else {
      const length = h.rule.arrows.len[h.hits];
      const names = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'];
      h.keys = Array.from({ length }, () => names[rand() * 4 | 0]);
      h.done = 0;
      h.limit = h.left = 1000 + length * h.rule.arrows.each;
    }
  }
  // Mỗi khung hình: vạch, chấm chạy (càng về sau càng nhanh) và đồng hồ
  function breathTick(dt) {
    const h = holding;
    h.flash *= .9 ** (dt * .03);   // chữ "Trúng rồi", "Trượt" còn lại đủ lâu để đọc
    if (h.wait > 0) { h.wait -= dt; return; }   // đang chuẩn bị: chưa chạy, chưa tính giờ
    h.t += dt;
    if (h.kind === 'bar') h.phase = (h.phase + dt / breathMix(h.rule.bar.ms)) % 2;
    else if (h.kind === 'rings') h.angle += (h.hits % 2 ? -1 : 1) * dt * Math.PI * 2 / breathMix(h.rule.rings.ms);
    else if ((h.left -= dt) <= 0) { breathResult(false); return; }
    if (h.t > h.rule.limit) endBreath(false);
  }
  const breathPos = () => (holding.phase < 1 ? holding.phase : 2 - holding.phase);   // chạy đều qua lại 0..1
  const breathGap = () => { const d = (holding.angle - holding.mid) % (Math.PI * 2); return Math.abs((d + Math.PI * 3) % (Math.PI * 2) - Math.PI); };
  function breathResult(good) {
    const h = holding;
    h.flash = good ? 1 : -1;
    if (good) { h.hits++; tone(330 + h.hits * 60, .2, 'sine', .08); } else { h.miss++; SOUNDS.bad(); }
    if (h.hits >= h.need) endBreath(true);
    else if (h.miss > h.rule.spare) endBreath(false);
    else if (good || h.kind === 'arrows') nextStage();
  }
  function breathPress() {
    if (holding.wait > 0) return;
    if (holding.kind === 'bar') breathResult(Math.abs(breathPos() - holding.mid) <= holding.half);
    else if (holding.kind === 'rings') breathResult(breathGap() <= holding.half * Math.PI * 2);
  }
  function breathArrow(code) {
    const h = holding, key = { KeyA: 'ArrowLeft', KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyD: 'ArrowRight' }[code] || code;
    if (h.kind !== 'arrows' || h.wait > 0) return;
    if (h.keys[h.done] !== key) { breathResult(false); return; }
    h.done++;
    SOUNDS.blip();
    if (h.done === h.keys.length) breathResult(true);
  }
  // Bốn nút mũi tên vẽ trên khung, bấm chuột hay chạm đều được
  const PAD_KEYS = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'];
  const padBox = i => ({ x: VW / 2 - 202 + i * 104, y: 412, w: 92, h: 82 });
  function breathPointer(ev) {
    if (holding.kind !== 'arrows') return breathPress();
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * VW, y = (ev.clientY - r.top) / r.height * 624;
    const i = PAD_KEYS.findIndex((_, n) => { const b = padBox(n); return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; });
    if (i >= 0) breathArrow(PAD_KEYS[i]);
  }
  function endBreath(ok) {
    holding = null;
    breathAfter = performance.now() + 7000;
    if (ok) { backOff(); toast('Tiếng bước chân xa dần... Nó không tìm thấy bạn.', 3000); return; }
    hidden = false;
    hurtUntil = 0;
    toast('Bạn thở hắt ra. Cánh tủ bật mở!', 2500);
    hurt();
  }
  function drawArrow(x, y, size, key, color) {
    g.save();
    g.translate(x, y);
    g.rotate({ ArrowUp: 0, ArrowRight: Math.PI / 2, ArrowDown: Math.PI, ArrowLeft: -Math.PI / 2 }[key]);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, -size); g.lineTo(size, 0); g.lineTo(size * .42, 0); g.lineTo(size * .42, size);
    g.lineTo(-size * .42, size); g.lineTo(-size * .42, 0); g.lineTo(-size, 0);
    g.closePath(); g.fill();
    g.restore();
  }
  function drawBreath() {
    const h = holding, cx = VW / 2, hot = h.flash > .1 ? '#6ada7a' : h.flash < -.1 ? '#c0282d' : '#2f9a5a';
    g.fillStyle = '#000000c8'; g.fillRect(0, 0, VW, 624);
    g.textAlign = 'center'; g.font = 'bold 20px "Segoe UI", sans-serif'; g.fillStyle = '#ffe3a0';
    g.fillText('Nó đang đứng ngay ngoài chỗ trốn. NÍN THỞ!', cx, 92);
    const how = { bar: 'Bấm E / Space khi vạch trắng nằm trong vùng xanh', rings: 'Bấm E / Space khi chấm trắng đi vào cung xanh',
      arrows: TOUCH ? 'Chạm các mũi tên theo đúng thứ tự' : 'Bấm các phím mũi tên theo đúng thứ tự' }[h.kind];
    g.font = '19px "Segoe UI", sans-serif'; g.fillStyle = '#f2e8d8';
    g.fillText(tx(how), cx, 124);
    g.font = '15px "Segoe UI", sans-serif'; g.fillStyle = '#b8aca0';
    g.fillText(`Trúng ${h.hits}/${h.need}  ·  còn được sai ${h.rule.spare - h.miss} lần`, cx, 150);
    const note = h.wait > 0 ? ['Chuẩn bị...', '#ffe3a0'] : h.flash > .25 ? ['Trúng rồi!', '#8af09a'] : h.flash < -.25 ? ['Trượt. Thử lại!', '#ff7a6a'] : null;
    if (note) { g.font = 'bold 22px "Segoe UI", sans-serif'; g.fillStyle = note[1]; g.fillText(note[0], cx, 182); }
    if (h.kind === 'bar') {
      const y = 330, w = 420, x = cx - w / 2;
      g.fillStyle = '#2a1e28'; g.fillRect(x, y, w, 30);
      g.fillStyle = hot; g.fillRect(x + w * (h.mid - h.half), y, w * h.half * 2, 30);
      g.fillStyle = '#ffffff'; g.fillRect(x + w * breathPos() - 3, y - 7, 6, 44);
    } else if (h.kind === 'rings') {
      // Củ hành: mỗi lớp một vòng, trúng thì chui vào lớp trong, nhỏ hơn và nhanh hơn
      const cy = 362, radius = i => 150 - i * (100 / Math.max(1, h.need - 1));
      g.lineWidth = 15;
      for (let i = 0; i < h.need; i++) {
        g.strokeStyle = i < h.hits ? '#1f4a30' : i === h.hits ? '#4a3648' : '#241a26';
        g.beginPath(); g.arc(cx, cy, radius(i), 0, Math.PI * 2); g.stroke();
      }
      const r = radius(h.hits), arc = h.half * Math.PI * 2;
      g.strokeStyle = hot; g.beginPath(); g.arc(cx, cy, r, h.mid - arc, h.mid + arc); g.stroke();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(cx + Math.cos(h.angle) * r, cy + Math.sin(h.angle) * r, 10, 0, Math.PI * 2); g.fill();
    } else {
      const n = h.keys.length, step = 62, start = cx - (n - 1) * step / 2;
      h.keys.forEach((key, i) => {
        g.fillStyle = i < h.done ? '#1f5a34' : i === h.done ? '#6a4a1a' : '#241a26';
        g.beginPath(); g.roundRect(start + i * step - 27, 215, 54, 54, 8); g.fill();
        drawArrow(start + i * step, 242, 17, key, i < h.done ? '#8af09a' : '#ffe3a0');
      });
      const w = 420, share = Math.max(0, h.left / h.limit);
      g.fillStyle = '#2a1e28'; g.fillRect(cx - w / 2, 300, w, 12);
      g.fillStyle = share < .3 ? '#ff4a3a' : '#ffb347'; g.fillRect(cx - w / 2, 300, w * share, 12);
      PAD_KEYS.forEach((key, i) => {
        const b = padBox(i);
        g.fillStyle = '#2a1820'; g.strokeStyle = h.flash < -.1 ? '#ff4a3a' : '#ffb347'; g.lineWidth = 2;
        g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 12); g.fill(); g.stroke();
        drawArrow(b.x + b.w / 2, b.y + b.h / 2, 24, key, '#ffe3a0');
      });
    }
  }


  let deadline = null;   // { box: { left }, label, done }
  function waitFor(ids, text, limit) {
    objBase = text;
    targets = ids;
    deadline = null;
    return new Promise((resolve, reject) => {
      const finish = v => { deadline = null; resolve(v); };
      waiting = { ids, resolve: finish, reject: err => { deadline = null; reject(err); } };
      if (limit) deadline = { box: limit, label: limit.label || 'Còn', done: () => { waiting = null; targets = []; objective(''); finish('timeout'); } };
      refreshObjective();
      if (ids.includes('push')) setTimeout(checkPlates, 50);   // có thể đã đẩy xong từ trước
    });
  }

  // ---------- Đẩy thùng, cầu dao, phòng bí mật ----------
  function checkPlates() {
    if (!waiting || !waiting.ids.includes('push')) return;
    const plates = ents.filter(e => e.plate);
    if (!plates.length || !plates.every(p => ents.some(b => b.push && b.x === p.x && b.y === p.y))) return;
    const { resolve } = waiting;
    waiting = null; targets = []; objective('');
    SOUNDS.ok();
    resolve('push');
  }
  function resetCrates() {
    for (const b of ents) if (b.push && b.home) [b.x, b.y] = b.home;
    SOUNDS.knock(2);
    toast('Đã kéo các thùng về chỗ cũ.');
  }
  function updateEnt(id, change) { const e = ents.find(x => x.id === id); if (e) Object.assign(e, change); }
  // Bật đèn một khu
  // zone = 'all': cả trường
  function lightZone(zone, lit = true) {
    for (const z of zone === 'all' ? Object.keys(Campus.ZONES) : [zone]) zoneNight[z] = !lit;
    if (!campusMode) return;
    bg = Sprites.campus(Story.MAPS, nightOf);
    if (zone === 'all' || curZone === zone) { night = !lit; if (!(stalker && stalker.hunting)) setMood(danger() ? 'night' : 'day'); }
    if (lit) flash = .6;
  }

  // Phòng bí mật sau kệ sách thư viện: mở khi đủ manh mối phụ. Cảnh đang chơi được giữ nguyên.
  let secretBack = null;
  // Có điện lại: phản diện tan biến, hết bị săn cho tới cảnh sau
  function calmDown() {
    huntZones = []; stalker = null; spawnAt = 0; hidden = false;
    calmThreats();
    redFlash = 0;
    setMood(night ? 'night' : 'day');
  }

  function openSecret() {
    if (captive) { toast('Cứu bạn trước đã!'); return; }
    const found = (state.sides || []).length;
    if (found < Campus.SIDE_TOTAL) {
      say('', `📚 Kệ sách này đặt lệch, có gió lạnh lùa ra từ khe phía sau.\nTrên gáy kệ khắc: "Ai nhớ đủ chuyện cũ thì được vào."\n(Manh mối phụ: ${found}/${Campus.SIDE_TOTAL} — đi khắp trường tìm thêm)`);
      return;
    }
    secretBack = { grid, bg, ents, campusMode, mapName, night, huntZones, targets, curZone, comp, guard, x: player.x, y: player.y };
    const first = !(state.flags && state.flags.secret);
    state.flags = state.flags || {};
    state.flags.secret = true;
    campusMode = false; mapName = 'secret'; grid = Story.MAPS.secret; night = false; curZone = null;
    bg = Sprites.map('secret', grid, false);
    ents = [
      { id: 'sletter', kind: 'paper', name: 'Lá thư trên bàn', x: 9, y: 5, on: 'D', line: Story.SECRET_LETTER },
      { id: 'sexit', kind: 'door', name: 'Quay ra', x: 9, y: 7, exit: true },
    ];
    if (first) ents.push(
      { id: 'sd1', kind: 'disk', name: 'Đĩa lưu', x: 5, y: 4, pickup: 'disk', flat: true },
      { id: 'sd2', kind: 'disk', name: 'Đĩa lưu', x: 12, y: 4, pickup: 'disk', flat: true },
      { id: 'sm', kind: 'med', name: 'Hộp thuốc', x: 5, y: 7, pickup: 'med', flat: true },
      { id: 'sb', kind: 'battery', name: 'Pin đèn', x: 12, y: 7, pickup: 'battery', flat: true });
    player.x = 9; player.y = 6;
    targets = []; huntZones = []; stalker = null; spawnAt = 0; guard = null; comp = null; miniBase = null;
    held.clear(); snapCamera(); objective('Phòng bí mật của thầy Nghĩa'); setMood('title'); SOUNDS.ok();
    toast('🔓 Kệ sách trượt sang một bên... Bạn đã tìm ra phòng bí mật!', 4000);
  }
  function leaveSecret() {
    const b = secretBack;
    secretBack = null;
    ({ grid, bg, ents, campusMode, mapName, night, huntZones, targets, curZone, comp, guard } = b);
    player.x = b.x; player.y = b.y;
    miniBase = null; held.clear(); snapCamera(); setMood(night ? 'night' : 'day'); refreshObjective(); SOUNDS.open();
  }

  // Trả về id vật đã chạm tới, hoặc null nếu bị bắt / hết giờ
  function chase({ from, ids, text, seconds = 30, speed = cfg().ke + 6 }) {
    return new Promise(resolve => {
      let left = seconds, tick;
      const before = wanted;
      setMood('chase');
      const finish = result => {
        clearInterval(tick); monster = null; waiting = null; targets = []; objective('');
        setMood(before);
        resolve(result);
      };
      monster = { x: from[0], y: from[1], next: performance.now() + 1500, speed, caught: () => { if (cheat.god) return; SOUNDS.scare(); finish(null); } };
      const show = () => objective(`${text} (${left}s)`);
      show();
      tick = setInterval(() => { if (busy() || cheat.god) return; if (--left <= 0) { SOUNDS.scare(); finish(null); } else show(); }, 1000);
      targets = ids;
      waiting = { ids, resolve: finish };
    });
  }

  const walkable = (x, y) => grid[y] && grid[y][x] === '.' && !ents.some(e => e.x === x && e.y === y && !e.flat && !(ignoreBars && e.bar));

  // Bước kế tiếp trên đường ngắn nhất từ a tới b (null nếu không có đường)
  let pathLength = 0;
  // monsterWay: đường của quái, phải vòng tránh phòng an toàn chứ không đi xuyên
  function pathStep(a, b, monsterWay) {
    const key = (x, y) => x + ',' + y, prev = new Map([[key(a.x, a.y), null]]);
    const queue = [[a.x, a.y]];
    while (queue.length) {
      const [x, y] = queue.shift();
      if (x === b.x && y === b.y) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (prev.has(key(nx, ny)) || !((walkable(nx, ny) && !(monsterWay && safeAt(nx, ny))) || (nx === b.x && ny === b.y))) continue;
        prev.set(key(nx, ny), [x, y]);
        queue.push([nx, ny]);
      }
    }
    let step = [b.x, b.y];
    if (!prev.has(key(...step))) return null;
    pathLength = 0;
    for (let p = step; prev.get(key(...p)); p = prev.get(key(...p))) pathLength++;
    while (prev.get(key(...step)) && key(...prev.get(key(...step))) !== key(a.x, a.y)) step = prev.get(key(...step));
    return step;
  }

  function monsterStep(now) {
    if (!monster || now < monster.next) return;
    monster.next = now + monster.speed;
    const step = pathStep(monster, player);
    if (!step) return;
    [monster.x, monster.y] = step;
    SOUNDS.step();
    if (monster.x === player.x && monster.y === player.y) { closePanel(); monster.caught(); }
  }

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
  const floorTiles = zone => {
    const out = [];
    grid.forEach((row, y) => [...row].forEach((c, x) => { if ((!zone || Campus.zoneAt(x, y) === zone) && walkable(x, y)) out.push([x, y]); }));
    return out;
  };
  // Ô xa người chơi nhưng vẫn trong cùng khu. Người chơi đang ở phòng an toàn thì đưa nó ra khu khác.
  const farTile = () => {
    const t = floorTiles(campusMode && !safeHere() ? curZone : null).filter(([x, y]) => Math.abs(x - player.x) + Math.abs(y - player.y) >= 8 && !safeAt(x, y));
    return t.length ? t[rand() * t.length | 0] : null;
  };
  // Người chơi có đang ở khu có quái không
  // Đã thức thì nó đi khắp trường, không chỉ quanh quẩn ở một khu
  const huntHere = () => huntZones.find(h => !h.zone || h.zone === curZone) || (campusMode ? huntZones[0] : undefined);
  // Chỗ nó hiện ra: đâu đó trong trường, không quá gần mà cũng không quá xa, và đi tới được chỗ người chơi
  const spawnTile = () => {
    if (!campusMode) return farTile();
    const t = floorTiles(null).filter(([x, y]) => { const d = Math.abs(x - player.x) + Math.abs(y - player.y); return d >= 10 && d <= 24 && !safeAt(x, y); });
    for (let i = 0; i < 8 && t.length; i++) {
      const [x, y] = takeAny(t);
      if (pathStep({ x, y }, player)) return [x, y];
    }
    return farTile();
  };
  // Đi tuần: hơn nửa số lần mò về khu người chơi đang đứng, còn lại sang một khu bất kỳ
  const roamGoal = () => {
    let zone = null;
    if (campusMode) {
      const all = Object.keys(Campus.ZONES);
      zone = rand() < .55 ? curZone : all[rand() * all.length | 0];
      if (zone === 'room' && !huntZones.some(h => h.zone === 'room')) zone = 'nhaxe';
    }
    const t = floorTiles(zone);
    return t[rand() * t.length | 0];
  };
  let hidSpot = null;   // đang núp trong chỗ trốn nào (null = nép tạm cạnh đồ đạc)
  const canHide = () => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'LDBMGPSHC'.includes((grid[player.y + dy] || '')[player.x + dx] || '#'));

  function setHunting(on) {
    if (!stalker || stalker.hunting === on) return;
    stalker.hunting = on;
    setMood(on ? 'chase' : 'night');
    if (on && stalker.type === 'blind') toast('NÓ NGHE THẤY BẠN! Đứng im, đi chậm, hoặc trốn (E cạnh kệ sách).');
    else if (on && stalker.type === 'mirror') toast('Bóng trong gương đang tiến lại! Quay mặt nhìn thẳng vào nó.');
    else if (on) toast('NÓ THẤY BẠN! Giữ Shift để chạy, hoặc bấm E cạnh tủ/bàn để trốn!');
  }

  function stalkerStep(now) {
    if (monster) return;   // đang có màn rượt đuổi theo kịch bản
    const here = huntHere();
    // Đã ra khỏi khu có quái và nó không còn đuổi thì nó biến mất
    if (stalker && !here && !stalker.hunting) { stalker = null; spawnAt = 0; return; }
    if (!stalker) {
      twin = null; twinAt = 0;
      if (!here) { spawnAt = 0; return; }
      if (!spawnAt) { spawnAt = now + huntDelay(); huntType = here.type; return; }
      if (now > spawnAt) {
        spawnAt = 0;
        const t = spawnTile();
        if (t) {
          stalker = { x: t[0], y: t[1], next: now + (hard() ? 500 : 900), hunting: false, stunned: 0, goal: null, type: huntType, look: huntType };
          SOUNDS.knock(3);
          if (nightNo() >= 3) setTimeout(() => toast('Nó nhanh hơn đêm trước... và đã biết lục chỗ trốn.', 3200), 4700);
          toast({ ke: 'Cộc... cộc... cộc... Có thứ gì đang đi quanh trường.',
            blind: 'Tiếng gõ... Thứ không có mắt đang đi khắp trường, lần theo tiếng bước chân. Đừng chạy!',
            mirror: 'Mặt gương nứt ra... Bóng trong gương đã bước ra ngoài. Giữ C để đi lùi mà vẫn nhìn nó.' }[huntType], 4500);
        }
      }
      return;
    }
    if (stalker.lunge) { lungeStep(now); return; }
    if (now < stalker.next) return;
    if (now < stalker.stunned) { stalker.next = now + 200; return; }
    const d = dist(stalker), running = now - lastRun < 500, type = stalker.type;
    // Kẻ Điểm Danh: nhìn thấy trong 5 ô, nghe tiếng chạy trong 9 ô
    // Tiếng gõ (mù): chỉ nghe tiếng chạy trong 10 ô, tiếng bước đi trong 3 ô
    // Bóng trong gương: luôn đuổi, nhưng đứng im khi bạn nhìn thẳng vào nó
    let aware;
    // Từ mức Vừa, Tiếng gõ nghe được cả hơi thở khi ở sát
    if (type === 'blind') aware = !hidden && ((running && d <= 10) || (now - lastStep < 350 && d <= 3) || d <= (tier() === 'easy' ? 1 : 2));
    else if (type === 'mirror') aware = !hidden && d <= 12;
    else aware = !hidden && (d <= cfg().sight || (running && d <= cfg().sight + 4));
    const distracted = type !== 'mirror' && d > 1 && lured(stalker, now, 14);
    if (distracted) { aware = false; stalker.memory = 0; }
    // Đã thấy bạn thì còn đuổi thêm một lúc, kể cả sang khu khác
    if (aware && type !== 'mirror') stalker.memory = now + (type === 'blind' ? cfg().memory / 2 : cfg().memory);
    if (safeHere()) { aware = false; stalker.memory = 0; }
    const chasing = aware || (!hidden && !distracted && now < (stalker.memory || 0));
    setHunting(chasing);
    // Chiêu tắt đèn pin
    if (chasing && d <= 5 && now > snuffReady && rand() < .3) {
      snuffUntil = now + cfg().snuff;
      snuffReady = now + cfg().snuffEvery;
      SOUNDS.bad();
      toast('Đèn pin phụt tắt!', 2200);
    }
    if (chasing && type === 'ke' && startLunge(now, d)) return;
    if (distracted) {
      stalker.next = now + 380;
      const to = pathStep(stalker, lure, true);
      if (to && !(to[0] === player.x && to[1] === player.y)) [stalker.x, stalker.y] = to;
      return;
    }
    if (type === 'mirror' && aware) {
      const [fx, fy] = player.dir;
      // Chỉ đứng im khi ở đủ gần để bạn thật sự nhìn thấy nó
      if (d <= 8 && fx * (stalker.x - player.x) + fy * (stalker.y - player.y) > 0) { stalker.next = now + 120; stalker.frozen = true; return; }
    }
    stalker.frozen = false;
    stalker.next = now + (stalker.hunting ? cfg()[type] : cfg().patrol * evolve());
    let step;
    if (stalker.hunting) {
      step = pathStep(stalker, player, true);
      const around = step ? pathLength : Infinity;
      if (ents.some(e => e.bar)) {   // thùng chắn: đi vòng quá xa (hoặc hết đường) thì đập
        ignoreBars = true;
        const through = pathStep(stalker, player, true);
        ignoreBars = false;
        if (through && around - pathLength > 6) {
          step = through;
          const bar = ents.find(e => e.bar && e.x === step[0] && e.y === step[1]);
          if (bar) {
            stalker.next = now + 800;
            SOUNDS.knock(1);
            if (++bar.hits >= 3) { ents = ents.filter(e => e !== bar); toast('RẦM! Nó đã phá thùng chắn.', 2200); }
            return;
          }
        }
      }
    }
    else {
      if (!stalker.goal || (stalker.goal[0] === stalker.x && stalker.goal[1] === stalker.y) || rand() < .008) stalker.goal = roamGoal();
      step = pathStep(stalker, { x: stalker.goal[0], y: stalker.goal[1] }, true);
      if (step && step[0] === player.x && step[1] === player.y) step = null;   // đi tuần không đụng chỗ trốn
    }
    if (!step || safeAt(...step) || ents.some(e => e.bar && e.x === step[0] && e.y === step[1])) { stalker.goal = null; return; }
    [stalker.x, stalker.y] = step;
    SOUNDS.step();
    if (stalker.x === player.x && stalker.y === player.y) hurt();
    else if (comp && !hidden && stalker.x === comp.x && stalker.y === comp.y) loseCompanion();
    if (comp && !stalker.hunting && d <= 6 && now - comp.lastWarn > 9000) {
      comp.lastWarn = now;
      toast(`${comp.name}: Suỵt... có thứ gì đang tới gần.`, 2500);
    }
  }

  // Chiêu lao tới (từ mức Vừa): co người báo trước rồi phóng thẳng. Bước sang ngang là né được.
  function startLunge(now, d) {
    const s = stalker, dx = player.x - s.x, dy = player.y - s.y;
    if (!cfg().lunge || now < lungeReady || (dx && dy) || d < 3 || d > 5) return false;
    const dir = [Math.sign(dx), Math.sign(dy)];
    for (let k = 1; k < d; k++) if (!walkable(s.x + dir[0] * k, s.y + dir[1] * k)) return false;
    s.lunge = { dir, left: d + 1, dashing: false };
    s.next = now + 750;
    lungeReady = now + cfg().lunge;
    if (audio) voice({ type: 'sawtooth', from: 180, to: 900, vol: .12, attack: .5, dur: .85, filter: 900, q: 2 });
    toast('Nó co người lại... BƯỚC SANG BÊN!', 1500);
    return true;
  }
  function lungeStep(now) {
    const s = stalker, l = s.lunge;
    if (hidden || now < s.stunned) { s.lunge = null; return; }
    if (now < s.next) return;
    const x = s.x + l.dir[0], y = s.y + l.dir[1];
    if (l.left > 0 && walkable(x, y) && !safeAt(x, y)) {
      l.left--; l.dashing = true;
      s.x = x; s.y = y; s.next = now + 75;
      if (x === player.x && y === player.y) { s.lunge = null; hurt(); }
      else if (comp && !hidden && x === comp.x && y === comp.y) loseCompanion();
      return;
    }
    s.lunge = null;
    s.next = now + 850;   // lỡ đà, đứng khựng một lúc
  }

  // Mức Ác mộng, từ đêm 4: thêm một bóng thứ hai, chậm hơn một chút
  function twinStep(now) {
    if (!stalker || tier() !== 'nightmare' || nightNo() < 4) { twin = null; return; }
    if (!twin) {
      if (!twinAt) twinAt = now + 9000;
      else if (now > twinAt) {
        const t = spawnTile();
        if (t) { twin = { x: t[0], y: t[1], next: now + 900, stunned: 0, goal: null, type: stalker.type, look: stalker.type }; twinAt = 0; SOUNDS.knock(2); toast('...Có tới HAI đứa.', 3000); }
      }
      return;
    }
    if (now < twin.next || now < twin.stunned) return;
    const chasing = !hidden && !safeHere() && dist(twin) <= cfg().sight;
    twin.hunting = chasing;
    twin.next = now + (chasing ? cfg()[twin.type] + 6 : cfg().patrol * 1.2);
    if (chasing && twin.type === 'mirror' && dist(twin) <= 8 && player.dir[0] * (twin.x - player.x) + player.dir[1] * (twin.y - player.y) > 0) return;
    let step;
    if (chasing) step = pathStep(twin, player, true);
    else {
      if (!twin.goal || (twin.goal[0] === twin.x && twin.goal[1] === twin.y)) twin.goal = roamGoal();
      step = pathStep(twin, { x: twin.goal[0], y: twin.goal[1] }, true);
      if (step && step[0] === player.x && step[1] === player.y) step = null;
    }
    if (!step || safeAt(...step) || ents.some(e => e.bar && e.x === step[0] && e.y === step[1]) || (step[0] === stalker.x && step[1] === stalker.y)) { twin.goal = null; return; }
    [twin.x, twin.y] = step;
    if (twin.x === player.x && twin.y === player.y) hurt(twin);
    else if (comp && !hidden && twin.x === comp.x && twin.y === comp.y) loseCompanion();
  }

  function hurt(by) {
    if (cheat.god) return;
    const now = performance.now(), who = by || stalker;
    if (now < hurtUntil || !who) return;
    hurtUntil = now + 1500;
    if (stalker) { stalker.memory = 0; stalker.lunge = null; }
    state.hp = Math.max(0, (state.hp ?? 100) - cfg().dmg);
    if (state.hp <= 0 && !(waiting && waiting.reject)) state.hp = 1;
    redFlash = 1;
    SOUNDS.scare();
    refreshHud();
    // Nó lùi vào bóng tối rồi quay lại sau
    const t = farTile();
    if (t) [who.x, who.y] = t;
    who.stunned = now + 3000;
    setHunting(false);
    if (state.hp > 0) {
      held.clear();
      jumpscare(900).then(() => toast(`Một luồng lạnh buốt... thoáng thấy một căn kho tối. Máu còn ${state.hp} (Q: dùng thuốc).`, 3200));
      return;
    }
    caughtBy = who.type || 'ke';
    stalker = null; spawnAt = 0; calmThreats();
    const { reject } = waiting;
    waiting = null; targets = []; objective('');
    reject(new Error('GAMEOVER'));
  }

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
    if ((state.battery ?? 0) < 25) { toast('Pin yếu! Tìm pin đèn 🔋 để sạc.'); SOUNDS.bad(); return; }
    state.battery -= 25;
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
      s.stunned = performance.now() + 3500;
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
    if (dist(guard) <= 1) return true;
    const [dx, dy] = guard.dir;
    let x = guard.x, y = guard.y;
    for (let k = 1; k <= cfg().eye; k++) {
      x += dx; y += dy;
      if (!grid[y] || '#LBDG'.includes(grid[y][x])) return false;
      if (x === player.x && y === player.y) return true;
    }
    return false;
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
    hidSpot = spot;
    if (stalker) stalker.sawHide = stalker.hunting;
    if (comp) [comp.x, comp.y] = [player.x, player.y];   // bạn đồng hành nấp cùng chỗ
    SOUNDS.open();
    setHunting(false);
    toast(spot ? `Bạn chui vào ${spot.name.toLowerCase()}... (bấm E hoặc di chuyển để ra)` : 'Bạn nín thở nép vào chỗ tối... (bấm E hoặc di chuyển để ra)');
  }

  // ---------- Thanh đồ nhanh (1-4 chọn, F dùng) ----------
  let slot = 0, barSig = '', barBox = null;
  const slotList = () => {
    if (sonar) return [{ icon: '✊', name: 'Gõ tường', info: '', use: knockWall }];
    const wait = Math.ceil((skillAt - performance.now()) / 1000), meds = items().med || 0, cans = items().can || 0;
    return [
      { icon: '🔦', name: 'Đèn', info: String(state.battery ?? 0), empty: (state.battery ?? 0) < 25, use: flashlight },
      { icon: '💊', name: 'Thuốc', info: `×${meds}`, empty: !meds, use: heal },
      { icon: '🥫', name: 'Lon', info: `×${cans}`, empty: !cans, use: throwCan },
      { icon: '👥', name: comp ? comp.name : 'Bạn', info: !comp ? '-' : wait > 0 ? `${wait}s` : 'sẵn', empty: !comp || wait > 0,
        use: () => (comp ? skill() : toast('Chưa có ai đi cùng.')) },
    ];
  };
  function useSlot() {
    const list = slotList();
    (list[slot] || list[0]).use();
  }
  function pickSlot(i) {
    if (i >= slotList().length) return;
    slot = i;
    SOUNDS.blip();
  }
  function updateHotbar() {
    if (!barBox) {
      barBox = mk('div');
      barBox.id = 'hotbar';
      $('wrap').append(barBox);
    }
    const show = !menuMode && !cutscene && !advance && !holding && $('panel').style.display !== 'block' && $('screen').style.display !== 'flex';
    const list = show ? slotList() : [], on = Math.min(slot, list.length - 1);
    const sig = JSON.stringify([show, on, list.map(s => [s.icon, s.name, s.info, !!s.empty])]);
    if (sig === barSig) return;
    barSig = sig;
    barBox.textContent = '';
    barBox.style.display = show ? 'flex' : 'none';
    list.forEach((s, i) => {
      const b = mk('button', (i === on ? 'on' : '') + (s.empty ? ' empty' : ''));
      b.type = 'button';
      b.title = `${s.name} (phím ${i + 1})`;
      b.append(mk('b', '', String(i + 1)), mk('i', '', s.icon), mk('span', '', `${s.name.slice(0, 8)} ${s.info}`));
      b.onclick = () => { b.blur(); if (busy()) return; if (i === on) useSlot(); else pickSlot(i); };
      barBox.append(b);
    });
    if (show) barBox.append(mk('span', 'use', 'F: dùng'));
  }
  // Nút E khi không có gì để xem ngay trước mặt: tự chọn việc hợp với tình huống. Trả về [nhãn, việc làm].
  const inkNear = () => (state.inv || []).includes('uvlamp') && waiting && waiting.ids.includes('uv') && ents.some(e => e.uv && dist(e) <= 3);
  function smartAction() {
    if (hero !== 'huy' || menuMode || hidden || monster) return null;
    if (inkNear()) return ['Soi đèn tím', flashlight];
    if (danger() && canHide()) return ['Trốn', () => hide(null)];
    const now = performance.now();
    if (stalker && dist(stalker) <= 4 && canSee(player, stalker) && now > stalker.stunned && now >= snuffUntil && (state.battery ?? 0) >= 25) return ['Rọi đèn làm choáng', flashlight];
    if ((state.hp ?? 100) <= 40 && items().med > 0) return ['Uống thuốc', heal];
    if (stalker && stalker.hunting && stalker.type !== 'mirror' && dist(stalker) <= 8 && items().can > 0 && !flying) return ['Ném lon dụ nó đi', throwCan];
    return null;
  }

  // Chữ cho nút hành động: việc sẽ làm nếu bấm lúc này ('' = không có gì)
  function actionLabel() {
    if (inkNear()) return 'Soi đèn tím';
    const e = nearby();
    const usable = e && (e.captive || e.shortcut || e.bar || e.pickup || e.save || e.lock || e.side || e.line || e.exit || e.secret || e.reset || (e.hide && danger()) || targets.includes(e.id));
    if (!usable) return (smartAction() || [''])[0];
    return e.hide ? 'Trốn' : e.captive ? 'Kéo lại!' : e.shortcut ? 'Rút then' : e.bar ? 'Dẹp đi' : e.pickup ? 'Nhặt' : e.save ? 'Máy tính' : e.lock ? 'Mở khóa' : e.reset ? 'Đặt lại thùng'
      : e.exit ? 'Ra ngoài' : e.lever ? 'Gạt cầu dao' : e.hiding ? 'Thì thầm' : e.line && !e.kind ? 'Nói chuyện' : 'Xem';
  }

  function interact() {
    if (busy()) return;
    if (hidden) { hidden = false; toast('Bạn rời chỗ trốn.'); return; }
    const e = nearby();
    if (inkNear()) { flashlight(); return; }
    if (e && e.captive) { rescue(e); return; }
    if (e && e.shortcut) { openShortcut(e); return; }
    if (e && e.bar) { ents = ents.filter(x => x !== e); SOUNDS.open(); toast('Bạn dẹp thùng sang bên.'); return; }
    if (e && e.pickup) { pickup(e); return; }
    if (e && e.exit) { leaveSecret(); return; }
    if (e && e.secret) { openSecret(); return; }
    if (e && e.reset) { resetCrates(); return; }
    if (e && e.save) { pcMenu(e); return; }
    if (e && e.lock) { unlockDoor(e); return; }
    if (e && e.side) { sideClue(e); return; }
    if (e && e.lever && !(waiting && waiting.ids.includes(e.id))) { toast('Cầu dao. Lúc này chưa cần đụng tới.', 2000); return; }
    if (e && e.hide) {
      if (danger()) hide(e); else toast(`${e.name}: trốn được ở đây khi trời tối.`, 2200);
      return;
    }
    if (!e || (!(waiting && waiting.ids.includes(e.id)) && !e.line)) {
      const act = smartAction();
      if (act) act[1]();
      return;
    }
    if (waiting && waiting.ids.includes(e.id)) {
      const { resolve } = waiting;
      waiting = null; targets = []; objective('');
      resolve(e.id);
    } else if (e.line && !monster) {
      if (e.kind) {   // giấy ghi chú: lưu vào sổ tay để xem lại
        const note = `${e.name}: ${e.line}`;
        state.notes = state.notes || [];
        if (!state.notes.includes(note)) { state.notes.push(note); refreshHud(); }
      }
      say(e.name, e.line, e.look || e.id);
    }
  }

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

  // ---------- Điều khiển cảm ứng: cần gạt nổi bên trái, nút bên phải ----------
  const REACH = 50;   // cần gạt đi xa nhất; đẩy quá 1,2 lần là chạy
  let pads = null, stick = null, padSig = '';
  function setupTouch() {
    if (!TOUCH) return;
    document.body.classList.add('touch');
    const box = mk('div');
    box.id = 'touch';
    const button = (id, text, press) => {
      const b = mk('button', 'tc', text);
      b.id = id;
      b.type = 'button';
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); press(); });
      box.append(b);
      return b;
    };
    const free = fn => () => { if (!busy() && !menuMode) fn(); };
    pads = {
      act: button('tc-act', '', () => { if (holding) breathPress(); else if (advance) advance(); else if (!busy() && !menuMode) interact(); }),
      use: button('tc-use', 'Dùng', free(useSlot)),
      back: button('tc-back', 'Đi lùi', () => { cDown = !cDown; }),
      give: button('tc-give', 'Đưa thuốc', free(giveMed)),
      menu: button('tc-menu', '☰', free(pauseMenu)),
      full: button('tc-full', '⛶', () => {}),
    };
    // Trình duyệt chỉ cho mở toàn màn hình từ sự kiện click. iPhone không cho: chỉ cách thêm vào màn hình chính.
    pads.full.onclick = () => {
      const entering = goFull();
      if (entering) entering.catch(() => { if (IOS) installHelp(); });
      else installHelp();
    };
    // Máy cho toàn màn hình: đang cầm dọc thì một cái chạm là vào và tự xoay ngang
    if (document.documentElement.requestFullscreen && !IOS && !APP)
      $('rotate').lastElementChild.textContent = 'Chạm vào đây để chơi toàn màn hình, hoặc xoay ngang điện thoại';
    // iPhone không cho trang web tự vào toàn màn hình: chỉ cách cài ngay lần đầu vào
    if (IOS && !APP && !document.documentElement.requestFullscreen) {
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
    pads.base = mk('div');
    pads.base.id = 'tc-stick';
    pads.base.append(pads.knob = mk('i'));
    box.append(pads.base);
    document.body.append(box);
    // Chữ nhắc phím nằm trong bảng, màn hình, thanh trên: đổi ngay khi vừa hiện ra
    const retext = node => {
      if (node.nodeType === 3) { const t = tx(node.data); if (t !== node.data) node.data = t; }
      else for (const child of node.childNodes) retext(child);
    };
    new MutationObserver(list => {
      for (const m of list) if (m.type === 'characterData') retext(m.target); else m.addedNodes.forEach(retext);
    }).observe($('wrap'), { childList: true, subtree: true, characterData: true });

    addEventListener('pointerdown', ev => {
      if (stick || menuMode || busy() || ev.clientX > innerWidth / 2 || ev.target.closest('button, input, #panel, #screen, #box, #dbg, #scare')) return;
      stick = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, at: performance.now(), moved: false, code: null, run: false, from: ev };
      pads.base.style.left = `${ev.clientX}px`;
      pads.base.style.top = `${ev.clientY}px`;
      pads.base.style.display = 'block';
      pads.knob.style.transform = '';
    });
    addEventListener('pointermove', ev => {
      if (!stick || ev.pointerId !== stick.id) return;
      const dx = ev.clientX - stick.x, dy = ev.clientY - stick.y, far = Math.hypot(dx, dy);
      const k = far > REACH ? REACH / far : 1;
      pads.knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      const code = far < 14 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp');
      if (code) stick.moved = true;
      stick.run = far > REACH * 1.2;
      shiftDown = stick.run;
      pads.base.classList.toggle('run', stick.run);
      if (code === stick.code) return;
      if (stick.code) held.delete(stick.code);
      stick.code = code;
      if (!code) return;
      held.add(code);
      const now = performance.now();
      if (busy()) return;
      if (now - lastMove >= stepWait()) stepByKey(code, now); else queued = code;
    });
    const lift = ev => {
      if (!stick || ev.pointerId !== stick.id) return;
      const { moved, at, from } = stick;
      dropStick();
      // Chạm nhanh không kéo vào khung game: xem, nói chuyện, đi một ô như trước
      if (ev.type === 'pointerup' && !moved && performance.now() - at < 300 && from.target === cv) tapAt(from);
    };
    addEventListener('pointerup', lift);
    addEventListener('pointercancel', lift);
    addEventListener('blur', () => stick && dropStick());
  }
  const INSTALL_SEEN = 'songhan-ios-help';
  function installHelp() {
    if ($('install')) return;
    const box = mk('div');
    box.id = 'install';
    const card = mk('div');
    card.append(mk('b', '', 'Chơi toàn màn hình trên iPhone'));
    for (const line of ['iPhone không cho trang web tự phóng to. Cài một lần, từ đó mở là toàn màn hình.', '1. Mở game bằng Safari (đang ở trong Zalo, Messenger thì bấm ⋯ rồi mở bằng trình duyệt).', '2. Bấm nút Chia sẻ (ô vuông có mũi tên lên).', '3. Chọn "Thêm vào MH chính", rồi "Thêm".', '4. Mở game từ biểu tượng Bảy Đêm và xoay ngang.',
      'Lưu ý: bản lưu trong biểu tượng tách riêng với bản lưu trong Safari. Nên cài trước khi chơi.']) card.append(mk('p', '', line));
    const close = mk('button', '', 'Đã hiểu');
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
    if (!TOUCH || innerWidth <= innerHeight) return;   // cầm dọc đã có màn nhắc xoay
    const css = getComputedStyle(document.documentElement), inset = name => parseFloat(css.getPropertyValue(name)) || 0;
    const width = Math.min(1700, Math.max(960, Math.ceil(624 * innerWidth / innerHeight)));   // 1700: iPhone lớn còn thanh Safari rất dẹt
    const scale = Math.min(innerWidth / width, innerHeight / 624);
    setView(width);
    const wrap = $('wrap'), edge = Math.max(8, inset('--sar') - 12);   // khoảng cách nút tới mép phải, khớp CSS
    wrap.style.width = `${width}px`;
    document.documentElement.style.setProperty('--scale', scale);
    SAFE.l = inset('--sal') / scale;
    SAFE.r = inset('--sar') / scale;
    SAFE.b = inset('--sab') / scale;
    SAFE.act = (edge + 86 + 8) / scale;
    for (const [name, value] of [['--il', SAFE.l], ['--ir', SAFE.r], ['--ib', SAFE.b], ['--act', SAFE.act], ['--tr', (edge + 104) / scale]])
      wrap.style.setProperty(name, `${Math.round(value)}px`);
    RADAR.r = 60;   // màn nhỏ: radar to hơn để còn nhận ra các chấm
    RADAR.x = width - SAFE.act - 70;
    RADAR.y = 548 - SAFE.b;
    if (grid && player) snapCamera();
  }
  function dropStick() {
    if (stick.code) held.delete(stick.code);
    stick = null;
    shiftDown = false;
    pads.base.style.display = 'none';
  }
  // Mỗi khung hình: nút nào hiện, chữ gì. Chỉ đụng vào trang khi có thay đổi.
  function updateTouch() {
    if (!pads) return;
    if (stick && menuMode) dropStick();
    if (dbgButton) dbgButton.style.display = holding ? 'none' : '';   // màn nhỏ: nút debug đè lên chữ nín thở
    if (stick && stick.code && !busy()) { held.add(stick.code); shiftDown = stick.run; }   // sang cảnh mới vẫn đi tiếp
    const shown = id => $(id).style.display !== 'none' && $(id).style.display !== '';
    const play = !menuMode && !shown('screen') && !shown('scare') && !dbgOpen();
    const free = play && !busy();
    const mirror = free && [stalker, twin].some(w => w && w.type === 'mirror');
    if (!mirror && cDown && play) cDown = false;
    const label = holding ? 'Nín thở' : advance ? 'Tiếp' : !free ? '' : hidden ? 'Ra' : actionLabel();
    const item = free ? slotList()[slot] || slotList()[0] : null;
    const view = {
      act: play && !shown('panel') && (!!advance || (!!holding && holding.kind !== 'arrows') || (free && !cutscene)),
      use: free && !hidden, back: mirror, menu: free,
      give: free && hero === 'huy' && !!comp && !comp.shield && (items().med || 0) > 0,
      full: !APP && !document.fullscreenElement && (IOS || !!document.documentElement.requestFullscreen) && (menuMode || free) && !(shown('screen') && $('screen').dismiss),
    };
    const sig = JSON.stringify([view, label, item && item.icon, cDown]);
    if (sig === padSig) return;
    padSig = sig;
    for (const [key, on] of Object.entries(view)) pads[key].style.display = on ? 'flex' : 'none';
    pads.act.textContent = label || '✋';
    pads.act.classList.toggle('idle', !label);
    pads.use.textContent = item ? `${item.icon} Dùng` : 'Dùng';
    pads.back.classList.toggle('on', cDown);
  }

  // Đang chạy không, và bước kế tiếp phải cách bước trước bao lâu (máu thấp thì chậm lại)
  const sprinting = () => shiftDown && !exhausted && held.size > 0;
  const stepWait = () => (sprinting() ? RUN_MS * (weak() ? 1.08 : 1) : WALK_MS * (weak() ? 1.2 : 1)) * (cheat.fast ? .5 : 1);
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
      stamina = Math.max(0, stamina - 4);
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
  const OPAQUE = '#LBSGW';
  const opaque = (x, y) => { const row = grid[y]; return !row || x < 0 || x >= row.length || OPAQUE.includes(row[x]); };
  // Tia sáng từ (x, y) tính bằng ô, theo góc a: đi được bao nhiêu ô trước khi đụng vật chắn
  function castRay(x, y, a, max) {
    const dx = Math.cos(a) || 1e-9, dy = Math.sin(a) || 1e-9;
    let tx = Math.floor(x), ty = Math.floor(y);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy);
    let mx = (dx > 0 ? tx + 1 - x : x - tx) * ddx, my = (dy > 0 ? ty + 1 - y : y - ty) * ddy;
    for (;;) {
      let d;
      if (mx < my) { d = mx; mx += ddx; tx += sx; } else { d = my; my += ddy; ty += sy; }
      if (d > max) return max;
      if (opaque(tx, ty)) return Math.min(max, d + .7);   // lấn vào mặt tường một chút để vẫn thấy tường
    }
  }
  // Vẽ đường viền vùng nhìn thấy quanh điểm (cx, cy) của khung vẽ; ox, oy là độ lệch camera
  function sightPath(ctx, cx, cy, ox, oy, max = 14) {
    const wx = (cx + ox) / T, wy = (cy + oy) / T, rays = 540;
    ctx.beginPath();
    for (let i = 0; i < rays; i++) {
      const a = i / rays * Math.PI * 2, d = castRay(wx, wy, a, max) * T;
      ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    }
    ctx.closePath();
  }
  // Có đường nhìn thẳng từ ô a tới ô b không
  function canSee(a, b) {
    const x = a.x + .5, y = a.y + .5, dx = b.x + .5 - x, dy = b.y + .5 - y, steps = Math.ceil(Math.hypot(dx, dy) * 8);
    for (let i = 1; i < steps; i++) {
      const px = Math.floor(x + dx * i / steps), py = Math.floor(y + dy * i / steps);
      if (px === Math.floor(b.x + .5) && py === Math.floor(b.y + .5)) return true;
      if (opaque(px, py) && !(px === Math.floor(a.x + .5) && py === Math.floor(a.y + .5))) return false;
    }
    return true;
  }

  // Che những ô trong vòng sáng mà mắt không nhìn tới được (phòng bên kia tường).
  // Mặt tường, tủ, kệ sát chỗ nhìn thấy vẫn hiện, nên vòng sáng không bị cắt méo.
  const LOOKS = [[0, 0], [-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]];
  // Mặt nạ bóng: mỗi ô chỉ 3 x 3 điểm, phóng to lên thì mép tự mềm.
  // Đừng dùng filter blur ở đây: trình duyệt làm mờ lại cả khung cho từng ô một, giật hẳn.
  const MASK = 3, mask = document.createElement('canvas');
  mask.width = mask.height = 48 * MASK;
  const mx = mask.getContext('2d');
  function shadeUnseen(cx, cy, ox, oy, r) {
    const me = { x: (cx + ox) / T - .5, y: (cy + oy) / T - .5 };
    const x0 = Math.floor((cx + ox - r) / T), x1 = Math.floor((cx + ox + r) / T);
    const y0 = Math.floor((cy + oy - r) / T), y1 = Math.floor((cy + oy + r) / T);
    const seen = new Map();
    const floorSeen = (x, y) => {
      const k = x + ',' + y;
      if (!seen.has(k)) seen.set(k, !opaque(x, y) && LOOKS.some(([dx, dy]) => canSee(me, { x: x + dx, y: y + dy })));
      return seen.get(k);
    };
    const around = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    mx.clearRect(0, 0, mask.width, mask.height);
    mx.fillStyle = '#010104fd';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let show = floorSeen(x, y);
      if (!show && opaque(x, y)) {
        const open = around.filter(([dx, dy]) => !opaque(x + dx, y + dy));
        // khối tường đặc (không giáp sàn) thì cứ để, còn lại phải giáp một ô sàn đang nhìn thấy
        show = !open.length || open.some(([dx, dy]) => floorSeen(x + dx, y + dy));
      }
      if (!show) mx.fillRect((x - x0) * MASK, (y - y0) * MASK, MASK, MASK);
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    gl.drawImage(mask, 0, 0, w * MASK, h * MASK, x0 * T - ox, y0 * T - oy, w * T, h * T);
  }

  // Ban đêm chỉ thấy một vòng sáng chập chờn quanh người, ngoài vòng đen hẳn. Phòng bên kia tường vẫn tối.
  function drawNight(now, cx, cy) {
    const snuffed = now < snuffUntil, flicker = !menuMode && nearThreat() <= 5 && rnd60(now, 1) < .13;
    const drained = !menuMode && hero === 'huy' && (state.battery ?? 0) <= 0;   // hết pin: vòng sáng co lại
    // roomLight > 1: cảnh cần nhìn rộng (hành lang lặp)
    let r = roomLight > 1 || menuMode ? 270 * roomLight : dark ? 125 : drained ? 150 : 215;
    r += Math.sin(now / 130) * 5 + Math.sin(now / 47) * 3 - (rnd60(now, 2) < .04 ? 28 : 0);
    if (tier() === 'nightmare') r *= .86 + .1 * Math.sin(now / 1700);   // đèn đóm thoi thóp
    if (snuffed || flicker) r *= .55;
    const ox = snap(camX), oy = snap(camY);
    gl.globalCompositeOperation = 'source-over';
    gl.clearRect(0, 0, VW, 624);
    gl.fillStyle = '#010104fd'; gl.fillRect(0, 0, VW, 624);
    gl.globalCompositeOperation = 'destination-out';
    const light = gl.createRadialGradient(cx, cy, 30, cx, cy, r);
    light.addColorStop(0, '#000000ff'); light.addColorStop(.62, '#000000cc'); light.addColorStop(.85, '#00000055'); light.addColorStop(1, '#00000000');
    gl.fillStyle = light; gl.fillRect(0, 0, VW, 624);
    if (shot && shot.last) {   // đang quay ai thì người đó cũng được soi
      const sx = shot.last[0] * T + T / 2 - ox, sy = shot.last[1] * T + T / 2 - oy;
      const spot = gl.createRadialGradient(sx, sy, 20, sx, sy, 170);
      spot.addColorStop(0, '#000000ee'); spot.addColorStop(.7, '#00000099'); spot.addColorStop(1, '#00000000');
      gl.fillStyle = spot; gl.fillRect(0, 0, VW, 624);
    }
    gl.globalCompositeOperation = 'source-over';
    if (!menuMode && !shot) shadeUnseen(cx, cy, ox, oy, r);
    layGloom();
    if (menuMode || snuffed) return;
    const warm = g.createRadialGradient(cx, cy, 10, cx, cy, r);
    warm.addColorStop(0, 'rgba(255,214,150,.13)'); warm.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = warm; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Tối đặc: chỉ hở ra quanh người và chỗ sóng âm vừa lan qua. Sóng đỏ là tiếng chìa khóa của bác Vinh.
  function drawSonar(now, cx, cy, ox, oy) {
    waves = waves.filter(w => now - w.born < 2300);
    gl.globalCompositeOperation = 'source-over';
    gl.clearRect(0, 0, VW, 624);
    gl.fillStyle = 'rgba(2,3,9,.985)'; gl.fillRect(0, 0, VW, 624);
    gl.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => {
      const gr = gl.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.72, `rgba(0,0,0,${a * .85})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      gl.fillStyle = gr; gl.fillRect(x - r, y - r, r * 2, r * 2);
    };
    hole(cx, cy, 80, .92);   // chỗ tay chân chạm tới
    for (const w of waves) {
      if (w.red) continue;
      const age = Math.max(0, now - w.born), front = Math.max(1, w.r * Math.min(1, age / 600));
      hole(w.x - ox, w.y - oy, front, .85 * (age < 600 ? 1 : 1 - (age - 600) / 1700));
    }
    layGloom();
    g.lineWidth = 2;
    for (const w of waves) {
      const age = Math.max(0, now - w.born), x = w.x - ox, y = w.y - oy;   // khung hình có thể mang giờ sớm hơn lúc sóng ra đời
      if (w.red) {
        const a = Math.max(0, 1 - age / 1400), front = w.r * Math.min(1, age / 1000);
        g.strokeStyle = `rgba(235,70,60,${a * .9})`;
        for (const k of [1, .62]) { g.beginPath(); g.arc(x, y, front * k + 4, 0, 7); g.stroke(); }
        if (a) {   // bóng ông ta ở đúng chỗ vừa phát ra tiếng
          g.globalAlpha = a * .75;
          g.drawImage(Sprites.actor('thinh', dirName(w.dir), { step: 0 }), x - 30, y - 33, 60, 60);
          g.globalAlpha = 1;
        }
      } else if (age < 600) {
        g.strokeStyle = `rgba(140,185,250,${.5 * (1 - age / 600)})`;
        g.beginPath(); g.arc(x, y, w.r * (age / 600), 0, 7); g.stroke();
      }
    }
  }
  // Góc dưới trái: đang điều khiển ai; Nhiên có thêm thanh tiếng ồn
  function drawBadge() {
    const h = sonar ? 62 : 28, y = 582 - h;
    g.textAlign = 'left';
    g.fillStyle = '#120d17e8'; g.strokeStyle = '#6a4a2a'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(8, y, 220, h, 8); g.fill(); g.stroke();
    g.font = 'bold 13px "Segoe UI", sans-serif'; g.fillStyle = '#ffe3a0'; g.fillText(`👤 Đang điều khiển: ${badge}`, 18, y + 19);
    if (!sonar) return;
    g.font = 'bold 11px "Segoe UI", sans-serif'; g.fillStyle = '#d8cfc2'; g.fillText('Tiếng ồn', 18, y + 37);
    g.fillStyle = '#2a1e28'; g.beginPath(); g.roundRect(74, y + 28, 140, 10, 5); g.fill();
    if (loud > 3) { g.fillStyle = loud > 55 ? '#ff6a5a' : '#7fc08a'; g.beginPath(); g.roundRect(74, y + 28, 140 * loud / 100, 10, 5); g.fill(); }
    g.fillStyle = '#9ab4e0'; g.fillText(tx('F  Gõ để nhìn xa · Shift chạy là rất ồn'), 18, y + 54);
  }

  // Khói đen quanh chân phản diện
  function smoke(x, y, now, w) {
    for (let i = 0; i < 12; i++) {
      const p = (now / 1400 + i / 12) % 1;
      g.fillStyle = `rgba(6,3,10,${.55 * (1 - p)})`;
      g.fillRect(Math.round((x + Math.sin(i * 2.4) * w * (.3 + p * .45)) / 3) * 3 - 6, Math.round((y - p * 24 + (i % 3) * 3) / 3) * 3, 12, 6);
    }
  }
  // Một phản diện: chân đặt đáy ô, mắt được ghi lại để vẽ sáng lên sau bóng tối
  function drawMonster(e, px, py, now, ox, oy, ghost) {
    const type = e.look === 'blind' || e.look === 'mirror' ? e.look : 'ke';
    const wind = e.lunge && !e.lunge.dashing, fast = e.hunting || e === monster;
    const frame = e.frozen ? 0 : Math.floor(now / (fast ? 110 : 300)) % 4;
    const m = Sprites.monster(type, tier(), frame);
    const stunned = e.stunned && now < e.stunned;
    const salt = ghost ? 40 : e === twin ? 50 : 0;
    const jitter = wind ? rnd60(now, salt + 3) * 10 - 5 : rnd60(now, salt + 4) < .1 ? rnd60(now, salt + 5) * 6 - 3 : 0;
    const w = m.w * 3, h = m.h * 3 * (wind ? .8 : 1), left = px + 24 - w / 2 + jitter, top = py + 46 - h;
    if (!ghost) smoke(px + 24, py + 44, now, w);
    g.globalAlpha = ghost ? .4 : stunned ? .25 + rnd60(now, salt + 6) * .3 : .9 + rnd60(now, salt + 6) * .1;
    g.drawImage(m.c, left, top, w, h);
    g.globalAlpha = 1;
    if (!stunned && m.eyeColor && canSee(player, e)) for (const [x, y, n] of m.eyes) glow.push([left + x * 3 - ox, top + y * h / m.h - oy, n * 3, m.eyeColor]);
  }
  // Bác Vinh: càng khó càng to, mắt đỏ lên
  function drawGuardBody(a, now, ox, oy) {
    const k = { easy: 1, normal: 1.18, nightmare: 1.32 }[tier()], dir = dirName(guard.dir);
    const size = 60 * k, left = snap(a.x) + 24 - size / 2, top = snap(a.y) + 51 - size;
    g.drawImage(Sprites.actor('thinh', dir, poseOf(guard, a, now)), left, top, size, size);
    if (tier() !== 'easy' && dir !== 'up' && dist(guard) <= 7 && canSee(player, guard))
      for (const x of dir === 'down' ? [8, 11] : [dir === 'right' ? 12 : 7]) glow.push([left + x * 3 * k - ox, top + 7 * 3 * k - oy, 3, '#ff3a3a']);
  }
  // Mức Ác mộng: đêm xuống là trường đầy vết cào
  function drawCurse() {
    const x0 = Math.max(0, Math.floor(camX)), y0 = Math.floor(camY);
    g.strokeStyle = 'rgba(110,8,18,.75)'; g.lineWidth = 3;
    g.beginPath();
    for (let y = y0; y <= y0 + 13 && y < H(); y++) for (let x = x0; x <= x0 + Math.ceil(VW / T) && x < W(); x++) {
      const n = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (n % 23) continue;
      for (let i = 0; i < 3; i++) { const sx = x * T + 8 + i * 11 + (n % 7), sy = y * T + 8 + (n % 11); g.moveTo(sx, sy); g.lineTo(sx + 9, sy + 27); }
    }
    g.stroke();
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
    const bx0 = Math.floor(ox / 3), by0 = Math.floor(oy / 3);   // nền cắt theo điểm ảnh gốc rồi xê nốt 1, 2 điểm lẻ
    const sx0 = Math.max(0, bx0);
    const sw = Math.min(bx0 + Math.ceil(VW / 3) + 1, bg.width) - sx0, sh = Math.min(209, bg.height - by0);   // không cắt lấn ra ngoài ảnh (Safari cũ)
    if (ox < 0 || bg.width * 3 < VW) { g.fillStyle = '#05030a'; g.fillRect(0, 0, VW, 624); }
    g.drawImage(bg, sx0, by0, sw, sh, sx0 * 3 - ox, by0 * 3 - oy, sw * 3, sh * 3);
    g.save();
    g.translate(-ox, -oy);

    const cursed = night && !menuMode && tier() === 'nightmare';
    glow = [];
    if (cursed) drawCurse();
    drawPrints(now);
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
      g.strokeStyle = '#aac4ff40'; g.lineWidth = 1.5;
      g.beginPath();
      for (const d of drops) {
        d.y += d.v * pace; d.x -= d.v * .25 * pace;
        if (d.y > 640) { d.y = -20; d.x = Math.random() * (VW + 140); }
        g.moveTo(d.x, d.y); g.lineTo(d.x + 3, d.y - 12);
      }
      g.stroke();
    }
    const psx = snap(mine.x) + T / 2 - ox, psy = snap(mine.y) + T / 2 - oy;   // vị trí nhân vật trên màn hình
    if (sonar && !menuMode && !cheat.bright && !shot) drawSonar(now, psx, psy, ox, oy);   // đang quay cận thì cho thấy
    else if (night && !cheat.bright) {
      drawNight(now, psx, psy);
      if (flash <= 0 && !busy() && Math.random() < pace / 1500) { flash = 1; SOUNDS.thunder(); }
    } else {
      g.fillStyle = vignette; g.fillRect(0, 0, VW, 624);
    }
    if (cursed) { g.fillStyle = 'rgba(130,8,24,.17)'; g.fillRect(0, 0, VW, 624); }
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
      if (e.name && dist(e) <= (e.hiding ? 2 : 3) && !unseen(e) && (!night || e.hiding || canSee(player, e))) {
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
      g.drawImage(Sprites.person(look, 'down'), sx, 0, sw, rows, px + sx * 3, py + dy * 3, sw * 3, rows * 3);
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
    g.fillStyle = '#120d17e0'; g.strokeStyle = '#4a2a34'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(8, y, 200, 64, 8); g.fill(); g.stroke();
    g.textAlign = 'left';
    const row = (i, icon, v, from, to, text) => {
      const ry = y + 8 + i * 18;
      g.font = '13px "Segoe UI", sans-serif'; g.fillStyle = '#fff'; g.fillText(icon, 15, ry + 11);
      g.fillStyle = '#2a1e28'; g.beginPath(); g.roundRect(36, ry + 1, 126, 11, 6); g.fill();
      const w = 126 * Math.max(0, Math.min(100, v)) / 100;
      if (w > 2) {
        const grad = g.createLinearGradient(36, 0, 162, 0);
        grad.addColorStop(0, from); grad.addColorStop(1, to);
        g.fillStyle = grad; g.beginPath(); g.roundRect(36, ry + 1, w, 11, 6); g.fill();
      }
      g.font = 'bold 10px "Segoe UI", sans-serif'; g.fillStyle = '#d8cfc2'; g.fillText(text, 168, ry + 10);
    };
    const hp = state.hp ?? 100, bat = state.battery ?? 0;
    row(0, '❤', hp, '#8a1018', '#ff5a5a', String(hp));
    row(1, '⚡', stamina, exhausted ? '#4a4a4a' : '#1f6a34', exhausted ? '#9a9a9a' : '#6ada7a', exhausted ? 'Mệt' : TOUCH ? 'Chạy' : 'Shift');
    row(2, '🔦', bat, '#8a6a10', '#ffe070', TOUCH ? '' : 'F');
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
      if (hidden && stalker && stalker.type !== 'mirror' && now > breathAfter && now > stalker.stunned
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
      if (!running) stamina = Math.min(100, stamina + Math.min(dt, 100) * (held.size ? .005 : .009));   // đang đi: 5/giây, đứng yên: 9/giây
      if (exhausted && stamina >= 30 && !shiftDown) exhausted = false;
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
          if (audio) EVENTS.drip();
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
          if (audio) { const v = .24 - near * .022; tone(55, .14, 'sine', v); tone(46, .13, 'sine', v * .75, .16); }
        }
        if (near <= 4 && now > gaspAt) { gaspAt = now + 2300; if (audio) breath(900, 280, 1.1, .2, 0, 2); }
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
  const SAVE = 'songhan-bay-dem';
  const CLEAR = 'songhan-bay-dem-phadao';
  const loadClear = () => { try { return JSON.parse(localStorage.getItem(CLEAR)) || {}; } catch (e) { return {}; } };
  const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return null; } };
  const NIGHTS = 'songhan-bay-dem-cacdem';   // trạng thái đầu mỗi đêm, để chọn đêm sau khi phá đảo
  const loadNights = () => { try { return JSON.parse(localStorage.getItem(NIGHTS)) || {}; } catch (e) { return {}; } };
  const keepNight = i => { const all = loadNights(); all[i] = JSON.parse(JSON.stringify(state)); try { localStorage.setItem(NIGHTS, JSON.stringify(all)); } catch (e) { /* bỏ qua */ } };
  const save = data => { try { localStorage.setItem(SAVE, JSON.stringify(data)); } catch (e) { /* bỏ qua */ } };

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
    shake, enter, leave, scene, shot: shotOn, shotEnd, emote, bubble, flinch, blackout, thunder,
    pressure: risk => { tense = risk; },
    tense: () => danger() && !safeHere(),
    foe: () => (guard ? 'guard' : (stalker && stalker.type) || (huntHere() || {}).type || 'ke'),
    drain: n => { state.hp = Math.max(1, (state.hp ?? 100) - n); redFlash = 1; refreshHud(); },
    // Kết thúc game: ghi nhận đã phá đảo, tính xếp hạng
    finish: n => {
      const docs = (state.docs || []).length, total = Object.keys(Story.DOCS).length;
      const mins = Math.round((state.playMs || 0) / 60000);
      let score = (state.flags && state.flags.secret ? 10 : 0) + 100 - 5 * (state.deaths || 0) - 3 * (state.savesUsed || 0) + 4 * docs + (n === 1 ? 10 : 0) - Math.max(0, Math.floor((mins - 60) / 2));
      if (hard()) score += 15;
      const rank = score >= 100 ? 'S' : score >= 85 ? 'A' : score >= 70 ? 'B' : 'C';
      const clear = loadClear();
      clear.endings = [...new Set([...(clear.endings || []), n])].sort();
      clear.pages = [...new Set([...(clear.pages || []), ...(state.pages || [])])];
      clear.docs = [...new Set([...(clear.docs || []), ...(state.docs || [])])];
      if (!clear.best || 'SABC'.indexOf(rank) < 'SABC'.indexOf(clear.best)) clear.best = rank;
      try { localStorage.setItem(CLEAR, JSON.stringify(clear)); } catch (e) { /* bỏ qua */ }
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
