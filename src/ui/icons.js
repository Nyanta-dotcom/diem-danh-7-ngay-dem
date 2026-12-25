// Bộ biểu tượng pixel thay cho emoji của máy, để thanh thông tin, bảng và menu cùng một nét vẽ với game.
// Mỗi hình là lưới chữ, mỗi chữ một màu trong INK, viền đen tự thêm. Chữ trong game vẫn viết emoji như cũ:
// setText() đổi emoji thành hình, emoji nào chưa vẽ thì giữ nguyên.
const INK = {
  w: '#ede6d6', m: '#9aa2b0', M: '#4d5566', K: '#14101a', r: '#d8343a', R: '#7e121a', y: '#ecc25a', Y: '#94701c', b: '#4a78c0', B: '#27437c',
  g: '#64ce78', G: '#2a6a3a', n: '#a0703e', N: '#5c3a20', s: '#eac09a', S: '#b88a68', p: '#8a5ac0', P: '#4a2a78', c: '#8ad0e8', C: '#4a90b0', e: '#e4d3a4', E: '#b0925a',
};
const ART = {
  '🔦': '.........y./..........y/......mmw../MMMMMMmMww.y/mmrmmmmMwwyy/MMMMMMmMww.y/......mmw../..........y/.........y.',
  '❤': '.rrr.rrr./rwwrrrrrr/rwrrrrrrR/rrrrrrrrR/.rrrrrrR./..rrrrR../...rrR.../....R....',
  '⚡': '....yyy/...yyy./..yyy../.yyyyy./...yyY./..yyY../..yY.../.yY..../.Y.....',
  '📜': '.eeeeeeeE./eEeeeeeeEE/EEeNNNNeE./..eeeeeeE./..eNNNNeE./..eeeeeeE./..eNNNeeE./EEeeeeeeEE/eeeeeeeeeE/.EEEEEEEE.',
  '💾': 'bbmmmmmbb./bbmmMmmbbb/bbmmMmmbbb/bbmmmmmbbb/bbbbbbbbbB/bwwwwwwwwB/bwMMMMMMwB/bwwwwwwwwB/bwMMMMwwwB/BBBBBBBBBB',
  '🎒': '...rrrr.../..r....r../..rrrrrr../.rwrrrrrR./.rrrrrrrR./RrRRRRRRrR/RrrryyrrrR/RrrrrrrrrR/.rrrrrrrR./.RRRRRRRR.',
  '📓': 'mppppppppP/.pppppppPP/mpwwwwwpPP/.pwMMMwpPP/mpwwwwwpPP/.pppppppPP/mppppppppP/.pppppppPP/mppppppppP/.PPPPPPPPP',
  '📒': 'myyyyyyyyY/.yyyyyyyYY/mywwwwwyYY/.ywMMMwyYY/mywwwwwyYY/.yyyyyyyYY/myyyyyyyyY/.yyyyyyyYY/myyyyyyyyY/.YYYYYYYYY',
  '🗺': 'eee....eee/eeeeEEeeee/eggeEEebbe/egggEEebbe/eggeEEebee/eeereEreee/eeeerEeere/eeeeErEree/eeeeEEeree/eee....eee',
  '🔊': '....m...../...mm..c../MMmmm...c./MMmmm.c.c./MMmmm.c.c./MMmmm.c.c./MMmmm...c./...mm..c../....m.....',
  '🔇': '....m....../...mm....../MMmmm.r...r/MMmmm..r.r./MMmmm...r../MMmmm..r.r./MMmmm.r...r/...mm....../....m......',
  '☠': '..wwwwww../.wwwwwwww./wwwwwwwwww/wKKwwwwKKw/wKKKwwKKKm/wwwwKKwwwm/.wwwKKwwm./..wKwwKm../..wKwwKm../...mmmm...',
  '💊': '.....rrrr./....rwrrrr/...rwrrrrr/..yyrrrrrR/.yyyyrrrR./yyyyyyrR../ywyyyyY.../yyyyyY..../.yyyY.....',
  '🥫': '.mmmmmm./mwmmmmmM/rrrrrrrR/rwwwwwwR/rwrrrrwR/rwwwwwwR/rrrrrrrR/mwmmmmmM/.MMMMMM.',
  '👥': '..nn...NN../.nnnn.NNNN./.nssn.NSSN./..ss...SS../.bbbb.MMMM./bbbbbbMMMMM/bbbbbbMMMMM/bbBBbbMMMMM',
  '👤': '...nnn.../..nnnnn../..nsssn../...sss.../..bbbbb../.bbbbbbb./bbbbbbbbB/bbBbbbBbB/bbBbbbBbB',
  '✊': '..s.s.s.../.sSsSsSss./.sSsSsSss./sssssssss./sSSSSSsss./ssssssss../.sssssS.../..bbbb..../..bbbb....',
  '🤝': 'bb........rr/bbbss..SSrrr/bbbsssSSSrrr/bbbssSsSSrrr/bbbsSsSsSrrr/bbb.sSsS.rrr/bb...s.s..rr',
  '🎯': '..rrrrrr../.rwwwwwwr./rwwrrrrwwr/rwrwwwwrwr/rwrwrrwrwr/rwrwrrwrwr/rwrwwwwrwr/rwwrrrrwwr/.rwwwwwwr./..rrrrrr..',
  '🔍': '..mmmm..../.mccccm.../mcwcccCm../mcccccCm../mcccccCm../mccccCCm../.mCCCCmn../..mmmmnnn./.......nnn/........nn',
  '📄': 'wwwwwww../wwwwwwwm./wMMMMwwmm/wwwwwwwww/wMMMMMMww/wwwwwwwww/wMMMMMMww/wwwwwwwww/wMMMMwwww/wwwwwwwww',
  '📰': 'wwwwwwwwww/wKKKKKKKKw/wwwwwwwwww/wmmmmwMMMw/wmMMmwwwww/wmMMmwMMMw/wmmmmwwwww/wwwwwwwwww/wMMMMMMMMw/wwwwwwwwww',
  '✅': '........gg/.......ggg/......ggG./gg...ggG../ggg.ggG.../.ggggG..../..ggG...../...G......',
  '⚙': '....mm..../.mm.mm.mm./.mmmmmmmm./..mmMMmm../mmmMKKMmmm/mmmMKKMmmm/..mmMMmm../.mmmmmmmm./.mm.mm.mm./....mm....',
  '🔒': '..mmmm../.mm..mm./.m....m./yyyyyyyy/ywyyyyyY/yyyKKyyY/yyyKKyyY/yyyyyyyY/YYYYYYYY',
  '🔓': '.....mmmm./....mm..mm/....m....m/yyyyyyyy../ywyyyyyY../yyyKKyyY../yyyKKyyY../yyyyyyyY../YYYYYYYY..',
  '🔑': '..yyy......./.yy.yy....../yy...yyyyyyy/.yy.yyYYyYyy/..yyy...y.yy/..YYY...Y.Y.',
  '🏆': 'yyyyyyyyyy/y.ywyyyY.y/y.ywyyyY.y/.yywyyyYy./...yyyY.../....yY..../....yY..../..yyyyyY../..NNNNNN..',
  '📖': '.wwww.wwww./wMMMwwwMMMw/wwwwwKwwwww/wMMMwKwMMMw/wwwwwKwwwww/wMMMwKwMMMw/wwwwwKwwwww/wwwwwKwwwww/NNNNNNNNNNN',
  '📚': 'rrrrrrrrr./rwwrrrrrR./.bbbbbbbbbb/.bbbbbbwwbB/ggggggggg../gwwggggggG./NNNNNNNNNNN',
  '🌙': '...yyyy.../..yyyy..../.yyyy...../.yyyy...../.yyyyy..../.yyyyyy..y/..yyyyyyyy/...YYYYYY.',
  '🔋': '...mm.../.yyyyyy./.ywyyyY./.yyyyyY./.KKKKKK./.KmKKKK./.KmKKKK./.KKKKKK./.KKKKKK.',
  '📦': 'nnnneennnn/nnnneennnn/NNNNEENNNN/nwnneennnN/nnnneennnN/nnnneennnN/nnnnnnnnnN/NNNNNNNNNN',
  '📁': 'yyyy....../yyyyyyyyy./YYYYYYYYY./yyyyyyyyyy/ywyyyyyyyY/yyyyyyyyyY/yyyyyyyyyY/YYYYYYYYYY',
  '⚠': '.....yy...../....yyyy..../....yKKy..../...yyKKyy.../..yyyKKyyy../..yyyyyyyy../.yyyyKKyyyy./yyyyyKKyyyyy/YYYYYYYYYYYY',
  '💡': '..yyyy../.ywyyyy./yywyyyyY/yyyyyyyY/.yyyyyY./..yyyY../..mmmm../..MMMM../...mm...',
  '👁': '....wwww..../..wwwCCwww../.wwwCKKCwww./wwwwCKKCwwww/.wwwCKKCwww./..wwwCCwww../....wwww....',
  '📍': '..rrrr../.rwrrrr./.rrwwrrR/.rrwwrrR/.rrrrrrR/..rrrrR./...rrR../...rR.../...R....',
  '🚪': 'NNNNNNNN/NnnnnnnN/NnNNNNnN/NnNnnNnN/NnNNNNnN/NnnnnynN/NnNNNNnN/NnNnnNnN/NnNNNNnN/NnnnnnnN',
  '📱': 'KKKKKKK/KcccccK/KcwcccK/KcwcccK/KcccccK/KcccccK/KcccccK/KcccccK/KKKmKKK',
  '🖼': 'nnnnnnnnnn/ncccccccwn/nccccccwwn/ncccgccccn/nccgGgcccn/ngGGGGGggn/nGGGGGGGGn/nnnnnnnnnn',
  '🏁': 'NwwKKwwKK/NwwKKwwKK/NKKwwKKww/NKKwwKKww/NwwKKwwKK/N......../N......../N......../N........',
  '🕹': '....rrr.../....rwr.../....rrr.../.....m..../.....m..../.....m..../.MMMMMMMM./MMMrrMMMMM/MMMMMMMMMM',
  '✋': '...s.s.../.s.s.s.../.s.s.s.s./.s.s.s.s./.sssssss./s.sssssss/ssssssssS/.sssssssS/..sssssS./...bbbb..',
  '🏃': '......nn../......ss../...bbbb.../..b.bbb.s./.s..bbbs../....bbb.../...MM.MM../..MM...M../.MM....MM.',
  '👟': '...wwww..../...wwrrw.../w.wwwwwrw../wwwwwwwwwww/rrrrrwwwwww/wwwwwwwwwww/MMMMMMMMMMM',
  '✨': '....y....../....y....y./...yyy..yyy/yyyywyyy.y./...yyy...../....y...y../....y..yyy./........y..',
  '⭐': '.....yy...../.....yy...../....ywyy..../yyyyywyyyyyy/.yyyyyyyyyY./..yyyyyyyY../..yyyyyyyY../.yyyyYYyyyY./.yyY....YyY.',
  '⏳': 'NNNNNNNN/.wyyyyw./.wyyyyw./..wyyw../...wyw../...wyw../..w.yw../.w.yy.w./.wyyyyw./NNNNNNNN',
  '⏱': '....mm..../....mm..../..mmmmmm../.mwwwKwwm./mwwwwKwwwm/mwwwwKwwwm/mwwwwrrrwm/mwwwwwwwwm/.mwwwwwwm./..mmmmmm..',
  '🔔': '....yy..../...yyyy.../..ywyyyY../..ywyyyY../..ywyyyY../.yywyyyyY./yyyyyyyyyY/YYYYYYYYYY/....KK....',
  '🪞': '..yyyyy../.yccccCy./ycwcccCCy/ycwcccCCy/ycccwcCCy/yccwccCCy/.ycccCCy./..yyyyy../....y..../..yyyyy..',
  '👂': '..ssss.../.sSSSSs../sS.ss.Ss./sS.sSs.s./.ss..Ss.s/..s.Ss..s/..sSs..s./..ss...../..sss....',
  '📡': '..gggggg../.gG....Gg./gG..gg..Gg/g..gGGg..g/g.gGwwGg.g/g.gGwwGg.g/g..gGGg..g/gG..gg..Gg/.gG....Gg./..gggggg..',
  '👆': '...ss...../...ss...../...ss...../...ssss.../s..sssss../sssssssss./.ssssssss./..sssssss./...sssss../...bbbb...',
  '🎧': '...MMMM.../..M....M../.M......M./M........M/rr......rr/rrr....rrr/rrR....Rrr/rR......Rr',
  '🎹': 'NNNNNNNNNN/NnnnnnnnnN/wKwKwwKwKw/wKwKwwKwKw/wKwKwwKwKw/wwwwwwwwww/NNNNNNNNNN/NN......NN',
  '👻': '..wwwwww../.wwwwwwww./wwKKwwKKww/wwKKwwKKww/wwwwwwwwwm/wwwwKKwwwm/wwwwKKwwwm/wwwwwwwwwm/ww.www.wwm/w...w...w.',
  '✚': '...ggg.../...ggG.../...ggG.../ggggggggg/gggggggGG/GGGggGGGG/...ggG.../...ggG.../...GGG...',
  '🔄': '...cccc.../..cc..cc.c/.cc....ccc/.c....cccc/........../cccc....c./ccc....cc./c.cc..cc../...cccc...',
  '🔧': '.mm...mm./.mm...mm./.mmm.mmm./..mmmmm../...mmm.../...mmm.../...mmM.../...mmM.../...mmM.../...mMM...',
  '💻': '.MMMMMMMM./.MccccccM./.McwcccCM./.McccccCM./.MccccCCM./.MMMMMMMM./mmmmmmmmmm/MMMMMMMMMM',
  '👣': '.nn......./nnnn..nn../nnnn.nnnn./.nn..nnnn./.nnn..nn../nnn..nnn../nn..nnn.../....nn....',
  '📷': '...MMMM.../MMMMMMMMrM/MMMccccMMM/MMcwcccCMM/MMcccccCMM/MMccccCCMM/MMMcCCCMMM/MMMMMMMMMM',
  '💳': 'bbbbbbbbbb/bbbbbbbbbB/KKKKKKKKKK/bbbbbbbbbB/byybbbbbbB/bbbbwwwwbB/BBBBBBBBBB',
  '🪪': 'wwwwwwwwww/wbbbbbbbbw/wwwwwwwwww/wnnwMMMMMw/wsswwwwwww/wbbwMMMMww/wbbwwwwwww/mmmmmmmmmm',
  '💸': 'gggggggggG/gGGGGGGGgG/gGgwwgggGG/gGwggwgGGG/gGgwwgggGG/gGGGGGGGgG/gggggggggG/GGGGGGGGGG',
  '👓': 'M........M/MM......MM/MMMMMMMMMM/McwcMMcwcM/McccMMcccM/McccMMcccM/.MMM..MMM.',
  '🧷': '.mmmmm..../mm...mm.../m.....mmm./.......mbb/.......mbb/m.....mmm./.mmmmmm...',
  '🧥': '..BB..BB../.BBBBBBBB./BBBbwwbBBB/BBBbbbbBBB/BB.bBBb.BB/BB.bBBb.BB/bb.bBBb.bb/...bBBb.../...bBBb...',
  '🔮': '..pppp../.pwpppp./pwppppPP/ppppppPP/pppppPPP/.ppPPPP./..PPPP../.NNNNNN.',
  '🪟': 'NNNNNNNNNN/NccwNccccN/NcwcNcccCN/NwccNccCCN/NNNNNNNNNN/NcccNccwcN/NccCNcwcCN/NcCCNwcCCN/NNNNNNNNNN',
  '🧩': '....gg..../....gg..../gggggggg../ggggggggG./gggggggggg/ggggggggGG/gggggggg../ggGggggg../gG.Gggggg./G...GGGGG.',
  '🕯': '....y.../...yy.../...ywy../....y.../...wwm../...wwm../...wwm../...wwm../.NNNNNN.',
  '☀': '....yy..../.y..yy..y./..yyyyyy../..ywyyyy../yyyyyyyyyy/yyyyyyyyyy/..yyyyyY../..yyyyYY../.y..yy..y./....yy....',
  '🛠': 'mm....nn../mmm..nnn../.mmmnnnn../..mmnn..../..nmmm..../.nnnmmm.../nnn..mmm../nn....mmm./.......mm.',
  '🙂': '..yyyyyy../.yyyyyyyy./yyKyyyyKyy/yyKyyyyKyy/yyyyyyyyyy/yyKyyyyKyy/yyyKKKKyyY/.yyyyyyyY./..YYYYYY..',
  '⌨': 'mmmmmmmmmmm/mwmwmwmwmwm/mmmmmmmmmmm/mwmwmwmwmwm/mmmmmmmmmmm/mmwwwwwwwmm/MMMMMMMMMMM',
  '😨': '..cccccc../.cccccccc./cwwccccwwc/cwKccccKwc/cccccccccc/yyyKKKKyyy/yyKKKKKKyy/.yyKKKKyY./..YYYYYY..',
};
const SAME = { '🔎': '🔍', '🧑': '👤', '🗝': '🔑', '✔': '✅', '🎥': '📷', '🟣': '🔮' };
const RE = new RegExp(`(${Object.keys(ART).concat(Object.keys(SAME)).join('|')})\\uFE0F?`, 'gu');

