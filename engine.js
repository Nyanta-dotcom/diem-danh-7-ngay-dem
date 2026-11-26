// Bộ máy game: vẽ bản đồ, di chuyển, hội thoại, câu đố, rượt đuổi.
(() => {
  const T = 48;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), g = cv.getContext('2d');
  const state = Story.newState();

  let grid = Story.MAPS.room, night = false, ents = [], targets = [];
  const player = { x: 2, y: 2, dir: [0, 1], step: 0, stepUntil: 0 };
  let waiting = null;   // { ids, resolve }
  let monster = null;   // { x, y, next, speed, caught }
  let advance = null;   // hàm đóng hộp thoại
  let lastMove = 0;
  const held = new Set();

  // Sinh tồn kiểu Nobihaza: máu, thể lực, pin đèn, thuốc. Ở các màn đêm có Kẻ Điểm Danh đi tuần.
  let stamina = 100, shiftDown = false, lastRun = 0, hidden = false;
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
  const settings = { sound: true, music: 60, sfx: 100, text: 18, grain: true, style: 'piano' };
  try {
    Object.assign(settings, JSON.parse(localStorage.getItem(SET_KEY)) || {});
    if (localStorage.getItem(SOUND_KEY) === 'off') settings.sound = false;
  } catch (e) { /* bỏ qua */ }
  let muted = !settings.sound, menuMode = false;
  let audio = null, master, musicBus, sfxBus, rainGain, noiseBuf;
  let mood = null, wanted = null, timers = [], moodGen = 0;

  // Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm phím hoặc chuột
  function ctx() {
    if (audio) { if (audio.state === 'suspended') audio.resume(); return audio; }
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
    open: () => { tone(300, .08, 'triangle', .04); tone(450, .1, 'triangle', .03, .05); },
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
      let wait = m.step;
      if (m.near) {
        const d = monster ? dist(monster) : stalker ? dist(stalker) : 8;
        wait = Math.max(95, Math.min(190, 90 + d * 10));
        if (i % 4 === 0) { voice({ from: 62, to: 38, vol: .35, attack: .008, dur: .22 }); }
      }
      if (lead) playNote(style, lead, wait / 1000, false, m.near);
      if (bass) playNote(style, bass, wait / 1000, true, m.near);
      i++;
      timers = [setTimeout(beat, wait)];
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
    if (tune) { playTune(settings.style, m, gen); return; }
    if (m.near) {
      // Rượt đuổi: tim đập, dây rít giật cục; quái càng gần càng nhanh
      let i = 0;
      const beat = () => {
        if (gen !== moodGen) return;
        const d = monster ? dist(monster) : stalker ? dist(stalker) : 8;
        voice({ from: 62, to: 38, vol: .45, attack: .008, dur: .22 });
        voice({ from: 55, to: 34, vol: .32, attack: .008, dur: .2, delay: .17 });
        const f = [415, 440, 466, 440][i % 4];
        for (const k of [1, 1.059]) voice({ type: 'sawtooth', from: f * k, vol: d <= 4 ? .05 : .028, attack: .02, dur: .24, filter: 1400, q: 1 });
        if (i % 8 === 7) EVENTS.scrape();
        if (i % 4 === 0) breath(300, 1400, .8, .1, 0, 3);
        i++;
        timers = [setTimeout(beat, Math.max(300, Math.min(780, 230 + d * 55)))];
      };
      beat();
      return;
    }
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
  function say(who, text, look) {
    look = look || Story.SPEAKERS[who];
    const pic = look && PHOTOS[look];
    photo.style.display = pic ? 'block' : 'none';
    if (pic) {
      photo.style.backgroundImage = `url("anh/${pic[0]}.png")`;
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
    const h = document.createElement('div');
    h.style.whiteSpace = 'pre-line';
    h.textContent = title;
    p.appendChild(h);
    p.style.display = 'block';
    SOUNDS.open();
    return p;
  }
  const closePanel = () => { $('panel').style.display = 'none'; };
  function addButton(parent, label, onClick) {
    const b = document.createElement('button');
    b.textContent = label; b.onclick = onClick;
    parent.appendChild(b);
    return b;
  }

  // Sổ tay manh mối và nút gợi ý, gắn vào cuối mỗi bảng câu đố
  // ---------- Sổ tay: chia thẻ, mới nhất lên đầu, mục chưa đọc có nhãn MỚI ----------
  let focusKeys = [];   // từ khóa của những manh mối cần cho nhiệm vụ hiện tại
  const needed = e => focusKeys.some(k => `${e.title}: ${e.body}`.toLowerCase().includes(k.toLowerCase()));
  const BOOK_TABS = [['now', '🎯 Nhiệm vụ'], ['clue', '🔍 Manh mối'], ['side', '🔎 Phụ'], ['page', '📜 Trang sổ'], ['doc', '📄 Tài liệu']];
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
    out.now = [...out.clue, ...out.page].filter(needed);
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
          : 'Chưa có manh mối cho việc này. Hãy tới chỗ có dấu ! (xem radar hoặc bấm M).'));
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
      const count = kind === 'now' ? String(entries.now.length) : kind === 'page' ? `${entries.page.length}/7` : kind === 'doc' ? `${entries.doc.length}/${Object.keys(Story.DOCS).length}`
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
  function showInventory() {
    return new Promise(resolve => {
      let pick = null;
      const render = () => {
        const p = openPanel(`🎒 TÚI ĐỒ (${invList().length}/${BAG()})   ·   bấm I để đóng\nBấm "Ghép" lần lượt ở hai món để thử ghép chúng.`);
        p.dataset.toggle = 'KeyI';
        if (!invList().length) { const e = mk('div', 'muted', 'Túi đồ đang trống.'); p.appendChild(e); }
        for (const id of invList()) itemRow(p, id, [[pick === id ? 'Đang chọn' : 'Ghép', () => {
          if (!pick) pick = id;
          else if (pick === id) pick = null;
          else { combine(pick, id); pick = null; }
          render();
        }, pick === id]]);
        if (box().length) p.appendChild(mk('div', 'muted', `Rương ở máy tính đang giữ ${box().length} món.`));
        p.appendChild(mk('div', 'muted', `📁 HỒ SƠ CHỨNG CỨ (${clueList().length}) · giấy tờ, ảnh chụp, lời khai · không chiếm chỗ trong túi`));
        for (const id of clueList()) { const [ic, nm, ds] = Story.ITEMS[id]; p.appendChild(mk('div', 'cluerow', `${ic} ${nm} — ${ds}`)); }
        addButton(p, 'Đóng', () => { closePanel(); resolve(); });
      };
      render();
    });
  }
  // Máy tính: lưu game hoặc mở rương đồ
  function pcMenu(e) {
    const p = openPanel('💻 MÁY TÍNH');
    addButton(p, `💾 Lưu game (tốn 1 đĩa, đang có ${state.saves || 0})`, () => { closePanel(); savePoint(e); });
    addButton(p, `📦 Mở rương đồ (${box().length} món)`, () => { closePanel(); showBox(); });
    addButton(p, 'Đóng', closePanel);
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
      addButton(p, 'Xong', () => { closePanel(); refreshHud(); });
    };
    render();
  }
  // Chọn một món trong túi đồ để trình ra. Trả về id món đã chọn.
  function present(title, hint) {
    return new Promise(resolve => {
      const p = openPanel(title);
      const list = [...clueList(), ...invList()];
      if (!list.length) { const d = document.createElement('div'); d.textContent = '(Chưa có chứng cứ hay đồ vật nào)'; p.appendChild(d); }
      list.forEach((id, i) => {
        const [ic, nm, ds] = Story.ITEMS[id];
        addButton(p, `${i + 1}. ${ic} ${nm} — ${ds}`, () => { closePanel(); resolve(id); });
      });
      addButton(p, '✖ Chưa có món cần trình (đi tìm, ghép đồ hoặc lấy từ rương rồi quay lại)', () => { closePanel(); resolve(null); });
      addTools(p, hint);
    });
  }

  function showNotebook() {
    const p = openPanel('📓 SỔ TAY MANH MỐI   ·   bấm N để đóng');
    p.dataset.toggle = 'KeyN';
    p.appendChild(buildNotebook());
    addButton(p, 'Đóng', closePanel);
  }

  function choose(title, options, hint) {
    return new Promise(resolve => {
      const p = openPanel(title);
      options.forEach((o, i) => addButton(p, `${i + 1}. ${o}`, () => { closePanel(); resolve(i); }));
      if (hint) addTools(p, hint);
    });
  }

  function code(title, hint) {
    return new Promise(resolve => {
      const p = openPanel(title);
      const input = document.createElement('input');
      input.maxLength = 8; input.autocomplete = 'off';
      p.appendChild(input);
      const done = () => { closePanel(); resolve(input.value.trim()); };
      input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(); };
      addButton(p, 'Xác nhận', done);
      addTools(p, hint);
      input.focus();
    });
  }

  // Bấm lần lượt theo thứ tự muốn xếp
  function order(title, items, hint) {
    return new Promise(resolve => {
      const p = openPanel(title), picked = [];
      const out = document.createElement('div');
      out.textContent = 'Đã xếp: (trống)';
      p.appendChild(out);
      const buttons = items.map((label, i) => addButton(p, label, () => {
        picked.push(i); buttons[i].disabled = true;
        out.textContent = 'Đã xếp: ' + picked.map(k => items[k].split('.')[0]).join(' → ');
        if (picked.length === items.length) setTimeout(() => { closePanel(); resolve(picked); }, 400);
      }));
      addButton(p, '↺ Xếp lại', () => {
        picked.length = 0; buttons.forEach(b => { b.disabled = false; });
        out.textContent = 'Đã xếp: (trống)';
      });
      addTools(p, hint);
    });
  }

  // Phản xạ có giới hạn thời gian; trả về -1 nếu không bấm gì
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
      s.innerHTML = ''; s.className = '';
      const h = document.createElement('h1'); h.textContent = heading;
      const p = document.createElement('p'); p.textContent = body; p.style.whiteSpace = 'pre-line';
      s.append(h, p);
      buttons.forEach((label, i) => addButton(s, label, () => { s.style.display = 'none'; resolve(i); }));
      s.style.display = 'flex';
      s.querySelector('button').focus();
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
      const frame = now => {
        const t = Math.min(1, (now - start) / ms);
        x.fillStyle = Math.random() < .15 ? '#5a0000' : '#000';
        x.fillRect(0, 0, 960, 624);
        const size = 300 + 900 * Math.min(1, t * 1.6) ** 2;
        const sx = (Math.random() - .5) * 40, sy = (Math.random() - .5) * 40;
        x.drawImage(scareFace, 480 - size / 2 + sx, 312 - size / 2 + sy, size, size);
        if (Math.random() < .3) { x.fillStyle = 'rgba(255,0,0,.25)'; x.fillRect(0, 0, 960, 624); }
        x.fillStyle = 'rgba(255,255,255,.08)';
        for (let i = 0; i < 6; i++) x.fillRect(0, Math.random() * 624, 960, 2 + Math.random() * 6);
        if (t < 1) { requestAnimationFrame(frame); return; }
        x.fillStyle = '#000'; x.fillRect(0, 0, 960, 624);
        setTimeout(() => { el.style.display = 'none'; resolve(); }, 350);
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
    s.innerHTML = ''; s.className = cls;
    build(s);
    s.style.display = 'flex';
    const b = s.querySelector('button');
    if (b) b.focus({ preventScroll: true });
    s.scrollTop = 0;
  }
  const closeScreen = () => { $('screen').style.display = 'none'; $('screen').className = ''; };

  const GUIDE = [
    ['MỤC TIÊU', 'Bạn là Huy, lớp trưởng. Đêm nào Huy cũng mơ thấy mình quay lại trường, đúng đêm Nhiên mất tích. Hãy đi hết 7 đêm, tìm 7 trang sổ của thầy Phạm Trọng Nghĩa và tìm ra sự thật.'],
    ['CÁC ĐÊM', '• Câu chuyện đi lần lượt qua 7 đêm. Không giới hạn thời gian, cứ thong thả khám phá.\n• Bị bắt, bị phát hiện hay chọn sai là GAME OVER: tải lại điểm lưu gần nhất. Mọi thứ nhặt được sau lần lưu đó sẽ mất, nên hãy lưu thường xuyên.\n• Mỗi đêm có một đồ vật trong lớp nằm sai chỗ. Hãy xem nó trước tiên.\n• Các trang sổ 2 đến 6 nằm đâu đó trong các màn, không có dấu chỉ đường. Hãy đi khắp nơi.'],
    ['ĐIỀU KHIỂN', [['Mũi tên / W A S D', 'Di chuyển (hoặc bấm chuột vào ô bên cạnh)'], ['Giữ Shift', 'Chạy nhanh (tốn thể lực, gây tiếng động)'],
      ['E / Space', 'Đứng cạnh bàn, tủ, kệ hoặc người rồi bấm: xem, nhặt đồ, nói chuyện, trốn'], ['F', 'Chiếu đèn pin'], ['Q', 'Dùng thuốc hồi máu'],
      ['N', 'Mở sổ tay manh mối'], ['I', 'Mở túi đồ, ghép đồ'], ['Giữ C', 'Khóa hướng nhìn để đi lùi'], ['M / Tab', 'Mở / đóng bản đồ trường'], ['V', 'Bật / tắt âm thanh'], ['Esc', 'Tạm dừng, cài đặt'], ['1 – 9', 'Chọn nhanh đáp án']]],
    ['TÚI ĐỒ, LÒNG TIN, LƯU GAME', '• Một số manh mối là vật phẩm, được cho vào túi đồ (phím I): bản tin thời tiết, tròng kính, sổ giao dịch, chìa khóa...\n• Khi đối chất, bạn phải TRÌNH đúng vật phẩm. Đúng ngay lần đầu: lòng tin +1. Đưa sai: lòng tin -1.\n• Có vật phẩm dùng để mở khu vực mới, ví dụ chìa khóa hầm.\n• Lòng tin là tài nguyên quan trọng: đủ lòng tin thì nhân chứng mới chịu đưa bằng chứng.\n• Máy tính đặt trong các phòng là điểm lưu (bấm E). Bị bắt hay hết giờ sẽ chơi lại từ điểm lưu gần nhất.'],
    ['LƯU GAME, BẪY, XẾP HẠNG', '• Mỗi lần lưu ở máy tính tốn 1 đĩa lưu 💾. Đầu mỗi đêm game tự lưu miễn phí. Tìm thêm đĩa rơi quanh trường.\n• Có những lựa chọn chết người. Hãy đọc kỹ sổ tay và các lời đồn trước khi quyết định.\n• Có 8 tài liệu sưu tầm rải rác, kể thêm về vụ việc năm 2010.\n• Hết game được xếp hạng S, A, B, C theo số lần chết, số lần lưu, tài liệu tìm được và thời gian chơi.\n• Phá đảo một lần sẽ mở New Game+ (giữ trang sổ và tài liệu) và chế độ Ác mộng.'],
    ['BẢN ĐỒ TRƯỜNG, BẠN ĐỒNG HÀNH', '• Cả trường là một bản đồ lớn: sân trước, vườn, sân sau, hành lang, lớp học, thư viện, nhà vệ sinh, nhà xe, phòng y tế. Cứ đi khắp nơi để tìm manh mối.\n• Radar ở góc dưới phải chỉ hướng mục tiêu. Bấm M hoặc Tab (hoặc bấm vào radar) để mở toàn bộ bản đồ: chấm trắng là bạn, ô vàng là mục tiêu, ô đỏ là cửa khóa.\n• Mũi tên vàng ở mép màn hình chỉ hướng tới mục tiêu.\n• Cửa khóa cần đúng vật phẩm trong túi (bấm E cạnh cửa).\n• Quái chỉ ở một số khu. Chạy sang khu khác khi nó không còn thấy bạn thì nó bỏ đi.\n• Bạn đồng hành đi theo sau và cảnh báo khi quái tới gần. Nếu quái chạm vào họ, họ bị kéo đi mất, và bạn sẽ không đạt được kết thật.'],
    ['QUÁI VẬT', '• Kẻ Điểm Danh (lớp học): thấy bạn trong 5 ô, nghe tiếng chạy trong 9 ô. Trốn hoặc chiếu đèn pin.\n• Tiếng gõ (thư viện): không có mắt, chỉ săn theo tiếng. Đừng chạy; khi nó ở gần thì đứng im.\n• Bóng trong gương (nhà vệ sinh): chỉ di chuyển khi bạn quay lưng. Giữ C rồi đi để luôn nhìn về phía nó.\n• Bác Vinh (tầng hầm): đi tuần với đèn pin, bị chiếu trúng là thua.'],
    ['TÚI ĐỒ, RƯƠNG, GHÉP ĐỒ', '• Túi chỉ đựng đồ vật cầm được, dùng được, ghép được (chìa khóa, thẻ, điện thoại...), tối đa 6 món. Khi đầy, món mới được gửi vào rương.\n• Giấy tờ, ảnh chụp, lời khai là manh mối, nằm trong HỒ SƠ CHỨNG CỨ, không chiếm chỗ trong túi.\n• Đồ dùng xong (như thẻ thư viện) tự bỏ đi.\n• Máy tính vừa là điểm lưu vừa là chỗ mở rương: cất bớt đồ, lấy đồ cần dùng.\n• Trong túi đồ (I), bấm "Ghép" ở hai món để ghép, ví dụ hai nửa tấm ảnh, điện thoại với sạc dự phòng.'],
    ['CÂU ĐỐ MÔI TRƯỜNG, PHÒNG BÍ MẬT', '• Cầu dao: đọc tờ giấy cạnh tủ điện rồi gạt đúng thứ tự.\n• Thùng gỗ: đi vào thùng để đẩy nó lên tấm sàn lõm. Kẹt thì dùng "cần đặt lại thùng".\n• Tìm đủ 7 manh mối phụ rồi tới kệ sách lạ trong thư viện sẽ mở được phòng bí mật: có quà, cộng điểm xếp hạng và thêm đoạn kết.'],
    ['SỔ TAY', '• Bấm N: thẻ 🎯 Nhiệm vụ cho biết việc phải làm ngay lúc này và đúng những manh mối cần dùng.\n• Ở các thẻ khác, manh mối đang cần có nhãn 🎯 và đứng đầu, manh mối cũ được làm mờ.'],
    ['ĐIỀU TRA', '• Đi tới chỗ có dấu ! màu vàng để tiếp tục câu chuyện.\n• Trước mỗi câu đố, hãy xem hết các đồ vật được đánh dấu. Manh mối tự ghi vào sổ tay.\n• Bảng câu đố có nút 📓 Sổ tay và 💡 Gợi ý. Trả lời sai được thử lại.'],
    ['SINH TỒN', '• Ở các màn đêm, Kẻ Điểm Danh đi tuần. Lại gần hoặc chạy gây tiếng động, nó sẽ lao tới.\n• Bị chạm vào mất 35 máu. Hết máu thì chơi lại từ đầu chương.\n• Trốn: đứng cạnh tủ, bàn hoặc kệ sách rồi bấm E.\n• Đèn pin (F) làm nó choáng, tốn 25 pin. Nhặt 🔋 để sạc pin, nhặt 💊 để có thuốc.'],
    ['KẾT THÚC', 'Có 4 kết thúc, trong đó có một kết bí mật. Lựa chọn khi nói chuyện làm tăng hoặc giảm Lòng tin. Kết thật cần đủ 7 trang sổ, đủ bằng chứng và trả lời đúng buổi điểm danh cuối cùng.'],
  ];
  function guidePage() {
    return new Promise(resolve => page(s => {
      s.append(mk('h2', '', 'HƯỚNG DẪN CHƠI'));
      const box = mk('div', 'sheet');
      for (const [head, body] of GUIDE) {
        box.append(mk('h3', '', head));
        if (!Array.isArray(body)) { box.append(mk('p', '', body)); continue; }
        const t = mk('table', 'keys');
        for (const [k, v] of body) { const r = mk('tr'); r.append(mk('td', 'key', k), mk('td', '', v)); t.append(r); }
        box.append(t);
      }
      s.append(box);
      addButton(s, '← Quay lại', () => { closeScreen(); resolve(); });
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
      row('Âm thanh', toggle('sound', '🔊 Bật', '🔇 Tắt'));
      row('Phong cách nhạc', choice('style', [['🎹 Piano ma mị', 'piano'], ['👻 Rùng rợn', 'ambient'], ['🕹 8-bit', 'chip']]));
      row('Nhạc nền', slider('music'));
      row('Hiệu ứng âm thanh', slider('sfx'));
      row('Tốc độ chữ', choice('text', [['Chậm', 35], ['Vừa', 18], ['Nhanh', 6], ['Hiện ngay', 0]]));
      row('Nhiễu hình VHS', toggle('grain', 'Bật', 'Tắt'));
      s.append(box);
      addButton(s, '← Quay lại', () => { closeScreen(); resolve(); });
    }));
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
      const show = () => page(s => {
        s.append(mk('div', 'kicker', 'TRINH THÁM · KINH DỊ · SINH TỒN'), mk('h1', '', 'BẢY ĐÊM'),
          mk('div', 'sub', 'Sông Hàn · 21:30 đến 23:17. Đêm nào cũng mưa. Đêm nào cũng có người vắng mặt.'));
        const nav = mk('nav', 'menu-list');
        if (saved && (saved.chapter > 0 || saved.stage > 0)) addButton(nav, `▶  Chơi tiếp (Đêm ${saved.chapter + 1}${saved.stage ? ', điểm lưu ' + saved.stage : ''})`, () => done('continue'));
        addButton(nav, '✚  Chơi mới', () => done('new'));
        const clear = loadClear();
        if (clear.endings && clear.endings.length) {
          addButton(nav, '↻  New Game+ (giữ trang sổ, tài liệu)', () => done('ngplus'));
          addButton(nav, '☠  Ác mộng (quái nhanh, không máy tính lưu)', () => done('nightmare'));
        }
        addButton(nav, '📖  Hướng dẫn', async () => { await guidePage(); show(); });
        addButton(nav, '⚙  Cài đặt', async () => { await settingsPage(); show(); });
        const c = loadClear();
        const best = c.endings && c.endings.length ? ` · Kết thúc đã mở ${c.endings.length}/4 · Hạng cao nhất ${c.best}` : '';
        s.append(nav, mk('div', 'foot', `Mọi tình tiết đều là hư cấu · Nên đeo tai nghe${best}`));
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
        for (const [label, v] of [['▶  Tiếp tục', 'back'], ['🎒  Túi đồ', 'inv'], ['📓  Sổ tay manh mối', 'notes'], ['📖  Hướng dẫn', 'guide'], ['⚙  Cài đặt', 'settings'], ['⌂  Về menu chính', 'quit']])
          addButton(nav, label, () => resolve(v));
        s.append(nav, mk('div', 'foot', 'Game tự lưu ở đầu mỗi chương. Về menu chính sẽ mất tiến độ trong chương đang chơi.'));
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
  const zoneOf = e => (campusMode ? Campus.zoneAt(e.x, e.y) : null);
  const nightOf = z => (z in zoneNight ? zoneNight[z] : sceneNight);
  const huntDelay = () => (hard() ? 3500 : 7000);

  function snapCamera() {
    camX = Math.max(0, Math.min(W() - 20, player.x - 9.5));
    camY = Math.max(0, Math.min(H() - 13, player.y - 6));
  }
  function startScene() {
    held.clear(); hidden = false; stalker = null; spawnAt = 0; guard = null; followAt = null;
    curZone = zoneOf(player) || null;
    if (campusMode) {
      grid = Campus.grid(Story.MAPS);
      bg = Sprites.campus(Story.MAPS, nightOf);
      night = nightOf(curZone);
      mapName = curZone ? Campus.ZONES[curZone].map : mapName;
    }
    snapCamera();
    miniBase = null;
    setMood(night ? 'night' : 'day');
    if (comp) [comp.x, comp.y] = [player.x, player.y];
    refreshObjective();
  }

  function setMap(name, opts) {
    world = null;
    campusMode = !opts.solo && !!Campus.ZONES[name];
    const off = zone => (campusMode ? Campus.ZONES[zone] : { ox: 0, oy: 0 });
    mapName = name;
    sceneNight = !!opts.night; zoneNight = {};
    if (!campusMode) { grid = Story.MAPS[name]; night = sceneNight; bg = Sprites.map(name, grid, night); }
    ents = opts.ents.map(e => { const o = off(e.zone || name); return { ...e, x: e.x + o.ox, y: e.y + o.oy }; });
    [player.x, player.y] = [opts.at[0] + off(name).ox, opts.at[1] + off(name).oy];
    huntZones = opts.hunt ? [{ zone: campusMode ? name : null, type: typeof opts.hunt === 'string' ? opts.hunt : 'ke' }] : [];
    if (campusMode) ents.push(...Campus.ambient(ents, huntZones.map(h => h.zone), [player.x, player.y]));
    Campus.placeItems(ents, campusMode ? Campus.grid(Story.MAPS) : grid, [player.x, player.y]);
    startScene();
    if (opts.guard) guard = { x: opts.guard.path[0][0], y: opts.guard.path[0][1], path: opts.guard.path, i: 1,
      dir: [-1, 0], speed: opts.guard.speed || (hard() ? 380 : 480), next: performance.now() + 2500, look: 'thinh', id: 'thinh' };
  }

  // Cảnh trải trên nhiều khu: đi lại tự do khắp trường, chỉ cửa khóa mới chặn đường
  function setWorld(def) {
    world = true; campusMode = true; sceneNight = true; zoneNight = {}; huntZones = [];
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
        (Campus.GATES[target] || []).forEach(([x, y], i) => ents.push({ id: e.id + '_' + i, kind: 'door',
          name: e.name, x, y, lock: e.lock, consume: e.consume }));
      }
    }
    const [room, x, y] = def.start, start = Campus.ZONES[zoneName(def.rooms[room])];
    [player.x, player.y] = [x + start.ox, y + start.oy];
    ents.push(...Campus.ambient(ents, huntZones.map(h => h.zone), [player.x, player.y]));
    Campus.placeItems(ents, Campus.grid(Story.MAPS), [player.x, player.y]);
    startScene();
  }

  // Người chơi bước sang khu khác
  function updateZone() {
    if (!campusMode) return;
    const z = zoneOf(player);
    if (!z || z === curZone) return;
    curZone = z;
    night = nightOf(z);
    mapName = Campus.ZONES[z].map;
    if (!(stalker && stalker.hunting)) setMood(night ? 'night' : 'day');
    toast(`📍 ${Campus.ZONES[z].title}`, 1500);
    refreshObjective();
  }

  function unlockDoor(e) {
    if (!(state.inv || []).includes(e.lock)) {
      SOUNDS.bad();
      toast(`🔒 Cửa khóa. Cần: ${Story.ITEMS[e.lock] ? Story.ITEMS[e.lock][1] : 'chìa khóa'}.`, 2800);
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
    for (const e of ents) if (e.lock) { x.fillStyle = '#ff3030'; x.fillRect(e.x * scale - 1, e.y * scale - 1, scale + 2, scale + 2); }
    if (campusMode) {
      x.font = `bold ${Math.max(8, Math.round(scale * 2.7))}px Segoe UI`; x.textAlign = 'center';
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
  const RADAR = { x: 902, y: 564, r: 46 };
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
    for (const e of ents) if (targets.includes(e.id)) {
      const dx = e.x - player.x, dy = e.y - player.y, ang = Math.atan2(dy, dx), d = Math.min(r - 7, Math.hypot(dx, dy) * 1.8);
      const size = 6 + Math.round(Math.sin(now / 180));
      g.fillStyle = '#ffd24a'; g.fillRect(x + Math.cos(ang) * d - size / 2, y + Math.sin(ang) * d - size / 2, size, size);
    }
    g.fillStyle = '#ff3a3a'; g.fillRect(x - 4, y - 4, 8, 8);
    // Nhãn phím
    g.fillStyle = '#171019'; g.strokeStyle = '#8a7a6a'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(x + r - 16, y + r - 15, 24, 22, 5); g.fill(); g.stroke();
    g.font = 'bold 13px Consolas, monospace'; g.textAlign = 'center'; g.fillStyle = '#ffe3a0'; g.fillText('M', x + r - 4, y + r + 1);
    g.restore();
  }
  function drawMiniMarks(x, left, top, scale, now) {
    x.fillStyle = '#ffd24a';
    for (const e of ents) if (targets.includes(e.id)) {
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
    const scale = Math.min(660 / W(), 429 / H()), base = buildMini(scale);
    const c = document.createElement('canvas');
    c.width = base.width; c.height = base.height;
    c.style.cssText = 'width:100%;max-width:660px;display:block;margin:8px auto';
    const x = c.getContext('2d');
    x.drawImage(base, 0, 0);
    drawMiniMarks(x, 0, 0, scale, performance.now());
    p.appendChild(c);
    p.appendChild(mk('div', 'muted', 'Chấm trắng xanh: bạn · Ô vàng: mục tiêu · Ô đỏ: cửa đang khóa'));
    addButton(p, 'Đóng', closePanel);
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
    comp = look ? { look, name, x: player.x, y: player.y, id: 'comp', lastWarn: 0 } : null;
  }
  function loseCompanion() {
    state.lost = [...(state.lost || []), comp.name];
    SOUNDS.scare(); redFlash = 1;
    toast(`${comp.name} bị kéo vào bóng tối! Tiếng hét tắt lịm...`, 4500);
    comp = null;
    if (stalker) { const t = farTile(); if (t) [stalker.x, stalker.y] = t; stalker.stunned = performance.now() + 3000; setHunting(false); }
  }

  function waitFor(ids, text) {
    objBase = text;
    targets = ids;
    return new Promise((resolve, reject) => {
      waiting = { ids, resolve, reject };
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
  function lightZone(zone) {
    zoneNight[zone] = false;
    if (!campusMode) return;
    bg = Sprites.campus(Story.MAPS, nightOf);
    if (curZone === zone) { night = false; setMood('day'); }
    flash = .6;
  }

  // Phòng bí mật sau kệ sách thư viện: mở khi đủ manh mối phụ. Cảnh đang chơi được giữ nguyên.
  let secretBack = null;
  function openSecret() {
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
  function chase({ from, ids, text, seconds = 30, speed = 520 }) {
    return new Promise(resolve => {
      let left = seconds, tick;
      const before = wanted;
      setMood('chase');
      const finish = result => {
        clearInterval(tick); monster = null; waiting = null; targets = []; objective('');
        setMood(before);
        resolve(result);
      };
      monster = { x: from[0], y: from[1], next: performance.now() + 1500, speed, caught: () => { SOUNDS.scare(); finish(null); } };
      const show = () => objective(`${text} (${left}s)`);
      show();
      tick = setInterval(() => { if (busy()) return; if (--left <= 0) { SOUNDS.scare(); finish(null); } else show(); }, 1000);
      targets = ids;
      waiting = { ids, resolve: finish };
    });
  }

  const walkable = (x, y) => grid[y] && grid[y][x] === '.' && !ents.some(e => e.x === x && e.y === y && !e.flat);

  // Bước kế tiếp trên đường ngắn nhất từ a tới b (null nếu không có đường)
  function pathStep(a, b) {
    const key = (x, y) => x + ',' + y, prev = new Map([[key(a.x, a.y), null]]);
    const queue = [[a.x, a.y]];
    while (queue.length) {
      const [x, y] = queue.shift();
      if (x === b.x && y === b.y) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (prev.has(key(nx, ny)) || !(walkable(nx, ny) || (nx === b.x && ny === b.y))) continue;
        prev.set(key(nx, ny), [x, y]);
        queue.push([nx, ny]);
      }
    }
    let step = [b.x, b.y];
    if (!prev.has(key(...step))) return null;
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

  // ---------- Kẻ Điểm Danh đi tuần ----------
  function toast(text, ms = 2600) { toastText = text; toastUntil = performance.now() + ms; }
  const floorTiles = zone => {
    const out = [];
    grid.forEach((row, y) => [...row].forEach((c, x) => { if ((!zone || Campus.zoneAt(x, y) === zone) && walkable(x, y)) out.push([x, y]); }));
    return out;
  };
  // Ô xa người chơi nhưng vẫn trong cùng khu
  const farTile = () => {
    const t = floorTiles(campusMode ? curZone : null).filter(([x, y]) => Math.abs(x - player.x) + Math.abs(y - player.y) >= 8);
    return t.length ? t[Math.random() * t.length | 0] : null;
  };
  // Người chơi có đang ở khu có quái không
  const huntHere = () => huntZones.find(h => !h.zone || h.zone === curZone);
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
      if (!here) { spawnAt = 0; return; }
      if (!spawnAt) { spawnAt = now + huntDelay(); huntType = here.type; return; }
      if (now > spawnAt) {
        spawnAt = 0;
        const t = farTile();
        if (t) {
          stalker = { x: t[0], y: t[1], next: now + (hard() ? 500 : 900), hunting: false, stunned: 0, goal: null, type: huntType, look: huntType };
          SOUNDS.knock(3);
          toast({ ke: 'Cộc... cộc... cộc... Nó đang ở trong phòng này.',
            blind: 'Tiếng gõ... Thứ không có mắt đang lần theo tiếng bước chân. Đừng chạy!',
            mirror: 'Mặt gương nứt ra... Bóng trong gương chỉ đi khi bạn quay lưng. Giữ C để đi lùi.' }[huntType], 4500);
        }
      }
      return;
    }
    if (now < stalker.next) return;
    if (now < stalker.stunned) { stalker.next = now + 200; return; }
    const d = dist(stalker), running = now - lastRun < 500, type = stalker.type;
    // Kẻ Điểm Danh: nhìn thấy trong 5 ô, nghe tiếng chạy trong 9 ô
    // Tiếng gõ (mù): chỉ nghe tiếng chạy trong 10 ô, tiếng bước đi trong 3 ô
    // Bóng trong gương: luôn đuổi, nhưng đứng im khi bạn nhìn thẳng vào nó
    let aware;
    if (type === 'blind') aware = !hidden && ((running && d <= 10) || (now - lastStep < 350 && d <= 3) || d <= 1);
    else if (type === 'mirror') aware = !hidden;
    else aware = !hidden && (d <= 5 || (running && d <= 9));
    setHunting(aware);
    if (type === 'mirror' && aware) {
      const [fx, fy] = player.dir;
      if (fx * (stalker.x - player.x) + fy * (stalker.y - player.y) > 0) { stalker.next = now + 120; stalker.frozen = true; return; }
      stalker.frozen = false;
    }
    const chase = type === 'mirror' ? (hard() ? 240 : 300) : type === 'blind' ? (hard() ? 300 : 380) : (hard() ? 330 : 430);
    stalker.next = now + (stalker.hunting ? chase : (hard() ? 540 : 720));
    let step;
    if (stalker.hunting) step = pathStep(stalker, player);
    else {
      if (!stalker.goal || (stalker.goal[0] === stalker.x && stalker.goal[1] === stalker.y) || Math.random() < .05) {
        const t = floorTiles(campusMode ? Campus.zoneAt(stalker.x, stalker.y) : null);
        stalker.goal = t[Math.random() * t.length | 0];
      }
      step = pathStep(stalker, { x: stalker.goal[0], y: stalker.goal[1] });
      if (step && step[0] === player.x && step[1] === player.y) step = null;   // đi tuần không đụng chỗ trốn
    }
    if (!step) { stalker.goal = null; return; }
    [stalker.x, stalker.y] = step;
    SOUNDS.step();
    if (stalker.x === player.x && stalker.y === player.y) hurt();
    else if (comp && !hidden && stalker.x === comp.x && stalker.y === comp.y) loseCompanion();
    if (comp && !stalker.hunting && d <= 6 && now - comp.lastWarn > 9000) {
      comp.lastWarn = now;
      toast(`${comp.name}: Suỵt... có thứ gì đang tới gần.`, 2500);
    }
  }

  function hurt() {
    const now = performance.now();
    if (now < hurtUntil || !stalker) return;
    hurtUntil = now + 1500;
    state.hp = Math.max(0, (state.hp ?? 100) - 35);
    if (state.hp <= 0 && !(waiting && waiting.reject)) state.hp = 1;
    redFlash = 1;
    SOUNDS.scare();
    refreshHud();
    // Nó lùi vào bóng tối rồi quay lại sau
    const t = farTile();
    if (t) [stalker.x, stalker.y] = t;
    stalker.stunned = now + 3000;
    setHunting(false);
    if (state.hp > 0) { toast(`Một luồng lạnh buốt... thoáng thấy một căn kho tối. Máu còn ${state.hp} (Q: dùng thuốc).`, 3200); return; }
    stalker = null; spawnAt = 0;
    const { reject } = waiting;
    waiting = null; targets = []; objective('');
    reject(new Error('GAMEOVER'));
  }

  function flashlight() {
    if ((state.battery ?? 0) < 25) { toast('Pin yếu! Tìm pin đèn 🔋 để sạc.'); SOUNDS.bad(); return; }
    state.battery -= 25;
    beam = 1;
    tone(1800, .08, 'square', .04);
    if (stalker && dist(stalker) <= 4) {
      const s = stalker;
      s.stunned = performance.now() + 3500;
      setHunting(false);
      SOUNDS.bad();
      toast('Ánh đèn làm nó choáng! Chạy đi!');
      setTimeout(() => { const t = farTile(); if (stalker === s && t) [s.x, s.y] = t; }, 1500);
    }
  }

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
    if (hidden) return false;
    if (dist(guard) <= 1) return true;
    const [dx, dy] = guard.dir;
    let x = guard.x, y = guard.y;
    for (let k = 1; k <= 4; k++) {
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
      const [tx, ty] = guard.path[guard.i];
      if (guard.x === tx && guard.y === ty) guard.i = (guard.i + 1) % guard.path.length;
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
    addButton(p, 'Cất vào sổ tay', closePanel);
  }

  function pickup(e) {
    ents = ents.filter(x => x !== e);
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

  const busy = () => advance || $('panel').style.display === 'block' || $('screen').style.display === 'flex' || $('scare').style.display === 'block';

  function nearby() {
    const adj = e => Math.abs(e.x - player.x) + Math.abs(e.y - player.y) <= 1;
    const facing = e => e.x === player.x + player.dir[0] && e.y === player.y + player.dir[1];
    const list = ents.filter(adj);
    return list.find(e => facing(e) && targets.includes(e.id)) || list.find(e => targets.includes(e.id)) || list.find(facing) || list[0];
  }

  function interact() {
    if (busy()) return;
    if (hidden) { hidden = false; toast('Bạn rời chỗ trốn.'); return; }
    const e = nearby();
    if (e && e.pickup) { pickup(e); return; }
    if (e && e.exit) { leaveSecret(); return; }
    if (e && e.secret) { openSecret(); return; }
    if (e && e.reset) { resetCrates(); return; }
    if (e && e.save) { pcMenu(e); return; }
    if (e && e.lock) { unlockDoor(e); return; }
    if (e && e.side) { sideClue(e); return; }
    if (!e || (!(waiting && waiting.ids.includes(e.id)) && !e.line)) {
      if (canHide() && night) {
        hidden = true;
        if (comp) [comp.x, comp.y] = [player.x, player.y];   // bạn đồng hành nấp cùng chỗ
        SOUNDS.open();
        setHunting(false);
        toast('Bạn nín thở trốn vào chỗ tối... (bấm E hoặc di chuyển để ra)');
      }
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
    if (e.code === 'KeyV') { toggleMute(); return; }
    // Bảng đang mở bằng phím nào thì bấm lại phím đó (hoặc Esc) để đóng
    const open = $('panel').style.display === 'block' && $('panel').dataset.toggle;
    if (open && (e.code === open || e.code === 'Escape' || (open === 'Tab' && e.code === 'KeyM'))) { e.preventDefault(); if (!e.repeat) closePanel(); return; }
    if (e.code === 'Escape') { if (!busy() && !menuMode) pauseMenu(); return; }
    if (e.code === 'KeyN' && !busy() && !monster) { showNotebook(); return; }
    if (e.code === 'KeyI' && !busy() && !monster) { showInventory(); return; }
    if ((e.code === 'Tab' || e.code === 'KeyM') && $('screen').style.display !== 'flex') { e.preventDefault(); if (!busy() && !monster && !menuMode) showSchoolMap(); return; }
    if (e.key === 'Shift') { shiftDown = true; return; }
    if (e.code === 'KeyC') { cDown = true; return; }
    if (e.code === 'KeyF' && !busy()) { flashlight(); return; }
    if (e.code === 'KeyQ' && !busy()) { heal(); return; }
    if (DIRS[e.code]) {
      e.preventDefault();
      held.add(e.code);
      // Bấm nhanh một lần vẫn đi được một bước
      if (!e.repeat && !busy()) { move(DIRS[e.code]); lastMove = performance.now(); }
      return;
    }
    if (['Space', 'Enter', 'KeyE'].includes(e.code)) {
      if (advance) { e.preventDefault(); advance(); }
      else if (!busy()) { e.preventDefault(); interact(); }
      return;
    }
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (n && $('panel').style.display === 'block') {
      const b = $('panel').querySelectorAll('button')[n[1] - 1];
      if (b) b.click();
    }
  });
  addEventListener('keyup', e => { held.delete(e.code); if (e.key === 'Shift') shiftDown = false; if (e.code === 'KeyC') cDown = false; });
  addEventListener('blur', () => { held.clear(); shiftDown = false; cDown = false; });
  // Chuột / cảm ứng: bấm ô kề để đi, bấm vào người hoặc vật kề bên để xem
  cv.addEventListener('pointerdown', ev => {
    if (advance) return advance();
    if (busy()) return;
    const r = cv.getBoundingClientRect();
    const sx = (ev.clientX - r.left) / r.width * 960, sy = (ev.clientY - r.top) / r.height * 624;
    if (Math.hypot(sx - RADAR.x, sy - RADAR.y) < RADAR.r + 14 && !monster) return showSchoolMap();
    const x = Math.floor((ev.clientX - r.left) / r.width * 20 + camX), y = Math.floor((ev.clientY - r.top) / r.height * 13 + camY);
    const dx = x - player.x, dy = y - player.y;
    if (!dx && !dy) return interact();
    const dir = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    const adjacent = Math.abs(dx) + Math.abs(dy) === 1;
    if (adjacent && ents.some(e => e.x === x && e.y === y && !e.flat)) { player.dir = dir; interact(); }
    else move(dir);
  });

  function move([dx, dy]) {
    if (!cDown) player.dir = [dx, dy];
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
      player.step = player.step === 1 ? 2 : 1;
      player.stepUntil = performance.now() + 130;
      SOUNDS.walk();
      lastStep = performance.now();
      const it = ents.find(x => x.pickup && x.x === player.x && x.y === player.y);
      if (it) pickup(it);
      updateZone();
      if (box) checkPlates();
    }
    if (monster && monster.x === player.x && monster.y === player.y) monster.caught();
    if (stalker && stalker.x === player.x && stalker.y === player.y) hurt();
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
  const vignette = g.createRadialGradient(480, 312, 230, 480, 312, 620);
  vignette.addColorStop(0, '#00000000'); vignette.addColorStop(1, '#000000b0');

  function draw(now) {
    if (!bg) bg = Sprites.map(mapName, grid, night);
    // Camera đi theo nhân vật
    const tx = Math.max(0, Math.min(W() - 20, player.x - 9.5)), ty = Math.max(0, Math.min(H() - 13, player.y - 6));
    camX += (tx - camX) * .22; camY += (ty - camY) * .22;
    const ox = Math.round(camX * 16) * 3, oy = Math.round(camY * 16) * 3;
    g.drawImage(bg, ox / 3, oy / 3, 320, 208, 0, 0, 960, 624);
    g.save();
    g.translate(-ox, -oy);

    // Vẽ từ trên xuống dưới để người đứng sau bị che đúng
    const list = ents.map(e => ({ e }));
    if (!menuMode) list.push({ e: player, me: true });
    if (monster) list.push({ e: monster, ke: true });
    if (stalker) list.push({ e: stalker, ke: true });
    if (guard) list.push({ e: guard });
    if (comp && !hidden && !(comp.x === player.x && comp.y === player.y)) list.push({ e: comp });
    list.sort((a, b) => (a.e.y - (a.e.plate ? .5 : 0)) - (b.e.y - (b.e.plate ? .5 : 0)));
    for (const { e, me, ke } of list) {
      const px = e.x * T, py = e.y * T;
      if (ke) {
        const jitter = Math.random() < .1 ? Math.random() * 6 - 3 : 0;
        const stunned = e.stunned && now < e.stunned;
        g.globalAlpha = stunned ? .25 + Math.random() * .3 : .8 + Math.random() * .2;
        g.drawImage(Sprites.person(e.look || 'ke', toward(e, player)), px - 6 + jitter, py - 16, 60, 60);
        g.globalAlpha = 1;
        continue;
      }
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
      const frame = me && now < player.stepUntil ? player.step : 0;
      const dir = me ? dirName(player.dir) : e.dir ? dirName(e.dir) : dist(e) <= 2 ? toward(e, player) : 'down';
      if (me && hidden) g.globalAlpha = .35;
      g.drawImage(Sprites.person(me ? 'huy' : e.look || e.id, dir, frame), px, py - 3, T, T);
      g.globalAlpha = 1;
    }
    g.restore();

    if (campusMode ? !!Campus.ZONES[curZone]?.outdoor : mapName === 'yard') {
      g.strokeStyle = '#aac4ff40'; g.lineWidth = 1.5;
      g.beginPath();
      for (const d of drops) {
        d.y += d.v; d.x -= d.v * .25;
        if (d.y > 640) { d.y = -20; d.x = Math.random() * 1100; }
        g.moveTo(d.x, d.y); g.lineTo(d.x + 3, d.y - 12);
      }
      g.stroke();
    }
    if (night) {
      const cx = player.x * T + T / 2 - ox, cy = player.y * T + T / 2 - oy;
      const r = 270 + Math.sin(now / 130) * 6 - (Math.random() < .03 ? 25 : 0);
      const light = g.createRadialGradient(cx, cy, 50, cx, cy, r);
      light.addColorStop(0, '#0a0c2000'); light.addColorStop(.6, '#05061890'); light.addColorStop(1, '#020208f8');
      g.fillStyle = light; g.fillRect(0, 0, 960, 624);
      if (flash <= 0 && !busy() && Math.random() < 1 / 1500) { flash = 1; SOUNDS.thunder(); }
    } else {
      g.fillStyle = vignette; g.fillRect(0, 0, 960, 624);
    }
    // Đèn pin chiếu, bị thương, bị phát hiện
    if (beam > 0) {
      const bx = (player.x + player.dir[0] * 2) * T + T / 2 - ox, by = (player.y + player.dir[1] * 2) * T + T / 2 - oy;
      const b = g.createRadialGradient(bx, by, 10, bx, by, 200);
      b.addColorStop(0, `rgba(255,250,220,${beam * .8})`); b.addColorStop(1, 'rgba(255,250,220,0)');
      g.fillStyle = b; g.fillRect(0, 0, 960, 624);
      beam -= .04;
    }
    if (stalker && stalker.hunting) {
      g.strokeStyle = `rgba(200,0,0,${.35 + .25 * Math.sin(now / 110)})`;
      g.lineWidth = 18; g.strokeRect(0, 0, 960, 624);
    }
    if (redFlash > 0) { g.fillStyle = `rgba(160,0,0,${redFlash * .55})`; g.fillRect(0, 0, 960, 624); redFlash -= .025; }
    if (flash > 0) { g.fillStyle = `rgba(200,210,255,${flash * .45})`; g.fillRect(0, 0, 960, 624); flash -= .05; }
    if (settings.grain) g.drawImage(grain, -Math.random() * 160, -Math.random() * 104, 1120, 728);

    // Đèn pin của bác Vinh
    g.save();
    g.translate(-ox, -oy);
    if (guard) {
      const cx = guard.x * T + T / 2, cy = guard.y * T + T / 2, [dx, dy] = guard.dir;
      const fx = cx + dx * T * 4.5, fy = cy + dy * T * 4.5, sx = -dy * T * 1.6, sy = dx * T * 1.6;
      const cone = g.createRadialGradient(cx, cy, 10, cx, cy, T * 4.8);
      cone.addColorStop(0, 'rgba(255,240,190,.45)'); cone.addColorStop(1, 'rgba(255,240,190,0)');
      g.fillStyle = cone;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(fx + sx, fy + sy); g.lineTo(fx - sx, fy - sy); g.closePath(); g.fill();
      if (dist(guard) <= 5) g.drawImage(Sprites.person('thinh', dirName(guard.dir)), guard.x * T, guard.y * T - 3, T, T);
    }
    g.restore();
    // Đồng hồ vòng lặp
    if (clock && !menuMode) {
      const late = clock.min >= 23 * 60, blink = late && clock.min >= 23 * 60 + 10 && Math.sin(now / 150) > 0;
      g.textAlign = 'center'; g.font = 'bold 22px Consolas, monospace';
      g.fillStyle = '#000000b8'; g.fillRect(430, 34, 100, 30);
      g.fillStyle = blink ? '#ff6060' : late ? '#ff3a3a' : '#e8e2d8';
      g.fillText(hhmm(clock.min), 480, 57);
    }
    const psx = player.x * T + T / 2 - ox, psy = player.y * T + T / 2 - oy;   // vị trí nhân vật trên màn hình
    $('objective').style.opacity = psx < 420 && psy < 100 ? .25 : 1;
    $('stats').style.opacity = psx > 420 && psy < 80 ? .3 : 1;
    if ((night || state.hp < 100) && !menuMode) {
      g.globalAlpha = psx < 240 && psy < 200 ? .22 : 1;
      drawBars();
      g.globalAlpha = 1;
    }
    if (hidden) {
      g.textAlign = 'center'; g.font = 'bold 20px Segoe UI'; g.fillStyle = '#9ad0ff';
      g.fillText('ĐANG TRỐN', 480, 150);
    }
    if (now < toastUntil) {
      g.textAlign = 'center'; g.font = 'bold 16px Segoe UI';
      const w = g.measureText(toastText).width + 30;
      g.fillStyle = '#120d17ee'; g.strokeStyle = '#6a4a2a'; g.lineWidth = 1.5;
      g.beginPath(); g.roundRect(480 - w / 2, 574, w, 32, 16); g.fill(); g.stroke();
      g.fillStyle = '#ffe3a0'; g.fillText(toastText, 480, 595);
    }
    if (!menuMode) drawRadar(now);
    // Mục tiêu ngoài màn hình: mũi tên ở mép chỉ hướng
    for (const e of ents) if (targets.includes(e.id)) {
      const sx = e.x * T + T / 2 - ox, sy = e.y * T + T / 2 - oy;
      if (sx > 0 && sx < 960 && sy > 0 && sy < 624) continue;
      let ax = Math.max(30, Math.min(930, sx)), ay = Math.max(70, Math.min(594, sy));
      if (ax < 230 && ay < 180) ay = 180;
      if (ax > 820 && ay > 480) ay = 480;
      const ang = Math.atan2(sy - ay, sx - ax);
      g.save(); g.translate(ax, ay); g.rotate(ang);
      g.fillStyle = '#ffd24a'; g.strokeStyle = '#1a0a00'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(18, 0); g.lineTo(-8, -11); g.lineTo(-8, 11); g.closePath(); g.stroke(); g.fill();
      g.restore();
    }
    // Gợi ý phím E khi đứng cạnh thứ tương tác được
    if (!menuMode && !busy() && !hidden) {
      const e = nearby();
      if (e && (e.pickup || e.save || e.lock || e.side || e.line || e.exit || e.secret || e.reset || targets.includes(e.id))) {
        const label = e.pickup ? 'E  Nhặt' : e.save ? 'E  Máy tính' : e.lock ? 'E  Mở khóa' : e.reset ? 'E  Đặt lại thùng'
          : e.exit ? 'E  Ra ngoài' : e.lever ? 'E  Gạt cầu dao' : e.line && !e.kind ? 'E  Nói chuyện' : 'E  Xem';
        const cx = player.x * T + T / 2 - ox, cy = player.y * T + T + 4 - oy;
        g.font = 'bold 13px Segoe UI'; g.textAlign = 'center';
        const w = g.measureText(label).width + 18;
        g.fillStyle = '#120d17e8'; g.strokeStyle = '#ffb347'; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect(cx - w / 2, cy, w, 20, 10); g.fill(); g.stroke();
        g.fillStyle = '#ffe3a0'; g.fillText(label, cx, cy + 14);
      }
    }
    // Tên và dấu "!" vẽ sau bóng tối để luôn đọc được
    g.save();
    g.translate(-ox, -oy);
    g.textAlign = 'center'; g.font = 'bold 13px Segoe UI';
    for (const e of ents) {
      const cx = e.x * T + T / 2;
      if (e.name && dist(e) <= 3) {
        const w = g.measureText(e.name).width + 10;
        g.fillStyle = '#000000b0'; g.fillRect(cx - w / 2, e.y * T - 21, w, 17);
        g.fillStyle = '#f2e8d8'; g.fillText(e.name, cx, e.y * T - 8);
      }
      if (targets.includes(e.id)) {
        const y = Math.round(e.y * T - 46 + Math.sin(now / 200) * 3);
        g.fillStyle = '#1a0a00'; g.fillRect(cx - 5, y - 2, 10, 22);
        g.fillStyle = '#ffd24a'; g.fillRect(cx - 3, y, 6, 11); g.fillRect(cx - 3, y + 14, 6, 4);
      }
    }
    g.restore();
  }

  // Thanh máu, thể lực, pin đèn
  function drawBars() {
    const y = 80;
    g.fillStyle = '#120d17e0'; g.strokeStyle = '#4a2a34'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(8, y, 200, 82, 8); g.fill(); g.stroke();
    g.textAlign = 'left';
    const row = (i, icon, v, from, to, text) => {
      const ry = y + 8 + i * 18;
      g.font = '13px Segoe UI'; g.fillStyle = '#fff'; g.fillText(icon, 15, ry + 11);
      g.fillStyle = '#2a1e28'; g.beginPath(); g.roundRect(36, ry + 1, 126, 11, 6); g.fill();
      const w = 126 * Math.max(0, Math.min(100, v)) / 100;
      if (w > 2) {
        const grad = g.createLinearGradient(36, 0, 162, 0);
        grad.addColorStop(0, from); grad.addColorStop(1, to);
        g.fillStyle = grad; g.beginPath(); g.roundRect(36, ry + 1, w, 11, 6); g.fill();
      }
      g.font = 'bold 10px Segoe UI'; g.fillStyle = '#d8cfc2'; g.fillText(text, 168, ry + 10);
    };
    const hp = state.hp ?? 100, bat = state.battery ?? 0;
    row(0, '❤', hp, '#8a1018', '#ff5a5a', String(hp));
    row(1, '⚡', stamina, '#1f6a34', '#6ada7a', 'Shift');
    row(2, '🔦', bat, '#8a6a10', '#ffe070', 'F');
    g.font = '13px Segoe UI'; g.fillStyle = '#fff'; g.fillText('💊', 15, y + 74);
    g.font = 'bold 11px Segoe UI'; g.fillStyle = '#d8cfc2'; g.fillText(`Thuốc × ${items().med}`, 36, y + 73);
    g.fillText('Q', 168, y + 73);
  }

  function loop(now) {
    const dt = now - (lastFrame || now);
    lastFrame = now;
    if (!menuMode && $('screen').style.display !== 'flex') state.playMs = (state.playMs || 0) + Math.min(dt, 100);
    if (!busy() && !menuMode) clockTick(dt);
    if (!busy()) {
      const code_ = [...held].pop();
      const running = shiftDown && code_ && stamina > 2;
      if (code_ && now - lastMove > (running ? 80 : 140)) {
        lastMove = now;
        if (running) { stamina = Math.max(0, stamina - 4); lastRun = now; }
        move(DIRS[code_]);
      }
      if (!running) stamina = Math.min(100, stamina + .35);
      monsterStep(now);
      stalkerStep(now);
      guardStep(now);
    } else {
      if (guard) guard.next = Math.max(guard.next, now + 300);
      if (monster) monster.next = now + monster.speed;
      if (stalker) stalker.next = Math.max(stalker.next, now + 300);
    }
    draw(now);
    requestAnimationFrame(loop);
  }

  // ---------- Lưu game ----------
  const SAVE = 'songhan-bay-dem';
  const CLEAR = 'songhan-bay-dem-phadao';
  const loadClear = () => { try { return JSON.parse(localStorage.getItem(CLEAR)) || {}; } catch (e) { return {}; } };
  const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return null; } };
  const save = data => { try { localStorage.setItem(SAVE, JSON.stringify(data)); } catch (e) { /* bỏ qua */ } };

  const E = {
    state, say, choose, code, order, react, title, setMap, waitFor, chase,
    sound: (name, arg) => SOUNDS[name](arg),
    mood: setMood,
    refresh: refreshHud,
    remove: id => { ents = ents.filter(e => e.id !== id); },
    add: e => { ents.push({ ...e }); },
    setWorld,
    focus: keys => { focusKeys = keys; },
    update: updateEnt,
    light: lightZone,
    companion: setCompanion,
    checkpoint: chapter => writeSave(chapter, 0),
    lastSave: () => lastSave,
    resave: () => { if (lastSave) writeSave(lastSave.chapter, lastSave.stage); },
    present,
    gameOver: async kind => {
      stalker = null; guard = null; spawnAt = 0; hidden = false; clock = null;
      const again = ['↻  Tải lại điểm lưu gần nhất', '⌂  Về menu chính'];
      let pick;
      setMood('night');
      if (kind === 'LOOP') {
        SOUNDS.ring();
        pick = await title('GAME OVER', 'Mọi thứ chìm vào bóng tối.', again);
      } else if (kind === 'TRAP') {
        await jumpscare();
        pick = await title('BẠN ĐÃ CHẾT', `${deathText}\n\nGAME OVER. Một lựa chọn sai.`, again);
      } else if (kind === 'GUARD') {
        SOUNDS.keys(); SOUNDS.bad(); redFlash = 1;
        pick = await title('BỊ PHÁT HIỆN', 'Ánh đèn pin rọi thẳng vào mặt.\n"Cháu làm gì dưới này giờ này?"\nChùm chìa khóa giơ lên...\n\nGAME OVER.', again);
      } else {
        await jumpscare();
        pick = await title('BẠN ĐÃ BỊ BẮT', 'Bóng đen trùm lấy Huy. Lạnh buốt.\n\nGAME OVER.', again);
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
    setDeath: text => { deathText = text; },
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

  async function main() {
    requestAnimationFrame(loop);
    for (;;) {
      const saved = load();
      const pick = await mainMenu(saved);
      Object.keys(state).forEach(k => delete state[k]);
      Object.assign(state, pick === 'continue' ? saved.state : Story.newState());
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
      await Story.run(E, pick === 'continue' ? saved.chapter : 0, pick === 'continue' ? saved.stage || 0 : 0);
      save(null);
    }
  }
  main();
})();
