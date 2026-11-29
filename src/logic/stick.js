// Cần gạt cảm ứng (hàm thuần): ngón kéo đi (dx, dy) điểm ảnh thì đi hướng nào, có chạy không.
export const REACH = 50;      // núm đi xa nhất; kéo quá 1,2 lần là chạy
export const DEAD = 14;       // kéo chưa tới đây thì chưa đi

export function readStick(dx, dy) {
  const far = Math.hypot(dx, dy), k = far > REACH ? REACH / far : 1;
  const code = far < DEAD ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp');
  return { code, run: far > REACH * 1.2, knob: [dx * k, dy * k] };
}
