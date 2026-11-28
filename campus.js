// Bản đồ trường lớn: ghép các khu lại thành một, nối với nhau bằng lối đi.
// Mỗi khu rộng 20 x 13 ô, cả trường 60 x 39 ô.
const Campus = (() => {
  const ZONES = {
    vuon:      { map: 'garden',    ox: 0,  oy: 0,  title: 'Vườn trường',    short: 'Vườn', color: '#2f5a2c', outdoor: true },
    yard:      { map: 'yard',      ox: 20, oy: 0,  title: 'Sân trước cổng', short: 'Sân trước', color: '#7a6a58', outdoor: true },
    saubai:    { map: 'garden',    ox: 40, oy: 0,  title: 'Sân sau',        short: 'Sân sau', color: '#2f5a2c', outdoor: true },
    vesinh:    { map: 'wc',        ox: 0,  oy: 13, title: 'Nhà vệ sinh dãy C', short: 'Vệ sinh', color: '#7aa8b0' },
    hall:      { map: 'hall',      ox: 20, oy: 13, title: 'Hành lang',      short: 'Hành lang', color: '#8e9284' },
    nhaxe:     { map: 'nhaxe',     ox: 40, oy: 13, title: 'Nhà xe',         short: 'Nhà xe', color: '#58585a', outdoor: true },
    library:   { map: 'library',   ox: 0,  oy: 26, title: 'Thư viện',       short: 'Thư viện', color: '#6a2a32' },
    classroom: { map: 'classroom', ox: 20, oy: 26, title: 'Lớp học',        short: 'Lớp học', color: '#8a6a46' },
    room:      { map: 'room',      ox: 40, oy: 26, title: 'Phòng y tế',     short: 'Y tế', color: '#8ab4a0' },
  };
  const W = 60, H = 39;

  const GARDEN = [
    'GGGGGGGGGGGGGGGGGGGG',
    'G..................G',
    'G..GG.......GG.....G',
    'G..GG.......GG.....G',
    'G..................G',
    'G..................G',
    'G..................G',
    'G.....GG...........G',
    'G.....GG......GG...G',
    'G.............GG...G',
    'G..................G',
    'G..................G',
    'GGGGGGGGGGGGGGGGGGGG',
  ];

  // Lối đi nối các khu: [x1, y1, x2, y2] theo ô của bản đồ lớn
  const PATHS = [
    [19, 5, 20, 6],     // vườn - sân trước
    [29, 12, 30, 16],   // sân trước - hành lang (lối vào tòa nhà)
    [50, 12, 51, 13],   // sân sau - nhà xe
    [19, 18, 20, 20],   // nhà vệ sinh - hành lang
    [39, 18, 40, 19],   // hành lang - nhà xe
    [23, 21, 24, 26],   // hành lang - lớp học
    [12, 21, 12, 26],   // nhà vệ sinh - thư viện (cửa hẹp)
    [19, 36, 20, 36],   // thư viện - lớp học (cửa hẹp)
    [39, 36, 40, 37],   // lớp học - phòng y tế
    [58, 25, 58, 26],   // nhà xe - phòng y tế
    [37, 6, 40, 7],     // lối tắt sân trước - sân sau (cài then)
    [14, 12, 15, 13],   // lối tắt vườn - nhà vệ sinh (cài then)
  ];
  // Lối tắt: cửa chỉ rút then được từ một phía
  const SHORTCUTS = [
    { id: 'sc1', kind: 'gate_side', cells: [[39, 6], [39, 7]], from: x => x >= 40 },
    { id: 'sc2', kind: 'door', cells: [[14, 13], [15, 13]], from: (x, y) => y <= 12 },
  ];
  // Những lối nằm ngoài trời (số thứ tự trong PATHS). Còn lại là hành lang trong nhà hoặc cửa ra vào tòa nhà.
  const OUTDOOR = [0, 2, 10];
  // Khung cửa vẽ sẵn ở mỗi lối: [hướng, x, y, số ô, kiểu]
  // 'h': cửa nhìn thẳng, chắn ngang hàng y; 'v': cửa nhìn nghiêng, nằm ở cạnh trái cột x
  const DOORWAYS = [
    ['v', 20, 5, 2, 'gate'],     // vườn - sân trước
    ['h', 29, 12, 2, 'entry'],   // sân trước - hành lang
    ['h', 50, 13, 2, 'gate'],    // sân sau - nhà xe
    ['v', 20, 18, 3, 'indoor'],  // nhà vệ sinh - hành lang
    ['v', 40, 18, 2, 'entry'],   // hành lang - nhà xe
    ['h', 23, 26, 2, 'indoor'],  // hành lang - lớp học
    ['h', 12, 25, 1, 'indoor'],  // nhà vệ sinh - thư viện
    ['v', 20, 36, 1, 'indoor'],  // thư viện - lớp học
    ['v', 40, 36, 2, 'indoor'],  // lớp học - phòng y tế
    ['h', 58, 26, 1, 'entry'],   // nhà xe - phòng y tế
    ['v', 40, 6, 2, 'gate'],     // lối tắt sân trước - sân sau
    ['h', 14, 13, 2, 'entry'],   // lối tắt vườn - nhà vệ sinh
  ];
  // Chữ ẩn: [khu, x, y, nội dung] — chỉ hiện dưới đèn pin
  const HIDDEN = [
    ['classroom', 17, 3, '"Đừng tin người giữ chìa."'],
    ['hall', 2, 7, '"Đêm 14, có người không về."'],
    ['vesinh', 14, 7, '"Hầm C. Cửa thứ hai."'],
    ['library', 2, 10, '"Thầy ấy không về quê."'],
    ['nhaxe', 17, 6, '"Nghe tiếng gõ thì đừng bỏ đi."'],
  ];
  // Hai cửa vào thư viện (dùng khi thư viện bị khóa)
  const GATES = { library: [[12, 25, 'door'], [19, 36, 'door_side']] };

  let cache = null;
  function grid(maps) {
    if (cache) return cache;
    const g = Array.from({ length: H }, () => Array(W).fill('#'));
    for (const z of Object.values(ZONES)) {
      const src = z.map === 'garden' ? GARDEN : maps[z.map];
      src.forEach((row, y) => [...row].forEach((c, x) => { g[z.oy + y][z.ox + x] = c; }));
    }
    for (const [x1, y1, x2, y2] of PATHS)
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) g[y][x] = '.';
    cache = g.map(r => r.join(''));
    return cache;
  }

  const zoneAt = (x, y) => Object.keys(ZONES).find(n => {
    const z = ZONES[n];
    return x >= z.ox && x < z.ox + 20 && y >= z.oy && y < z.oy + 13;
  });

  // Người đứng chơi, đồ trang trí và manh mối phụ ở các khu.
  // [khu, x, y, loại hình, tên, lời thoại, manh mối phụ, nhân vật]
  const AMBIENT = [
    ['vuon', 4, 4, 'bench', 'Ghế đá'],
    ['vuon', 9, 5, 'pond', 'Đài phun nước cạn'],
    ['vuon', 14, 10, null, 'Cô lao công', 'Đêm nào cô cũng nghe tiếng ai đọc tên người dưới dãy C. Cô không dám xuống đó nữa.', null, 'laocong'],
    ['vuon', 16, 2, 'shoe', 'Chiếc giày cũ trong bụi cỏ', null, 'Giày da đàn ông, đã mục. Lót giày thêu hai chữ "T.N".'],
    ['vuon', 3, 9, 'plant', 'Chậu cây'],
    ['yard', 3, 8, 'bench', 'Ghế đá'],
    ['yard', 16, 8, 'plant', 'Chậu cây'],
    ['yard', 14, 3, 'board', 'Bảng thông báo ướt', null, 'Thông báo mới: "Khu hầm dãy C sửa chữa, cấm sinh viên." Người ký: L.Q.V.'],
    ['saubai', 6, 4, null, 'Bác bảo vệ', 'Mưa này hầm dãy C lại ngập. Ông quản lý giữ chìa, chẳng cho ai xuống xem.', null, 'baove'],
    ['saubai', 15, 5, 'bike', 'Xe đạp bỏ lâu'],
    ['saubai', 10, 9, 'bin', 'Thùng rác'],
    ['saubai', 3, 10, 'bin', 'Tờ giấy trong thùng', null, 'Hóa đơn mua xích và ổ khóa, ngày 13/11 năm nay. Người mua không ghi tên.'],
    ['hall', 7, 7, 'vending', 'Máy bán nước'],
    ['hall', 17, 7, 'plant', 'Chậu cây'],
    ['hall', 13, 7, null, 'Sinh viên trực đêm', 'Mình thấy bác quản lý đi về dãy C lúc khuya, tay cầm ô đen. Chắc bác đi khóa cửa thôi.', null, 'sv1'],
    ['vesinh', 1, 8, 'bin', 'Thùng rác'],
    ['vesinh', 16, 8, 'doc', 'Chữ viết sau cửa', null, 'Nét bút đã phai: "Ai nghe gọi tên sau lưng thì đừng quay lại. 2010."'],
    ['nhaxe', 12, 11, 'bike', 'Xe đạp dựng góc'],
    ['nhaxe', 4, 11, 'bin', 'Thùng rác'],
    ['nhaxe', 17, 11, 'paper', 'Sổ gửi xe', null, 'Mỗi tối 14/11 hằng năm đều có một dòng gạch bỏ: biển số xe của một giảng viên không còn ai đi.'],
    ['library', 9, 11, null, 'Cô thủ thư', 'Sách về quy chế thi năm 2010 bị mượn mất, tới giờ chưa ai trả.', null, 'thuthu'],
    ['library', 1, 6, 'plant', 'Chậu cây'],
    ['library', 16, 6, 'paper', 'Thẻ mục lục cũ', null, 'Thẻ ghi tay: "Giáo án thầy Phạm Trọng Nghĩa — để lại cho khóa sau."'],
    ['classroom', 1, 2, 'plant', 'Chậu cây'],
    ['classroom', 5, 1, 'board', 'Bảng tin lớp', null, 'Lịch cũ chưa gỡ: "Thứ Sáu, tiết chiều: thầy Nghĩa." Ai đó khoanh tròn bằng bút đỏ.'],
    ['classroom', 18, 1, 'plant', 'Chậu cây'],
    ['room', 8, 10, 'plant', 'Chậu cây'],
    ['room', 10, 10, 'bin', 'Thùng rác y tế'],
    ['room', 12, 4, null, 'Cô y tá', 'Em xanh quá. Thỉnh thoảng cô nghe tiếng máy đo nhịp tim, dù phòng này làm gì có máy.', null, 'yta'],
    ['room', 17, 10, 'plant', 'Chậu cây'],
    ['library', 15, 1, 'shelf', 'Kệ sách lạ', null, null, null, true],
  ];
  const SIDE_TOTAL = AMBIENT.filter(a => a[6]).length;
  // Trả về đồ nền không đè lên (và không đứng sát) người, vật của cảnh. Khu có quái thì không có người.
  function ambient(ents, huntZoneNames, start) {
    const near = (x, y) => ents.some(e => Math.abs(e.x - x) + Math.abs(e.y - y) <= 1) || Math.abs(start[0] - x) + Math.abs(start[1] - y) <= 1;
    return AMBIENT.map(([zone, x, y, kind, name, line, side, look, secret], i) => {
      const z = ZONES[zone], e = { id: 'amb' + i, name, x: z.ox + x, y: z.oy + y, zone };
      if (kind) e.kind = kind; else e.look = look;
      if (line) e.line = line;
      if (side) e.side = side;
      if (secret) e.secret = true;
      return e;
    }).filter(e => !near(e.x, e.y) && !(e.look && huntZoneNames.includes(e.zone))).map(({ zone, ...e }) => e);
  }

  // Đặt giấy tờ, đồ vật lên đúng chỗ: bàn (D), kệ sách (B), tủ (L, C), giường (H), ghế (Q), bồn rửa (N), xe (M), buồng (S)
  const PREFS = { paper: 'DBLCNQHSM', page: 'DBLCNQHSM', doc: 'DBLCNQHSM', phone: 'DHQBLN', disk: 'DBLCM', med: 'CDLHNB',
    battery: 'DLCBMN', bag: 'QDHBL', box: 'DLCB', water: 'N', key: 'M', pc: 'D' };
  function prefsFor(e) {
    const name = e.name || '';
    if (/Ngăn bàn|trên bàn|đầu/.test(name)) return 'D';
    if (/^Tủ|tủ|Dãy tủ|mục lục/.test(name)) return 'LCB';
    if (/Giường/.test(name)) return 'H';
    if (/bồn rửa/.test(name)) return 'N';
    if (/Yên xe|bánh xe|gửi xe/.test(name)) return 'M';
    return PREFS[e.kind];
  }
  // Sửa vị trí ngay trên danh sách. Món không có đồ đạc nào gần đó được kê trên một chiếc bàn nhỏ (e.stand).
  function placeItems(ents, g, start) {
    const inCampus = g[0].length === W;
    // Các ô sàn đi tới được từ chỗ người chơi (không tính đồ vật di chuyển)
    const reach = new Set([start.join()]), queue = [start];
    while (queue.length) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (x + dx) + ',' + (y + dy);
        if (!reach.has(k) && g[y + dy] && g[y + dy][x + dx] === '.') { reach.add(k); queue.push([x + dx, y + dy]); }
      }
    }
    const taken = new Set(ents.map(e => e.x + ',' + e.y));
    // Lối đi và hai bước trước mỗi cửa phải để trống, không đặt gì chắn ở đó
    const clear = new Set();
    if (inCampus) for (const [x1, y1, x2, y2] of PATHS)
      for (let y = y1 - 2; y <= y2 + 2; y++) for (let x = x1 - 2; x <= x2 + 2; x++)
        if (Math.max(x1 - x, 0, x - x2) + Math.max(y1 - y, 0, y - y2) <= 2) clear.add(x + ',' + y);
    for (const e of ents) {
      const prefs = e.id !== 'odd' && !e.lock && prefsFor(e);
      if (!prefs) continue;
      const here = g[e.y][e.x];
      if (here !== '.' && prefs.includes(here)) { e.on = here; continue; }
      let best = null;
      const radius = e.kind === 'pc' ? 5 : 9;
      for (let y = Math.max(0, e.y - radius); y <= Math.min(g.length - 1, e.y + radius); y++)
        for (let x = Math.max(0, e.x - radius); x <= Math.min(g[0].length - 1, e.x + radius); x++) {
          const rank = prefs.indexOf(g[y][x]);
          if (rank < 0 || taken.has(x + ',' + y)) continue;
          if (inCampus && zoneAt(x, y) !== zoneAt(e.x, e.y)) continue;
          // Phải có ô trống bên cạnh để đứng xem
          const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
            const k = (x + dx) + ',' + (y + dy);
            return reach.has(k) && !taken.has(k);
          });
          if (!open) continue;
          const score = rank * 2.5 + Math.abs(x - e.x) + Math.abs(y - e.y);
          if (!best || score < best.score) best = { x, y, score, ch: g[y][x] };
        }
      if (best) {
        taken.delete(e.x + ',' + e.y);
        taken.add(best.x + ',' + best.y);
        e.x = best.x; e.y = best.y; e.on = best.ch;
      } else e.stand = true;
    }
    // Người, máy tính, đồ trang trí còn nằm trên sàn trước cửa thì dời sang chỗ trống gần nhất
    for (const e of ents) {
      if (e.on || e.flat || e.lock || e.push || e.fixed || e.id === 'odd' || !clear.has(e.x + ',' + e.y)) continue;
      let best = null;
      for (const k of reach) {
        const [x, y] = k.split(',').map(Number);
        if (clear.has(k) || taken.has(k) || zoneAt(x, y) !== zoneAt(e.x, e.y)) continue;
        // Ưu tiên ô sát tường hoặc đồ đạc để không đứng giữa lối đi
        const around = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => g[y + dy] && g[y + dy][x + dx]);
        const walls = around.filter(c => c !== '.').length;
        if (walls > 2) continue;
        const score = Math.abs(x - e.x) + Math.abs(y - e.y) + (walls ? 0 : 3);
        if (!best || score < best.score) best = { x, y, score };
      }
      if (best) {
        taken.delete(e.x + ',' + e.y);
        taken.add(best.x + ',' + best.y);
        e.x = best.x; e.y = best.y;
      }
    }
    return ents;
  }

  // Chỗ trốn ở mỗi khu: [hình, tên]
  const HIDE_LOOK = {
    vuon: ['hide_bush', 'Bụi cây rậm'], yard: ['hide_bush', 'Bụi cây rậm'], saubai: ['hide_bush', 'Bụi cây rậm'],
    hall: ['hide_cupboard', 'Tủ trống'], vesinh: ['hide_cupboard', 'Tủ dụng cụ'], nhaxe: ['hide_boxes', 'Đống thùng carton'],
    library: ['hide_wardrobe', 'Tủ sách rỗng'], classroom: ['hide_wardrobe', 'Tủ đồ lớp'],
    ham: ['hide_boxes', 'Đống thùng carton'],
  };
  const HIDE_PER_ZONE = 3;
  // Trả về các chỗ trốn cho một cảnh (không sửa ents). Chỗ trốn kê dựa lưng vào tường hoặc đồ đạc,
  // hai bên và hàng phía trước còn trống nên không bao giờ bít lối đi.
  // guardPath: tuyến đi tuần, không đặt lên các điểm mốc của nó.
  function hides(ents, g, start, guardPath) {
    const inCampus = g[0].length === W;
    const free = (x, y) => !!g[y] && g[y][x] === '.';
    // Phòng riêng (tầng hầm): chỉ đặt ở nơi đi tới được, không đặt sau cánh cửa đang đóng
    let reach = null;
    if (!inCampus) {
      reach = new Set([start.join()]);
      const queue = [start];
      while (queue.length) {
        const [a, b] = queue.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = (a + dx) + ',' + (b + dy);
          if (!reach.has(k) && free(a + dx, b + dy) && !ents.some(e => e.x === a + dx && e.y === b + dy && !e.flat)) { reach.add(k); queue.push([a + dx, b + dy]); }
        }
      }
    }
    // gap: khoảng chừa quanh người và đồ; diag: tính cả ô chéo
    const blocked = (x, y, diag = true) =>
      (reach && !reach.has(x + ',' + y))
      || Math.max(Math.abs(start[0] - x), Math.abs(start[1] - y)) <= 2
      || ents.some(e => (diag ? Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) : Math.abs(e.x - x) + Math.abs(e.y - y)) <= 1
        || ((e.push || e.plate) && e.y === y && Math.abs(e.x - x) < 12))
      || (guardPath || []).some(([px, py]) => Math.max(Math.abs(px - x), Math.abs(py - y)) <= 1)
      || (inCampus && PATHS.some(([x1, y1, x2, y2]) => Math.max(x1 - x, 0, x - x2) + Math.max(y1 - y, 0, y - y2) <= 2));
    // Mặt trước còn trống theo hướng nào thì chỗ trốn quay mặt về hướng đó
    const fits = (x, y) => free(x, y) && !free(x, y - 1) && [[-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].every(([dx, dy]) => free(x + dx, y + dy));
    const out = [];
    const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    // Khu chật: đặt ở ô sát tường bất kỳ, miễn là bỏ ô đó đi thì các ô quanh nó vẫn thông nhau
    const keepsWay = (x, y, z) => {
      const open = (a, b) => a >= z.ox && a < z.ox + 20 && b >= z.oy && b < z.oy + 13 && free(a, b) && !(a === x && b === y)
        && !ents.some(e => e.x === a && e.y === b && !e.flat) && !out.some(e => e.x === a && e.y === b);
      const around = sides.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => open(a, b));
      if (!around.length) return false;
      const seen = new Set([around[0].join()]), queue = [around[0]];
      while (queue.length) {
        const [a, b] = queue.shift();
        for (const [dx, dy] of sides) {
          const k = (a + dx) + ',' + (b + dy);
          if (!seen.has(k) && open(a + dx, b + dy)) { seen.add(k); queue.push([a + dx, b + dy]); }
        }
      }
      return around.every(n => seen.has(n.join()));
    };
    // Phòng y tế: chui xuống gầm giường, gầm ghế có sẵn trong phòng (không chiếm thêm ô nào)
    const underFurniture = z => {
      const found = [];
      for (let y = z.oy; y < z.oy + 12; y++) for (let x = z.ox; x < z.ox + 20; x++) {
        const ch = g[y][x];
        if ((ch === 'H' || ch === 'Q') && free(x, y + 1) && !ents.some(e => (e.x === x && (e.y === y || e.y === y + 1)))) found.push({ x, y, ch });
      }
      const picked = [];
      for (const ch of ['H', 'Q', 'H']) {   // hai giường, một hàng ghế
        const gap = s => (picked.length ? Math.min(...picked.map(p => Math.abs(p.x - s.x) + Math.abs(p.y - s.y))) : 99);
        const best = found.filter(s => s.ch === ch && gap(s) >= 3).sort((a, b) => gap(b) - gap(a))[0];
        if (best) picked.push(best);
      }
      return picked.map((s, i) => ({ id: `hide_room_${i}`, kind: s.ch === 'H' ? 'hide_underbed' : 'hide_underseat',
        name: s.ch === 'H' ? 'Gầm giường' : 'Gầm ghế', x: s.x, y: s.y, hide: true, fixed: true }));
    };
    const GARDENS = ['vuon', 'yard', 'saubai'];
    for (const zone of inCampus ? Object.keys(ZONES) : ['ham']) {
      const z = inCampus ? ZONES[zone] : { ox: 0, oy: 0 };
      if (zone === 'room') { out.push(...underFurniture(z)); continue; }
      const spots = [];
      for (let y = z.oy + 1; y < z.oy + 12; y++) for (let x = z.ox + 1; x < z.ox + 19; x++) if (fits(x, y) && !blocked(x, y)) spots.push([x, y]);
      const picked = [];
      while (picked.length < HIDE_PER_ZONE) {   // rải xa nhau nhất có thể
        let best = null;
        for (const [x, y] of spots) {
          const gap = picked.length ? Math.min(...picked.map(([px, py]) => Math.abs(px - x) + Math.abs(py - y))) : 40 - ((x * 7 + y * 13) % 17);
          if (gap >= 4 && (!best || gap > best.gap)) best = { x, y, gap };
        }
        if (!best) break;
        picked.push([best.x, best.y]);
      }
      // Ngoài vườn và sân: mỗi khu có một đống rác thay cho một bụi cây
      const add = ([x, y], i) => {
        const [kind, name] = i === 0 && GARDENS.includes(zone) ? ['hide_trash', 'Đống rác'] : HIDE_LOOK[zone];
        out.push({ id: `hide_${zone}_${i}`, kind, name, x, y, hide: true, fixed: true });
      };
      picked.forEach(add);
      for (let y = z.oy + 1; y < z.oy + 12 && picked.length < 2; y++) for (let x = z.ox + 1; x < z.ox + 19 && picked.length < 2; x++) {
        if (!free(x, y) || sides.every(([dx, dy]) => free(x + dx, y + dy)) || blocked(x, y, false)) continue;
        if (picked.some(([px, py]) => Math.abs(px - x) + Math.abs(py - y) < 4) || !keepsWay(x, y, z)) continue;
        add([x, y], picked.length);
        picked.push([x, y]);
      }
    }
    return out;
  }

  return { hides, OUTDOOR, DOORWAYS, SHORTCUTS, HIDDEN, ZONES, GARDEN, PATHS, GATES, W, H, grid, zoneAt, AMBIENT, SIDE_TOTAL, ambient, placeItems };
})();