const sheets = new Map(), links = new Map();
// Hình 14x14 (12 điểm vẽ, viền 1 điểm), phóng 4 lần cho nét khi thu về cỡ chữ
export function iconCanvas(name) {
  const key = SAME[name] || name;
  if (sheets.has(key)) return sheets.get(key);
  const rows = ART[key].split('/'), h = rows.length, w = Math.max(...rows.map(r => r.length)), c = document.createElement('canvas');
  const Z = 4, ox = (14 - w) >> 1, oy = (14 - h) >> 1, g = c.getContext('2d'), at = (x, y) => (rows[y] || '')[x] || '.';
  c.width = c.height = 14 * Z;
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    const ink = INK[at(x, y)], edge = !ink && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => INK[at(x + i, y + j)]);
    if (!ink && !edge) continue;
    g.fillStyle = ink || '#0a080e';
    g.fillRect((x + ox) * Z, (y + oy) * Z, Z, Z);
  }
  sheets.set(key, c);
  return c;
}
export function iconImg(name) {
  const key = SAME[name] || name, img = document.createElement('img');
  if (!links.has(key)) links.set(key, iconCanvas(key).toDataURL());
  img.className = 'px'; img.alt = ''; img.draggable = false; img.src = links.get(key);
  return img;
}
export function setText(el, text) {
  const s = String(text);
  el.textContent = '';
  let last = 0;
  for (const m of s.matchAll(RE)) { el.append(s.slice(last, m.index), iconImg(m[1])); last = m.index + m[0].length; }
  el.append(s.slice(last));
  return el;
}
// Vẽ một dòng chữ có biểu tượng lên canvas (dùng font, màu, canh trái/giữa đang đặt). Trả về bề rộng.
const cut = text => { const out = []; let last = 0; for (const m of text.matchAll(RE)) { out.push(text.slice(last, m.index), [m[1]]); last = m.index + m[0].length; } out.push(text.slice(last)); return out.filter(v => v.length); };
export function measureRich(g, text, size) { return cut(text).reduce((w, v) => w + (typeof v === 'string' ? g.measureText(v).width : size), 0); }
export function fillRich(g, text, x, y, size) {
  const align = g.textAlign, total = measureRich(g, text, size);
  let at = align === 'center' ? x - total / 2 : x;
  g.textAlign = 'left';
  for (const v of cut(text)) {
    if (typeof v === 'string') { g.fillText(v, at, y); at += g.measureText(v).width; }
    else { const s = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.drawImage(iconCanvas(v[0]), at, y - size * .8, size, size); g.imageSmoothingEnabled = s; at += size; }
  }
  g.textAlign = align;
  return total;
}
