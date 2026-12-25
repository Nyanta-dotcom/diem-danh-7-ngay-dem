// Nguồn sáng của trường lúc đèn còn sáng: 21:30, trời mưa đêm.
// Trong nhà là đèn huỳnh quang và đèn bàn, ngoài sân là cột đèn vàng trên nền trời xanh thẫm.
// Mọi thứ được nướng sẵn một lần ra hai lớp, 1 điểm lớp = 3 điểm màn hình (16 điểm mỗi ô):
//   light: nhân (multiply) lên hình   bloom: cộng (lighter) quầng sáng và vệt đèn soi xuống nền ướt
import { Campus } from './campus.js';
import { windowLit } from './outside.js';

export const PX = 16;   // số điểm của lớp sáng trên một ô

const TUBE = [255, 246, 222], COLD = [214, 238, 244], CLEAN = [240, 250, 240], GREENISH = [226, 240, 214];
const TUNGSTEN = [255, 208, 138], SODIUM = [255, 188, 104], MOON = [74, 94, 142];

// [x, y] tính theo ô trong phòng; r: tầm sáng (ô). flick: bóng chập chờn. post: cột đèn ngoài trời, phải đứng trên ô không đi được
// gloss: nền bóng tới mức nào (vệt đèn soi xuống sàn)
export const FIXTURES = {
  classroom: { ambient: [98, 96, 112], color: TUBE, r: 5.4, gloss: .07, tube: true, lamps: [[4.5, 3.4], [10, 3.4], [15.5, 3.4], [4.5, 8.8], [10, 8.8], [15.5, 8.8]], flick: 5 },
  hall: { ambient: [84, 92, 100], color: GREENISH, r: 4.4, gloss: .2, tube: true, lamps: [[2.5, 6], [7.5, 6], [12.5, 6], [17.5, 6], [10, 1.4], [10, 10.6]], flick: 2 },   // hai bóng cuối ở sảnh trước, sảnh sau
  library: { ambient: [84, 70, 84], color: TUNGSTEN, r: 5, gloss: 0, lamps: [[3, 3.8], [9.5, 3.4], [16.5, 3.8], [3, 9.8], [11.5, 7.4], [16.5, 9.8], [9, 11]], flick: 3 },
  wc: { ambient: [82, 98, 108], color: COLD, r: 5, gloss: .24, tube: true, lamps: [[4, 4.6], [10, 4.6], [16, 4.6]], flick: 1 },
  room: { ambient: [112, 122, 122], color: CLEAN, r: 5.6, gloss: .16, tube: true, lamps: [[4, 5], [10, 5], [16, 5], [10, 9.8]], flick: -1, power: .66 },
  nhaxe: { ambient: [58, 64, 88], color: SODIUM, r: 5, gloss: .1, lamps: [[4, 4], [10.5, 4], [16.5, 4], [6, 9], [14, 9]], flick: 4 },
  yard: { ambient: MOON, color: SODIUM, r: 6.4, gloss: .34, post: true, lamps: [[2.5, 1.2], [17.5, 1.2], [.5, 9.2], [19.5, 9.2]], flick: 3,
    spill: [[10, 12.4, 5.4, [214, 232, 255], .62], [10, 1.4, 3.8, [255, 208, 138], .6]] },   // sảnh tòa nhà hắt ra, đèn trên cổng
  garden: { ambient: [60, 84, 106], color: SODIUM, r: 5.4, gloss: 0, post: true, lamps: [[4.5, 2.6], [15.5, 8.6]], flick: 1 },
  backyard: { ambient: [76, 92, 130], color: SODIUM, r: 5.8, gloss: .24, post: true, lamps: [[.5, 9.2], [19.5, 2.4], [14.5, 12.1]], flick: 1,
    spill: [[10, .8, 4.8, [214, 232, 255], .58]] },   // sảnh sau hắt ra
  ham: { ambient: [70, 66, 70], color: TUNGSTEN, r: 4, gloss: .1, lamps: [[4, 7.4], [15, 7.4]], flick: 0 },
  kho: { ambient: [66, 60, 62], color: TUNGSTEN, r: 4.4, gloss: 0, lamps: [[9.5, 6]], flick: 0 },
  secret: { ambient: [88, 74, 64], color: TUNGSTEN, r: 4.4, gloss: 0, lamps: [[8.5, 5.4]], flick: -1 },
};
const OFF = [15, 19, 34];            // khu đã tắt đèn nhìn từ khu còn sáng
const OUTSIDE = [44, 56, 86];        // mái nhà dưới trời mưa
// Đèn đường ven sông và trên đường Hoa Phượng: [x, y] theo ô của bản đồ trường
export const STREET = { ambient: [56, 72, 112], color: SODIUM, r: 5.6, gloss: .34, post: true, flick: 6,
  lamps: [[3.35, 5], [3.35, 13], [3.35, 21], [3.35, 29], [3.35, 37], [12, 1.36], [22, 1.36], [51, 1.36], [61, 1.36]] };
