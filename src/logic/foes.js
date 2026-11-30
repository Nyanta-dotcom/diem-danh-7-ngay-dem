// Luật phản diện (hàm thuần): bao lâu bước một ô, đòn đánh mất bao nhiêu máu, người đi tuần có thấy không.
// t: một mức trong balance.json → tiers; nightSpeed: hệ số theo đêm (chỉ áp lúc đi tuần).

// ms tới bước kế: đang đuổi thì theo loại (ke, blind, mirror), đi tuần thì chậm hơn và nhanh dần theo đêm
export const stepDelay = (t, type, hunting, nightFactor = 1) => (hunting ? t[type] : t.patrol * nightFactor);

// Máu sau một đòn. Chỗ không được chết (không có điểm lưu để quay lại) thì giữ lại 1.
export function hpAfterHit(hp, dmg, canDie) {
  const left = Math.max(0, (hp ?? 100) - dmg);
  return left <= 0 && !canDie ? 1 : left;
}

// Lúc người chơi chui vào chỗ trốn, phản diện có biết không (biết thì nó lục từ xa hơn).
// Đang đuổi thì chắc chắn biết. Chưa đuổi: phải có mắt (Tiếng gõ thì mù), không bị choáng hay đang mải theo lon,
// trong tầm nhìn và không bị tường, tủ, kệ che (clear).
export function sawHiding({ type, hunting, dazed, dist, sight, clear }) {
  if (hunting) return true;
  return type !== 'blind' && !dazed && dist <= sight && clear;
}

// Người đi tuần nhìn thẳng theo hướng đi, tối đa eye ô; tường, tủ, kệ, bàn, cây chắn. Sát một ô là thấy.
export function guardSees(grid, guard, player, eye) {
  if (Math.abs(guard.x - player.x) + Math.abs(guard.y - player.y) <= 1) return true;
  const [dx, dy] = guard.dir;
  let x = guard.x, y = guard.y;
  for (let k = 1; k <= eye; k++) {
    x += dx; y += dy;
    if (!grid[y] || '#LBDG'.includes(grid[y][x])) return false;
    if (x === player.x && y === player.y) return true;
  }
  return false;
}
