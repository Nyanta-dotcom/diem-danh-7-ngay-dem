// Lưu game trong localStorage. Cấu trúc bản lưu xem docs/DATA.md.
export const SAVE = 'songhan-bay-dem';           // lượt đang chơi: { chapter, stage, state }
export const CLEAR = 'songhan-bay-dem-phadao';   // đã phá đảo: { endings, pages, docs, best }
export const NIGHTS = 'songhan-bay-dem-cacdem';  // trạng thái đầu mỗi đêm, để chọn đêm sau khi phá đảo

const read = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) || empty; } catch (e) { return empty; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* bỏ qua: hết chỗ, chế độ riêng tư */ } };

export const load = () => read(SAVE, null);
export const save = data => write(SAVE, data);
export const loadClear = () => read(CLEAR, {});
export const loadNights = () => read(NIGHTS, {});
export function keepNight(i, state) {
  const all = loadNights();
  all[i] = JSON.parse(JSON.stringify(state));
  write(NIGHTS, all);
}

const RANKS = 'SABC';
// Gộp một lần phá đảo vào hồ sơ đã có (hàm thuần): thêm kết thúc, trang sổ, tài liệu; giữ hạng cao nhất
export function mergeClear(clear, { ending, rank, pages = [], docs = [] }) {
  const out = { ...clear };
  out.endings = [...new Set([...(clear.endings || []), ending])].sort();
  out.pages = [...new Set([...(clear.pages || []), ...pages])];
  out.docs = [...new Set([...(clear.docs || []), ...docs])];
  out.best = !clear.best || RANKS.indexOf(rank) < RANKS.indexOf(clear.best) ? rank : clear.best;
  return out;
}
export const recordClear = run => { const next = mergeClear(loadClear(), run); write(CLEAR, next); return next; };