const BLOCKS = '#W';                 // vật chắn ánh đèn

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

// Vùng một bóng đèn soi tới, đã trừ phần khuất sau tường. Trả về hình vuông cạnh 2r ô.
function pool(grid, lx, ly, r, color, power) {
  const R = Math.ceil(r), n = R * 2 + 1, tx = Math.floor(lx), ty = Math.floor(ly);
  const mask = canvas(n, n), mg = mask.getContext('2d'), img = mg.createImageData(n, n);
  const blocked = (x, y) => { const row = grid[y]; return !row || row[x] === undefined || BLOCKS.includes(row[x]); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = tx - R + i, y = ty - R + j, dx = x + .5 - lx, dy = y + .5 - ly, steps = Math.ceil(Math.hypot(dx, dy) * 3);
    let open = true;
    for (let k = 1; k < steps && open; k++) {
      const sx = Math.floor(lx + dx * k / steps), sy = Math.floor(ly + dy * k / steps);
      if ((sx !== x || sy !== y) && (sx !== tx || sy !== ty) && blocked(sx, sy)) open = false;
    }
    img.data[(j * n + i) * 4 + 3] = open ? 255 : 0;
  }
  mg.putImageData(img, 0, 0);
  const c = canvas(n * PX, n * PX), g = c.getContext('2d'), cx = (lx - tx + R) * PX, cy = (ly - ty + R) * PX;
  const light = g.createRadialGradient(cx, cy, 0, cx, cy, r * PX);
  light.addColorStop(0, rgba(color, power)); light.addColorStop(.3, rgba(color, power * .8));
  light.addColorStop(.65, rgba(color, power * .32)); light.addColorStop(1, rgba(color, 0));
  g.fillStyle = light; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.imageSmoothingEnabled = true;
  g.drawImage(mask, 0, 0, c.width, c.height);
  return { c, x: (tx - R) * PX, y: (ty - R) * PX };
}

