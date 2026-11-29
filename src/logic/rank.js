// Điểm và hạng cuối game. Hàm thuần: chỉ đọc số, không đụng giao diện.
import balance from '../data/balance.json' with { type: 'json' };

const R = balance.rank;

// mins: số phút đã chơi; ending: kết thúc đạt được (1 là kết thật)
export function rankScore({ deaths = 0, saves = 0, docs = 0, ending, secret = false, mins = 0, nightmare = false }) {
  return R.base - R.perDeath * deaths - R.perSave * saves + R.perDoc * docs
    + (ending === 1 ? R.trueEnding : 0) + (secret ? R.secretRoom : 0)
    - Math.max(0, Math.floor((mins - R.freeMinutes) / R.minutesPerPoint))
    + (nightmare ? R.nightmareBonus : 0);
}

export const rankOf = score => (score >= R.S ? 'S' : score >= R.A ? 'A' : score >= R.B ? 'B' : 'C');
