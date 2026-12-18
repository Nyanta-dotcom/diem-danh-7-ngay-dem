// Tầm nhìn trên lưới ô (hàm thuần): tường, tủ, kệ, buồng vệ sinh, cây chắn ánh sáng và đường nhìn.
// grid: mảng chuỗi, mỗi ký tự một ô ('.' sàn, '#' tường, 'L' tủ, 'B' kệ, 'S' buồng, 'G' cây, 'W' cửa sổ).
export const OPAQUE = '#LBSGW';
export const opaque = (grid, x, y) => { const row = grid[y]; return !row || x < 0 || x >= row.length || OPAQUE.includes(row[x]); };

// Tia sáng từ (x, y) tính bằng ô, theo góc a: đi được bao nhiêu ô trước khi đụng vật chắn
export function castRay(grid, x, y, a, max) {
  const dx = Math.cos(a) || 1e-9, dy = Math.sin(a) || 1e-9;
  let tx = Math.floor(x), ty = Math.floor(y);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy);
  let mx = (dx > 0 ? tx + 1 - x : x - tx) * ddx, my = (dy > 0 ? ty + 1 - y : y - ty) * ddy;
  for (;;) {
    let d;
    if (mx < my) { d = mx; mx += ddx; tx += sx; } else { d = my; my += ddy; ty += sy; }
    if (d > max) return max;
    if (opaque(grid, tx, ty)) return Math.min(max, d + .7);   // lấn vào mặt tường một chút để vẫn thấy tường
  }
}

// Có đường nhìn thẳng từ ô a tới ô b không ({ x, y })
export function canSee(grid, a, b) {
  const x = a.x + .5, y = a.y + .5, dx = b.x + .5 - x, dy = b.y + .5 - y, steps = Math.ceil(Math.hypot(dx, dy) * 8);
  for (let i = 1; i < steps; i++) {
    const px = Math.floor(x + dx * i / steps), py = Math.floor(y + dy * i / steps);
    if (px === Math.floor(b.x + .5) && py === Math.floor(b.y + .5)) return true;
    if (opaque(grid, px, py) && !(px === Math.floor(a.x + .5) && py === Math.floor(a.y + .5))) return false;
  }
  return true;
}

// Quét chùm tia hình nón cho đèn pin (thuần, dùng lại castRay)
export function castCone(grid, x, y, aimAngle, spread = .52, max = 8.5, rays = 56) {
  const out = [];
  const step = rays > 1 ? (spread * 2) / (rays - 1) : 0;
  for (let i = 0; i < rays; i++) {
    const angle = aimAngle - spread + i * step;
    out.push({ angle, dist: castRay(grid, x, y, angle, max) });
  }
  return out;
}

// Nội suy góc xoay đèn pin theo cung ngắn nhất
export function stepAimAngle(current, target, factor) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * Math.max(0, Math.min(1, factor));
}
