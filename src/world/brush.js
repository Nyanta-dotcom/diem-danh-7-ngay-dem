// Cọ vẽ điểm ảnh có khối: hình tròn, chi, mảng. Mỗi hình tự tính sáng từ trên bên trái rồi làm tròn về
// 6 nấc màu (nấc tối ngả tím, nấc sáng ngả vàng), có trộn chấm giữa hai nấc như pixel vẽ tay.
export const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const parse = hex => { const n = parseInt(hex.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const ramps = new Map();
export function ramp(hex) {
  if (ramps.has(hex)) return ramps.get(hex);
  const c = parse(hex), lum = (c[0] * 3 + c[1] * 6 + c[2]) / 10, lift = Math.max(0, 1 - lum / 70);
  const tone = (k, cool, warm, add) => c.map((v, i) => Math.max(0, Math.min(255, Math.round((v * k) * (1 - cool - warm) + [22, 18, 48][i] * cool + [255, 236, 200][i] * warm + add * lift))));
  const out = [tone(.42, .3, 0, 0), tone(.62, .18, 0, 0), tone(.82, .07, 0, 5), tone(1, 0, 0, 14), tone(1.1, 0, .1, 30), tone(1.14, 0, .28, 48)];
  ramps.set(hex, out);
  return out;
}

export function brush(w, h, flip = false) {
  const px = new Array(w * h).fill(null), LX = flip ? .62 : -.62, LY = -.66, LZ = .42;
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; };
  // k: độ sáng 0-1 -> nấc màu
  const tone = (R, k, x, y, dith = .12) => R[Math.max(0, Math.min(5, Math.floor(k * 6 + ((x + y) & 1 ? dith : -dith))))];
  const B = {
    w, h, px, put, flip,
    dot: (x, y, hex) => put(x, y, parse(hex)),
    box(x, y, bw, bh, hex) { const c = parse(hex); for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) put(x + i, y + j, c); },
    // Khối tròn, n > 2 thì vuông vức dần. tex(x, y, u, v) cộng thêm vào độ sáng, trả null để bỏ điểm đó
    ball(cx, cy, rx, ry, hex, { n = 2, tex, flat = 0, base = .5, dith } = {}) {
      const R = ramp(hex);
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const u = (x - cx) / rx, v = (y - cy) / ry, d = Math.abs(u) ** n + Math.abs(v) ** n;
        if (d > 1) continue;
        const z = Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v)));
        let k = base + ((u * LX + v * LY) * .5 + (z - .6) * LZ) * (1 - flat);
        if (tex) { const t = tex(x, y, u, v); if (t === null) continue; k += t || 0; }
        put(x, y, tone(R, k, x, y, dith));
      }
    },
    // Tay, chân, xúc tu: ống thuôn từ đầu này sang đầu kia
    limb(x1, y1, r1, x2, y2, r2, hex, { tex, base = .5, round = true } = {}) {
      const R = ramp(hex), dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1, len = Math.sqrt(len2), m = Math.max(r1, r2) + 1;
      for (let y = Math.floor(Math.min(y1, y2) - m); y <= Math.max(y1, y2) + m; y++) for (let x = Math.floor(Math.min(x1, x2) - m); x <= Math.max(x1, x2) + m; x++) {
        const raw = ((x - x1) * dx + (y - y1) * dy) / len2, t = Math.max(0, Math.min(1, raw));
        if (!round && (raw < 0 || raw > 1)) continue;
        const r = r1 + (r2 - r1) * t, ox = x - x1 - dx * t, oy = y - y1 - dy * t, d = Math.hypot(ox, oy);
        if (d > r) continue;
        const u = ox / r, v = oy / r;
        let k = base + (u * LX + v * LY) * .46 + (Math.sqrt(1 - Math.min(1, d * d / r / r)) - .6) * LZ;
        if (tex) { const q = tex(x, y, t, (ox * -dy + oy * dx) / len / r); if (q === null) continue; k += q || 0; }
        put(x, y, tone(R, k, x, y));
      }
    },
    // Thân áo: mỗi hàng một nửa bề rộng quanh cx
    rows(cx, y0, half, hex, { tex, base = .5, curve = .4 } = {}) {
      const R = ramp(hex);
      half.forEach((r, j) => { for (let x = Math.ceil(cx - r); x <= cx + r; x++) {
        const y = y0 + j, u = (x - cx) / (r || 1);
        let k = base + u * LX * curve + .06 - Math.abs(u) ** 3 * .16;
        if (tex) { const t = tex(x, y, u, j / half.length); if (t === null) continue; k += t || 0; }
        put(x, y, tone(R, k, x, y));
      } });
    },
    // Đa giác phẳng, độ sáng k là số hoặc hàm (x, y)
    poly(pts, hex, k = .5) {
      const R = ramp(hex), ys = pts.map(p => p[1]);
      for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) {
        const hit = [];
        pts.forEach(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y && by > y) || (by <= y && ay > y)) hit.push(ax + (y - ay) / (by - ay) * (bx - ax)); });
        hit.sort((a, b) => a - b);
        for (let i = 0; i + 1 < hit.length; i += 2) for (let x = Math.ceil(hit[i] - .5); x <= hit[i + 1]; x++) { const v = typeof k === 'function' ? k(x, y) : k; if (v !== null) put(x, y, tone(R, v, x, y)); }
      }
    },
    line(x1, y1, x2, y2, hex) { const c = parse(hex), n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); for (let i = 0; i <= n; i++) put(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, c); },
    shade(x, y, f) { x = Math.round(x); y = Math.round(y); const i = y * w + x; if (x >= 0 && y >= 0 && x < w && y < h && px[i]) px[i] = px[i].map((v, j) => Math.max(0, Math.min(255, v * f + (f < 1 ? [2, 2, 8][j] : 0)))); },
    // Viền ngoài: màu tối của chính điểm kề bên, không phải viền đen đều
    outline(k = .26) {
      const src = px.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (src[y * w + x]) continue;
        for (const [i, j] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
          const c = x + i >= 0 && y + j >= 0 && x + i < w && y + j < h && src[(y + j) * w + x + i];
          if (c) { px[y * w + x] = [c[0] * k + 5, c[1] * k + 4, c[2] * k + 10]; break; }
        }
      }
    },
    canvas(dst) {
      const c = dst || document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'), img = g.createImageData(w, h);
      px.forEach((c2, i) => { if (!c2) return; const x = i % w, o = ((i - x) + (flip ? w - 1 - x : x)) * 4; img.data[o] = c2[0]; img.data[o + 1] = c2[1]; img.data[o + 2] = c2[2]; img.data[o + 3] = c2[3] ?? 255; });
      g.putImageData(img, 0, 0);
      return c;
    },
  };
  return B;
}
