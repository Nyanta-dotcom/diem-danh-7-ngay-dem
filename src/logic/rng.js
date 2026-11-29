// Random có seed (mulberry32): cùng seed thì ra cùng dãy số.
// Mọi thứ ảnh hưởng lối chơi (mật mã, xáo thứ tự, phản diện chọn đường, nín thở) dùng rand().
// Mưa, nhiễu hình, âm thanh vẫn dùng Math.random vì không đổi cách chơi.

export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newSeed = () => (Math.random() * 2 ** 32) >>> 0;

let now = newSeed(), next = makeRng(now);

// Đặt lại dãy chạy của lượt chơi. Trả về seed đang dùng.
export function seed(s) {
  now = s >>> 0;
  next = makeRng(now);
  return now;
}
export const currentSeed = () => now;
export const rand = () => next();
export const randInt = n => Math.floor(rand() * n);
export const pickFrom = list => list[randInt(list.length)];

// Đọc ?seed=123 trên địa chỉ trang (không có thì null)
export function seedFromUrl(search) {
  const m = /[?&]seed=(\d{1,10})\b/.exec(search || '');
  return m ? Number(m[1]) >>> 0 : null;
}
