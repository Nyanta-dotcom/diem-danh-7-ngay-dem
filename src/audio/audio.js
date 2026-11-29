// Âm thanh: nhạc nền và hiệu ứng, tạo bằng Web Audio (không cần file nhạc).
// Engine chỉ gọi những gì được export ở đây; phần còn lại là nội bộ.
import { settings } from '../core/settings.js';

// Khoảng cách (ô) tới phản diện gần nhất, để nhạc rượt đuổi dồn dập khi nó tới gần. Engine cài hàm này.
let threatDistance = () => 8;
export const setThreatDistance = fn => { threatDistance = fn; };
// Đã có tiếng chưa (trình duyệt chỉ cho phát sau lần bấm đầu tiên)
export const soundReady = () => !!audio;
export const wantedMood = () => wanted;

let audio = null, master, musicBus, sfxBus, rainGain, noiseBuf;
let mood = null, wanted = null, timers = [], moodGen = 0;

// Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm phím hoặc chuột
function ctx() {
  // iOS còn có trạng thái 'interrupted' sau khi chuyển ứng dụng hay có cuộc gọi
  if (audio) { if (audio.state !== 'running' && audio.state !== 'closed') audio.resume(); return audio; }
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  master = audio.createGain(); master.gain.value = settings.sound ? 1 : 0; master.connect(audio.destination);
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

export function tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, bus = sfxBus) {
  if (!audio) return;
  const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + delay;
  o.type = type; o.frequency.value = freq;
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(v).connect(bus);
  o.start(t); o.stop(t + dur + 0.05);
}
export function noise(dur, freq, vol, delay = 0, bus = sfxBus) {
  if (!audio) return;
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), v = audio.createGain(), t = audio.currentTime + delay;
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
  v.gain.setValueAtTime(vol, t);
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(v).connect(bus);
  s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

export const SOUNDS = {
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
export function voice({ type = 'sine', from, to = from, vol, attack = .05, dur, delay = 0, vibrato = 0, rate = 5, filter, q = 1 }) {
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
export function breath(from, to, dur, vol, delay = 0, q = 8) {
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
export const EVENTS = {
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
    const d = threatDistance(), close = d <= 4;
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
export function setMood(name) { wanted = name; applyMood(); }

// Cài đặt vừa đổi: chỉnh âm lượng, đổi phong cách nhạc nếu cần
export function applySettings() {
  if (audio) {
    const t = audio.currentTime;
    master.gain.setTargetAtTime(settings.sound ? 1 : 0, t, .05);
    musicBus.gain.setTargetAtTime(settings.music / 100, t, .05);
    sfxBus.gain.setTargetAtTime(settings.sfx / 100, t, .05);
  }
  restyle();
}
const unlock = () => { if (ctx()) applyMood(); };
addEventListener('pointerdown', unlock, true);
// Điện thoại (nhất là iPhone) chỉ cho phát tiếng từ lúc nhấc ngón lên
addEventListener('pointerup', unlock, true);
addEventListener('touchend', unlock, true);
addEventListener('click', unlock, true);
// Nút gạt im lặng của iPhone mặc định tắt luôn tiếng game: xin kiểu phát như xem phim (iOS 16.4 trở lên)
if (navigator.audioSession) navigator.audioSession.type = 'playback';
addEventListener('keydown', unlock, true);
