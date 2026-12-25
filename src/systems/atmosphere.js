// Không khí của cảnh: ánh đèn lúc còn sáng, mưa, sương, chớp, viền báo nguy, bóng soi trên nền ướt.
// Mưa và sương vẽ TRƯỚC khi nhân lớp sáng, nên tự sáng lên trong quầng đèn và chìm vào chỗ tối.
import { Campus } from '../world/campus.js';
import { campusLights, roomLights, flicker, RAIN_AREAS } from '../world/lights.js';

const GLOSSY = { yard: .2, saubai: .15, wc: .2, hall: .17, room: .13 };   // nền bóng: soi bóng người

export function createAtmosphere(api) {
  // ---------- Đèn ----------
  // Nhân lớp đang nằm trong api.gl lên hình
  function multiplyLight() {
    const g = api.g, c = api.gl.canvas;
    g.globalCompositeOperation = 'multiply';
    g.imageSmoothingEnabled = true;
    g.drawImage(c, 0, 0, c.width * 3, 624);
    g.imageSmoothingEnabled = false;
    g.globalCompositeOperation = 'source-over';
  }
  function layLight(now, ox, oy) {
    const L = api.campusMode ? campusLights(api.grid, api.nightOf) : roomLights(api.mapName, api.grid);
    const { g, gl } = api, w = L.light.width * 3, h = L.light.height * 3;
    gl.globalCompositeOperation = 'source-over';
    gl.fillStyle = '#0c1020'; gl.fillRect(0, 0, api.VW, 624);
    gl.drawImage(L.light, -ox, -oy, w, h);
    gl.globalCompositeOperation = 'lighter';
    for (const f of L.flick) {
      gl.globalAlpha = flicker(now, f.seed);
      gl.drawImage(f.c, f.x * 3 - ox, f.y * 3 - oy, f.c.width * 3, f.c.height * 3);
    }
    gl.globalAlpha = 1;
    if (outdoors()) {   // ngoài trời tối: Huy luôn đủ sáng để nhìn ra
      const s = gl.createRadialGradient(api.eyeX, api.eyeY, 10, api.eyeX, api.eyeY, 170);
      s.addColorStop(0, 'rgba(150,160,190,.8)'); s.addColorStop(1, 'rgba(120,134,170,0)');
      gl.fillStyle = s; gl.fillRect(api.eyeX - 170, api.eyeY - 170, 340, 340);
    }
    if (api.flash > 0) { gl.fillStyle = `rgba(150,175,235,${api.flash * (outdoors() ? .85 : .3)})`; gl.fillRect(0, 0, api.VW, 624); }
    gl.globalCompositeOperation = 'source-over';
    multiplyLight();
    // Quầng đèn và vệt soi xuống nền ướt
    g.globalCompositeOperation = 'lighter';
    g.imageSmoothingEnabled = true;
    g.drawImage(L.bloom, -ox, -oy, w, h);
    for (const f of L.flick) {
      g.globalAlpha = flicker(now, f.seed);
      g.drawImage(f.halo, f.hx * 3 - ox, f.hy * 3 - oy, f.halo.width * 3, f.halo.height * 3);
    }
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = false;
    g.globalCompositeOperation = 'source-over';
  }

  // ---------- Mưa và sương ----------
  const outdoors = () => (api.campusMode ? !!Campus.ZONES[api.curZone]?.outdoor : api.mapName === 'yard');
  const areas = () => (api.campusMode ? RAIN_AREAS : api.mapName === 'yard' ? [[0, 0, 20, 12]] : []);
  const rained = (x, y) => areas().some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
  const drops = Array.from({ length: 230 }, (_, i) => ({ x: Math.random() * 4000, y: Math.random() * 700, v: i % 3 ? 11 + Math.random() * 4 : 19 + Math.random() * 6, near: !(i % 3) }));
  const splashes = Array.from({ length: 46 }, () => ({ x: 0, y: 0, born: -1e9, life: 1 }));
  const fog = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 96;
    const g = c.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const x = (i * 97) % 256, y = 20 + (i * 53) % 56, r = 18 + (i * 31) % 26;
      for (const dx of [-256, 0, 256]) {   // nối liền hai mép để trôi không thấy vết cắt
        const s = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        s.addColorStop(0, 'rgba(190,208,235,.16)'); s.addColorStop(1, 'rgba(190,208,235,0)');
        g.fillStyle = s; g.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
    return c;
  })();
  const mod = (v, n) => ((v % n) + n) % n;
  function drawRain(now, ox, oy, pace) {
    const { g, T, VW } = api, rects = areas().map(([x, y, w, h]) => [x * T - ox, y * T - oy, w * T, h * T]).filter(([x, y, w, h]) => x < VW && y < 624 && x + w > 0 && y + h > 0);
    if (!rects.length) return;
    g.save();
    g.beginPath();
    for (const r of rects) g.rect(...r);
    g.clip();
    // Giọt chạm đất: tóe lên rồi loang vòng. Đứng yên trên mặt đất dù máy quay chạy.
    for (const s of splashes) {
      let k = (now - s.born) / s.life;
      if (k >= 1 || k < 0) {
        s.x = ox + Math.random() * VW; s.y = oy + Math.random() * 624; s.born = now - Math.random() * 120; s.life = 380 + Math.random() * 260;
        const tx = Math.floor(s.x / T), ty = Math.floor(s.y / T), ch = (api.grid[ty] || '')[tx];
        s.dry = !rained(tx, ty) || !(ch === '.' || ch === 'R' || ch === '~');
        k = 0;
      }
      if (s.dry) continue;
      const x = Math.round(s.x - ox), y = Math.round(s.y - oy);
      if (k < .3) {
        g.fillStyle = 'rgba(225,238,255,.75)';
        g.fillRect(x - 1, y - 6 * (k / .3) - 3, 2, 4); g.fillRect(x - 5, y - 3, 2, 2); g.fillRect(x + 4, y - 3, 2, 2);
      }
      g.strokeStyle = `rgba(200,220,250,${.55 * (1 - k)})`; g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(x, y, 2 + k * 11, 1 + k * 4.5, 0, 0, 7); g.stroke();
    }
    // Hai lớp mưa: xa thì mảnh và chậm, gần thì dài và nhanh
    const W = VW + 160;
    for (const near of [false, true]) {
      g.strokeStyle = near ? 'rgba(214,230,255,.5)' : 'rgba(190,210,245,.3)'; g.lineWidth = near ? 2 : 1;
      const len = near ? 24 : 13;
      g.beginPath();
      for (const d of drops) {
        if (d.near !== near) continue;
        d.y += d.v * pace; d.x -= d.v * .26 * pace;
        const x = mod(d.x - ox, W) - 80, y = mod(d.y - oy, 700) - 40;
        g.moveTo(x, y); g.lineTo(x + len * .26, y - len);
      }
      g.stroke();
    }
    // Sương là là mặt đất, trôi chậm
    g.imageSmoothingEnabled = true;
    for (const [speed, top, alpha] of [[.012, 90, .55], [-.008, 330, .7]]) {
      const x = mod(now * speed - ox * .6, 1024);
      g.globalAlpha = alpha;
      for (let i = -1; i <= Math.ceil(VW / 1024); i++) g.drawImage(fog, x + i * 1024, top - (oy * .3) % 60, 1024, 300);
    }
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = false;
    g.restore();
  }

  // ---------- Bóng soi trên nền bóng, ướt ----------
  const mirrors = new WeakMap();
  function mirrorOf(img) {
    let c = mirrors.get(img);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.save(); g.translate(0, c.height); g.scale(1, -1); g.drawImage(img, 0, 0); g.restore();
    const fade = g.createLinearGradient(0, 0, 0, c.height * .8);
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = fade; g.fillRect(0, 0, c.width, c.height);
    mirrors.set(img, c);
    return c;
  }
  // img vẽ ở (x, y) cỡ w x h, chân chạm đất tại y = foot. Lay nhẹ theo mặt nước.
  function reflect(img, x, y, w, h, foot, tx, ty, now) {
    const zone = api.campusMode ? Campus.zoneAt(tx, ty) : api.mapName, a = GLOSSY[zone === 'vesinh' ? 'wc' : zone];
    if (!a) return;
    api.g.globalAlpha = a;
    api.g.drawImage(mirrorOf(img), x + Math.sin(now / 420 + ty) * (zone === 'yard' ? 1.4 : .5), 2 * foot - (y + h), w, h);
    api.g.globalAlpha = 1;
  }

  // ---------- Viền đỏ sẫm loang như máu khi đang bị săn ----------
  const gore = (() => {
    const c = document.createElement('canvas');
    c.width = 320; c.height = 208;
    const g = c.getContext('2d'), img = g.createImageData(320, 208);
    const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const smooth = (x, y) => {
      const x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
      return (hash(x0, y0) * (1 - a) + hash(x0 + 1, y0) * a) * (1 - b) + (hash(x0, y0 + 1) * (1 - a) + hash(x0 + 1, y0 + 1) * a) * b;
    };
    for (let y = 0; y < 208; y++) for (let x = 0; x < 320; x++) {
      const edge = Math.min(x, 319 - x, y, 207 - y);
      const rough = smooth(x / 14, y / 14) * 16 + smooth(x / 5, y / 5) * 7 + smooth(x / 2, y / 2) * 3;
      const k = Math.max(0, Math.min(1, (27 - edge - rough) / 22)), i = (y * 320 + x) * 4;
      img.data[i] = 74 + k * 34 + hash(x, y) * 14; img.data[i + 1] = 3; img.data[i + 2] = 10;
      img.data[i + 3] = Math.round(k * 5) / 5 * 225;   // năm bậc: giữ chất điểm ảnh
    }
    g.putImageData(img, 0, 0);
    return c;
  })();
  // power 0..1: càng gần càng dày, đập theo nhịp tim
  function drawThreat(now, power) {
    const beat = now % 900, pulse = Math.max(0, 1 - beat / 260) + Math.max(0, 1 - Math.abs(beat - 330) / 200) * .7;
    const grow = 44 * (1 - power) + 8 - pulse * 12 * power;
    api.g.globalAlpha = Math.min(1, .4 + .35 * power + .25 * pulse);
    api.g.drawImage(gore, -grow, -grow, api.VW + grow * 2, 624 + grow * 2);
    api.g.globalAlpha = 1;
  }

  return { drawRain, drawThreat, layLight, multiplyLight, outdoors, reflect };
}
