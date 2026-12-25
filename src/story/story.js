// Cốt truyện "Bảy đêm": bản đồ, 7 đêm, câu đố và 4 kết thúc.
// Muốn đổi lời thoại hay tên nhân vật thì sửa ở file này.
import { makeRng, newSeed, rand } from '../logic/rng.js';
import balance from '../data/balance.json' with { type: 'json' };

export const Story = (() => {
  // Mỗi bản đồ 20 x 13 ô.  . sàn   # tường   D bàn   B kệ/thùng   L tủ   G cây
  const MAPS = {
    // Phòng y tế. H giường bệnh   C tủ thuốc   D bàn y tá   Q ghế chờ
    room: [
      '####################',
      '#.HH..HH..HH..CCC..#',
      '#.HH..HH..HH.......#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..............DDD.#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#...QQQQ...........#',
      '#..................#',
      '####################',
    ],
    // Phòng bí mật sau kệ sách thư viện
    secret: [
      '####################',
      '####################',
      '####################',
      '#####BBBLLLBBB######',
      '#####........#######',
      '#####...DD...#######',
      '#####........#######',
      '#####........#######',
      '####################',
      '####################',
      '####################',
      '####################',
      '####################',
    ],
    // Nhà vệ sinh: hai dãy buồng, giữa là vách. N bồn rửa tay   S buồng vệ sinh
    wc: [
      '####################',
      '#..NNNNNNN.........#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#SSSSSS######SSSSSS#',
      '#SSSSSS######SSSSSS#',
      '#SSSSSS######SSSSSS#',
      '####################',
    ],
    hall: [
      '####################',
      '####################',
      '####################',
      '####################',
      '#LLL..LLL..LLL..LLL#',
      '#..................#',
      '#..................#',
      '#..................#',
      '####################',
      '####################',
      '####################',
      '####################',
      '####################',
    ],
    classroom: [
      '####################',
      '#..................#',
      '#.......DDDD.......#',
      '#..................#',
      '#..D..D..D..D..D...#',
      '#..................#',
      '#..D..D..D..D..D...#',
      '#..................#',
      '#..D..D..D..D..D...#',
      '#..................#',
      '#..................#',
      '#..................#',
      '####################',
    ],
    // Sân trước cổng trường. R vỉa hè đường Hoa Phượng, G hàng cây lớn, F cột cờ, P cây cau,
    // W mái tòa nhà nhìn từ trên xuống, E sảnh. Cổng, sân và sảnh thẳng một trục.
    yard: [
      'RRRRRRRRRRRRRRRRRRRR',
      'GGGGGGGGG..GGGGGGGGG',
      '#.....F......F.....#',
      '#..DD..............#',
      '#..................#',
      '#..................#',
      '#...PP........PP...#',
      '#..................#',
      '#..................#',
      '#............DD....#',
      '#..................#',
      '#.....P......P.....#',
      'WWWWWWWWWEEWWWWWWWWW',
    ],
    // Sân sau, giữa tòa nhà chính và dãy C. W mặt sau tòa nhà, E cửa sảnh sau, T bàn bóng bàn xi măng
    backyard: [
      'WWWWWWWWWEEWWWWWWWWW',
      '#..................#',
      '#..P............P..#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#.TT............TT.#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      'GGGGGGGGGGGGGGGGGGGG',
    ],
    // Nhà xe phía sau tòa nhà. M xe máy đỗ dưới mái tôn, A cổng phụ ra đường Bến Sông.
    nhaxe: [
      '####################',
      '#...DD.............#',
      '#.MMM....MM....MMM.#',
      '#..................#',
      '#.MM.....MM.....MM.#',
      'A..................#',
      'A..................#',
      '#.MMM....MM....MMM.#',
      '#..................#',
      '#.MM.....MM.....MM.#',
      '#..................#',
      '#..................#',
      '####################',
    ],
    library: [
      '####################',
      '#LLLLLL............#',
      '#..................#',
      '#..BBBB..BBBB..BB..#',
      '#..................#',
      '#..BBBB..BBBB..BB..#',
      '#..................#',
      '#..BBBB..DDDD..BB..#',
      '#..................#',
      '#..BBBB..BBBB..BB..#',
      '#..................#',
      '#..................#',
      '####################',
    ],
    // Bên trong kho cũ, đoạn chơi vai Nhiên
    kho: [
      '####################',
      '####################',
      '#####LL......BB#####',
      '#####..........#####',
      '#####..........#####',
      '#####.BB.......#####',
      '#####..........#####',
      '#####......LL..#####',
      '#####..........#####',
      '#####..........#####',
      '####################',
      '####################',
      '####################',
    ],
    // Tầng hầm dãy C. Kho cũ là căn phòng góc trên bên phải.
    ham: [
      '####################',
      '#....#......#......#',
      '#.L..#.BBB..#.L..L.#',
      '#....#......#......#',
      '#....#......#......#',
      '##.####.#######.####',
      '#..................#',
      '#.BB..L...BB...L...#',
      '#..................#',
      '####.#####.####.####',
      '#..................#',
      '#.L.....BB.....L...#',
      '####################',
    ],
  };

  // 7 trang sổ tay giảng dạy của thầy Phạm Trọng Nghĩa
  const PAGES = {
    1: '"14/11/2010. Tôi đã có bằng chứng về việc bán đề. Tối nay sẽ gặp V. ở kho cũ để cậu ta tự nộp lại."',
    2: '"V. đổi tiền lấy đề ngay trong kho. Tôi đã chụp lại. Nếu tôi có chuyện gì, sổ này ở ngăn bàn giáo viên."',
    3: '"Kho cũ có hai cửa. Cửa trong chỉ mở được từ bên ngoài, then cài giấu sau tủ sắt."',
    4: '"V. luôn ký tắt ba chữ L.Q.V, ký thay cả phòng đào tạo. Ai đối chiếu sẽ thấy."',
    5: '"Tiền bán đề V. giấu trong hộp đựng chìa khóa. Cậu ta không bao giờ rời chùm chìa đó."',
    6: '"Nếu ai đọc được, làm ơn điểm danh giúp tôi lớp chiều thứ Sáu. Tôi chưa kịp điểm danh các em."',
    7: '"Danh sách lớp chiều thứ Sáu, 14/11/2010." Dòng cuối, nét chữ run run: "Phạm Trọng Nghĩa, vắng mặt 15 năm."',
  };

  // Vật phẩm trong túi đồ (phím I). Dùng để trình ra khi đối chất hoặc mở khu vực mới.
  const ITEMS = {
    weather: ['📰', 'Bản tin thời tiết', 'Trời bắt đầu mưa lúc 21:30.', 'clue'],
    guardlog: ['📒', 'Sổ trực bảo vệ', '22:30 khóa cổng phụ.', 'clue'],
    groupphoto: ['📱', 'Ảnh nhóm lớp', 'Triết gửi lúc 20:15, sân còn khô.', 'clue'],
    page1: ['📜', 'Sổ tay thầy Nghĩa (trang 1)', 'Hẹn gặp V. ở kho cũ đêm 14/11/2010.', 'clue'],
    photoL: ['🖼', 'Nửa trái tấm ảnh 2010', 'Xé từ kỷ yếu. Mã cán bộ bị xé đôi: "GV-07..."', 'item'],
    photoR: ['🖼', 'Nửa phải tấm ảnh 2010', 'Tìm thấy trong thư viện. Phần còn lại của mã: "...21". Có gương mặt thầy Nghĩa.', 'item'],
    photo: ['🖼', 'Ảnh giảng viên 2010', 'Đã ghép lại: thầy Phạm Trọng Nghĩa, mã cán bộ GV-0721.', 'item'],
    resign: ['📄', 'Đơn nghỉ việc giả', 'Chữ ký khác chữ thầy Nghĩa. Người nhận ký L.Q.V.', 'clue'],
    lens: ['👓', 'Tròng kính nứt', 'Dính mảnh gọng đen, nhặt dưới bồn rửa dãy C.', 'item'],
    oldcard: ['🪪', 'Thẻ sinh viên cũ của Nam', 'Ảnh thẻ: Nam đeo kính gọng đen.', 'clue'],
    huyphone: ['📱', 'Điện thoại nứt màn hình', 'Hết pin, không mở được. Trông quen lắm.', 'item'],
    powerbank: ['🔋', 'Sạc dự phòng', 'Còn hơn nửa pin. Ai đó để quên trong tủ đồ ở hành lang.', 'item'],
    huyphone_on: ['📱', 'Điện thoại của Huy (đã sạc)', '23:19 "Cứu tao, kho cũ dãy C". 23:21 "Tao tới đây".', 'item'],
    ledger: ['💸', 'Sổ giao dịch của Phát', '"Tiền sách" 5 triệu chuyển cho Phát.', 'clue'],
    keylog: ['🔑', 'Sổ trực chìa khóa', 'L.Q.V mượn chìa kho cũ dãy C lúc 22:50.', 'clue'],
    video: ['🎥', 'Video của Hưng', '23:20: người cầm ô, đeo chùm chìa khóa, kéo Nhiên về dãy C.', 'clue'],
    brokenkey: ['🗝', 'Chìa khóa gãy', 'Rơi khỏi chùm chìa của ai đó, khắc chữ "HẦM C". Gãy làm đôi.', 'item'],
    wire: ['🧷', 'Dây kẽm', 'Tháo từ yên một chiếc xe máy. Đủ cứng để buộc chặt.', 'item'],
    hamkey: ['🗝', 'Chìa khóa hầm (tạm)', 'Chìa gãy nối lại bằng dây kẽm. Chắc đủ dùng một lần.', 'item'],
    schoolmap: ['🗺', 'Sơ đồ trường', 'Bấm M để xem các phòng, cửa khóa và mục tiêu.', 'clue'],
    libcard: ['💳', 'Thẻ thư viện của Nhiên', 'Quẹt để mở cửa thư viện. Mặt sau: "Kệ ảnh, album 2010".', 'item'],
    coat: ['🧥', 'Áo khoác của Nhiên', 'Còn hơi ấm. Nhiên vừa ở trong kho, còn sống.', 'item'],
    torchpen: ['🔦', 'Đèn bút mất bóng', 'Thân đèn còn tốt, lắp bóng khác vào được.', 'item'],
    uvbulb: ['🟣', 'Bóng đèn tím', 'Loại soi tiền giả. Phải có thân đèn mới sáng.', 'item'],
    uvlamp: ['🔮', 'Đèn soi mực', 'Đứng gần mảng tường loang lổ rồi bấm E.', 'item'],
  };

  // Tài liệu sưu tầm (không bắt buộc), kể thêm về vụ năm 2010
  const DOCS = {
    baotuong: ['Báo tường tháng 11/2010', '"Chúc mừng thầy Phạm Trọng Nghĩa được sinh viên bình chọn là Giảng viên được yêu thích nhất năm 2010!"'],
    tinnhan: ['Tin nhắn cũ trong điện thoại rơi', 'Nhiên gửi Phú, 17:02 ngày 14/11: "Tao tìm ra rồi. Thầy ấy không về quê. Đừng nói với ai, kể cả Huy. Nó đang giận tao."'],
    phieumuon: ['Phiếu mượn sách năm 2010', 'Cuốn "Quy chế thi và đề thi lưu trữ". Người mượn cuối: L.Q.V. Ngày mượn 01/11/2010. Chưa trả.'],
    nhatkybv: ['Nhật ký bảo vệ năm 2010', '"Đêm 14/11: nghe tiếng đập cửa dưới hầm dãy C. Anh V. bảo là mèo. 15/11: anh V. thay ổ khóa kho cũ."'],
    soyte: ['Sổ y tế ngày 15/11', 'Một dòng bị mực loang, chỉ đọc được: "...Duy Huy... ngã ở bãi xe... chuyển viện..."'],
    toroi: ['Tờ rơi dán trên cột cờ', '"Ai còn tiền gửi ở chỗ P. thì liên hệ gấp. Nó trốn nợ rồi!"'],
    vexe: ['Vé gửi xe', 'Biển số xe của Huy. Giờ vào: 23:24, 14/11. Giờ ra: (trống).'],
    phieuchi: ['Phiếu chi năm 2010', '"Mua 01 ổ khóa mới cho kho cũ dãy C." Người đề nghị: L.Q.V. Ngày 15/11/2010.'],
  };

  // Công thức ghép đồ: [món 1, món 2, kết quả, lời báo]
  const RECIPES = [
    ['photoL', 'photoR', 'photo', 'Ghép hai nửa tấm ảnh: thầy Phạm Trọng Nghĩa, mã cán bộ GV-0721.'],
    ['huyphone', 'powerbank', 'huyphone_on', 'Cắm sạc dự phòng vào điện thoại nứt. Màn hình sáng lên...'],
    ['brokenkey', 'wire', 'hamkey', 'Nối chìa gãy bằng dây kẽm: được một chiếc chìa tạm.'],
    ['torchpen', 'uvbulb', 'uvlamp', 'Lắp bóng tím vào thân đèn bút: được đèn soi mực.'],
  ];
  const BAG = 6;

  // Đáp án các câu đố: mỗi lượt chơi một khác. Bản lưu cũ thiếu mục nào thì dùng giá trị mặc định.
  const DEFAULT_CODES = {
    staff: '0721', order: ['sw_g', 'sw_r', 'sw_y'],
    seats: ['Nhiên', 'Phú', 'Duy Anh', 'Triết', 'Huy'],   // ghế 1 (cửa sổ) → ghế 5 (cửa ra vào)
    photo: '20:15', word: 'THUVIEN', gate: '22:45', borrow: '22:50', books: [5, 3], holder: 'Phát',
    mirrors: ['bac', 'den', 'none'], memo: [3, 2, 0, 1], people: [0, 1, 2, 3], doorway: [0, 1, 2, 3], scratch: [0, 1, 2], latch: 0,
    draft: [2, 0, 3, 1], keep: [0, 1, 2, 3],   // thứ tự xáo của tin nhắn dở và của các món đồ
    desk: 7, tune: [0, 2, 4, 2, 1], locker: [3, 47],   // bàn lệch, bài đàn, [số giường, số phút] của tủ đồ
  };
  // r: hàm random. Mật mã dùng dãy riêng theo seed của lượt, nên cùng seed là cùng đáp án.
  const pick = (list, r = rand) => list[r() * list.length | 0];
  const mix = (list, r = rand) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const rollCodes = (r = rand) => ({
    staff: '07' + (11 + Math.floor(r() * 88)),
    order: mix(['sw_r', 'sw_g', 'sw_y'], r),
    seats: mix(['Triết', 'Huy', 'Nhiên', 'Duy Anh', 'Phú'], r),
    photo: pick(['19:50', '19:55', '20:05', '20:15', '20:20', '20:35', '20:40', '20:45'], r),
    word: pick(['THUVIEN', 'KESACH', 'KEANH', 'TUHOSO', 'PHONGDOC'], r),
    gate: pick(['22:35', '22:40', '22:45', '22:55'], r),
    borrow: pick(['22:46', '22:48', '22:50', '22:52', '22:55'], r),
    books: [2 + Math.floor(r() * 6), 1 + Math.floor(r() * 6)],
    holder: pick(['Phát', 'Lộc'], r),
    mirrors: mix(['bac', 'den', 'none'], r),
    memo: mix([0, 1, 2, 3], r), people: mix([0, 1, 2, 3], r), doorway: mix([0, 1, 2, 3], r), scratch: mix([0, 1, 2], r),
    latch: Math.floor(r() * 4),
    draft: mix([0, 1, 2, 3], r), keep: mix([0, 1, 2, 3], r),
    desk: Math.floor(r() * 60),
    tune: Array.from({ length: 5 }, () => Math.floor(r() * 7)),
    locker: [1 + Math.floor(r() * 6), 10 + Math.floor(r() * 50)],
  });
  const codes = () => ({ ...DEFAULT_CODES, ...(st().codes || {}) });
  const WIRE = { sw_r: 'ĐỎ', sw_g: 'XANH', sw_y: 'VÀNG' };

  const minutes = text => { const [h, m] = text.split(':').map(Number); return h * 60 + m; };
  // Câu 3: đẩy mỗi chữ tiến một bước rồi đảo ngược cả từ, viết thành hai cụm
  const cipher = word => {
    const code = [...word].map(c => String.fromCharCode((c.charCodeAt(0) - 64) % 26 + 65)).reverse().join('');
    const cutAt = Math.ceil(code.length / 2);
    return `${code.slice(0, cutAt)} ${code.slice(cutAt)}`;
  };
  // Câu 5: đồng hồ nhìn qua gương. Giờ thật 22:MM thì trong gương là 1 giờ (60 - MM) phút.
  const mirrorClock = gate => {
    const seen = 60 - Number(gate.slice(3));
    return `kim ngắn ${seen <= 20 ? 'quá số 1 một chút' : 'nằm gần giữa số 1 và số 2'}, kim dài chỉ số ${seen / 5}`;
  };
  // Câu 13: quy tắc đọc ngày 14/11
  // Tin nhắn Huy soạn rồi xóa (đúng thứ tự), và những thứ Nhiên có thể đã giữ (món thứ hai là đúng)
  const DRAFT = ['"Lúc nãy tao nóng quá."', '"Cái kỷ yếu đó, mày cứ làm tiếp đi."', '"Nhưng đừng đi một mình."', '"Chờ tao."'];
  const KEEPSAKES = ['Bằng khen của lớp', 'Cuống vé phim hai đứa xem chung', 'Thẻ thư viện đầu tiên', 'Tấm ảnh kỷ yếu cả lớp'];
  // Đáp lại ở cuộc gọi 23:17 quay về ở đoạn kết: [kết tỉnh kịp, kết quá muộn]
  const CALLS = [
    ['Nhiên: "Câu đầu tiên mày hỏi trong mơ là tao đang ở đâu, phải không? Tao nghe được đó."', 'Đêm nào Huy cũng hỏi vào chiếc điện thoại: "Mày đang ở đâu?"'],
    ['Nhiên: "Câu xin lỗi đó tao nhận rồi. Từ lúc mày còn đang ngủ."', 'Huy nói "Tao xin lỗi" với một số máy không còn ai bắt.'],
    ['Nhiên cười: "Hôm nay là ngày mai rồi đó. Nói chuyện đi."', '"Mai nói chuyện." Không còn ngày mai nào cho câu đó.'],
  ];
  const LATCH = [
    ['Tháng viết trước, ngày viết sau.', '1114'],
    ['Ngày viết trước, tháng viết sau.', '1411'],
    ['Ngày trước, tháng sau, rồi đọc ngược từ cuối lên.', '1141'],
    ['Tháng trước, ngày sau, rồi đọc ngược từ cuối lên.', '4111'],
  ];
  // Xáo thứ tự các lựa chọn theo lượt chơi; trả về [danh sách đã xáo, vị trí của đáp án đúng]
  const shuffled = (options, order, right) => [order.map(i => options[i]), order.indexOf(right)];

  // Ghi số liệu của lượt này vào mô tả vật phẩm
  function applyCodes() {
    const c = codes();
    ITEMS.photoR[2] = `Tìm thấy trong thư viện. Phần còn lại của mã: "...${c.staff.slice(2)}". Có gương mặt thầy Nghĩa.`;
    ITEMS.photo[2] = `Đã ghép lại: thầy Phạm Trọng Nghĩa, mã cán bộ GV-${c.staff}.`;
    RECIPES[0][3] = `Ghép hai nửa tấm ảnh: thầy Phạm Trọng Nghĩa, mã cán bộ GV-${c.staff}.`;
    ITEMS.groupphoto[2] = `Triết gửi lúc ${c.photo}, sân còn khô.`;
    ITEMS.keylog[2] = `L.Q.V mượn chìa kho cũ dãy C lúc ${c.borrow}.`;
    ITEMS.ledger[2] = `"Tiền sách" tổng ${c.books[0] + c.books[1]} triệu chuyển cho Phát.`;
  }

  // Mặt sau của đồ vật (nút Lật trong túi đồ)
  const BACKS = {
    photoL: 'Chữ viết tay: "Tập thể giảng viên, khai giảng 2010".',
    photo: 'Dòng bút chì mờ: "Lớp chiều thứ Sáu. Đừng quên điểm danh."',
    resign: 'Mặt giấy hằn nét bút của tờ kê bên trên: ba chữ L.Q.V lặp nhiều lần, như tập ký.',
    oldcard: '"Mất kính thì đừng bảo mẹ." Chữ của Nam.',
    weather: 'Ai đó khoanh đỏ giờ bắt đầu mưa.',
    ledger: 'Góc trang cuối: "Còn thiếu tụi nó 12 triệu."',
    lens: 'Mảnh gọng đen còn khắc chữ "N".',
    keylog: 'Trang trước bị xé, còn sót nét mực "L.Q".',
    coat: 'Lớp lót áo có vết cào: "Huy ơi".',
  };

  // seed: số quyết định mật mã và các lựa chọn ngẫu nhiên của lượt; thêm ?seed=số vào địa chỉ là chơi lại đúng lượt đó
  const newState = (seed = newSeed()) => ({ seed: seed >>> 0, codes: rollCodes(makeRng(seed)), trust: balance.newRun.trust, evidence: [], inv: [], notes: [], pages: [], docs: [], flags: {}, hp: balance.newRun.hp, battery: balance.newRun.battery, items: { med: balance.newRun.med, can: balance.newRun.can },
    clues: [], files: [], loops: 0, saves: balance.newRun.saves, savesUsed: 0, deaths: 0, playMs: 0, mode: 'normal', box: [], lost: [] });

  const person = (id, name, x, y, line, look) => ({ id, name, x, y, line, look });
  const thing = (id, kind, name, x, y, line) => ({ id, kind, name, x, y, line });
  const item = (kind, x, y) => ({ id: `item${x}_${y}`, kind: kind === 'med' ? 'med' : 'battery',
    name: kind === 'med' ? 'Hộp thuốc' : 'Pin đèn', x, y, pickup: kind, flat: true });
  // Trang sổ nằm rải rác, không có dấu "!". Đã nhặt rồi thì không hiện lại.
  const pg = (n, x, y) => (st().pages || []).includes(n) ? []
    : [{ id: 'page' + n, kind: 'page', name: 'Trang sổ cũ', x, y, pickup: 'page', page: n, flat: true }];
  // Tài liệu và đĩa lưu nằm rải rác, đi qua là nhặt
  const doc = (id, x, y) => (st().docs || []).includes(id) ? []
    : [{ id: 'doc_' + id, kind: 'doc', name: 'Tài liệu cũ', x, y, pickup: 'doc', doc: id, flat: true }];
  const disk = (x, y) => ({ id: `disk${x}_${y}`, kind: 'disk', name: 'Đĩa lưu', x, y, pickup: 'disk', flat: true });
  // Điểm lưu: máy tính. Bị bắt hay hết giờ sẽ chơi lại từ điểm lưu gần nhất trong đêm.
  const pc = (night, stage, x, y) => ({ id: `pc${night}_${stage}`, kind: 'pc', name: 'Máy tính (lưu game)', x, y, save: { night, stage } });

  // Nút debug "Giải câu đố đang mở" trả về giá trị này: coi như trả lời đúng
  const SKIP = '__skip__';
  const TIMEOUT = '__timeout__';   // hết giờ khi đang giải đố trong đêm

  let E;
  const st = () => E.state;
  const say = (who, text) => E.say(who, text);
  const note = text => E.say('', text);
  const talk = async lines => { for (const [who, text] of lines) await say(who, text); };
  const has = name => st().evidence.includes(name);
  const T = (h, m) => h * 60 + m;

  function trust(delta) {
    st().trust = Math.max(0, Math.min(10, st().trust + delta));
    E.refresh();
  }
  function remember(text) {
    st().notes = st().notes || [];
    if (!st().notes.includes(text)) { st().notes.push(text); E.refresh(); }
  }
  function give(id) {
    st().inv = st().inv || [];
    st().box = st().box || [];
    st().clues = st().clues || [];
    if (ITEMS[id][3] === 'clue') {
      if (st().clues.includes(id)) return;
      st().clues.push(id);
      E.toast(`📁 Thêm vào hồ sơ chứng cứ: ${ITEMS[id][0]} ${ITEMS[id][1]}`, 3000);
      E.refresh();
      return;
    }
    if (st().inv.includes(id) || st().box.includes(id)) return;
    if (st().inv.length >= BAG) {
      st().box.push(id);
      E.toast(`🎒 Túi đầy! ${ITEMS[id][0]} ${ITEMS[id][1]} được gửi vào rương ở máy tính.`, 3500);
    } else {
      st().inv.push(id);
      E.toast(`🎒 Đã cho vào túi đồ: ${ITEMS[id][0]} ${ITEMS[id][1]} (bấm I để xem)`, 3000);
    }
    E.refresh();
  }
  // Đồ đã dùng xong: chuyển sang hồ sơ chứng cứ (vẫn trình được) hoặc bỏ đi
  function toClues(id) {
    st().inv = (st().inv || []).filter(x => x !== id);
    st().box = (st().box || []).filter(x => x !== id);
    if (!st().clues.includes(id)) st().clues.push(id);
    E.refresh();
  }
  function discard(id) {
    st().inv = (st().inv || []).filter(x => x !== id);
    st().box = (st().box || []).filter(x => x !== id);
    E.refresh();
  }
  // Chặn đường tới khi trong túi có món cần thiết
  async function needItem(id, target, msg) {
    while (!(st().inv || []).includes(id)) {
      await note(msg);
      await E.waitFor([target], 'Quay lại khi đã có món cần thiết');
    }
  }
  async function evidence(name, itemId) {
    if (!st().evidence.includes(name)) st().evidence.push(name);
    if (itemId) give(itemId);
    remember(`Chứng cứ: ${name}`);
    E.refresh();
    E.sound('ok');
    await note(`Đã thu được chứng cứ: ${name}`);
  }
  async function readPage(n) {
    st().pages = st().pages || [];
    if (!st().pages.includes(n)) st().pages.push(n);
    E.refresh();
    E.sound('ok');
    await note(`📜 Trang sổ ${n}/7 của thầy Nghĩa\n${PAGES[n]}`);
  }

  // Manh mối: đi xem các đồ vật có dấu "!", nội dung ghi vào sổ tay; có món được cho vào túi đồ
  async function search(clues, task) {
    const left = new Map(clues.map(c => [c.id, c]));
    E.focus(clues.map(c => c.name));
    while (left.size) {
      const id = await E.waitFor([...left.keys()], `${task} (${clues.length - left.size}/${clues.length} manh mối)`);
      const c = left.get(id);
      left.delete(id);
      E.sound('open');
      if (c.file) await E.file(c.name, c.clue);
      else {
        remember(`${c.name}: ${c.clue}`);
        await note(`🔍 ${c.name}\n${c.clue}`);
      }
      if (c.item) give(c.item);
      if (c.think) await say('Huy', c.think);
    }
    await note('Đã ghi vào sổ tay. Bấm N để xem manh mối và hồ sơ giấy tờ, I để xem túi đồ.');
  }

  // Câu đố chỉ mở khi bấm E đúng chỗ. at = [id vật hoặc người, việc cần làm, vừa bấm E ở đó rồi?]
  // attempt trả về true (đúng), false (sai), 'late' (hết giờ) hoặc null (tự đóng bảng).
  // Trong đêm: có giờ đếm, mỗi lần sai nó bước gần hơn, lần thứ ba thì chết (mức Dễ chỉ mất máu).
  // Ban ngày: sai thì mọi người bớt tin.
  const LIMIT = balance.puzzleSeconds;
  const CLOSER = ['Có tiếng chân vừa bước thêm một bước. Gần hơn rồi.', 'Hơi lạnh phả ngay sau gáy. Sai thêm một lần nữa là hết.'];
  async function retry([id, task, here], attempt) {
    const level = E.level(), seconds = LIMIT[level] || 75;
    const risk = { left: seconds, max: seconds, strikes: 0, limit: 3 };
    let doubts = 0;
    for (;;) {
      if (!here) await E.waitFor([id], task);
      here = false;
      const tense = E.tense();
      if (tense) E.pressure(risk);
      const right = await attempt();
      E.pressure(null);
      if (right === null) continue;
      if (right === true) break;
      E.sound('bad');
      E.shake(400, 8);
      const why = right === 'late' ? 'Quá lâu rồi.' : 'Không phải.';
      if (!tense) {
        if (doubts < 2) { doubts++; trust(-1); await note(`${why} Mọi người bắt đầu nhìn Huy bằng ánh mắt khác (lòng tin -1).`); }
        else await note(`${why} Xem lại Sổ tay rồi hẵng thử tiếp.`);
        continue;
      }
      risk.strikes++;
      risk.left = seconds;
      if (risk.strikes < risk.limit) {
        E.sound('knock', risk.strikes + 1);
        await note(`${why} ${CLOSER[risk.strikes - 1]}`);
        continue;
      }
      if (level === 'easy' || E.god()) {
        risk.strikes = 0;
        E.drain(25);
        await note('Một bàn tay lạnh lướt qua vai... rồi bỏ đi. Lần này nó tha.');
        continue;
      }
      const foe = E.foe();
      const text = foe === 'guard' ? 'Lách cách quá lâu. Ánh đèn pin đã rọi vào gáy từ lúc nào.' : 'Ba lần sai. Thứ đó đã đứng ngay sau lưng từ lúc nào.';
      await note(text);
      E.setDeath(text, foe);
      throw new Error('TRAP');
    }
    E.sound('ok');
  }
  const judge = (answer, test) => (answer === null ? null : answer === TIMEOUT ? 'late' : answer === SKIP || test(answer));
  // ui: kiểu thao tác (xem puzzles.js); bỏ trống thì là bảng chọn, ô gõ hay danh sách thường
  // Câu Huy tự nói khi vừa giải ra (khóa là phần đầu của câu hỏi)
  const EUREKA = {
    '[msg]': 'Đúng là mấy câu này. Tao đã gõ hết ra rồi... sao lại xóa đi?',
    '[1]': 'Ra rồi! Mỗi người một chỗ... và lớp này đúng là còn thiếu một người.',
    '[3]': 'Giải được rồi! Chỗ Nhiên hẹn nằm trong thư viện.',
    '[dan]': 'Cạch! Ngăn bàn bật ra. Bài này... Nhiên vẫn hay ngân nga.',
    '[4]': 'Người đi rồi, số quay lưng. Tủ này giấu hồ sơ của thầy Nghĩa!',
    '[5]': 'Gương lật trái phải. Giờ thật khác hẳn giờ mình nhìn thấy.',
    '[7]': 'Xếp đúng thứ tự thì cả đêm đó hiện ra.',
    '[tudo]': 'Một nửa nằm trong sổ, một nửa trên tường. Ghép lại là ra!',
    '[keep]': 'Cuống vé... Nó giữ tới giờ. Vậy mà tao nói nó muốn làm gì thì làm.',
    '[10]': 'Chỉ một người cầm chìa thì mới đúng hai câu. Chính là người đó.',
    '[12]': 'Then giấu sau tủ sắt! Trang sổ cũ đã chỉ sẵn cho mình.',
    '[13]': 'Mở được rồi. Ngày thầy không về... cũng là chìa khóa.',
  };
  const eureka = async question => {
    const key = Object.keys(EUREKA).find(k => question.startsWith(k));
    if (key) await E.insight(EUREKA[key]);
  };
  const quiz = async (at, question, options, correct, hint, ui) => {
    await retry(at, async () => judge(await E.choose(question, options, hint, ui), pick => pick === correct));
    await eureka(question);
  };
  const typed = async (at, question, answer, hint, ui) => {
    await retry(at, async () => judge(await E.code(question, hint, ui), text => text.toUpperCase().replace(/[\s:]/g, '') === answer));
    await eureka(question);
  };
  const sorted = async (at, question, items, answer, hint, ui) => {
    await retry(at, async () => judge(await E.order(question, items, hint, ui), list => list.join() === answer.join()));
    await eureka(question);
  };
  // Câu hỏi bắt buộc phải trả lời: đóng bảng thì quay lại chỗ cũ bấm E
  // right: câu được coi là đáp án khi nút debug "giải hộ" (câu không có đúng sai thì lấy câu đầu)
  async function ask(at, question, options, hint, right = 0) {
    for (;;) {
      const pick = await E.choose(question, options, hint);
      if (pick === SKIP) return right;
      if (pick !== null) return pick;
      await E.waitFor([at[0]], at[1]);
    }
  }

  // Trình chứng cứ từ túi đồ. Đúng ngay lần đầu: lòng tin +1. Đưa sai lần đầu: lòng tin -1.
  async function present(question, want, hint, reward = true, target) {
    let wrong = 0;
    for (;;) {
      const id = await E.present(question, hint);
      if (id === null) {
        await E.waitFor([target], 'Đi tìm, ghép hoặc lấy món cần trình, rồi quay lại đây bấm E');
        continue;
      }
      if (id === want || id === SKIP) {
        E.sound('ok');
        if (!wrong && reward) { trust(1); await note('Đưa đúng chứng cứ! (lòng tin +1)'); }
        return;
      }
      wrong++;
      E.sound('bad');
      if (wrong === 1 && reward) trust(-1);
      await note(wrong === 1 && reward ? 'Món này không liên quan. Mọi người bắt đầu nghi ngờ bạn (lòng tin -1).' : 'Không phải món này. Xem lại túi đồ và sổ tay.');
    }
  }

  // Bẫy: chọn sai là chết, chơi lại từ điểm lưu gần nhất.
  // Không lựa chọn nào tự giải thích vì sao đúng: muốn sống phải nhớ điều đã nghe từ trước.
  async function die(text, scene) {
    if (E.god()) { E.toast('🛠 Bất tử: thoát chết.'); return; }
    await note(text);
    E.setDeath(text, scene);
    throw new Error('TRAP');
  }
  // Manh mối gài trước: Phú nói ám hiệu là gõ ba, Nhiên đáp HAI
  async function cabinetTrap() {
    const OPEN = 'Mở tủ ra', KNOCK = 'Gõ ba tiếng lên cánh tủ', ASK = 'Hỏi: "Chiều nay tụi mình cãi chuyện gì?"', SHUT = 'Cài then ngoài tủ rồi đi';
    const tried = new Set();
    let line = '[tu] Tủ sắt bên cạnh rung lên. Giọng Nhiên, nghẹn lại: "Huy ơi... tao đây. Mở cho tao."';
    E.sound('knock', 3);
    for (;;) {
      const options = [OPEN, !tried.has(KNOCK) && KNOCK, !tried.has(ASK) && ASK, tried.size > 0 && SHUT].filter(Boolean);
      const pick = options[await E.choose(line, options)];
      if (pick === OPEN) return die('Cánh tủ bật mở. Bên trong không có ai. Chỉ có một bàn tay lạnh ngắt túm lấy cổ Huy.', 'cabinet');
      if (pick === SHUT) break;
      tried.add(pick);
      if (pick === KNOCK) {
        E.sound('knock', 3);
        await note('Cộc. Cộc. Cộc.\nBên trong gõ lại: cộc... cộc... cộc.');
        line = '[tu] Giọng bên trong run lên: "Nghe rồi chứ... Mở đi, trong này không thở được."';
      } else {
        await say('Giọng Nhiên', '"Chuyện kỷ yếu. Mày bảo tao muốn làm gì thì làm."');
        line = '[tu] Đúng từng chữ. Giọng bắt đầu khóc: "Tao có giận mày đâu... Mở đi, Huy."';
      }
    }
    E.sound('open');
    await note('Huy sập then. Giọng Nhiên tắt ngấm. Rồi có thứ cào bên trong cánh tủ, rất lâu.');
  }
  // Manh mối gài trước: lời đồn "đừng ngoảnh lại, cũng đừng đáp"
  async function whisperTrap() {
    const LOOK = 'Quay đầu nhìn', YES = 'Đáp: "Có..."', MIRROR = 'Liếc vào tấm gương trước mặt', GO = 'Đi tiếp';
    let seen = false, line = '[goi] Ngay sau gáy, có người gọi khẽ: "Đinh Phùng Duy Huy..."';
    E.sound('knock', 2);
    for (;;) {
      const options = [LOOK, YES, !seen && MIRROR, GO].filter(Boolean);
      const pick = options[await E.choose(line, options)];
      if (pick === LOOK) return die('Huy quay lại. Một gương mặt trắng bệch, hốc mắt đen ngòm, dí sát vào mặt.', 'whisper');
      if (pick === YES) return die('"Có..." Huy vừa dứt tiếng, thứ sau lưng cười khẽ: "Vậy là có mặt rồi."', 'whisper');
      if (pick === GO) break;
      seen = true;
      line = '[goi] Trong gương, sau lưng không có ai. Nhưng hơi thở vẫn phả vào gáy: "Huy... trả lời đi..."';
    }
    await note('Huy cắm mặt bước tới. Tiếng gọi đuổi theo vài bước rồi im.');
  }
  // Manh mối gài trước: ông ta đứng rình thì chùm chìa không kêu
  async function voiceTrap() {
    const PULL = 'Kéo then thật nhanh trước khi ông ta tới', CALL = 'Gõ cửa hỏi Nhiên ổng đang ở đâu', WAIT = 'Đứng im, tay vẫn đặt trên then';
    const options = [PULL, CALL, WAIT];
    E.sound('knock', 3);
    const pick = options[await E.choose('[giong] Giọng bác Vinh, rất hiền: "Huy à? Bác đây. Dưới này nguy hiểm lắm."\nRồi im bặt. Không còn một tiếng chìa khóa nào.', options)];
    if (pick !== WAIT) return die('Ánh đèn pin bật ngay sau lưng. Ông ta đứng đó từ nãy, tay nắm chặt chùm chìa. "Cháu tìm thấy rồi à..."', 'voice');
    await note('Huy nín thở. Rất lâu...\nLeng keng. Xa dần. Xa dần.');
  }

  // ---------- Khung chung của mỗi đêm ----------
  // Mỗi đêm một kiểu "bàn lệch": [hình, Huy nhận ra gì]
  const ODD_DESKS = [
    ['desk_rotated', 'Khoan... bàn nào cũng quay lên bảng, chỉ mỗi chiếc này quay ngang. Ai vừa xê nó.'],
    ['desk_scratch', 'Mặt bàn này có vết cào mới. Mấy bàn khác không có.'],
    ['desk_wet', 'Chỉ mỗi bàn này đọng nước, mà trần chỗ đó đâu có dột.'],
    ['desk_chair', 'Có một chiếc ghế đổ kẹt dưới bàn này. Như ai đó đứng bật dậy bỏ chạy.'],
    ['desk_chalk', 'Có vòng phấn khoanh trên mặt bàn này. Ai đó đánh dấu cho mình thấy.'],
    ['desk_wet', 'Nước nhỏ từ mặt bàn này xuống, thành một vệt chạy ra cửa.'],
  ];
  const PLAIN_DESK = ['Bàn này giống mấy bàn kia.', 'Chỉ là một chiếc bàn cũ.', 'Bàn này nằm đúng chỗ, không có gì lạ.'];
  async function oddDesk(n) {
    const [kind, thought] = ODD_DESKS[n - 1];
    const hunt = E.deskHunt(kind, codes().desk + n * 4);
    E.mark(hunt.odd);
    for (;;) {
      const id = await E.waitFor(hunt.ids, 'Có gì đó trong lớp nằm sai chỗ... Nhìn kỹ từng chiếc bàn.');
      if (id === hunt.odd) break;
      E.toast(pick(PLAIN_DESK), 2000);
    }
    await E.insight(thought);
    hunt.ids.forEach(id => E.remove(id));
    E.update('lech', { veiled: false });
  }
  async function wake(n, name, lech, ents = []) {
    await E.title(`ĐÊM ${n}`, `${name}\n\n14/11 · trời mưa`);
    E.focus([]);
    E.beep(n);
    E.setMap('classroom', { at: [16, 9], ents: [{ ...lech, veiled: true }, ...ents, pc(n, 0, 1, 11)] });
    E.clock.start(T(21, 30));
    st().hp = 100;
    E.refresh();
    E.toast('💡 ĐÈN CÒN SÁNG: tranh thủ tìm manh mối. Phản diện chưa thức dậy.', 4500);
    await note('Huy giật mình tỉnh dậy trên ghế số 5. Bảng đen ghi ngày 14/11. Ngoài trời mưa.');
    await oddDesk(n);
    await E.waitFor(['lech'], 'Có thứ vừa lộ ra. Tới xem.');
  }
  // Chơi tiếp từ điểm lưu giữa đêm
  async function resume(n, stage) {
    await E.title(`ĐÊM ${n}`, `Tiếp tục từ điểm lưu ${stage}`);
    E.beep(n);
  }

  // Ban ngày tìm manh mối, đủ rồi trời mới tối. Đã tối rồi mà tải lại điểm lưu thì không phải tìm lại.
  // key: đêm nào; chapter, stage: điểm tự lưu; hunts: khu nào có phản diện đi săn
  async function daytime(key, chapter, stage, hunts, tasks) {
    if (st().dark === key) { await E.nightfall(hunts, true); return; }
    if (await tasks() === 'END') return 'END';
    st().dark = key;
    await E.nightfall(hunts);
    E.autosave(chapter, stage);
  }

  async function ring(answered, missed) {
    E.clock.start(T(23, 17));
    E.sound('ring');
    const pick = await E.choose('23:17. Điện thoại reo. Người gọi: Nhiên.', ['Bắt máy', 'Để máy reo']);
    await note(pick === 0 ? answered : missed);
    E.clock.stop();
    await note('Mọi thứ trắng xóa...');
  }

  const roomHint = n => { if (!st().pages.includes(n)) E.toast(`Có một trang sổ cũ của thầy Nghĩa ở đâu đó quanh đây (trang ${n}).`, 4000); };
  const saveHint = () => E.toast('💾 Máy tính trong phòng là điểm lưu. Bấm E cạnh nó để lưu.', 3500);

  // ---------- Mở đầu: cuộc gọi 23:17 mà đêm đó Huy không bắt ----------
  // Không nhắc tới nơi Nhiên đang ở hay tin nhắn sau đó: những thứ ấy người chơi phải tự tìm ra.
  const OPENING = {
    time: '23:17', caller: 'NHIÊN', look: 'nhien', status: 'Cuộc gọi đến...',
    beats: [
      { ring: true, ms: 1700 },
      { ring: true, ms: 1700 },
      { ring: true, text: 'Huy nhìn cái tên rất lâu. Máy cứ reo.', ms: 2600 },
      { status: 'HỘP THƯ THOẠI', sound: 'hiss', text: '(Tiếng mưa. Có ai đó đang thở rất gấp.)', ms: 2600 },
      { who: 'Nhiên', text: '"Huy... mày còn thức không?"', ms: 2800 },
      { who: 'Nhiên', text: '"Ở đây tối quá. Tao không thấy đường ra."', ms: 3000 },
      { sound: 'keys', text: '(Leng keng... leng keng... Mỗi lúc một gần.)', ms: 2800 },
      { who: 'Nhiên', text: '"Có người đang tới. Tới đi, lẹ lên—"', ms: 2600 },
      { sound: 'knock', arg: 3, text: '(Ba tiếng đập cửa.)', ms: 2200 },
      { status: 'Cuộc gọi đã ngắt', sound: 'hangup', text: 'tút... tút... tút...', ms: 2200 },
      { status: '', text: 'Tin nhắn thoại chưa được nghe.', ms: 2800 },
    ],
  };
  let heardOpening = false;   // thua rồi chơi lại đầu đêm 1 thì khỏi nghe lại

  // ---------- Đêm 1: Ghế trống ----------
  async function night1(stage = 0) {
    if (stage <= 0) {
      if (!heardOpening) { heardOpening = true; await E.phoneCall(OPENING); }
      await wake(1, 'Ghế trống', thing('lech', 'paper', 'Sổ điểm danh cũ', 10, 3), [
        person('thinh', 'Bác Vinh', 18, 8), person('triet', 'Triết', 5, 9),
      ]);
      await note('Một cuốn sổ điểm danh giấy ố vàng, ghi năm 2010. Dòng cuối có một cái tên chưa được đánh dấu: "Phạm Trọng Nghĩa".\n(Tiếng "bíp... bíp..." rất nhỏ vang lên ở đâu đó.)');
      remember('Sổ điểm danh năm 2010 trên bục giảng, dòng cuối: "Phạm Trọng Nghĩa", chưa được điểm danh.');
      await say('Huy', 'Sao mình lại ở đây? Hôm nay... là đêm Nhiên mất tích?');
      await E.waitFor(['thinh'], 'Bác quản lý đang đứng ở cửa lớp.');
      E.sound('keys');
      await talk([['Bác Vinh', 'Muộn rồi mấy đứa. Mưa to thế này về sớm đi, bác còn khóa cửa.'],
        ['Bác Vinh', 'Cầm cái đèn pin này mà soi đường. Trường mình về đêm tối lắm.']]);
      st().battery = 100; E.refresh();
      await note('Nhận được đèn pin (pin 100). Chùm chìa khóa của bác kêu leng keng khi bác đi ra.');
      await E.scene(async () => {
        await E.shot('thinh');
        await E.bubble('thinh', '"Về sớm đi nghe chưa."');
        await E.emote('me', '...');
        await E.leave('thinh', 260);
      });
      await E.waitFor(['triet'], 'Hỏi Triết.');
      await talk([['Huy', 'Mày có thấy Nhiên đâu không?'], ['Triết', 'Tao 9 giờ là về rồi, lúc đó mưa như trút. Quên cái cặp mới phải quay lại lấy.'], ['Triết', 'Nhiên còn ở dãy C đó. Kệ nó.']]);
      remember('Triết: nói đã về từ 21:00, lúc đó trời "mưa như trút".');
    }
    if (stage <= 1) {
      if (stage === 1) await resume(1, 1);
      E.clock.start(T(21, 50));
      E.setMap('hall', { at: [2, 6], keep: stage !== 1, ents: [
        person('duyanh', 'Duy Anh', 7, 5, 'Mai tao trực nhật, phải tới sớm.'),
        person('phu', 'Phú', 11, 7, 'Nhiên hiền lắm.'),
        person('triet', 'Triết', 16, 5, 'Nhìn gì?'),
        thing('notice', 'paper', 'Bảng tin hành lang', 14, 4),
        { ...thing('guard', 'paper', 'Sổ trực bảo vệ', 4, 4), zone: 'yard' },
        { ...thing('groupphoto', 'phone', 'Điện thoại Phú để quên', 9, 4), zone: 'classroom' },
        pc(1, 1, 1, 7), ...doc('baotuong', 13, 7),
      ] });
      saveHint();
      await E.waitFor(['phu'], 'Hỏi Phú, bạn thân của Nhiên.');
      await talk([['Phú', 'Nhiên hiền lắm, không gây với ai bao giờ.'], ['Phú', 'Mà chiều nay mày với nó cãi nhau to thế vì cái kỷ yếu, mày còn hỏi tao?']]);
      remember('Phú: chiều nay Huy cãi nhau to với Nhiên vì chuyện kỷ yếu, rồi bỏ đi.');
      await search([
        { id: 'notice', name: 'Bảng tin hành lang', clue: 'Bản tin thời tiết tối nay: "Trời bắt đầu mưa lúc 21:30."', item: 'weather', file: true, think: 'Mưa từ 21:30. Ai nói khác là nói dối.' },
        { id: 'guard', name: 'Sổ trực bảo vệ', clue: 'Dòng ghi chép: "22:30 khóa cổng phụ."', item: 'guardlog', file: true },
        { id: 'groupphoto', name: 'Điện thoại Phú để quên', clue: `Ảnh Triết gửi vào nhóm lớp lúc ${codes().photo}. Sân trường còn khô ráo.`, item: 'groupphoto', file: true, think: 'Sân còn khô. Vậy lúc đó đâu có mưa như trút.' },
      ], 'Tìm khắp trường manh mối kiểm tra lời Triết');
      E.focus(['Triết:', 'Bảng tin hành lang', 'Sổ trực bảo vệ', 'Điện thoại Phú']);
      await E.waitFor(['triet'], 'Đối chất với Triết.');
      await say('Triết', 'Tao nói rồi, 9 giờ tao về, lúc đó mưa như trút. Mày có bằng chứng gì không?');
      await present('[p1] Triết khoanh tay: "9 giờ tao về, ngoài trời mưa như trút. Mày có gì nói tao xạo?"', 'weather',
        'Đối chiếu giờ Triết nói với thứ gì ghi lại được thời tiết.', true, 'triet');
      await say('Triết', 'Ừ, tao ở lại muộn. Lúc tao về, có một người cầm ô đen đi theo Nhiên. Chùm chìa khóa của ông ta kêu leng keng.');
      remember('Triết: thấy một người cầm ô đen, đeo chùm chìa khóa kêu leng keng, đi theo Nhiên.');
    }
    if (stage <= 2) {
      if (stage === 2) await resume(1, 2);
      else await E.nightfall(null);
      E.clock.start(T(22, 30));
      E.setMap('classroom', { at: [16, 9], keep: stage !== 2, night: true, hunt: true, ents: [
        thing('k1', 'paper', 'Chữ khắc trên bàn đầu', 4, 5),
        { ...thing('k2', 'paper', 'Chữ khắc trên bàn thư viện', 10, 8), zone: 'library' },
        { ...thing('k3', 'paper', 'Chữ khắc trên tủ hành lang', 16, 5), zone: 'hall' }, thing('desk', 'box', 'Ngăn bàn giáo viên', 7, 2),
        thing('bangden', 'board', 'Bảng sơ đồ chỗ ngồi', 8, 1, 'Năm ô ghế vẽ bằng phấn, còn bỏ trống tên.'),
        item('med', 2, 10), item('bat', 18, 3), pc(1, 2, 18, 11), disk(6, 11),
      ] });
      if (stage !== 2) E.autosave(0, 2);
      await E.scene(async () => {
        await E.shot('me', 1.8);
        await E.blackout(900);
        await E.emote('me', '!');
        await E.flinch();
      });
      await note('22:30. Đèn cả trường tắt phụt. Từ phía lớp học vọng ra tiếng bước chân lê dưới sàn.');
      await note('⚠ Kẻ Điểm Danh lảng vảng trong bóng tối. Bị nó chạm vào sẽ mất máu.\n• Giữ Shift: chạy (nhưng nó nghe thấy tiếng)\n• Bấm E khi đứng cạnh bàn, tủ: trốn\n• Bấm F: chiếu đèn pin làm nó choáng\n• Bấm Q: uống thuốc hồi máu\n• Máy tính góc phòng là điểm lưu');
      const seats = codes().seats, [bySill, nextTo, middle, , byDoor] = seats;
      await search([
        { id: 'k1', name: 'Chữ khắc trên bàn đầu', clue: `"${bySill} thích ngồi chỗ nhìn được mưa. ${nextTo} dùng chung sách với ${bySill}, với tay là tới."` },
        { id: 'k2', name: 'Chữ khắc trên bàn thư viện', clue: `"${middle} đòi ngồi cách đều cửa sổ và cửa ra vào."` },
        { id: 'k3', name: 'Chữ khắc trên tủ hành lang', clue: `"Chuông vừa reo là ${byDoor} ra khỏi lớp đầu tiên, chẳng phải lách qua ai."` },
      ], 'Tìm 3 dòng chữ khắc: lớp học, thư viện, hành lang');
      await sorted(['bangden', 'Phấn đang tự viết trên bảng sơ đồ chỗ ngồi'], '[1] Phấn tự viết dưới sơ đồ, từng nét run rẩy:\n"Mỗi đứa một chỗ. Xếp cho thầy đi, từ cửa sổ ra tới cửa."',
        ['Triết', 'Huy', 'Nhiên', 'Duy Anh', 'Phú'], seats.map(name => ['Triết', 'Huy', 'Nhiên', 'Duy Anh', 'Phú'].indexOf(name)),
        'Xếp trước những người có chỗ cố định. Người không được nhắc tới sẽ tự lộ ra.', { type: 'seats' });
      E.openShortcut('sc3', 'Phía phòng y tế có tiếng then bật. Lối tắt từ lớp sang phòng y tế (phòng an toàn) đã mở.');
      await note('Phấn tự viết lên bảng: "Lớp còn thiếu một người. Ký tên: P.T.N"\nBên dưới: "Chiều nay em gõ một tin nhắn rồi xóa. Viết lại cho thầy xem."');
      remember('Bảng đen: "Lớp còn thiếu một người. Ký tên: P.T.N"');
      E.focus(['cãi nhau', 'Bảng đen']);
      await E.waitFor(['desk'], 'Mở ngăn bàn giáo viên.');
      const lines = codes().draft.map(i => DRAFT[i]);
      await sorted(['desk', 'Mở ngăn bàn giáo viên.', true], '[msg] Trong ngăn kéo có tiếng điện thoại rung. Bốn mảnh tin nhắn mày đã gõ cho Nhiên rồi xóa.\nXếp lại đúng như mày định gửi.', lines,
        [0, 1, 2, 3].map(i => codes().draft.indexOf(i)),
        'Chiều nay mày làm nó buồn. Một lời nhắn như vậy mở đầu bằng gì, và kết bằng gì?', { type: 'timeline' });
      await readPage(1);
      give('page1');
      await rollCall();
      await ring('Tiếng Nhiên đứt quãng: "Huy... kho... đừng tin..."', 'Một tin nhắn hiện lên rồi biến mất trước khi kịp đọc.');
      await say('Huy', '...Lại là đêm đó. Mình đang mơ sao? Hay mình phải tìm ra điều gì?');
    }
  }

  async function rollCall() {
    await note('Có tiếng phấn gõ lên bảng. Kẻ Điểm Danh đứng ở bục giảng.\n• Nó gọi "Huy": trả lời "Có".\n• Nó gọi "Nhiên": trả lời "Vắng".\n• Tên khác: KHÔNG bấm gì.');
    E.mood('chase');
    for (;;) {
      const calls = mix(['Phú', 'Huy', 'Nhiên', 'Phạm Trọng Nghĩa', 'Triết', 'Huy']);
      let alive = true;
      for (const name of calls) {
        E.sound('knock', 1);
        const pick = await E.react(`Kẻ Điểm Danh: "${name}..."`, ['Trả lời: "Có!"', 'Trả lời: "Vắng!"'], 3000);
        const right = name === 'Huy' ? 0 : name === 'Nhiên' ? 1 : -1;
        if (pick !== right) { alive = false; break; }
      }
      if (alive) break;
      await E.jumpscare(900);
      await note('Nó lao tới... Điểm danh lại từ đầu.');
    }
    E.mood('night');
    remember('Kẻ Điểm Danh gọi một cái tên lạ: "Phạm Trọng Nghĩa". Khi gọi tên đó, giọng nó run lên.');
    remember('Lời đồn trong trường: nửa đêm nghe ai gọi tên mình ngay sau lưng thì đừng ngoảnh lại, cũng đừng đáp.');
    await note('Khi gọi tới "Phạm Trọng Nghĩa", giọng nó run lên như đang chờ ai đó trả lời.');
  }

  // Cửa nối hai phòng. lock: vật phẩm cần có trong túi để mở.
  const door = (id, name, x, y, room, tx, ty, lock) => ({ id, kind: 'door', name, x, y, to: [room, tx, ty], lock });
  const lostBuddy = name => (st().lost || []).includes(name);

  // ---------- Đêm 2: Thư viện (khu nhiều phòng, Phú đi cùng) ----------
  async function night2(stage = 0) {
    if (stage <= 0) {
      await wake(2, 'Thư viện', thing('lech', 'page', 'Cuốn kỷ yếu cũ', 4, 5));
      await note('Cuốn kỷ yếu cũ mở sẵn trên bàn Nhiên, đúng trang ảnh tập thể giảng viên năm 2010. Một gương mặt bị dán đè.');
      remember('Kỷ yếu: ảnh giảng viên năm 2010 có một gương mặt bị dán đè.');
      await note('Huy bóc lớp giấy dán đè. Tấm ảnh rách theo, chỉ giữ được nửa trái.');
      give('photoL');
    }
    // Từ đây đi lại tự do giữa sân, hành lang, lớp học và thư viện
    if (stage >= 1) await resume(2, 1);
    E.clock.start(T(21, 45));
    E.setWorld({
      keep: stage !== 1,
      start: ['san', 10, 10],
      layout: { lop: [0, 0], hanhlang: [1, 0], thuvien: [2, 0], san: [1, 1] },
      rooms: {
        san: { map: 'yard', title: 'Sân trước cổng', ents: [
          person('vy', 'Vy', 3, 5), person('an', 'An', 16, 5),
          thing('pagecode', 'paper', 'Trang sổ của Nhiên', 13, 9), { ...thing('tip', 'paper', 'Mẩu giấy kẹp trong sổ', 6, 8), zone: 'nhaxe' },
          pc(2, 1, 1, 3), ...doc('tinnhan', 16, 3), person('tlong', 'Thành Long', 8, 7), door('d_san', 'Lối vào tòa nhà', 10, 11, 'hanhlang', 10, 6),
        ] },
        hanhlang: { map: 'hall', title: 'Hành lang tầng 1', ents: [
          door('d_hl_san', 'Cửa ra sân', 10, 7, 'san', 10, 10), door('d_hl_lop', 'Cửa lớp học', 1, 6, 'lop', 17, 11),
          { ...door('d_hl_tv', 'Cửa thư viện (quẹt thẻ)', 18, 6, 'thuvien', 11, 10, 'libcard'), consume: true },
          person('duyanh', 'Duy Anh', 6, 5, 'Tao về đây. Mai còn trực nhật sớm.'),
        ] },
        lop: { map: 'classroom', title: 'Lớp học', ents: [
          door('d_lop', 'Ra hành lang', 18, 11, 'hanhlang', 2, 6), thing('ngan', 'box', 'Ngăn bàn của Nhiên', 4, 5), thing('dan', 'organ', 'Đàn organ cũ', 1, 9),
        ] },
        thuvien: { map: 'library', title: 'Thư viện', ents: [
          door('d_tv', 'Ra hành lang', 12, 11, 'hanhlang', 17, 6),
          thing('anhgv', 'paper', 'Ảnh tập thể giảng viên', 14, 8), thing('tuhoso', 'box', 'Tủ hồ sơ nhân sự', 7, 1),
          ...pg(2, 1, 11), item('bat', 1, 8), item('med', 18, 11), ...doc('phieumuon', 18, 6),
        ] },
      },
    });
    if (!lostBuddy('Phú')) E.companion('phu', 'Phú');
    await daytime('n2', 1, 1, [{ zone: 'library', type: 'blind' }], async () => {
      await note('Có tiếng chân chạy tới. Ngoài sân trước, hàng cây dọc đường Hoa Phượng rũ nước mưa.');
      await talk([['Phú', 'Huy! Tao tìm mày nãy giờ. Tao đi với mày, tìm Nhiên.'],
        ['Phú', 'Nhiên đang làm kỷ yếu "15 năm". Nó lục hồ sơ cũ suốt.'],
        ['Phú', 'Chiều nay mày nói nó "muốn làm gì thì làm". Nó buồn lắm đó.'], ['Huy', '...'],
        ['Phú', 'Mà nhớ ám hiệu của tụi mình không? Gõ ba tiếng, nó gõ đáp hai. Sai nhịp thì không phải nó đâu.']]);
      remember('Phú: ám hiệu với Nhiên là mình gõ ba tiếng, Nhiên gõ đáp HAI tiếng.');
      await say('Phú', 'Nó còn kẹp trong ví cái cuống vé phim tụi mày coi chung. Tao chọc hoài mà nó không chịu vứt.');
      remember('Phú: Nhiên vẫn giữ trong ví cuống vé phim xem chung với Huy.');
      remember('Chiều 14/11, Huy cãi nhau với Nhiên vì chuyện kỷ yếu.');
      await note('👥 Phú đi cùng bạn. Phú sẽ cảnh báo khi có quái tới gần.\nĐừng để quái chạm vào Phú: nếu Phú bị bắt, bạn sẽ không đạt được kết thật.');
      await E.waitFor(['an'], 'Hỏi An.');
      await say('An', 'Nhiên hay nhắc tới "một thầy giáo tự dưng biến mất". Cậu ấy nói trường đã giấu chuyện đó.');
      remember('An: Nhiên đang điều tra "một thầy giáo tự dưng biến mất".');
      await E.waitFor(['vy'], 'Hỏi Vy.');
      await say('Vy', 'Tin nhắn cuối anh ấy gửi em: "Nếu anh không về, tìm cuốn sổ bìa xanh."');
      if (await E.choose('[vy1] Vy níu tay áo Huy: "Anh sẽ đưa anh ấy về, đúng không?"', ['"Anh hứa."', '"Anh không dám hứa. Nhưng anh sẽ đi tìm."']) === 0) {
        st().flags.promise = true; trust(1); await say('Vy', 'Em tin anh.');
      } else { st().flags.honest = true; await say('Vy', '...Ít ra anh không nói cho qua.'); }
      if (await E.choose('[vy2] Vy nhìn thẳng: "Chiều nay anh với anh ấy có cãi nhau không?"', ['"Có. Anh nói nặng lời."', '"Chuyện vặt thôi, em đừng nghĩ."']) === 0) {
        trust(1); await say('Vy', 'Cảm ơn anh đã không giấu.');
      } else { st().flags.lieVy = true; await say('Vy', '...Vậy à.'); }
      await E.waitFor(['tlong'], 'Thành Long đang cầm thứ gì đó nhặt được.');
      await talk([['Thành Long', 'Huy, tao nhặt được cái móc chìa này gần cửa xuống hầm dãy C. Khắc chữ "HẦM C".'],
        ['Thành Long', 'Lạ là ông Vinh thấy tao nhặt. Ổng cười, hỏi tao học lớp nào, nhà trọ ở đâu...'],
        ['Huy', 'Mày giữ kỹ, đừng đi đâu một mình.']]);
      remember('Thành Long nhặt được móc chìa khóa khắc "HẦM C" gần cửa hầm. Ông Vinh nhìn thấy và hỏi chỗ ở của Long.');

      await search([
        { id: 'pagecode', name: 'Trang sổ của Nhiên', clue: `Chỉ có mấy chữ lạ: "${cipher(codes().word)}". Góc giấy ghi: "Đẩy mỗi chữ tiến một bước trong bảng chữ cái."`, file: true, think: 'Chữ bị xoay đi rồi. Chắc còn một mẩu nữa chỉ cách đọc.' },
        { id: 'tip', name: 'Mẩu giấy kẹp trong sổ', clue: 'Nét chữ Nhiên: "Giấu chỗ hẹn thì tao đẩy chữ xong còn lật cả câu, đuôi lên làm đầu."', file: true, think: 'Hai bước. Giải thì phải đi ngược lại.' },
      ], 'Giấy tờ của Nhiên bay khắp nơi (sân trước, nhà xe)');
      await typed(['pagecode', 'Trang sổ của Nhiên ở sân trước: nó viết gì?'], `[3] "${cipher(codes().word)}"\nNét chữ Nhiên, viết vội như sợ ai nhìn thấy. Nó hẹn mày ở đâu? (không dấu)`, codes().word,
        'Nhiên làm hai bước, ghi ở hai mẩu giấy. Giải mã thì đi ngược lại cả hai.', { type: 'wheels', length: codes().word.length });
      if (!lostBuddy('Phú')) await say('Phú', 'Chỗ đó là trong thư viện rồi. Thư viện ở cuối hành lang, cửa phải quẹt thẻ. Nhiên hay để thẻ thư viện trong ngăn bàn ở lớp mình.');
      give('schoolmap');
      await note('🗺 Nhận được sơ đồ trường (phím M).\nTừ giờ các phòng nối với nhau bằng cửa: sân trước → hành lang → lớp học, thư viện.\nĐứng cạnh cửa rồi bấm E để đi qua.');
      await E.waitFor(['ngan'], 'Lấy thẻ thư viện trong ngăn bàn của Nhiên');
      await say('Huy', 'Ngăn bàn kẹt cứng. Có sợi dây luồn từ ổ khóa sang cây đàn organ cũ ở góc lớp... Đàn đúng bài thì mở?');
      remember('Ngăn bàn của Nhiên nối dây với cây đàn organ trong lớp: đàn đúng bài mới mở.');
      await typed(['dan', 'Cây đàn organ trong lớp vừa tự ngân'], '[dan] Cây đàn tự ngân một đoạn rồi im bặt.\nNgăn bàn chỉ mở cho người còn nhớ đoạn nhạc đó.', codes().tune.join(''),
        'Nghe bao nhiêu lần cũng được. Nhớ thứ tự phím sáng lên.', { type: 'organ', notes: codes().tune });
      await E.waitFor(['ngan'], 'Ngăn bàn vừa bật: lấy đồ bên trong');
      give('libcard');
      await note('Trong ngăn bàn có thẻ thư viện của Nhiên. Mặt sau ghi: "Kệ ảnh, album 2010".');
    });
    if (!st().inv.includes('libcard')) give('libcard');
    roomHint(2);
    await search([{ id: 'anhgv', name: 'Ảnh tập thể giảng viên', clue: `Nửa còn lại của tấm ảnh 2010, kẹp trong album. Có gương mặt thầy Phạm Trọng Nghĩa và phần cuối mã cán bộ: "...${codes().staff.slice(2)}".`, item: 'photoR', think: 'Mã bị xé đôi, mình đang giữ nửa kia. Ghép thử trong túi đồ.' }],
      'Tìm nửa còn lại của tấm ảnh trong thư viện (⚠ có Tiếng gõ: đừng chạy)');
    await cabinetTrap();
    E.focus(['Ảnh tập thể', 'Kỷ yếu', 'mã cán bộ']);
    await E.waitFor(['tuhoso'], 'Mở tủ hồ sơ nhân sự.');
    await needItem('photo', 'tuhoso', 'Tủ khóa bằng mã cán bộ, nhưng mã trên hai nửa tấm ảnh bị xé đôi. Thử ghép hai nửa ảnh trong túi đồ (bấm I, chọn "Ghép" ở cả hai).');
    remember('Nhãn trên tủ hồ sơ: "Khóa bằng mã cán bộ. Người đi rồi, số cũng quay lưng."');
    await note('Trên tủ có nhãn viết tay: "Khóa bằng mã cán bộ. Người đi rồi, số cũng quay lưng."');
    await typed(['tuhoso', 'Mở tủ hồ sơ nhân sự', true], '[4] Tủ hồ sơ nhân sự. Bốn số.\n"Người đi rồi, số cũng quay lưng."', [...codes().staff].reverse().join(''), 'Ảnh ghép cho bạn dãy số. Đọc lại nhãn trên tủ trước khi nhập.', { type: 'keypad', digits: 4 });
    await note('Hồ sơ thầy Phạm Trọng Nghĩa: "Đơn xin nghỉ việc, về quê, không liên lạc được." Ngày 15/11/2010.\nNhưng chữ ký trong đơn khác hẳn chữ ký trong sổ điểm danh. Người nhận đơn ký tắt: "L.Q.V".');
    toClues('photo');
    await evidence('Đơn nghỉ việc giả của thầy Nghĩa (người nhận ký L.Q.V)', 'resign');
    E.sound('keys');
    await E.scene(async () => {
      await E.emote('me', '...');
      await E.enter({ id: 'vinh2', name: 'Bác Vinh', look: 'thinh' }, 6, true);
      await E.bubble('vinh2', '"Cháu làm gì ở đây?"');
      await E.shot('me');
      await E.emote('me', '!', 600);
      await E.flinch('vinh2');
    });
    await talk([['Bác Vinh', 'Ơ, cháu tìm gì trong đó giờ này? Hồ sơ cũ à...'], ['Bác Vinh', 'Chuyện cũ để yên cho nó yên, cháu ạ.']]);
    await E.scene(async () => { await E.shot('vinh2'); await E.emote('vinh2', '...'); await E.leave('vinh2', 260); });
    remember('Bác Vinh gặp Huy ở thư viện: "Chuyện cũ để yên cho nó yên."');
    if (lostBuddy('Phú')) await note('Ghế của Phú trong lớp... từ đêm nay sẽ trống.');
    else await say('Phú', 'Ông ấy nhìn mày lạ lắm, Huy. Mình về thôi.');
    E.companion(null);
    await ring('Chỉ có tiếng mưa và tiếng "bíp" to hơn mọi lần.', 'Tiếng "bíp" to hơn cả tiếng mưa.');
  }

  // ---------- Đêm 3: Hai cái bóng (khu nhiều phòng, Phúc đi cùng) ----------
  async function night3(stage = 0) {
    const pair = [person('nam', 'Hoài Nam (đeo kính)', 8, 5), person('phuc', 'Phúc', 12, 5)];
    if (stage <= 0) {
      await wake(3, 'Hai cái bóng', thing('lech', 'umbrella', 'Chiếc ô đen', 18, 8), pair);
      await note('Chiếc ô đen dựng cạnh cửa, không phải của ai trong lớp. Cán ô có treo một chiếc móc chìa khóa bằng đồng.');
      remember('Chiếc ô đen lạ ở cửa lớp, cán ô treo móc chìa khóa.');
      await E.waitFor(['nam'], 'Hỏi Hoài Nam.');
      await say('Nam', 'Tối đó tụi tao ở phòng trọ, chơi game tới sáng.');
      await E.waitFor(['phuc'], 'Hỏi Phúc.');
      await say('Phúc', 'Tối đó tụi tao ở phòng trọ, chơi game tới sáng.');
      await note('Giống nhau tới từng chữ. Và cặp kính của Nam còn mới tinh.');
    }
    if (stage >= 1) await resume(3, 1);
    E.clock.start(T(22, 15));
    E.setWorld({
      keep: stage !== 1,
      start: ['hanhlang', 2, 6],
      layout: { lop: [0, 0], hanhlang: [1, 0], vesinh: [2, 0] },
      rooms: {
        lop: { map: 'classroom', title: 'Lớp học', ents: [
          person('nam', 'Hoài Nam (đeo kính)', 8, 5), door('d_lop', 'Ra hành lang', 18, 11, 'hanhlang', 2, 6), pc(3, 1, 1, 11),
        ] },
        hanhlang: { map: 'hall', title: 'Hành lang', ents: [
          door('d_hl_lop', 'Cửa lớp học', 1, 6, 'lop', 17, 11), door('d_hl_vs', 'Nhà vệ sinh dãy C', 18, 6, 'vesinh', 2, 6),
          disk(7, 7),
          { id: 'sw_g', kind: 'sw_g', name: 'Cầu dao XANH', x: 12, y: 5, lever: true },
          thing('swnote', 'paper', 'Giấy dán cạnh tủ điện', 15, 5, `"${WIRE[codes().order[1]]} không bật đầu, cũng không bật cuối. ${WIRE[codes().order[2]]} chỉ được bật sau ${WIRE[codes().order[0]]}. Sai là nhảy cầu dao."`),
        ] },
        nhaxe: { map: 'nhaxe', title: 'Nhà xe', ents: [
          { id: 'sw_y', kind: 'sw_y', name: 'Cầu dao VÀNG', x: 9, y: 11, lever: true },
        ] },
        vesinh: { map: 'wc', zone: 'vesinh', title: 'Nhà vệ sinh dãy C', ents: [
          { id: 'sw_r', kind: 'sw_r', name: 'Cầu dao ĐỎ', x: 1, y: 2, lever: true },
          door('d_vs', 'Ra hành lang', 1, 6, 'hanhlang', 17, 6),
          item('med', 18, 2), item('bat', 1, 4), ...pg(3, 18, 5), ...doc('nhatkybv', 10, 7),
          thing('lens', 'water', 'Dưới bồn rửa', 5, 2), thing('clock', 'clock', 'Đồng hồ vỡ', 9, 4),
          thing('oldcard', 'paper', 'Thẻ sinh viên cũ', 3, 6),
          thing('m1', 'mirror', 'Gương trái', 12, 1), thing('m2', 'mirror', 'Gương giữa', 14, 1), thing('m3', 'mirror', 'Gương phải', 16, 1),
        ] },
      },
    });
    if (!lostBuddy('Phúc')) E.companion('phuc', 'Phúc');
    await daytime('n3', 2, 1, [{ zone: 'vesinh', type: 'mirror' }], async () => {
      await talk([['Phúc', '...Tao đi với mày. Tao cũng muốn biết chuyện gì đã xảy ra.'], ['Phúc', 'Nhà vệ sinh dãy C ở phía sau: ra cửa sảnh sau, băng qua sân sau, rẽ phải là tới. Đi lúc còn sáng đi.']]);
      await note('👥 Phúc đi cùng bạn. Đừng để quái chạm vào Phúc.');
      roomHint(3);
      await search([
        { id: 'lens', name: 'Bồn rửa', clue: 'Dưới bồn có một tròng kính nứt, còn dính mảnh gọng ĐEN.', item: 'lens', think: 'Gọng đen... trong lớp ai từng đeo gọng đen?' },
        { id: 'clock', name: 'Đồng hồ vỡ', clue: `Đồng hồ treo đối diện đã chết. Nhìn nó QUA GƯƠNG: ${mirrorClock(codes().gate)}.`, think: 'Cái mình thấy là hình trong gương. Đừng đọc thẳng.' },
        { id: 'oldcard', name: 'Thẻ sinh viên cũ', clue: 'Ảnh thẻ của Nam: đeo kính GỌNG ĐEN. Cặp kính Nam đang đeo là gọng bạc, mới mua.', item: 'oldcard' },
      ], 'Lục soát nhà vệ sinh dãy C');
    });
    await note('⚠ Gương trong nhà vệ sinh dãy C đã nứt. Thứ bên trong đã bước ra, đi khắp trường.\nỞ gần mà bị bạn nhìn thẳng thì nó đứng im; QUAY LƯNG là nó tiến lại.\n• Giữ phím C khi di chuyển để giữ hướng nhìn, đi lùi mà vẫn nhìn nó.');
    await say('Giọng rất xa', '...Huy...');
    await typed(['clock', 'Chiếc đồng hồ vỡ trong nhà vệ sinh'], '[5] Kim đã chết đúng lúc cặp kính rơi.\nCái mày thấy là trong gương. Lúc đó, thật ra là mấy giờ?', codes().gate.replace(':', ''),
      'Thứ bạn đọc được là hình phản chiếu. Gương đổi trái thành phải.', { type: 'clock' });
    remember(`Tròng kính rơi lúc ${codes().gate}.`);
    await whisperTrap();
    const looks = { bac: 'Hình Nam đeo kính gọng bạc.', den: 'Hình Nam đeo kính gọng đen.', none: 'Hình Nam không đeo kính.' };
    const MIRRORS = Object.fromEntries(['m1', 'm2', 'm3'].map((id, i) => [id, looks[codes().mirrors[i]]]));
    for (;;) {
      E.mark('m' + (codes().mirrors.indexOf('den') + 1));
      const id = await E.waitFor(['m1', 'm2', 'm3'], 'Một trong ba tấm gương vẫn còn nhớ Nam của đêm đó');
      await note(MIRRORS[id]);
      if (await E.choose('Chạm vào tấm gương này?', ['Chạm', 'Xem gương khác']) === 1) continue;
      if (codes().mirrors[['m1', 'm2', 'm3'].indexOf(id)] === 'den') break;
      await E.jumpscare(700);
      await note('Cái bóng cười. Không phải tấm này.');
    }
    E.sound('ok');
    await E.insight('Đúng tấm này. Chỉ hình đeo gọng đen mới là Nam của đêm đó.');
    await note('Ký ức hiện ra trong gương: ba bóng người trong mưa gần cổng phụ.');
    await note('Gương lại rung lên. Thứ trong đó vẫn chưa chịu đi. Phải có điện lại mới xua được nó.');
    await breakers();

    E.add({ id: 'loc3', name: 'Lộc', look: 'loc', x: 8, y: 6, zone: 'hall' });
    await E.waitFor(['loc3'], 'Có người đứng chặn ở hành lang.');
    await E.scene(async () => {
      await E.emote('me', '!', 600);
      await E.flinch('loc3');
      await E.shot('loc3');
      await E.bubble('loc3', '"Đứng lại."');
    });
    await talk([['Lộc', 'Tụi mày lục cái gì trong nhà vệ sinh?'],
      ['Lộc', 'Chuyện đêm đó, thằng nào mở miệng thì đừng trách. Nói với thằng Nam y như vậy.'],
      ['Huy', 'Mày sợ cái gì, Lộc?'], ['Lộc', '...Tao không giết ai hết. Đừng lôi tao vào.']]);
    remember('Lộc chặn đường đe dọa, nhưng nói "Tao không giết ai hết".');
    await E.scene(async () => { await E.shot('loc3'); await E.emote('loc3', '...', 700); await E.leave('loc3', 130); });

    await E.waitFor(['nam'], 'Nam đang nấp trong lớp học. Tới đó đối chất.');
    await say('Nam', 'Tao nói rồi, tối đó tao ở phòng trọ.');
    await present('[p2] Nam quay mặt đi: "Tao ở phòng trọ. Cả đêm. Mày đừng có bịa."', 'lens',
      'Thứ gì của Nam đã không còn nguyên vẹn?', true, 'nam');
    toClues('lens');
    await talk([['Huy', `Tròng kính này của mày. Mày đã ở đó lúc 10 giờ ${codes().gate.slice(3)}.`],
      ['Nam', 'Tụi tao trốn trên lầu hút thuốc. Thấy thằng Phát với thằng Lộc mở cổng phụ đi vào. Lộc ngước lên, tụi tao chạy, tao rớt kính.']]);
    if (lostBuddy('Phúc')) {
      await say('Nam', 'Phúc đâu? Nó đi với mày mà... Phúc đâu rồi?!');
      await note('Không còn ai nói cho Huy biết điều Nam đang giấu.');
    } else {
      await talk([['Phúc', 'Còn một người nữa. Nam không dám nói.'],
        ['Phúc', 'Ông ấy không cần mở cổng. Ông ấy có chìa tất cả các cửa.']]);
      remember(`Nam và Phúc: ${codes().gate} thấy Phát và Lộc mở cổng phụ. Còn một người thứ ba "có chìa tất cả các cửa".`);
      await evidence('Lời khai về người thứ ba có chìa mọi cửa');
    }
    E.companion(null);
    await ring('Tiếng Nhiên: "Huy... người có chìa..." rồi tắt.', 'Màn hình hiện: 1 cuộc gọi nhỡ.');
  }

  // Câu đố cầu dao: ba cầu dao ở ba khu, gạt đúng thứ tự ghi trên tờ giấy. Đủ cả ba thì cả trường mới có điện.
  async function breakers() {
    const order = codes().order;
    E.focus(['tủ điện']);
    await note('Cả trường đang mất điện. Ba cầu dao nằm ở ba nơi: ĐỎ trong nhà vệ sinh, XANH ngoài hành lang, VÀNG ở nhà xe.\nPhải bật đủ cả ba đúng thứ tự thì mới có điện. Tờ giấy dán ở hành lang ghi thứ tự.');
    let step = 0;
    while (step < order.length) {
      E.mark(order[step]);
      const id = await E.waitFor(['sw_r', 'sw_g', 'sw_y'], `Chạy tới gạt ba cầu dao đúng thứ tự (${step}/3). Đọc tờ giấy ở hành lang.`);
      if (id === order[step]) {
        step++;
        E.update(id, { kind: id + '_on' });
        E.sound('ok');
        if (step < order.length) E.toast(`Cạch. Mới được ${step}/3 cầu dao, chưa có điện.`, 2500);
      } else {
        step = 0;
        for (const sw of order) E.update(sw, { kind: sw });
        E.sound('bad');
        await note('Tạch! Cầu dao nhảy. Làm lại từ đầu theo đúng thứ tự trên tờ giấy.');
      }
    }
    await E.scene(async () => {
      await E.shot('me', 1.6);
      await E.blackout(800);
      E.light('all');
      E.calm();
      E.thunder();
      await E.emote('me', '!');
    });
    remember('Đã bật đủ ba cầu dao, cả trường có điện lại. Bóng trong gương biến mất.');
    await note('Đèn cả trường bật sáng cùng lúc. Tiếng gương vỡ vang lên rồi im bặt.\nThứ trong gương đã biến mất.');
  }

  // ---------- Đêm 4: Người sống sót ----------
  async function night4(stage = 0) {
    if (stage <= 0) {
      await wake(4, 'Người sống sót', thing('lech', 'phone', 'Điện thoại nứt màn hình', 9, 3));
      await note('Một chiếc điện thoại nứt màn hình nằm trên bục giảng. Hết pin, không mở được. Trông quen lắm.');
      give('huyphone');
    }
    if (stage <= 1) {
      if (stage === 1) await resume(4, 1);
      E.clock.start(T(21, 50));
      E.setMap('room', { at: [3, 9], keep: stage !== 1, ents: [person('dung', 'Anh Dũng', 9, 5), person('thay', 'Thầy giáo', 13, 8, 'Đừng ép em ấy.'), pc(4, 1, 1, 11)] });
      await E.waitFor(['dung'], 'Thăm Anh Dũng ở phòng y tế.');
      await talk([['Anh Dũng', 'Tao nhớ mình chạy. Nhớ mưa. Còn chạy khỏi cái gì thì... trống trơn.'],
        ['Thầy giáo', 'Đừng ép em ấy. Đưa em ấy lại những thứ quen thuộc, để ký ức tự về.']]);
      E.autosave(3, 1, '💾 Game vừa tự lưu.');
      await loopHall();
    }
    if (stage <= 2) {
      if (stage === 2) await resume(4, 2);
      E.clock.start(T(22, 40));
      E.setMap('room', { at: [9, 7], keep: stage !== 2, ents: [person('dung', 'Anh Dũng', 9, 5),
        thing('mem1', 'phone', 'Điện thoại của Anh Dũng', 5, 8),
        { ...thing('mem2', 'paper', 'Biên bản của bảo vệ', 14, 7), zone: 'hall' },
        { ...thing('mem3', 'bag', 'Áo khoác của Anh Dũng', 4, 4), zone: 'yard' }, { ...thing('sac', 'box', 'Tủ đồ ở hành lang', 4, 5), zone: 'hall' },
        thing('soyta', 'paper', 'Sổ ghi của cô y tá', 14, 5), thing('tuthuoc', 'box', 'Tủ thuốc', 14, 2),
        { ...thing('denbut', 'torch', 'Cây đèn bút', 6, 7), zone: 'hall' },
        { ...thing('tuonguv', 'wall', 'Mảng tường loang lổ', 10, 4), zone: 'hall', uv: true }, ...pg(4, 17, 10), pc(4, 2, 1, 11), ...doc('soyte', 12, 3)] });
      roomHint(4);
      await daytime('n4', 3, 2, [{ zone: 'hall' }, { zone: 'yard' }], async () => {
        await search([
          { id: 'mem1', name: 'Điện thoại của Anh Dũng', clue: 'Ảnh chụp lúc 22:05 dưới mưa: Nhiên đang cầm một cuốn sổ bìa xanh.' },
          { id: 'mem2', name: 'Biên bản của bảo vệ', clue: `Cổng phụ bị mở lúc ${codes().gate} dù đã khóa từ 22:30.`, file: true },
          { id: 'mem3', name: 'Áo khoác của Anh Dũng', clue: 'Tay áo rách, dính rêu tường rào. Đồng hồ đeo tay vỡ, dừng lúc 23:30.' },
        ], 'Tìm đồ vật giúp Anh Dũng nhớ lại');
      });
      await lockedLocker();
      await E.waitFor(['dung'], 'Anh Dũng đang nấp trong phòng y tế. Giúp bạn ấy nhớ lại.');
      await sorted(['dung', 'Anh Dũng đang cố nhớ', true], '[7] Anh Dũng ôm đầu: "Tao nhớ... mà lộn xộn quá. Cái nào trước, hả Huy?"',
        // 0 gặp Nhiên, 1 nghe khóa cổng, 2 cổng mở, 3 trèo tường
        codes().memo.map((k, i) => `${'ABCD'[i]}. "${['Tao gặp Nhiên, nó cho xem cuốn sổ.', 'Tao nghe bảo vệ bấm ổ khóa cổng phụ.', 'Cổng kẽo kẹt, Nhiên đẩy tao bảo chạy đi.', 'Tao trèo tường, tay trượt.'][k]}"`),
        [0, 1, 2, 3].map(k => codes().memo.indexOf(k)), 'Mỗi lời đều khớp với một mốc giờ. Có mốc nằm ở sổ tay từ đêm đầu tiên.', { type: 'timeline' });
      await talk([['Anh Dũng', 'Nhiên quay lại. Nó nói còn một thứ phải chụp dưới hầm dãy C.'],
        ['Anh Dũng', 'Lúc tao trèo tường ra... tao thấy mày, Huy. Mày chạy vào trường, ướt sũng, cầm điện thoại.'],
        ['Huy', 'Không... tao không tới. Tao không bắt máy mà.']]);
      await present('[p3] Anh Dũng nhìn thẳng vào Huy: "Tao thấy mày cầm điện thoại chạy vào trường. Mày quên thật hả?"', 'huyphone_on',
        'Thứ gì ghi được giờ Huy nhận tin? Nó đang ở tình trạng nào?', false, 'dung');
      toClues('huyphone_on');
      await note('Chiếc điện thoại nứt bỗng sáng lên. Đó là máy của Huy.\nTin đến 23:19 từ Nhiên: "Cứu tao, kho cũ dãy C."\nTin gửi đi 23:21: "Tao tới đây. Đừng đi đâu."');
      remember('Điện thoại của Huy: 23:19 Nhiên nhắn "Cứu tao, kho cũ dãy C". 23:21 Huy trả lời "Tao tới đây". Huy ĐÃ đến trường.');
      await evidence('Điện thoại của Huy');
      await say('Huy', 'Mình đã đến... Vậy chuyện gì xảy ra với mình sau 23:30?');
      await ring('Đầu dây bên kia chỉ có tiếng thở rất yếu.', 'Lần này Huy biết rõ: chính mình từng để máy reo như vậy.');
    }
  }

  // Tủ đồ khóa ba số: một nửa mật mã trong sổ y tá, nửa kia viết bằng mực ẩn trên tường
  async function lockedLocker() {
    const [bed, minute] = codes().locker;
    E.focus(['Sổ ghi của cô y tá', 'Mực ẩn']);
    await E.waitFor(['sac'], 'Chiếc điện thoại nứt đã cạn pin: lục tủ đồ ở hành lang');
    await say('Huy', 'Tủ khóa số, ba bánh. Khe cửa thò ra sợi dây sạc. Người trực chắc phải ghi mật mã ở đâu đó...');
    const left = new Set(['soyta', 'denbut', 'tuthuoc']);
    while (left.size) {
      const id = await E.waitFor([...left], `Tìm mật mã tủ và đồ soi chữ ẩn (${3 - left.size}/3): phòng y tế, hành lang`);
      left.delete(id);
      E.sound('open');
      if (id === 'soyta') {
        await E.file('Sổ ghi của cô y tá', '"Tủ đồ hành lang tôi đặt số theo ca trực đêm đó: số giường đứng trước, rồi tới số phút lúc em ấy được đưa vào.\nGiờ nhập viện tôi không ghi sổ. Tôi viết lên tường hành lang bằng mực chỉ hiện dưới đèn tím, cho khỏi ai tẩy."');
        await say('Huy', 'Mực chỉ hiện dưới đèn tím. Mình cần một cái đèn tím.');
      } else if (id === 'denbut') {
        give('torchpen');
        await say('Huy', 'Cây đèn bút này mất bóng. Thân còn tốt, lắp bóng khác vào được.');
      } else {
        give('uvbulb');
        await say('Huy', 'Bóng đèn tím, loại soi tiền giả. Không có thân đèn thì cũng vô dụng.');
      }
    }
    await needItem('uvlamp', 'tuonguv', 'Mảng tường loang lổ như có chữ, mắt thường không đọc được.\nGhép thân đèn bút với bóng tím trong túi đồ (bấm I, chọn "Ghép" ở cả hai).');
    for (;;) {
      if (await E.waitFor(['tuonguv', 'uv'], 'Đứng gần mảng tường loang lổ ở hành lang rồi bấm E để soi') === 'uv') break;
      await say('Huy', 'Đứng đây rồi bấm E để rọi đèn tím lên.');
    }
    await E.file('Mực ẩn trên tường', `Nét chữ tím hiện dần:\n"Giường số ${bed}. Đưa vào lúc 23:${minute}."`);
    discard('uvlamp');
    await typed(['sac', 'Tủ đồ ở hành lang'], '[tudo] Ba bánh số đã rỉ. Sợi dây sạc thò ra khe cửa, ngay trước mắt.', `${bed}${minute}`,
      'Sổ y tá ghi số nào đứng trước, số nào đứng sau. Giờ thì lấy phút, bỏ giờ.', { type: 'lock', digits: 3 });
    give('powerbank');
    await say('Huy', 'Có cục sạc dự phòng. Cắm vào chiếc điện thoại nứt thử xem.');
  }

  // Đồ trong hành lang lúc bình thường: [x, y, hình]
  const LOOP_PROPS = {
    clock: [5, 3, 'lp_clock'], board: [9, 3, 'lp_board'], window: [15, 3, 'lp_window'],
    lamp1: [7, 3, 'lp_lamp'], lamp2: [11, 3, 'lp_lamp'], lamp3: [13, 3, 'lp_lamp'], lamp4: [17, 3, 'lp_lamp'],
    ext: [5, 4, 'lp_ext'], plant: [15, 4, 'lp_plant'],
  };
  // Các điểm lạ: [chỗ, hình thay vào]. chỗ là tên đồ ở trên, hoặc [x, y] vốn trống; hình null = biến mất.
  // 'locker' và 'lamp' chọn ngẫu nhiên một cái.
  const ODDITIES = [
    ['clock', 'lp_clock_time'], ['clock', 'lp_clock_red'], ['board', 'lp_board_red'], ['board', 'lp_board_empty'],
    ['window', 'lp_window_face'], ['window', 'lp_window_hand'], ['lamp', 'lp_lamp_off'], ['locker', 'lp_locker_open'],
    ['locker', 'lp_locker_gone'], [[10, 4], 'lp_locker_extra'], ['ext', null], ['plant', 'lp_plant_dead'],
    [[6, 3], 'lp_drip'], [[11, 6], 'lp_prints'],
  ];
  const LOOP_MEMORIES = [
    'Tiếng điện thoại rung trong túi áo ai đó.',
    'Màn hình sáng lên. Tên người gọi bị nước mưa làm nhòe.',
    'Một bàn tay úp chiếc điện thoại xuống. Bàn tay đó... trông rất quen.',
    'Tiếng giày chạy trong mưa. Nhịp chân giống hệt của Huy.',
    'Có người vừa thở dốc vừa nói: "...đừng đi đâu..." Giọng đó là của chính mình.',
  ];
  const SHADOW_AT = [17, 15, 13, 11];   // bóng đen tiến dần từ cuối hành lang bên phải
  function loopProps(odd) {
    const things = Object.fromEntries(Object.entries(LOOP_PROPS).map(([k, [x, y, kind]]) => [k, { id: 'lp_' + k, kind, x, y, flat: true }]));
    if (odd) {
      let [spot, kind] = odd;
      if (spot === 'lamp') spot = pick(['lamp1', 'lamp2', 'lamp3', 'lamp4']);
      if (spot === 'locker') spot = [pick([2, 7, 12, 17]), 4];
      if (typeof spot !== 'string') things.extra = { id: 'lp_extra', kind, x: spot[0], y: spot[1], flat: true };
      else if (kind) things[spot].kind = kind;
      else delete things[spot];
    }
    return Object.values(things);
  }

  // Hành lang lặp: nhớ hành lang, đi đúng cửa. Sai hoặc chần chừ thì bóng đen tiến lại.
  async function loopHall() {
    const level = E.level();
    const seconds = { easy: 40, normal: 30, nightmare: 22 }[level] || 30;
    const limit = { easy: 5, normal: 4, nightmare: 3 }[level] || 4;   // bị nó áp sát sau từng này lần
    let streak = 0, strikes = 0, trapped = false, bag = [];
    const shadow = () => ({ id: 'bong', look: 'ke', x: SHADOW_AT[Math.min(strikes, SHADOW_AT.length) - 1], y: 5, flat: true });
    const show = odd => {
      const ents = [thing('back', 'door', 'Quay lại', 1, 6), thing('fwd', 'door', 'Đi tiếp', 18, 6), ...loopProps(odd)];
      if (strikes) ents.push(shadow());
      E.setMap('hall', { at: [9, 6], night: true, solo: true, glow: 1.8, ents });
      E.gloom(streak);
      if (strikes >= 2) E.mood('chase');
    };
    const closer = async count => {
      strikes += count;
      if (strikes >= limit && !E.god()) {
        const text = 'Hơi lạnh phả ngay sau gáy. Nó đã đứng sát bên từ lúc nào.';
        await note(text);
        E.setDeath(text, 'hall');
        throw new Error('TRAP');
      }
      E.sound('knock', 2);
      E.shake(450, 6);
      E.remove('bong');
      E.add(shadow());
      if (strikes >= 2) E.mood('chase');
    };

    E.focus(['Hành lang lặp']);
    remember('Hành lang lặp: có gì khác lượt đầu thì quay lại cửa TRÁI, y như cũ thì đi cửa PHẢI.');
    await note('Hành lang lặp vô tận.\nLượt đầu tiên: NHÌN THẬT KỸ mọi thứ rồi đi sang cửa bên phải.');
    show(null);
    E.mark('fwd');
    await E.waitFor(['fwd'], 'Hành lang lặp: ghi nhớ mọi thứ, rồi đi tiếp cửa PHẢI');
    await note(`Từ giờ:\n• Có gì KHÁC lượt đầu → quay lại cửa bên TRÁI.\n• Y như cũ → đi tiếp cửa bên PHẢI.\nĐúng 5 lượt thì thoát. Sai, hoặc đứng quá ${seconds} giây, thứ ở cuối hành lang sẽ bước lại gần.`);

    while (streak < 5) {
      // Đúng một lần: Nhiên gọi từ cửa bên phải, trong khi hành lang đang có điểm lạ
      const trap = !trapped && streak === 3;
      let odd = null;
      if (trap || rand() < .6) {
        if (!bag.length) bag = mix(ODDITIES.map((_, i) => i));
        odd = ODDITIES[bag.pop()];
      }
      show(odd);
      if (trap) {
        trapped = true;
        E.sound('ring');
        await say('Giọng Nhiên', 'Huy... tao ở bên này, cửa bên phải... mở đi, tao lạnh lắm...');
      }
      let choice;
      E.mark(odd ? 'back' : 'fwd');
      for (;;) {
        choice = await E.waitFor(['back', 'fwd'], `Hành lang lặp: đúng ${streak}/5 lượt. Khác lượt đầu: cửa TRÁI. Y như cũ: cửa PHẢI.`, { left: seconds, label: 'Nó đang chờ' });
        if (choice !== 'timeout') break;
        await closer(1);
        E.toast('Cộc... cộc... Nó vừa bước thêm một bước.', 2800);
      }
      if (choice === (odd ? 'back' : 'fwd')) {
        const memory = LOOP_MEMORIES[streak];
        streak++;
        E.sound('ok');
        remember(`Mảnh ký ức trong hành lang: ${memory}`);
        await note(`Đúng. Một mảnh ký ức hiện ra:\n${memory}`);
      } else {
        streak = Math.max(0, streak - 1);
        E.sound('bad');
        if (trap) await E.jumpscare(900);
        await closer(trap ? 2 : 1);
        await note(trap ? 'Sau cánh cửa không có Nhiên. Chỉ có thứ đã bắt chước giọng bạn ấy.' : 'Sai rồi. Thứ ở cuối hành lang bước lại gần hơn.');
      }
    }
    E.gloom(0);
    E.mood('night');
    await note('Cánh cửa mở ra phòng y tế. Hành lang thôi lặp lại.');
  }

  // ---------- Đêm 5: Sổ nợ ----------
  async function night5(stage = 0) {
    if (stage <= 0) {
      await wake(5, 'Sổ nợ', thing('lech', 'paper', 'Sổ trực chìa khóa', 11, 3));
      E.focus(['L.Q.V', 'Đơn nghỉ việc']);
      await E.file('Sổ trực chìa khóa', 'Sổ trực chìa khóa của bảo vệ đè lên sổ điểm danh năm 2010. Đêm 14/11 có ba dòng ký mượn chìa:\n• N.V.H — cổng chính — 21:00\n• H.T.S — cổng phụ — 22:20\n• L.Q.V — kho cũ dãy C — ' + codes().borrow);
      give('keylog');
      await present('[p4] Dòng ký "L.Q.V" nguệch ngoạc. Mày đã thấy đúng chữ ký này ở đâu rồi...', 'resign',
        'Một giấy tờ cũ cũng có chữ ký viết tắt. Nếu không thấy trong túi, nhớ tới chiếc rương.', true, 'lech');
      await evidence('Chữ ký L.Q.V mượn chìa kho cũ đêm 14/11');
      await E.insight('L.Q.V... Lâm Quốc Vinh. Là bác Vinh quản lý!', 'dread');
      await E.waitFor(['lech'], 'Điện thoại trong túi đang rung. Tới chỗ cuốn sổ trên bục, bấm E để bắt máy');
      E.sound('ring');
      const said = await ask(['lech', 'Bấm E trên bục để bắt máy'], '[call] Màn hình hiện: Nhiên · 23:17.\nLần này mày bắt máy. Câu đầu tiên mày nói là gì?', ['"Mày đang ở đâu?"', '"Tao xin lỗi."', '"Mai nói chuyện."']);
      st().flags.call = said;
      await note(['Đầu dây bên kia im rất lâu. Rồi một giọng thì thào: "...kho cũ... lạnh lắm..."',
        'Đầu dây bên kia nín thở. Có tiếng ai đó sụt sịt, rất khẽ, rồi: "...tới đi..."',
        'Đầu dây bên kia im. Rồi tiếng chùm chìa khóa leng keng, rất gần chiếc máy. Cuộc gọi tắt.'][said]);
      remember(`Lần này Huy đã bắt máy cuộc gọi 23:17 và nói: ${['"Mày đang ở đâu?"', '"Tao xin lỗi."', '"Mai nói chuyện."'][said]}`);
      await E.insight('Đêm đó tao để nó reo. Lần này thì không.');
    }
    if (stage <= 1) {
      if (stage === 1) await resume(5, 1);
      E.clock.start(T(21, 55));
      E.setMap('yard', { at: [10, 10], keep: stage !== 1, ents: [
        person('tdung', 'Thế Dũng', 6, 5), person('sy', 'Sỹ', 15, 7), person('phat', 'Phát', 3, 9),
        person('thay', 'Thầy giáo', 16, 9), person('hung', 'Tuấn Hưng', 12, 11), person('loc5', 'Lộc', 5, 11, '', 'loc'),
        { ...thing('balo', 'backpack', 'Balo cạnh cửa hầm', 17, 2), zone: 'nhaxe' },
        thing('case', 'bag', 'Vali nhỏ của Nhiên', 11, 3),
        { ...thing('bank', 'paper', 'Sao kê của Thế Dũng', 8, 8), zone: 'library' },
        { ...thing('pnote', 'paper', 'Mảnh giấy của Nhiên', 14, 9), zone: 'classroom' },
        ...pg(5, 2, 11), pc(5, 1, 1, 3), ...doc('toroi', 16, 3), disk(9, 6),
      ] });
      roomHint(5);
      if (await daytime('n5', 4, 1, [{ zone: 'nhaxe' }, { zone: 'hall' }], async () => {
        await note('Mọi người đang tụ ở sân trước cổng trường. Cờ trên cột ướt sũng, quấn chặt vào cán.');
        const statement = ['Chủ trọ: 2 triệu, "tiền phòng"', `Nguyễn Bá Phát: ${codes().books[0]} triệu, "tiền sách"`, 'Nhà sách: 1 triệu, "tiền sách"',
          `N.B.P: ${codes().books[1]} triệu, "giáo trình"`, 'Mẹ: 2 triệu, "ăn uống"'];
        await E.waitFor(['tdung'], 'Hỏi Thế Dũng về các giao dịch.');
        await talk([['Thế Dũng', 'Chuyển tiền thì có gì phạm pháp?'], ['Thế Dũng', '...Thằng Phát giữ giùm tiền cá độ. Nhiên phát hiện nó ôm luôn tiền của nhiều đứa.']]);
        await search([
          { id: 'bank', name: 'Sao kê của Thế Dũng', clue: statement.map(line => `• ${line}`).join('\n'), file: true, think: 'Có dòng viết tên đầy đủ, có dòng chỉ viết tắt.' },
          { id: 'pnote', name: 'Mảnh giấy của Nhiên', clue: '"Sách vở gì mà chuyển cho thằng P? Nó có bán đâu. Chỗ nào viết tắt tên nó cũng vậy."', file: true },
        ], 'Tìm giấy tờ khắp trường (thư viện, lớp học)');
        await E.waitFor(['case'], 'Mở chiếc vali nhỏ của Nhiên.');
        const [keeps, kept] = shuffled(KEEPSAKES, codes().keep, 1);
        await quiz(['case', 'Mở chiếc vali của Nhiên', true], '[keep] Vali không có ổ số. Chỉ có một khe mỏng, và bốn món rơi ra từ túi ngoài.\nNhiên không bao giờ nỡ vứt món nào?', keeps, kept,
          'Có người từng chọc Nhiên vì cứ giữ một thứ mãi trong ví.');
        await note('Món đồ vừa chạm khe, nắp vali bật ra. Bên trong là cuốn sổ ghi tiền, chữ Nhiên đánh dấu từng khoản đã vào túi "thằng P".');
        await evidence('Sổ giao dịch: Phát ôm tiền cá độ', 'ledger');
        await E.waitFor(['sy'], 'Hỏi Sỹ, bạn thân của Phát.');
        await say('Sỹ', 'Phát mượn chìa cổng phụ của tao. Nó nói để quên đồ.');
        if (await E.choose('[sy] Sỹ run lên: "Tao nói rồi đó... mày định làm gì tao?"', ['"Còn giấu gì nữa không? Giấu là tao báo công an."', '"Tao không kể với ai đâu."']) === 0) {
          trust(-1); await say('Sỹ', '...Được. Tao nhớ gì nói nấy, đừng ép.');
        } else { trust(1); await say('Sỹ', 'Vậy tao nói. Tới lúc cần, tao làm chứng.'); }
        remember('Sỹ: Phát mượn chìa cổng phụ tối 14/11.');

        const holder = codes().holder, other = holder === 'Phát' ? 'Lộc' : 'Phát';
        const claims = { Nam: `"${holder} cầm chìa cổng phụ."`, [holder]: `"Tao không cầm, thằng ${other} cầm."`, [other]: '"Chuyện tao cầm chìa là bịa."' };
        const said = ['Nam', holder, other].map(name => `• ${name}: ${claims[name]}`).join('\n');
        await note(`Sỹ kể thêm ba câu nói nghe được đêm đó:\n${said}`);
        remember(`Ba lời về chìa cổng phụ:\n${said}\nĐúng HAI trong ba câu là thật.`);
        const [who, answer] = shuffled(['Nam', 'Phát', 'Lộc', 'Sỹ'], codes().people, ['Nam', 'Phát', 'Lộc', 'Sỹ'].indexOf(holder));
        await quiz(['sy', 'Nghĩ kỹ rồi tới chỗ Sỹ'], '[10] Sỹ nuốt nước bọt: "Ba câu đó chỉ có HAI câu thật.\nMày nói đi... đêm đó ai cầm chìa cổng phụ?"', who, answer,
          'Giả sử lần lượt từng người cầm chìa, rồi đếm xem có mấy câu đúng.',
          { type: 'suspects', claims: ['Nam', holder, other].map(name => `${name}: ${claims[name]}`), looks: { Nam: 'nam', 'Phát': 'phat', 'Lộc': 'loc', 'Sỹ': 'sy' } });

        await E.waitFor(['phat'], 'Đối chất với Phát.');
        await say('Phát', 'Tao chẳng liên quan gì. Tiền bạc gì ở đây?');
        await present('[p5] Phát cười nhạt: "Tiền bạc gì? Mày có gì trong tay đâu."', 'ledger', 'Thứ gì ghi lại đường đi của tiền?', true, 'phat');
        await talk([['Phát', 'Ừ, tao lấy tiền. Tao vào trường lấy lại cuốn sổ.'],
          ['Phát', 'Nhưng lúc tụi tao đi, nó còn sống, còn chửi tao! Nó đi về phía dãy C, có ông quản lý đi sau.']]);
        const blame = await E.choose('[phat] Phát cúi gằm mặt, tay còn run. Mày làm gì với những gì vừa nghe?', ['Giao Phát cho công an ngay: đủ tội rồi', 'Chưa vội. Bắt Phát kể hết lúc rời trường']);
        if (blame === 0) return ending(4);   // kết thúc đổ lỗi
        trust(1);
        remember('Phát: lúc Phát và Lộc rời đi, Nhiên còn sống, đi về phía dãy C, "có ông quản lý đi sau".');
      }) === 'END') return 'END';

      await E.waitFor(['balo'], 'Thành Long không đến lớp. Có ai đó thấy balo ở nhà xe.');
      await note('Balo của Thành Long nằm chỏng chơ cạnh cửa hầm dãy C. Điện thoại bên trong còn một tin chưa gửi: "Ổng đang đi theo ta..."');
      remember('Thành Long mất tích. Balo bỏ lại cạnh cửa hầm dãy C, tin nhắn chưa gửi: "Ổng đang đi theo ta..."');
      await evidence('Balo của Thành Long cạnh cửa hầm');

      await E.waitFor(['loc5'], 'Lộc đang nấp một mình ở sân trước. Tìm tới chỗ Lộc.');
      await talk([['Lộc', 'Thằng Long cũng mất tích rồi hả?'],
        ['Lộc', 'Đêm 14, lúc tụi tao lấy sổ xong, tao thấy ông Vinh cầm ô đi theo Nhiên. Tao im vì sợ lộ chuyện tiền.'],
        ['Lộc', 'Nếu tao nói sớm thì... chắc thằng Long đâu có bị gì.']]);
      remember('Lộc khai: đêm 14/11 thấy ông Vinh cầm ô đi theo Nhiên, im lặng vì sợ lộ chuyện tiền.');
      if (await E.choose('[loc] Lộc hỏi, giọng lạc hẳn đi: "Giờ tao làm được gì?"', ['"Đi với tao xuống tìm tụi nó."', '"Đứng ngoài canh. Có gì thì gọi người."']) === 0) {
        st().flags.loc = true;
        await say('Lộc', '...Được. Đêm mai tao đi. Tao biết ổng đi tuần đường nào.');
      } else {
        st().flags.loc = false;
        await say('Lộc', '...Ừ. Tao đứng ngoài cổng.');
      }

      await E.waitFor(['thay'], 'Thầy giáo cũng đã đi nấp. Tìm thầy để hỏi về Lâm Quốc Vinh.');
      await talk([['Thầy giáo', 'Năm 2010 thầy còn là sinh viên của thầy Nghĩa.'],
        ['Thầy giáo', 'Chính ông Vinh mang đơn nghỉ việc lên lớp, bảo thầy Nghĩa về quê rồi... Cả lớp tin. Thầy cũng tin.']]);
      remember('Thầy giáo: năm 2010, chính ông Vinh báo tin thầy Nghĩa "nghỉ việc về quê".');
      await say('Giọng Nguyên (từ rất xa)', 'Huy, mày mà không dậy là tao giận thật đó.');

      await E.waitFor(['hung'], 'Tìm chỗ Tuấn Hưng đang nấp, người ở phòng nhìn sang dãy C.');
      await say('Hưng', 'Tao quay trời mưa thôi. Về xem lại mới thấy... Có người nhắn tao: xóa đi, nếu không thì tới lượt mày.');
      if (st().flags.lieVy) {
        trust(-1);
        await say('Hưng', 'Phú kể mày với Nhiên cãi nhau, vậy mà mày bảo Vy là không. (lòng tin -1)');
      }
      if (st().flags.honest) { trust(1); await say('Hưng', 'Vy kể mày không hứa hão với nhỏ. Cái đó tao nể.'); }
      if (await E.choose('[hung] Hưng hạ giọng: "Đêm đó mày có ở trường không?"', ['"Có. Tao tới, mà không nhớ đã làm gì."', '"Có người nói thấy tao. Tao không chắc."']) === 0) {
        trust(1); await say('Hưng', 'Ít ra mày dám nói.');
      } else {
        trust(-1); await say('Hưng', 'Chính mày còn không chắc thì tao tin mày kiểu gì?');
      }
      if (st().trust >= 5) {
        await talk([['Huy', 'Mày xóa chưa?'], ['Hưng', '...Chưa. Tao tin mày.']]);
        await note('Video 23:20: một bóng người cầm ô đen kéo Nhiên về phía dãy C. Ánh đèn đường lóe lên một chùm chìa khóa rất to.');
        remember('Video 23:20 của Hưng: người cầm ô đen, đeo chùm chìa khóa to, kéo Nhiên về phía dãy C.');
        await evidence('Video của Tuấn Hưng', 'video');
      } else {
        await say('Hưng', `Tao xóa rồi. Tao không tin tụi bây. (Lòng tin ${st().trust}/10, cần từ 5)`);
      }
      await ring('Tiếng Nhiên rất yếu: "...nước... lạnh lắm..."', 'Chuông reo rất lâu rồi tắt.');
    }
  }

  // ---------- Góc nhìn khác: Nhiên trong kho cũ ----------
  async function nhienPart() {
    await E.title('GÓC NHÌN KHÁC', 'Nhiên · trong kho cũ dãy C\n\n14/11 · không đèn pin, không ai nghe thấy');
    E.focus([]);
    E.setMap('kho', { at: [7, 8], night: true, hero: 'nhien', echo: true, badge: 'NHIÊN', drips: [[14, 3]], ents: [
      thing('dinh', 'key', 'Vật gì cứng dưới chân kệ', 13, 3),
      thing('tuong', 'wall', 'Mảng tường trống', 5, 6),
      thing('cuakho', 'door', 'Cửa kho (khóa ngoài)', 9, 9),
      thing('gio', 'vent', 'Lỗ thông gió', 14, 4),
      { id: 'nplate', kind: 'plate', name: '', x: 13, y: 4, plate: true, flat: true },
      { id: 'ncrate', kind: 'crate', name: 'Thùng gỗ', x: 9, y: 4, push: true, home: [9, 4] },
      { id: 'nreset', kind: 'lever', name: 'Kéo thùng về chỗ cũ', x: 5, y: 9, reset: true },
    ] });
    await note('Tối đen. Nền xi măng lạnh. Nhiên không biết mình đã ở đây bao lâu.');
    await note('Không có đèn. Nhiên chỉ thấy được chỗ tiếng động vừa lan tới: bước chân, giọt nước.\nBấm F để gõ vào tường, sẽ thấy xa hơn.');
    await say('Nhiên', 'Huy sẽ tới. Nó giận thì giận, nhưng nó sẽ tới... Mình phải để lại cái gì cho nó thấy.');
    await E.waitFor(['dinh'], 'Mò trong bóng tối tìm thứ gì dùng được');
    E.remove('dinh');
    E.sound('open');
    await note('Một cây đinh rỉ. Đủ cứng để cào lên vữa.');
    await E.waitFor(['tuong'], 'Cào lời nhắn lên tường');
    const [words, right] = shuffled(['"Cứu với"', '"Huy ơi"', '"14/11"'], codes().scratch, 1);
    await quiz(['tuong', 'Cào lời nhắn lên tường', true], 'Cào chữ gì để người tìm tới biết lời nhắn này dành cho ai?', words, right,
      'Người Nhiên chờ là một người cụ thể.');
    await note('Từng nét, từng nét. Móng tay bật máu: "Huy ơi".');
    E.sound('keys');
    await note('Leng keng... leng keng... Chùm chìa khóa đang đi xuống cầu thang.');
    const act = await E.react('Ổ khóa đang xoay! Nhiên làm gì?', ['Nằm xuống giả ngủ', 'Đập cửa kêu cứu', 'Cầm đinh đứng nấp sau cửa'], 5000);
    if (act !== 0 && !E.god()) {
      const text = 'Cánh cửa mở. Ánh đèn pin rọi thẳng vào mặt Nhiên. "Còn thức à?"';
      await note(text);
      E.setDeath(text, 'kho');
      throw new Error('TRAP');
    }
    await note('Ánh đèn lia qua mí mắt, dừng rất lâu... Cửa đóng lại. Tiếng bước chân xa dần.\nÔng ta để quên chùm chìa trên bậu lỗ thông gió phía ngoài.');
    await E.waitFor(['push'], 'Tìm cách với tới lỗ thông gió');
    await E.waitFor(['gio'], 'Trèo lên thùng, với tay qua lỗ thông gió');
    E.sound('keys');
    await note('Đầu ngón tay chạm vào chùm chìa. Một chiếc khắc "HẦM C" mắc vào song sắt, gãy đôi, rơi lách cách ra phía nhà xe.\nMột chiếc chìa nhỏ xíu khác tuột vào lòng bàn tay. Nhiên giấu nó trong tay áo.');
    await say('Nhiên', 'Nhặt được nó đi, Huy...');
    await E.waitFor(['cuakho'], 'Giấu cuốn sổ trước khi ông ta quay lại (đến gần cửa)');
    await note('Nhiên bọc cuốn sổ bìa xanh vào trong áo khoác, đặt khuất sau cánh cửa, nơi người bước vào sẽ không nhìn ngay.\nRồi nó ngồi xuống, đếm tiếng mưa, và chờ.');
  }

  // ---------- Thoát khỏi ký ức: chạy ra cổng trước khi hết giờ ----------
  async function escape() {
    await E.scene(async () => {
      E.thunder();
      E.shake(2200, 13);
      await E.shot('me', 1.6);
      await E.emote('me', '!');
    });
    await note('Trường học bắt đầu sụp xuống quanh Huy. Nhưng lần này Nhiên đứng ngay bên cạnh.');
    await say('Nhiên', 'Mày tới thật... Chạy đi, trước khi chỗ này đóng lại!');
    await note('⏱ Dắt Nhiên ra CỔNG TRƯỜNG ở sân trước trong 40 giây.\nCửa lớp ra hành lang đã sập. Chạy CỬA SAU của lớp: nhà xe → sân sau → băng ngang hành lang → sân trước → cổng.\nCứ theo vệt đèn vàng dưới đất. Giữ Shift để chạy.');
    const rubble = (id, x, y, zone) => ({ id, kind: 'rubble', name: '', x, y, zone, fixed: true });
    for (;;) {
      E.setMap('classroom', { at: [14, 9], night: true, ents: [
        // Cổng rộng 2 ô ở mép trên sân: đứng bên nào bấm E cũng được. Hình vẽ sẵn nên không vẽ vật thể.
        { id: 'cong', kind: 'door_gate', name: 'Cổng trường', x: 9, y: 1, zone: 'yard', fixed: true, noArt: true },
        { id: 'cong2', kind: 'door_gate', name: 'Cổng trường', x: 10, y: 1, zone: 'yard', fixed: true, noArt: true, quiet: true },
        // Sập: cửa trước của lớp và lối tắt sang phòng y tế. Trên trục chính còn vài đống đổ phải lách qua.
        rubble('r1', 19, 5, 'classroom'), rubble('r2', 19, 6, 'classroom'), rubble('r3', 16, 12, 'room'), rubble('r4', 17, 12, 'room'),
        rubble('r5', 8, 3, 'saubai'), rubble('r6', 9, 3, 'saubai'), rubble('r7', 10, 3, 'saubai'),
        rubble('r8', 9, 6, 'hall'), rubble('r9', 10, 6, 'hall'), rubble('r10', 11, 6, 'hall'),
        rubble('r11', 8, 7, 'yard'), rubble('r12', 9, 7, 'yard'), rubble('r13', 10, 7, 'yard'), rubble('r14', 11, 7, 'yard'),
      ] });
      E.companion('nhien', 'Nhiên');
      // Vệt đèn dẫn đường từ cửa sau của lớp ra tới sân trước: [khu, x, y]
      E.gate({ lit: true, trail: [['classroom', 14, 10], ['classroom', 14, 12], ['nhaxe', 14, 1], ['nhaxe', 14, 3], ['nhaxe', 14, 5], ['nhaxe', 17, 5], ['saubai', 1, 5], ['saubai', 4, 5], ['saubai', 7, 4],
        ['saubai', 7, 2], ['saubai', 9, 1], ['hall', 9, 10], ['hall', 9, 8], ['hall', 8, 6], ['hall', 9, 4], ['hall', 9, 1]] });
      E.sound('scare');
      if (await E.chase({ from: [18, 1], zone: 'classroom', ids: ['cong', 'cong2'], text: 'Dắt Nhiên ra cổng trường!', seconds: 40 })) break;
      await E.jumpscare();
      await note('Bàn tay lạnh kéo cả hai ngược trở lại lớp học...\nThử lại. Cửa sau của lớp nằm ở mép dưới, mở thẳng ra nhà xe. Đi theo vệt đèn.');
    }
    E.companion(null);
    await E.scene(async () => {
      E.gate({ open: true });
      E.sound('clang');
      await E.shot('cong', 1.5);
      await E.emote('me', '...', 1100);
    });
    E.sound('ok');
    await note('Cổng trường bật mở. Mưa tạnh. Phía sau, tiếng gọi tên nhỏ dần rồi tắt.');
  }

  // ---------- Đêm 6: Kho cũ ----------
  const GUARD_PATH = [[18, 6], [1, 6], [1, 8], [9, 8], [10, 10], [18, 10], [15, 10], [15, 8], [18, 8]];
  const SIDE_SHADOWS = () => [person('ke1', '', 4, 9, '', 'ke'), person('ke2', '', 12, 7, '', 'ke')];
  const shard = ([x, y]) => ({ id: `shard${x}_${y}`, kind: 'shard', name: '', x, y, flat: true, noisy: true });

  // Cảnh trong hầm của Huy, giữa những lần đổi vai
  function huyInCellar(at, path, ents) {
    const helper = !!st().flags.loc;
    E.setMap('ham', { at, night: true, badge: 'HUY', guard: { path, speed: helper ? 720 : undefined }, ents: [...ents, ...SIDE_SHADOWS()] });
    if (helper) E.companion('loc', 'Lộc');
  }
  // Cảnh trong hầm của Nhiên: không đèn, nhìn bằng âm thanh, sàn rải mảnh kính
  function nhienInCellar(at, path, shards, ents) {
    E.companion(null);
    E.setMap('ham', { at, night: true, hero: 'nhien', echo: true, badge: 'NHIÊN', guard: { path }, ents: [...ents, ...shards.map(shard), ...SIDE_SHADOWS()] });
  }

  // Đổi vai lần 1: Nhiên đẩy chìa qua khe, Huy mở then
  async function passKey() {
    E.companion(null);
    await E.title('NHIÊN', 'Trong kho cũ.\nCùng lúc đó, ở phía bên kia cánh cửa.');
    E.setMap('kho', { at: [5, 4], night: true, hero: 'nhien', echo: true, badge: 'NHIÊN', drips: [[14, 3]], ents: [
      thing('khe', 'door', 'Khe dưới cửa', 9, 9), thing('gio', 'vent', 'Lỗ thông gió', 14, 4),
    ] });
    await note('Có tiếng chân ngoài cửa. Rồi ba tiếng gõ. Nhiên gõ đáp hai tiếng, đúng ám hiệu của tụi nó.');
    await say('Nhiên', 'Huy... đúng là mày rồi.');
    await E.waitFor(['khe'], 'Bò tới cửa (F: gõ cho thấy đường)');
    E.sound('keys');
    await note('Nhiên đẩy chiếc chìa nhỏ qua khe dưới cửa. Kim loại cạ trên nền xi măng, lách cách.');
    await say('Nhiên', 'Chốt trong then đó. Mà nhớ: ổng đứng rình thì chùm chìa không kêu. Nghe leng keng xa mới được làm.');
    remember('Nhiên dặn: ông Vinh đứng rình thì chùm chìa không kêu.');

    await E.title('HUY', 'Phía ngoài cửa kho.');
    huyInCellar([16, 6], [...GUARD_PATH.slice(2), ...GUARD_PATH.slice(0, 2)], [
      thing('khe', 'door', 'Cửa kho (khe dưới cửa)', 15, 5), thing('tusat', 'box', 'Tủ sắt cạnh cửa kho', 17, 6),
    ]);
    await E.waitFor(['khe'], 'Nhặt chiếc chìa vừa đẩy ra dưới cửa kho');
    E.sound('open');
    await note('Chiếc chìa nhỏ còn ấm hơi tay. Nó vừa khít cái chốt trên then.');
    const [rule, latch] = LATCH[codes().latch];
    await note(`Chốt bật ra, lộ một vòng khóa số. Cạnh đó là nét phấn: "Ngày thầy không về. ${rule}"`);
    await typed(['tusat', 'Then cài sau tủ sắt'], '[13] Vòng khóa trên then lạnh ngắt. Nét phấn cũ:\n"Ngày thầy không về."', latch, 'Ngày ấy xuất hiện khắp câu chuyện này. Làm đúng theo nét phấn.', { type: 'ring', digits: 4 });
    await voiceTrap();
    E.sound('open');
    await note('Then bật ra. Cửa kho hé một khe.');
  }

  // Đổi vai lần 2: Huy gõ thùng dụ ông Vinh, Nhiên lần mò ra cầu thang
  async function sneakOut() {
    await E.title('HUY', 'Cửa kho đã mở. Tiếng chìa khóa đang quay lại.');
    huyInCellar([16, 6], [[1, 6], [9, 6], [9, 8], [1, 8]], [{ ...thing('phuy1', 'drum', 'Thùng phuy rỗng', 17, 11), fixed: true }]);
    await say('Huy', 'Ổng quay lại. Đợi tao gõ xong hẵng ra, nghe chưa?');
    await E.waitFor(['phuy1'], 'Dụ ông Vinh: tới gõ thùng phuy ở góc dưới bên phải');
    E.sound('clang');
    await note('KENG! Tiếng sắt dội khắp hầm. Chùm chìa khóa đổi hướng, đi về phía tiếng động.');

    await E.title('NHIÊN', 'Không đèn pin. Chỉ có đôi tai.');
    nhienInCellar([15, 4], [[17, 10], [15, 10], [15, 8], [17, 6], [14, 8], [10, 10]], [[13, 6], [11, 6], [9, 7], [8, 6]],
      [{ ...thing('nap', 'nook', 'Góc khuất ở phòng giữa', 10, 4), fixed: true }]);
    await note('Vòng đỏ là tiếng chìa khóa: ông Vinh đang ở đó.\nĐi bộ thì êm. Chạy hay giẫm mảnh kính là ông nghe thấy. Cần thì trốn sau thùng, kệ (E).');
    await E.waitFor(['nap'], 'Lẻn sang góc khuất ở phòng giữa phía trên');
    E.sound('keys');
    await note('Nhiên nép vào góc, nín thở. Bước chân nặng nề đi ngang ngoài cửa phòng rồi quay đầu.');

    await E.title('HUY', 'Ông Vinh đang bỏ đống thùng phuy. Phải dụ thêm lần nữa.');
    huyInCellar([7, 8], [[18, 8], [12, 8], [12, 6], [18, 6]], [{ ...thing('phuy2', 'drum', 'Thùng phuy trong phòng trái', 4, 3), fixed: true }]);
    await E.waitFor(['phuy2'], 'Gõ cái thùng trong phòng góc trên bên trái');
    E.sound('clang');
    await note('KENG! KENG! "Đứa nào đấy?" Tiếng ông Vinh gầm lên, tiến về phía phòng bên trái.');

    await E.title('NHIÊN', 'Cầu thang ở góc dưới bên trái.');
    nhienInCellar([10, 4], [[4, 2], [2, 6], [8, 8], [2, 8], [2, 6]], [[6, 6], [9, 8], [11, 10], [6, 10], [4, 11]],
      [{ ...thing('cauthang', 'stairs', 'Cầu thang lên', 1, 10), fixed: true }]);
    await E.waitFor(['cauthang'], 'Tới cầu thang ở góc dưới bên trái');
    await note('Bậc thang đầu tiên. Phía trên có mùi mưa. Nhiên suýt bật cười.');
    E.sound('keys');
    await note('Leng keng. Ngay trên đầu cầu thang.\nÔng ta không đi theo tiếng gõ nữa. Ông đã đứng đợi sẵn.');
    await E.scene(async () => {
      await E.blackout(800);
      await E.enter({ id: 'vinh3', name: '', look: 'thinh' }, 5, true);
      await E.bubble('vinh3', '"Đi đâu đấy cháu?"');
      await E.shot('me', 1.9);
      await E.emote('me', '!', 600);
      await E.flinch('vinh3');
      E.thunder();
    });
    await E.jumpscare();
    await note('"Đi đâu đấy cháu?"\nNhiên bị lôi ngược xuống cuối hầm. Chiếc áo khoác bọc cuốn sổ vẫn nằm khuất sau cửa kho: ít ra thứ đó ông ta chưa thấy.');
    await say('Nhiên', 'Huy... lấy cuốn sổ rồi chạy đi...');
  }

  // Huy bước vào kho cũ, nhớ lại đêm 14/11
  async function oldStore() {
    E.companion(null);
    await E.title('HUY', 'Có tiếng hét ở phía cầu thang. Rồi im.');
    E.setMap('ham', { at: [15, 4], night: true, ents: [
      thing('remains', 'bones', 'Góc kho tối', 16, 1), thing('coat', 'bag', 'Áo khoác ướt', 13, 3), thing('wall', 'paper', 'Vết cào trên tường', 18, 3),
    ] });
    await search([
      { id: 'remains', name: 'Góc kho tối', clue: 'Một bộ hài cốt. Bên cạnh là cặp kính vỡ và thẻ giảng viên năm 2010: "Phạm Trọng Nghĩa".' },
      { id: 'coat', name: 'Áo khoác ướt', clue: 'Áo khoác của Nhiên, bỏ lại sau cánh cửa. Vẫn còn hơi ấm. Trong túi là cuốn sổ bìa xanh.' },
      { id: 'wall', name: 'Vết cào trên tường', clue: 'Chữ cào bằng móng tay, còn mới: "Huy ơi".' },
    ], 'Lục soát kho cũ');
    await evidence('Áo khoác của Nhiên (Nhiên vừa ở đây, còn sống)', 'coat');
    await E.insight('Mười lăm năm nay thầy không hề về quê. Thầy nằm ngay đây.', 'dread');
    await evidence('Hài cốt và kính vỡ của thầy Nghĩa');
    E.sound('keys');
    await note('Tiếng chìa khóa leng keng ngay sau lưng.');
    await E.scene(async () => {
      await E.shot('me', 1.9);
      await E.emote('me', '...');
      await E.blackout(700);
      await E.enter({ id: 'vinh4', name: 'Bác Vinh', look: 'thinh' }, 6, true);
      await E.shot('me', 1.9);
      await E.emote('me', '!', 600);
      await E.flinch('vinh4');
      E.thunder();
    });
    E.sound('scare');
    await note('Ký ức đêm 23:40 ập về: Huy quay lại, bác Vinh đứng đó, chùm chìa khóa giơ cao. Huy ngã xuống cầu thang.');
    await note('Nằm dưới chân thang, Huy còn nghe: Nhiên bị đẩy lại vào kho cũ, rồi tiếng khóa sập.');
    E.beep(7);
    await note('"Bíp... bíp... bíp..." Tiếng máy đo nhịp tim rõ mồn một.');
    await say('Giọng Nguyên', 'Ngày thứ sáu rồi Huy... bác sĩ nói nếu mai không tỉnh...');
    await say('Huy', 'Tiếng bíp từ đêm đầu tiên... là máy đo nhịp tim. Lớp còn thiếu một người... là mình.');
    remember('Huy đang hôn mê từ đêm 14/11. Ông Vinh đánh Huy ngã cầu thang lúc 23:40.');
    E.clock.stop();
    await note('Mọi thứ chìm vào bóng tối...');
  }
  async function night6(stage = 0) {
    if (stage <= 0) {
      await nhienPart();
      await wake(6, 'Kho cũ', thing('lech', 'puddle', 'Vệt nước', 15, 10));
      await note('Vệt nước loang từ ghế số 5, chảy dưới khe cửa sau của lớp, ra tận nhà xe.');
    }
    if (stage <= 1) {
      if (stage === 1) await resume(6, 1);
      E.clock.start(T(22, 40));
      E.setMap('nhaxe', { at: [10, 11], keep: stage !== 1, ents: [
        thing('keole', 'puddle', 'Vệt kéo lê', 10, 6), thing('giay', 'shoe', 'Chiếc giày bê bết bùn', 1, 7),
        thing('chia', 'key', 'Vật gì lấp lánh dưới bánh xe', 10, 3), thing('kem', 'paper', 'Yên xe máy', 15, 5),
        thing('cuaham', 'door', 'Cửa xuống hầm dãy C', 18, 1), pc(6, 1, 1, 11), ...doc('vexe', 18, 11),
        { id: 'plate1', kind: 'plate', name: '', x: 8, y: 5, plate: true, flat: true },
        { id: 'plate2', kind: 'plate', name: '', x: 11, y: 6, plate: true, flat: true },
        { id: 'crate1', kind: 'crate', name: 'Thùng gỗ', x: 5, y: 5, push: true },
        { id: 'crate2', kind: 'crate', name: 'Thùng gỗ', x: 14, y: 6, push: true },
        { id: 'creset', kind: 'lever', name: 'Cần đặt lại thùng', x: 3, y: 6, reset: true },
      ] });
      await daytime('n6', 5, 1, [{ zone: 'nhaxe' }], async () => {
        await note('Vệt nước chạy qua cửa sau ra nhà xe. Ngoài đó mái tôn dội tiếng mưa ầm ầm, hàng xe máy ướt sũng đứng im.');
        await search([
          { id: 'keole', name: 'Vệt kéo lê', clue: 'Một vệt dài trên nền xi măng, như ai đó bị kéo lê từ cửa hầm ra tận giữa nhà xe.' },
          { id: 'giay', name: 'Chiếc giày bê bết bùn', clue: 'Một chiếc giày thể thao, dây buộc kiểu Huy hay buộc. Huy nhìn xuống chân mình: vẫn đủ hai chiếc.' },
          { id: 'chia', name: 'Chìa khóa gãy', clue: 'Một chiếc chìa cũ rơi khỏi chùm chìa của ai đó, khắc chữ "HẦM C". Nó gãy làm đôi.', item: 'brokenkey', think: 'Gãy rồi. Có sợi gì cứng buộc lại thì dùng tạm được.' },
          { id: 'kem', name: 'Yên xe máy', clue: 'Một đoạn dây kẽm buộc quanh yên xe. Tháo ra được.', item: 'wire', think: 'Dây kẽm cứng. Buộc được thứ đã gãy.' },
        ], 'Lần theo vệt nước trong nhà xe');
        remember('Nhà xe: vệt kéo lê từ cửa hầm ra giữa nhà xe, và một chiếc giày giống của Huy.');
      });
      await note('Cửa xuống hầm bị một thanh then sắt chặn ngang. Dây then chạy xuống hai tấm sàn lõm giữa nhà xe: phải đè nặng cả hai thì then mới nhả.\n📦 Đi thẳng vào thùng gỗ để đẩy nó. Đẩy nhầm thì dùng cần đặt lại.');
      await E.waitFor(['push'], 'Đè nặng cả hai tấm sàn lõm');
      await note('Cạch! Hai tấm sàn lún xuống, thanh then trượt vào tường.');
      await E.waitFor(['cuaham'], 'Cửa xuống hầm dãy C ở góc trên bên phải.');
      await present('[cua] Ổ khóa cửa hầm đã rỉ. Mày thử món gì trong túi?', 'hamkey', 'Có món đã gãy. Cái gì giữ được hai nửa lại với nhau?', false, 'cuaham');
      discard('hamkey');
      await note('Chìa khớp ổ rồi gãy hẳn trong ổ. Cánh cửa kẽo kẹt mở ra, hơi lạnh và mùi ẩm mốc bốc lên.');
    }
    if (stage <= 2) {
      if (stage === 2) await resume(6, 2);
      E.clock.start(T(22, 50));
      const helper = !!st().flags.loc;
      E.setMap('ham', { at: [1, 10], night: true, guard: { path: GUARD_PATH, speed: helper ? 720 : undefined }, ents: [
        { ...person('tlong', 'Thành Long (bị trói)', 10, 3, '', 'long'), tied: true },
        person('ke1', '', 4, 9, '', 'ke'), person('ke2', '', 12, 7, '', 'ke'),
        thing('tusat', 'box', 'Tủ sắt cạnh cửa kho', 17, 6), ...pg(6, 9, 3), item('med', 1, 1), item('bat', 18, 11), pc(6, 2, 1, 11),
        thing('khodoor', 'door', 'Cửa kho cũ (khóa trái)', 15, 5), ...doc('phieuchi', 3, 2), disk(11, 1),
      ] });
      roomHint(6);
      if (helper) {
        E.companion('loc', 'Lộc');
        await say('Lộc', 'Tao đi với mày. Tao ném đá cuối hầm cho ổng phải đi vòng, ổng đi chậm lại đó.');
      }
      await note('Tầng hầm dãy C.\n⚠ Bác Vinh đang đi tuần với đèn pin. Bị ánh đèn chiếu trúng là phải chơi lại.\n• Nghe tiếng chìa khóa leng keng thì nấp cạnh tủ, thùng (bấm E).\n• Những bóng đen đứng im ở ngã rẽ không tấn công. Chúng đang chặn lối sai.\n• Máy tính cạnh lối vào là điểm lưu.');
      E.focus(['then cài', 'Trang 3/7', 'Cửa trong']);
      await note('Từ căn phòng giữa phía trên vọng ra tiếng đập yếu ớt... Còn kho cũ nằm ở góc trên bên phải.');
      const hurry = { left: 100, label: 'Tiếng đập yếu dần' };
      for (;;) {
        const first = await E.waitFor(['tlong', 'tusat'], 'Cứu người đang đập cửa (phòng giữa), hay đi thẳng tới kho cũ tìm Nhiên?', hurry);
        if (first === 'timeout') {
          st().flags.long = false;
          E.remove('tlong');
          await note('Có tiếng kéo lê, rồi im bặt. Chậm mất rồi.');
          await E.waitFor(['tusat'], 'Tìm cách vào kho cũ (căn phòng góc trên bên phải).');
          break;
        }
        if (first === 'tlong') {
          st().flags.long = true;
          await note('Người bên trong gõ một nhịp, rồi chờ. Phải gõ đáp lại đúng nhịp thì họ mới tin không phải ông Vinh.');
          const beats = Array.from({ length: 5 }, () => (rand() < .5 ? 'C' : 'T')).join('');
          await retry(['tlong', 'Tới cửa phòng giữa, gõ đáp lại', true],
            async () => judge(await E.rhythm('[11] Ba tiếng gõ yếu ớt bên trong.\nGõ lại đúng nhịp thì họ mới tin mày không phải ông ta.', beats, '▲ là tiếng cao, ▼ là tiếng trầm.'), () => true));
          await talk([['Thành Long', 'Huy...! Ổng trói tao ở đây từ chiều.'],
            ['Thành Long', 'Ổng nói nhốt luôn cả đứa kia trong kho cũ. Chìa ổng đeo bên hông, nhưng cửa trong có then sau tủ sắt.']]);
          await E.scene(async () => { await E.shot('tlong'); await E.bubble('tlong', '"Tao chạy gọi người!"', 1300); await E.leave('tlong', 150); });
          await note('Huy cởi trói. Thành Long loạng choạng chạy lên cầu thang gọi người.');
          remember('Đã cứu Thành Long trong tầng hầm. Long xác nhận ông Vinh nhốt Nhiên trong kho cũ.');
          await evidence('Lời khai của Thành Long');
          await E.waitFor(['tusat'], 'Tìm cách vào kho cũ (căn phòng góc trên bên phải).');
          break;
        }
        if (await E.choose('Tiếng đập cửa vẫn vang lên phía sau. Bỏ lại người đó?', ['Quay lại cứu', 'Đi tiếp tìm Nhiên']) === 0) continue;
        st().flags.long = false;
        E.remove('tlong');
        await note('Tiếng đập yếu dần... rồi im hẳn.');
        break;
      }
      const [ways, way] = shuffled(['Phá ổ khóa bằng đá', 'Tìm then cài giấu phía sau tủ sắt', 'Gọi người giữ chìa tới mở', 'Luồn dây kẽm vào ổ'], codes().doorway, 1);
      await quiz(['khodoor', 'Cửa kho cũ'], '[12] Cửa kho khóa trái. Phía sau, tiếng chìa khóa đâu đó.\nMày làm gì với cánh cửa này?', ways, way,
        'Một trang sổ cũ từng tả cánh cửa này.', { type: 'door' });
      const [rule] = LATCH[codes().latch];
      remember(`Vạch phấn cạnh then: "Then mở bằng ngày thầy không về. ${rule}"`);
      await note('Then cài còn bị một chốt khóa nhỏ giữ chặt. Không có chìa thì vòng khóa số không xoay được.');
      E.autosave(5, 3, '💾 Game vừa tự lưu. Từ đây bạn điều khiển cả Huy lẫn Nhiên.');
    }
    // Từ điểm lưu 3 và 4: Huy và Nhiên cùng một đêm
    if (stage >= 3) { await resume(6, stage); E.focus(['then cài', 'Trang 3/7', 'Cửa trong']); }
    if (stage <= 3) {
      await passKey();
      E.autosave(5, 4, '💾 Game vừa tự lưu. Một người bị bắt là cả hai làm lại từ đây.');
    }
    await sneakOut();
    await oldStore();
  }

  // ---------- Đêm 7: Điểm danh ----------
  // Đêm 7: bác Vinh hiện ra giữa buổi điểm danh. Trình chứng cứ phá từng lời chối.
  // Trả về true nếu phá được cả ba. Sai hay quá giờ thì ông ta bước gần hơn; ba lần là chết (mức Dễ chỉ mất máu).
  const DENIALS = [
    ['[v1] Bác Vinh lắc chùm chìa: "Đêm đó bác ở nhà. Bác chưa từng xuống kho cũ."', 'keylog', '"...Cuốn sổ trực. Bác quên mất cuốn sổ đó."'],
    ['[v2] "Thầy Nghĩa tự viết đơn nghỉ việc. Chính tay thầy ấy ký."', 'resign', '"Chữ ký... thì ai mà chẳng tập được."'],
    ['[v3] "Còn con bé kia? Đâu có ai thấy bác đi cùng nó."', 'video', '"Thằng Hưng... nó chưa xóa..."'],
  ];
  async function confront() {
    E.focus(['L.Q.V', 'Đơn nghỉ việc', 'Video', 'Sổ trực chìa khóa']);
    await E.scene(async () => {
      E.thunder();
      await E.blackout(800);
      await E.enter({ id: 'vinh7', name: 'Lâm Quốc Vinh', look: 'thinh' }, 5, true);
      await E.bubble('vinh7', '"Cháu vừa gọi tên bác à?"');
      await E.shot('me', 1.8);
      await E.emote('me', '!', 600);
      await E.flinch('vinh7');
    });
    await say('Thầy Nghĩa', 'Nó vẫn chối, như mười lăm năm trước. Em có gì trong tay thì đưa ra đi.');
    let strikes = 0;
    for (const [question, want, crack] of DENIALS) {
      if (want === 'video' && !(st().clues || []).includes('video')) {
        await E.scene(async () => { await E.shot('vinh7'); await E.bubble('vinh7', '"Thấy chưa. Cháu chẳng có gì cả."'); });
        await note('Huy lục hết túi. Không có gì chứng minh ông ta đã đi theo Nhiên. Bác Vinh mỉm cười, lùi dần vào bóng tối.');
        await E.leave('vinh7', 260);
        return false;
      }
      for (;;) {
        const risk = { left: { easy: 90, normal: 60, nightmare: 40 }[E.level()] || 60, strikes, limit: 3 };
        risk.max = risk.left;
        E.pressure(risk);
        const id = await E.present(question, 'Thứ gì trong hồ sơ chứng cứ trả lời đúng câu này? Mở Sổ tay xem lại nếu cần.');
        E.pressure(null);
        if (id === null) { await E.waitFor(['vinh7'], 'Bác Vinh vẫn đứng đó. Tới gần bấm E để đối chất tiếp'); continue; }
        if (id === want || id === SKIP) break;
        strikes++;
        E.sound('bad');
        E.shake(450, 9);
        if (strikes < 3) {
          await E.scene(async () => { await E.shot('vinh7'); await E.bubble('vinh7', id === TIMEOUT ? '"Hết lời rồi à?"' : '"Cái đó thì chứng minh được gì?"'); });
          await note(strikes === 1 ? 'Ông ta bước thêm một bước. Chùm chìa leng keng.' : 'Ông ta đứng sát lắm rồi. Sai thêm một lần nữa là hết.');
          continue;
        }
        if (E.level() === 'easy' || E.god()) { strikes = 0; E.drain(25); await note('Chùm chìa quất qua vai. Huy loạng choạng nhưng vẫn đứng được.'); continue; }
        return die('Chùm chìa giơ cao, rồi bóng tối sập xuống. Lần này không còn ai gọi tên Huy.', 'guard');
      }
      E.sound('ok');
      await E.scene(async () => { await E.shot('vinh7', 1.9); E.shake(500, 9); await E.bubble('vinh7', crack); });
    }
    await E.scene(async () => {
      E.thunder();
      await E.shot('vinh7', 2);
      await E.emote('vinh7', '...', 900);
      E.sound('keys');
      await E.blackout(900);
      await E.leave('vinh7', 120);
    });
    await note('Chùm chìa khóa rơi xuống sàn, vỡ vụn thành nước mưa. Ở chỗ ông ta vừa đứng chỉ còn một vũng nước.');
    await say('Thầy Nghĩa', 'Mười lăm năm nay, đây là lần đầu có người dám nói thẳng vào mặt nó.');
    return true;
  }

  async function night7() {
    await E.title('ĐÊM 7', 'Điểm danh\n\nNgày thứ bảy');
    E.beep(0);
    E.setMap('classroom', { at: [16, 9], night: true, solo: true, ents: [
      person('ke', 'Kẻ Điểm Danh', 10, 1), thing('sodiemdanh', 'page', 'Sổ điểm danh 2010', 10, 3),
    ] });
    await note('Lớp học đổ nát, mưa tràn qua trần. Mọi ghế đều trống, trừ ghế số 5.');
    await E.waitFor(['ke'], 'Kẻ Điểm Danh đang đứng trên bục giảng.');
    await E.scene(async () => {
      await E.shot('ke', 1.9);
      await E.emote('ke', '...');
      await E.blackout(700);
      await E.emote('ke', '...', 700);
    });
    await note('Bóng đen tan dần, để lộ một người đàn ông đeo kính, áo sơ mi kẻ sọc ướt sũng.');
    await talk([['Thầy Nghĩa', 'Mười lăm năm. Mười lăm năm thầy gọi tên mà không em nào trả lời.'],
      ['Thầy Nghĩa', 'Thầy kéo em xuống đó vì em là người đầu tiên chịu đi tìm.']]);
    await E.waitFor(['sodiemdanh'], 'Mở sổ điểm danh trên bục giảng.');
    await readPage(7);

    E.focus(['Áo khoác', 'L.Q.V', 'Video', 'Huy đang hôn mê', 'Trang 6/7']);
    await note('Thầy Nghĩa mở sổ, gọi lần lượt. Hãy trả lời bằng những gì bạn đã biết.');
    const a1 = await ask(['sodiemdanh', 'Bấm E ở sổ điểm danh để trả lời tiếp'], 'ĐIỂM DANH: "Trương Đình Nhiên?"', ['"Đã mất rồi ạ."', '"Đang nằm viện, cạnh em."', '"Còn sống. Ở kho cũ dãy C."'],
      'Thứ bạn tìm thấy trong kho còn cho biết điều gì?', 2);
    const a2 = await ask(['sodiemdanh', 'Bấm E ở sổ điểm danh để trả lời tiếp'], 'ĐIỂM DANH: "Lâm Quốc Vinh... em biết nó là ai không?"', ['"Người giữ chìa mọi cửa."', '"Người đã xô thầy rồi khóa cửa."', '"Người cả trường vẫn tin."'],
      'Gom những gì cùng chỉ về một người.', 1);
    st().flags.broke = a2 === 1 ? await confront() : false;
    const a3 = await ask(['sodiemdanh', 'Bấm E ở sổ điểm danh để trả lời tiếp'], 'ĐIỂM DANH: Thầy gập sổ. "Còn ai chưa được điểm danh không em?"',
      ['"Không còn ai ạ."', '"Còn thầy. Thầy Phạm Trọng Nghĩa, có mặt."'], 'Thầy từng nhờ một điều trong những trang sổ.', 1);
    let freed = false;
    if (a3 === 1 && st().pages.length >= 7) {
      freed = true;
      await say('Thầy Nghĩa', 'Có mặt...');
      await note('Thầy Nghĩa gật đầu, mỉm cười, rồi tan vào cơn mưa.');
    } else if (a3 === 1) {
      await say('Thầy Nghĩa', `Phạm... Trọng... Thầy không nhớ trọn tên mình nữa rồi. Còn thiếu những trang sổ... (${st().pages.length}/7)`);
    } else {
      await say('Thầy Nghĩa', 'Vậy à...');
    }
    const a4 = await E.choose('ĐIỂM DANH: "Đinh Phùng Duy Huy?"', ['"Có mặt. Em về đây."', '"Vắng mặt. Em ở lại với thầy."']);
    if (a4 === 1) return ending(3);
    const solved = a1 === 2 && a2 === 1 && st().flags.broke && has('Chữ ký L.Q.V mượn chìa kho cũ đêm 14/11');
    const lost = st().lost || [];
    if (lost.length) await note(`Hai chiếc ghế trống bên cạnh ghế số 5. Ghế của ${lost.join(' và ')}.`);
    if (st().flags.long === false) await note('Cạnh ghế số 5 còn một chiếc ghế trống nữa. Ghế của Thành Long.');
    const good = solved && freed && !lost.length && st().flags.long;
    if (good) await escape();
    return ending(good ? 1 : 2);
  }

  const ENDINGS = {
    1: ['KẾT THÚC: ĐỦ SĨ SỐ', 'Nhiên được đưa ra khỏi kho cũ, kiệt sức nhưng còn sống. Hài cốt thầy Nghĩa được tìm thấy sau 15 năm. Ông Vinh bị bắt ngay tại sân trường.\nLần đầu tiên, học trò điểm danh cho thầy.'],
    2: ['KẾT THÚC: TỈNH DẬY QUÁ MUỘN', 'Huy tỉnh dậy nhưng ký ức rời rạc, không nói rõ được chỗ Nhiên bị nhốt. Ba ngày sau người ta mới tìm thấy kho cũ. Đã quá muộn.\nÔng Vinh đến thăm Huy, đặt giỏ trái cây xuống: "Cháu nghỉ ngơi đi. Chuyện cũ để yên cho nó yên."\nĐêm nào Huy cũng tỉnh giấc lúc 23:17.\n\n(Kết thật cần: đủ 7 trang sổ, trả lời đúng buổi điểm danh, phá được cả ba lời chối của bác Vinh, cứu được Thành Long, và không để bạn đồng hành nào bị bắt.)'],
    3: ['KẾT THÚC: Ở LẠI', 'Máy đo nhịp tim kéo một tiếng dài.\nTrong lớp học mưa không ngớt, giờ có một thầy một trò đứng trên bục giảng gọi tên.'],
    4: ['KẾT THÚC BÍ MẬT: ĐỔ LỖI', 'Phát bị bắt vì tội giết người mà cậu ta không gây ra. Vụ án khép lại.\nÔng Vinh vẫn khóa cửa mỗi tối, chùm chìa khóa kêu leng keng.\nĐêm thứ sáu không bao giờ tới. Huy kẹt mãi trong đêm thứ năm.'],
  };
  // Ai đang ở đâu trong các cảnh kết
  const folk = (id, look, name, x, y) => ({ id, look, name, x, y, stay: true });
  async function endingScenes(n) {
    const place = (map, at, ents, night, hideHuy) => {
      E.setMap(map, { at, night: !!night, solo: true, ents });
      E.ghost(hideHuy);
    };
    if (n === 1) {
      place('room', [4, 2], [], false, false);
      await E.scene(async () => {
        await E.shot('me', 1.9);
        await E.emote('me', '...', 1000);
        await E.enter({ id: 'nguyen', name: 'Nguyên', look: 'nguyen' }, 5, true);
        await E.emote('nguyen', '!', 600);
        await E.bubble('nguyen', '"Huy! Bác sĩ ơi, nó tỉnh rồi!"');
        await E.shot('me', 1.9);
        await E.bubble('me', '"Kho cũ... Nhiên... ông Vinh."', 2000);
      });
      place('ham', [14, 6], [folk('nhien', 'nhien', 'Nhiên', 16, 2)], false, true);
      await E.scene(async () => {
        await E.enter({ id: 'pho', name: 'Thầy hiệu phó', look: 'pho' }, 4, true);
        await E.bubble('pho', '"Phá cửa ra!"', 1200);
        E.thunder();
        await E.shot('nhien', 1.9);
        await E.emote('nhien', '...', 900);
        await E.bubble('nhien', '"Huy... nó tới thật rồi."', 1900);
      });
      place('yard', [10, 8], [folk('thinh', 'thinh', 'Lâm Quốc Vinh', 10, 6)], false, true);
      await E.scene(async () => {
        await E.shot('thinh', 1.8);
        await E.bubble('thinh', '"Chuyện cũ để yên cho nó..."', 1600);
        await E.enter({ id: 'pho', name: 'Thầy hiệu phó', look: 'pho' }, 4, true);
        await E.bubble('pho', '"Đủ rồi, anh Vinh."', 1500);
        E.sound('keys');
        await E.shot('thinh', 1.9);
        await E.emote('thinh', '...', 900);
        await E.leave('thinh', 320);
      });
      const mates = [['phu', 'Phú', 4, 5], ['loc', 'Lộc', 7, 5], ['long', 'Thành Long', 13, 5], ['hung', 'Hưng', 16, 5], ['nguyen', 'Nguyên', 4, 7], ['triet', 'Triết', 7, 7], ['duyanh', 'Duy Anh', 13, 7]]
        .filter(([look]) => look !== 'loc' || st().flags.loc);
      place('classroom', [10, 9], [folk('thay', 'thay', 'Thầy giáo', 10, 3), folk('nhien', 'nhien', 'Nhiên', 11, 9), ...mates.map(([look, name, x, y]) => folk(look, look, name, x, y))], false, false);
      await E.scene(async () => {
        await E.shot('thay', 1.6);
        await E.bubble('thay', '"Hôm nay, em điểm danh giúp thầy."', 1900);
        await E.shot('nhien', 1.9);
        await E.bubble('nhien', '"Hôm đó... mày tới mà. Vậy là đủ rồi."', 2000);
        await E.shot('me', 1.7);
        await E.bubble('me', '"Thầy Phạm Trọng Nghĩa."', 1800);
        await E.shot('me', 1.15);
        await Promise.all([['nhien', 0], ...mates.map(([look], i) => [look, 120 * (i + 1)])].map(async ([id, wait]) => {
          await new Promise(done => setTimeout(done, wait));
          await E.bubble(id, '"Có mặt."', 1800);
        }));
        await E.enter({ id: 'nghia', name: '', look: 'thaylong' }, 7, true);
        await E.bubble('nghia', '"Có mặt."', 1800);
        await E.emote('me', '...', 800);
        await E.leave('nghia', 280);
      });
    } else if (n === 2) {
      place('room', [4, 2], [], false, false);
      await E.scene(async () => {
        await E.shot('me', 1.9);
        await E.emote('me', '...', 900);
        await E.enter({ id: 'thinh', name: 'Bác Vinh', look: 'thinh' }, 5, true);
        await E.bubble('thinh', '"Bác mang ít trái cây. Cháu nghỉ ngơi đi."', 1900);
        await E.bubble('thinh', '"Chuyện cũ để yên cho nó yên."', 1900);
        await E.shot('me', 2);
        await E.emote('me', '!', 700);
        E.sound('keys');
        await E.leave('thinh', 260);
        await E.blackout(1200);
        await E.bubble('me', '"23:17..."', 1500);
      });
    } else if (n === 3) {
      place('classroom', [11, 3], [folk('nghia', 'thaylong', 'Thầy Nghĩa', 9, 3)], true, false);
      await E.scene(async () => {
        await E.shot('nghia', 1.8);
        await E.bubble('nghia', '"Trương Đình Nhiên..."', 1500);
        await E.bubble('me', '"Vắng."', 1200);
        await E.bubble('nghia', '"Đinh Phùng Duy Huy..."', 1500);
        await E.shot('me', 2);
        await E.bubble('me', '"Có mặt. Ở đây."', 1600);
        E.sound('beep', .05);
        await E.blackout(1600);
      });
    } else {
      place('yard', [10, 8], [folk('thinh', 'thinh', 'Bác Vinh', 10, 10)], true, true);
      await E.scene(async () => {
        await E.shot('thinh', 1.9);
        await E.bubble('thinh', '"Tối rồi. Khóa cổng thôi."', 1600);
        E.sound('keys');
        await E.emote('thinh', '...', 900);
        await E.blackout(900);
      });
    }
    E.ghost(false);
  }
  // Một tháng sau: mỗi người một dòng, đổi theo cách người chơi đã chọn
  function epilogue(n) {
    const f = st().flags, lost = st().lost || [], out = [];
    const video = (st().clues || []).includes('video');
    if (n === 1) {
      out.push('Nhiên ngồi xe lăn vào lớp. Ghế số 4 và số 5 lại có người.');
      out.push(f.promise ? 'Vy: "Anh giữ lời rồi đó." Chiều nào cũng ghé mang cháo cho cả hai.' : f.honest ? 'Vy: "Anh không hứa, mà anh làm được." Vy là người đầu tiên tới thăm.' : 'Vy gửi một tin nhắn ngắn: "Cảm ơn anh."');
      out.push(f.loc ? 'Lộc tự lên công an khai chuyện tiền và trả lại từng đồng. Lần đầu dám nhìn thẳng Huy.' : 'Lộc là người gọi công an đêm đó, nhưng tới giờ vẫn né mặt Huy.');
      if (f.long) out.push('Thành Long làm nhân chứng. Cái móc chìa "HẦM C" giờ nằm trong hồ sơ vụ án.');
      if (video) out.push('Video của Hưng thành bằng chứng chính. Hưng xin lỗi vì suýt xóa nó.');
      out.push('Phát trả lại tiền cho cả nhóm, bị kỷ luật và chuyển trường.');
      if (f.secret) out.push('Lá thư trong phòng bí mật được lồng khung, treo cạnh ảnh thầy Nghĩa.');
      if (st().trust >= 8) out.push('Cả lớp góp tiền làm một tấm bia nhỏ cho thầy ở góc sân trường.');
    } else if (n === 2) {
      out.push(f.promise ? 'Vy vẫn đứng đợi ngoài cổng mỗi chiều, vì Huy đã hứa.' : 'Vy không còn nhắn tin cho Huy nữa.');
      if (lost.length) out.push(`Ghế của ${lost.join(' và ')} bỏ trống tới hết năm.`);
      if (f.long === false) out.push('Thành Long không bao giờ quay lại lớp.');
      out.push(f.broke ? 'Hồ sơ đã đủ, nhưng ông Vinh xin nghỉ việc trước khi có lệnh bắt.' : 'Ông Vinh vẫn là quản lý. Vẫn khóa cửa mỗi tối.');
    }
    return out.length ? `\n\nMỘT THÁNG SAU\n${out.map(t => '• ' + t).join('\n')}` : '';
  }
  async function ending(n) {
    st().flags.ending = n;
    E.clock.stop();
    E.beep(n === 3 ? 7 : 0);
    E.mood(n === 1 ? 'day' : 'night');
    await endingScenes(n);
    E.beep(0);
    if (n === 3 || n === 4) await E.jumpscare();
    const rank = E.finish(n);
    const call = CALLS[st().flags.call];
    const echo = call && n <= 2 ? `\n\n${call[n - 1]}` : '';
    const cg = (n === 1 || n === 4) ? `assets/cg/ending_${n}.jpg` : '';
    await E.title(`ENDING ${n}/4 · ${ENDINGS[n][0]}`, `${ENDINGS[n][1]}${echo}${epilogue(n)}\n\n────────\n${rank}`, ['Về màn hình chính'], cg ? { cg } : {});
    return 'END';
  }

  const nights = [night1, night2, night3, night4, night5, night6, night7];
  // from: đêm bắt đầu, fromStage: điểm lưu giữa đêm (0 = đầu đêm)
  async function run(engine, from = 0, fromStage = 0) {
    E = engine;
    applyCodes();
    heardOpening = false;
    for (let i = from; i < nights.length; i++) {
      let stage = i === from ? fromStage : 0;
      if (!stage) E.checkpoint(i);
      for (;;) {
        try {
          if (await nights[i](stage) === 'END') return;
          break;
        } catch (err) {
          if (!['GAMEOVER', 'LOOP', 'GUARD', 'TRAP'].includes(err.message)) throw err;
          // GAME OVER: tải lại điểm lưu gần nhất, chỉ giữ số liệu xếp hạng
          const last = E.lastSave();
          E.companion(null);
          const keep = { deaths: (E.state.deaths || 0) + 1, savesUsed: E.state.savesUsed, playMs: E.state.playMs };
          Object.keys(E.state).forEach(k => delete E.state[k]);
          Object.assign(E.state, JSON.parse(last.state), keep);
          stage = last.chapter === i ? last.stage : 0;
          applyCodes();
          E.clock.stop();
          E.refresh();
          await E.gameOver(err.message);
          E.resave();
        }
      }
    }
  }

  // ---------- Cho nút debug ----------
  // Những thứ lẽ ra đã có sau mỗi đêm, để nhảy thẳng tới đêm sau mà không kẹt
  const CARRY = [
    { clues: ['weather', 'guardlog', 'groupphoto', 'page1'] },
    { clues: ['schoolmap', 'photo', 'resign'], evidence: ['Đơn nghỉ việc giả của thầy Nghĩa (người nhận ký L.Q.V)'] },
    { clues: ['lens', 'oldcard'], evidence: ['Lời khai về người thứ ba có chìa mọi cửa'] },
    { clues: ['huyphone_on'], evidence: ['Điện thoại của Huy'] },
    { clues: ['keylog', 'ledger', 'video'], flags: { loc: true },
      evidence: ['Chữ ký L.Q.V mượn chìa kho cũ đêm 14/11', 'Sổ giao dịch: Phát ôm tiền cá độ', 'Balo của Thành Long cạnh cửa hầm', 'Video của Tuấn Hưng'] },
    { clues: ['coat'], flags: { long: true },
      evidence: ['Lời khai của Thành Long', 'Áo khoác của Nhiên (Nhiên vừa ở đây, còn sống)', 'Hài cốt và kính vỡ của thầy Nghĩa'] },
  ];
  function debugState(night) {
    const s = newState();
    for (const had of CARRY.slice(0, night)) {
      s.clues.push(...had.clues);
      s.evidence.push(...(had.evidence || []));
      Object.assign(s.flags, had.flags || {});
    }
    s.battery = 100;
    return s;
  }
  // Đáp án của lượt chơi đang mở: [tên đêm, nội dung]
  function answers(state) {
    const c = { ...DEFAULT_CODES, ...(state.codes || {}) };
    const NOTES = ['Đồ', 'Rê', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
    return [
      ['Đêm 1', `Ghế (từ cửa sổ): ${c.seats.join(', ')}\nTin nhắn dở: ${DRAFT.join(' ')}\nĐiểm danh: "Huy" → Có · "Nhiên" → Vắng · tên khác → không bấm`],
      ['Đêm 2', `Mật thư: ${c.word}\nĐàn (phím): ${c.tune.map(n => n + 1).join(' ')} = ${c.tune.map(n => NOTES[n]).join(' ')}\nTủ hồ sơ: ${[...c.staff].reverse().join('')}`],
      ['Đêm 3', `Đồng hồ: ${c.gate}\nGương đúng: ${['trái', 'giữa', 'phải'][c.mirrors.indexOf('den')]}\nCầu dao: ${c.order.map(x => WIRE[x]).join(' → ')}`],
      ['Đêm 4', `Hành lang lặp: có khác → cửa trái, y cũ → cửa phải\nTủ đồ: ${c.locker[0]}${c.locker[1]}\nKý ức: ${[0, 1, 2, 3].map(k => 'ABCD'[c.memo.indexOf(k)]).join(' → ')}`],
      ['Đêm 5', `Cuộc gọi 23:17: câu nào cũng được, đoạn kết nhớ lại\nVali: ${KEEPSAKES[1]}\nNgười cầm chìa: ${c.holder}`],
      ['Đêm 6', `Chữ cào: "Huy ơi"\nCửa kho: tìm then cài sau tủ sắt\nVòng khóa số: ${LATCH[c.latch][1]}`],
      ['Đêm 7', '"Còn sống. Ở kho cũ dãy C." → "Người đã xô thầy rồi khóa cửa." → đối chất: Sổ trực chìa khóa, Đơn nghỉ việc giả, Video của Hưng → "Còn thầy..." → "Có mặt. Em về đây."'],
      ['Bẫy', 'Tủ: gõ hoặc hỏi rồi cài then, đừng mở · Gọi sau gáy: đi tiếp · Giọng bác Vinh: đứng im · Khóa xoay: giả ngủ'],
    ];
  }

  // Người nói -> ảnh / hình chân dung trong hộp thoại
  const SPEAKERS = {
    'Huy': 'huy', 'Nhiên': 'nhien', 'Nguyên': 'nguyen', 'Duy Anh': 'duyanh', 'Phú': 'phu', 'Triết': 'triet', 'Long': 'long',
    'Vy': 'vy', 'An': 'an', 'Nam': 'nam', 'Phúc': 'phuc', 'Anh Dũng': 'dung', 'Thầy giáo': 'thay',
    'Thế Dũng': 'tdung', 'Sỹ': 'sy', 'Hưng': 'hung', 'Phát': 'phat', 'Lộc': 'loc', 'Thầy hiệu phó': 'pho',
    'Thành Long': 'long', 'Bác Vinh': 'thinh', 'Thầy Nghĩa': 'thaylong', 'Kẻ Điểm Danh': 'ke',
  };

  const SECRET_LETTER = '"Gửi người tìm được căn phòng này,\nThầy giấu bản sao bằng chứng ở đây phòng khi có chuyện. Nếu em đọc được những dòng này, nghĩa là em đã chịu nghe từng người, nhặt từng mẩu giấy mà người khác bỏ qua.\nCảm ơn em. Đừng để thêm một chiếc ghế nào bị bỏ trống.\n— Phạm Trọng Nghĩa, 10/11/2010"';

  const ENDING_TITLES = Object.fromEntries(Object.entries(ENDINGS).map(([n, e]) => [n, e[0]]));

  return { TIMEOUT, SKIP, debugState, answers, BACKS, ENDING_TITLES, SECRET_LETTER, MAPS, PAGES, ITEMS, DOCS, RECIPES, BAG, newState, run, SPEAKERS };
})();