// zones: [{ map, ox, oy, night }]. Trả về { light, bloom, flick: [{ c, x, y, seed, halo }] }
function bake(grid, zones, w, h) {
  const light = canvas(w * PX, h * PX), g = light.getContext('2d');
  const bloom = canvas(w * PX, h * PX), b = bloom.getContext('2d');
  const wall = (x, y) => !grid[y] || grid[y][x] === undefined || grid[y][x] === '#';
  const flick = [];
  for (const z of zones) {
    const F = z.F || FIXTURES[z.map] || FIXTURES.kho, outdoor = !!F.post || z.map === 'nhaxe';
    for (let y = z.oy; y < Math.min(h, z.oy + (z.h || 13)); y++) for (let x = z.ox; x < Math.min(w, z.ox + (z.w || 20)); x++) {
      let deep = z.map === 'hall' && w > 20;   // mái nhà hai bên hành lang
      for (let dy = -1; dy <= 1 && deep; dy++) for (let dx = -1; dx <= 1; dx++) if (!wall(x + dx, y + dy)) { deep = false; break; }
      g.fillStyle = `rgb(${(z.night ? OFF : deep ? OUTSIDE : F.ambient).join()})`;
      g.fillRect(x * PX, y * PX, PX, PX);
    }
  }
  // Cửa sổ còn sáng ở mặt sau tòa nhà: tự phát sáng
  for (const z of zones) if (z.map === 'backyard' && !z.night) for (let x = 0; x < 20; x++) if ((grid[z.oy] || '')[z.ox + x] === 'W' && windowLit(x)) { g.fillStyle = 'rgb(236,214,164)'; g.fillRect((z.ox + x) * PX + 3.6, z.oy * PX + 4.2, 8.8, 7.2); }
  g.globalCompositeOperation = b.globalCompositeOperation = 'lighter';
  for (const z of zones) {
    if (z.night) continue;
    const F = z.F || FIXTURES[z.map] || FIXTURES.kho;
    F.lamps.forEach(([x, y], i) => {
      if (!F.post && wall(Math.floor(z.ox + x), Math.floor(z.oy + y))) return;   // phòng riêng không có sảnh
      const lx = z.ox + x, ly = z.oy + y, p = pool(grid, lx, ly, F.r, F.color, F.power || .9);
      // Quầng quanh bóng đèn và vệt soi xuống nền: riêng từng đèn để bóng chập chờn tắt được cả hai
      const halo = canvas(8 * PX, 8 * PX), hg = halo.getContext('2d'), hc = 4 * PX;
      const blob = (sx, sy, a) => {
        hg.save(); hg.translate(hc, hc); hg.scale(sx, sy);
        const grd = hg.createRadialGradient(0, 0, 0, 0, 0, PX);
        grd.addColorStop(0, rgba(F.color, a)); grd.addColorStop(.4, rgba(F.color, a * .45)); grd.addColorStop(1, rgba(F.color, 0));
        hg.fillStyle = grd; hg.fillRect(-PX, -PX, PX * 2, PX * 2); hg.restore();
      };
      if (F.post) { blob(1.5, 1.5, .5); blob(3.8, 3.8, .1); hg.translate(0, PX * 1.6); blob(.55, 2.1, F.gloss); }
      else if (F.tube) { blob(1.9, .34, F.gloss); blob(3.2, 2.2, .05); }
      else blob(2.4, 2.2, .09);
      const hx = lx * PX - hc, hy = ly * PX - hc;
      if (i === F.flick) flick.push({ c: p.c, x: p.x, y: p.y, halo, hx, hy, seed: (z.ox * 7 + z.oy * 13 + i * 5) % 97 });
      else { g.drawImage(p.c, p.x, p.y); b.drawImage(halo, hx, hy); }
    });
    for (const [x, y, r, color, power] of F.spill || []) { const p = pool(grid, z.ox + x, z.oy + y, r, color, power); g.drawImage(p.c, p.x, p.y); }
  }
  return { light, bloom, flick };
}

const cache = new Map();
const remember = (key, make) => {
  if (!cache.has(key)) {
    if (cache.size > 6) cache.delete(cache.keys().next().value);   // mỗi bộ vài MB: chỉ giữ mấy cảnh gần nhất
    cache.set(key, make());
  }
  return cache.get(key);
};

export function campusLights(grid, nightOf) {
  const names = Object.keys(Campus.ZONES);
  return remember('campus|' + names.map(n => (nightOf(n) ? 1 : 0)).join(''), () =>
    bake(grid, [{ F: STREET, ox: 0, oy: 0, w: Campus.W, h: Campus.H }, ...names.map(n => ({ ...Campus.ZONES[n], night: nightOf(n) }))], Campus.W, Campus.H));
}
export const roomLights = (name, grid) => remember('room|' + name, () => bake(grid, [{ map: name, ox: 0, oy: 0, night: false }], 20, 13));

// Độ sáng 0..1 của bóng chập chờn: phần lớn ổn định, thỉnh thoảng nháy một tràng
export function flicker(now, seed) {
  const cycle = (now / 1000 + seed) % 8.5;
  if (cycle < 6.6) return .94 + .06 * Math.sin(now / 90 + seed);
  const s = Math.sin(Math.floor(now / 70) * 12.9898 + seed * 78.233) * 43758.5453;
  return s - Math.floor(s) < .5 ? .1 : .9;
}

// Khu ngoài trời (có mưa rơi), tính theo ô: hai con đường và sông, sân trước cùng vườn, sân sau. Mái nhà xe che mưa.
const Z = Campus.ZONES;
export const RAIN_AREAS = [[0, 0, Campus.W, Z.yard.oy], [0, Z.yard.oy, Z.room.ox, Campus.H], [Z.yard.ox, Z.yard.oy, 40, 13], [Z.saubai.ox, Z.saubai.oy + 1, 20, 12]];
