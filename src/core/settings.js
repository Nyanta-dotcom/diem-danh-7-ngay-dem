// Cài đặt, lưu trong trình duyệt: âm thanh, âm lượng, tốc độ chữ, nhiễu hình, độ khó
const SOUND_KEY = 'songhan-am-thanh';
const SET_KEY = 'songhan-cai-dat';

export const settings = { sound: true, music: 60, sfx: 100, text: 18, grain: true, style: 'piano', autoFull: true, difficulty: 'normal' };
try {
  Object.assign(settings, JSON.parse(localStorage.getItem(SET_KEY)) || {});
  if (localStorage.getItem(SOUND_KEY) === 'off') settings.sound = false;
} catch (e) { /* bỏ qua */ }

export function storeSettings() {
  try {
    localStorage.setItem(SET_KEY, JSON.stringify(settings));
    localStorage.setItem(SOUND_KEY, settings.sound ? 'on' : 'off');
  } catch (e) { /* bỏ qua */ }
}
