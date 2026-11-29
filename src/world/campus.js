// Bản đồ trường lớn: ghép các khu lại thành một, nối với nhau bằng lối đi.
// Mỗi khu rộng 20 x 13 ô, cả trường 60 x 39 ô.
export const Campus = (() => {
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
    // lớp học - phòng y tế (phòng an toàn): then nằm phía phòng y tế
    { id: 'sc3', kind: 'door_side', cells: [[39, 36], [39, 37]], from: x => x >= 40 },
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

  // Chỗ trốn xếp tay từng khu. Mỗi mục: [hình, tên, các vị trí [x, y] trong khu, thử lần lượt].
  // Ưu tiên đặt đè lên đồ đạc (tủ, bàn, kệ, buồng, giường) hoặc nép góc tường, để không chắn lối đi.
  const SPOTS = {
    vuon: [['hide_trash', 'Đống rác', [[1, 1], [2, 1]]], ['hide_bush', 'Bụi cây rậm', [[18, 11], [17, 11]]], ['hide_bush', 'Bụi cây rậm', [[1, 11], [18, 1]]]],
    yard: [['hide_trash', 'Đống rác', [[1, 2], [2, 2]]], ['hide_bush', 'Bụi cây rậm', [[1, 11], [2, 11]]], ['hide_bush', 'Bụi cây rậm', [[16, 2], [16, 10], [16, 11]]]],
    saubai: [['hide_trash', 'Đống rác', [[18, 1], [17, 1]]], ['hide_bush', 'Bụi cây rậm', [[1, 11], [2, 11]]], ['hide_bush', 'Bụi cây rậm', [[18, 11], [1, 1]]]],
    // hành lang: chui vào dãy tủ sát tường
    hall: [['hide_cupboard', 'Tủ trống', [[2, 4], [3, 4], [1, 4]]], ['hide_cupboard', 'Tủ trống', [[12, 4], [13, 4], [7, 4]]], ['hide_cupboard', 'Tủ trống', [[17, 4], [16, 4], [18, 4]]]],
    // nhà vệ sinh: trốn trong buồng, thêm một tủ dụng cụ ở góc
    vesinh: [['hide_stall', 'Buồng vệ sinh', [[3, 9], [4, 9], [2, 9]]], ['hide_stall', 'Buồng vệ sinh', [[16, 9], [15, 9], [17, 9]]], ['hide_wardrobe', 'Tủ dụng cụ', [[18, 1], [1, 7], [1, 8]]]],
    // lớp học: gầm bàn là chính, giữ một tủ ở góc
    classroom: [['hide_underdesk', 'Gầm bàn', [[3, 6], [3, 8], [6, 6]]], ['hide_underdesk', 'Gầm bàn', [[15, 6], [15, 8], [12, 6]]], ['hide_wardrobe', 'Tủ đồ lớp', [[18, 11], [18, 9], [1, 11], [18, 3]]]],
    // thư viện: gầm bàn giữa phòng và một kệ sách rỗng
    library: [['hide_underdesk', 'Gầm bàn', [[10, 7], [11, 7], [9, 7], [12, 7]]], ['hide_bookshelf', 'Kệ sách rỗng', [[4, 5], [5, 5], [4, 9], [16, 5], [11, 3]]]],
    nhaxe: [['hide_boxes', 'Đống thùng carton', [[18, 1], [17, 1], [1, 1], [2, 1], [16, 1]]], ['hide_boxes', 'Đống thùng carton', [[1, 11], [2, 11], [7, 11], [16, 11], [1, 9]]], ['hide_boxes', 'Đống thùng carton', [[18, 9], [18, 8], [1, 3], [18, 3], [14, 11], [8, 11]]]],
    room: [['hide_underbed', 'Gầm giường', [[2, 2], [3, 2]]], ['hide_underbed', 'Gầm giường', [[10, 2], [11, 2], [6, 2]]], ['hide_underseat', 'Gầm ghế', [[5, 10], [6, 10], [4, 10]]]],
    ham: [['hide_boxes', 'Đống thùng carton', [[6, 7], [2, 7], [3, 7]]], ['hide_boxes', 'Đống thùng carton', [[15, 7], [11, 7], [10, 7]]], ['hide_boxes', 'Đống thùng carton', [[2, 11], [9, 11], [14, 11]]]],
  };
  // Trả về các chỗ trốn cho một cảnh (không sửa ents). g: lưới của cảnh; guardPath: tuyến đi tuần của bác Vinh.
  function hides(ents, g, start, guardPath) {
    const inCampus = g[0].length === W;
    const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const free = (x, y) => !!g[y] && g[y][x] === '.';
    const out = [];
    const solid = (x, y) => ents.some(e => e.x === x && e.y === y && !e.flat) || out.some(e => e.x === x && e.y === y);
    const open = (x, y) => free(x, y) && !solid(x, y);
    // Đi từ chỗ người chơi tới được những ô nào (dùng cho tầng hầm: không đặt sau cửa đang đóng)
    const reach = new Set([start.join()]);
    if (!inCampus) {
      const queue = [start];
      while (queue.length) {
        const [a, b] = queue.shift();
        for (const [dx, dy] of sides) {
          const k = (a + dx) + ',' + (b + dy);
          if (!reach.has(k) && open(a + dx, b + dy)) { reach.add(k); queue.push([a + dx, b + dy]); }
        }
      }
    }
    // Bỏ ô sàn (x, y) đi thì các ô quanh nó có còn thông nhau không
    const keepsWay = (x, y) => {
      const walk = (a, b) => open(a, b) && !(a === x && b === y);
      const around = sides.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => walk(a, b));
      if (!around.length) return false;
      const seen = new Set([around[0].join()]), queue = [around[0]];
      while (queue.length) {
        const [a, b] = queue.shift();
        if (Math.abs(a - x) > 10 || Math.abs(b - y) > 10) continue;
        for (const [dx, dy] of sides) {
          const k = (a + dx) + ',' + (b + dy);
          if (!seen.has(k) && walk(a + dx, b + dy)) { seen.add(k); queue.push([a + dx, b + dy]); }
        }
      }
      return around.every(n => seen.has(n.join()));
    };
    const fits = (x, y) => {
      if (!g[y] || g[y][x] === undefined) return false;
      if (ents.some(e => e.x === x && e.y === y)) return false;   // đã có đồ đặt ở đó
      const beside = sides.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => open(a, b) && (inCampus || reach.has(a + ',' + b)));
      if (!beside.length) return false;                            // không có chỗ đứng để chui vào
      if (!free(x, y)) return true;                                // nằm trên đồ đạc: không chiếm thêm lối
      // đặt xuống sàn: tránh người, đồ, cửa, điểm đi tuần và không được cắt lối
      if (Math.max(Math.abs(start[0] - x), Math.abs(start[1] - y)) <= 1) return false;
      if (ents.some(e => Math.abs(e.x - x) + Math.abs(e.y - y) <= 1 || ((e.push || e.plate) && e.y === y && Math.abs(e.x - x) < 12))) return false;
      if ((guardPath || []).some(([px, py]) => Math.max(Math.abs(px - x), Math.abs(py - y)) <= 1)) return false;
      if (inCampus && PATHS.some(([x1, y1, x2, y2]) => Math.max(x1 - x, 0, x - x2) + Math.max(y1 - y, 0, y - y2) <= 2)) return false;
      return keepsWay(x, y);
    };
    for (const zone of inCampus ? Object.keys(ZONES) : ['ham']) {
      const z = inCampus ? ZONES[zone] : { ox: 0, oy: 0 };
      SPOTS[zone].forEach(([kind, name, places], i) => {
        const at = places.map(([x, y]) => [x + z.ox, y + z.oy]).find(([x, y]) => fits(x, y));
        if (at) out.push({ id: `hide_${zone}_${i}`, kind, name, x: at[0], y: at[1], hide: true, fixed: true });
      });
    }
    return out;
  }

  // Trời tối: mỗi người nấp một kiểu hợp với mình. [kiểu hình, loại ô muốn tới ('.' = chỗ sàn sát tường)]
  const HIDE_STYLE = {
    yta: ['bed', 'H'], dung: ['bed', 'H'],                    // trùm chăn trên giường
    thuthu: ['shelf', 'B'],                                   // nép trong kệ sách
    laocong: ['bin', '.'],                                    // chui trong thùng rác
    baove: ['bush', 'GP'], vy: ['bush', 'GP'], sy: ['bush', 'GP'],
    sv1: ['locker', 'L'], duyanh: ['locker', 'L'], triet: ['locker', 'L'], phu: ['locker', 'L'],
    nam: ['desk', 'D'], an: ['desk', 'D'], tdung: ['desk', 'D'],
    thay: ['curtain', '.'],                                   // đứng sau tấm rèm
    hung: ['bike', 'M'],
    phat: ['box', '.'], loc: ['box', '.'], long: ['box', '.'],
  };
  const NOOKS = 'LSHDBCMQGP';
  // Trả về [{ e, path: các ô sàn đi qua, spot: ô nấp, style }]. spot = null: nấp tại chỗ.
  function folkHides(ents, g, folk) {
    const inCampus = g[0].length === W;
    const sides = [[0, -1], [1, 0], [-1, 0], [0, 1]];
    const taken = new Set(ents.map(e => e.x + ',' + e.y));
    const solid = new Set(ents.filter(e => !e.flat && !folk.includes(e)).map(e => e.x + ',' + e.y));
    const free = (x, y) => (g[y] || '')[x] === '.' && !solid.has(x + ',' + y) && !taken.has(x + ',' + y);
    const doorway = (x, y) => inCampus && PATHS.some(([x1, y1, x2, y2]) => Math.max(x1 - x, 0, x - x2) + Math.max(y1 - y, 0, y - y2) <= 2);
    // Đứng vào ô sàn (x, y) thì các ô quanh nó có còn thông nhau không
    const keepsWay = (x, y) => {
      const walk = (a, b) => free(a, b) && !(a === x && b === y);
      const around = sides.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => walk(a, b));
      if (!around.length) return false;
      const seen = new Set([around[0].join()]), queue = [around[0]];
      while (queue.length) {
        const [a, b] = queue.shift();
        if (Math.abs(a - x) > 6 || Math.abs(b - y) > 6) continue;
        for (const [dx, dy] of sides) {
          const k = (a + dx) + ',' + (b + dy);
          if (!seen.has(k) && walk(a + dx, b + dy)) { seen.add(k); queue.push([a + dx, b + dy]); }
        }
      }
      return around.every(n => seen.has(n.join()));
    };
    return folk.map(e => {
      const [style, want] = HIDE_STYLE[e.look || e.id] || ['locker', 'LD'];
      const zone = inCampus ? zoneAt(e.x, e.y) : null;
      const prev = new Map([[e.x + ',' + e.y, null]]), queue = [[e.x, e.y, 0]];
      let best = null;
      const offer = (score, spot, from) => { if (!best || score < best.score) best = { score, spot, from }; };
      while (queue.length) {
        const [x, y, steps] = queue.shift();
        if (want === '.' && steps && free(x, y) && !doorway(x, y) && sides.some(([dx, dy]) => (g[y + dy] || '')[x + dx] !== '.') && keepsWay(x, y))
          offer(Math.abs(steps - 3), [x, y], prev.get(x + ',' + y));
        for (const [dx, dy] of sides) {
          const a = x + dx, b = y + dy, k = a + ',' + b, ch = (g[b] || '')[a];
          if (!ch || (inCampus && zoneAt(a, b) !== zone)) continue;
          if (ch === '.') {
            if (!prev.has(k) && !solid.has(k) && steps < 9) { prev.set(k, [x, y]); queue.push([a, b, steps + 1]); }
          } else if (NOOKS.includes(ch) && !taken.has(k)) {
            // đúng loại mình thích thì hơn hẳn; không có thì tạm đồ nào gần cũng được
            offer((want.includes(ch) ? 0 : 20 + NOOKS.indexOf(ch)) + Math.abs(steps - 3), [a, b], [x, y]);
          }
        }
      }
      if (!best) return { e, path: [], spot: null, style };
      taken.add(best.spot.join());
      const path = [];
      for (let p = best.from; p && prev.get(p.join()); p = prev.get(p.join())) path.unshift(p);
      return { e, path, spot: best.spot, style };
    });
  }

  return { folkHides, hides, OUTDOOR, DOORWAYS, SHORTCUTS, HIDDEN, ZONES, GARDEN, PATHS, GATES, W, H, grid, zoneAt, AMBIENT, SIDE_TOTAL, ambient, placeItems };
})();
