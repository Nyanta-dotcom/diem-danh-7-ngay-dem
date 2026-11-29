// Luật trò nín thở (hàm thuần, không vẽ, không phát tiếng): một lượt h đi qua các lần bấm.
// bar = thanh lực, rings = vòng củ hành, arrows = bấm mũi tên. rule lấy từ balance.json → breath.
export const BREATHS = ['bar', 'rings', 'arrows'];
export const ARROWS = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'];
const TAU = Math.PI * 2;

export function newRound(kind, rule, need) {
  return { kind, rule, t: 0, wait: rule.ready, hits: 0, miss: 0, need, flash: 0, phase: 0, angle: -Math.PI / 2, mid: .5, half: 0 };
}

// Độ khó tăng dần: k đi từ 0 (lần đầu) tới 1 (lần cuối)
export const progress = h => (h.need > 1 ? h.hits / (h.need - 1) : 1);
export const mix = (h, [first, last]) => first + (last - first) * progress(h);

// Chuẩn bị lần bấm kế: vùng xanh, chỗ đặt vùng xanh, dãy mũi tên
export function nextStage(h, rand) {
  if (h.kind === 'bar') {
    h.half = mix(h, h.rule.bar.half);   // vùng xanh nhỏ dần, lần cuối bé nhất
    // Lần đầu ở giữa, sau đó lệch qua trái, phải
    h.mid = h.hits ? .5 + (h.mid < .5 ? 1 : h.mid > .5 ? -1 : rand() < .5 ? 1 : -1) * (.16 + rand() * (.3 - h.half - .02)) : .5;
  } else if (h.kind === 'rings') {
    h.half = mix(h, h.rule.rings.half);
    h.mid = rand() * TAU;
  } else {
    const length = h.rule.arrows.len[h.hits];
    h.keys = Array.from({ length }, () => ARROWS[rand() * 4 | 0]);
    h.done = 0;
    h.limit = h.left = 1000 + length * h.rule.arrows.each;
  }
}

// Mỗi khung hình. Trả về 'miss' (hết giờ một lượt mũi tên), 'timeout' (hết cả trò) hoặc null.
export function tick(h, dt) {
  h.flash *= .9 ** (dt * .03);   // chữ "Trúng rồi", "Trượt" còn lại đủ lâu để đọc
  if (h.wait > 0) { h.wait -= dt; return null; }   // đang chuẩn bị: chưa chạy, chưa tính giờ
  h.t += dt;
  if (h.kind === 'bar') h.phase = (h.phase + dt / mix(h, h.rule.bar.ms)) % 2;
  else if (h.kind === 'rings') h.angle += (h.hits % 2 ? -1 : 1) * dt * TAU / mix(h, h.rule.rings.ms);
  else if ((h.left -= dt) <= 0) return 'miss';
  return h.t > h.rule.limit ? 'timeout' : null;
}

export const barPos = h => (h.phase < 1 ? h.phase : 2 - h.phase);   // chạy đều qua lại 0..1
export const ringGap = h => { const d = (h.angle - h.mid) % TAU; return Math.abs((d + Math.PI * 3) % TAU - Math.PI); };

// Bấm E/Space: true trúng, false trượt, null chưa tính (đang chuẩn bị, hoặc trò mũi tên)
export function press(h) {
  if (h.wait > 0) return null;
  if (h.kind === 'bar') return Math.abs(barPos(h) - h.mid) <= h.half;
  if (h.kind === 'rings') return ringGap(h) <= h.half * TAU;
  return null;
}

// Bấm một mũi tên: 'wrong', 'step' (đúng, chưa hết dãy), 'done' (đủ dãy) hoặc null (không tính)
export function arrow(h, key) {
  if (h.kind !== 'arrows' || h.wait > 0) return null;
  if (h.keys[h.done] !== key) return 'wrong';
  h.done++;
  return h.done === h.keys.length ? 'done' : 'step';
}

// Ghi một lần trúng hoặc trượt. Trả về 'win', 'lose', 'next' (sang lần mới) hoặc 'again' (thử lại cùng lần)
export function result(h, good) {
  h.flash = good ? 1 : -1;
  if (good) h.hits++; else h.miss++;
  if (h.hits >= h.need) return 'win';
  if (h.miss > h.rule.spare) return 'lose';
  return good || h.kind === 'arrows' ? 'next' : 'again';
}
