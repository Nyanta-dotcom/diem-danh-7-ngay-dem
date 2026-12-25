# Kiến trúc

## Hiện tại (sau Phase C2)

- **Canvas 2D thuần**, không dùng engine. Âm thanh tạo bằng Web Audio, không có file nhạc.
- **Vite đóng gói.** `index.html` nạp `src/main.js`; mỗi file là ES module.
- Vòng lặp `requestAnimationFrame`, tính theo thời gian thật (`dt`) nên chạy đúng ở 60 Hz và 144 Hz.
- Cốt truyện chỉ nói chuyện với bộ máy qua đối tượng `E`, nên `story.js` chạy được trong Node với `E` giả (bộ thử cốt truyện).
- Triển khai: GitHub → Vercel chạy `npm run build`, đưa `dist/` lên web. Tên file có mã băm nên người chơi luôn nhận bản mới.

```
src/
  main.js                 điểm vào
  core/
    engine.js    ~2200    vòng lặp, nhập phím, bản đồ, di chuyển, cắt cảnh, hàm vẽ chính, cầu nối E cho cốt truyện
    settings.js           cài đặt lưu trong trình duyệt
    save.js               bản lưu, hồ sơ phá đảo (mergeClear thuần)
  logic/                  hàm thuần, không đụng DOM hay canvas, có test Vitest
    rng.js                random có seed
    rank.js               điểm và hạng
    breath.js             luật nín thở
    stick.js              hướng cần gạt
    vision.js             vật chắn ánh sáng, đường nhìn
    foes.js               nhịp bước, máu mất, người đi tuần nhìn thấy
  systems/                từng hệ của lối chơi
    atmosphere.js (nhân lớp sáng lên cảnh, mưa, sương, phản chiếu, viền đỏ khi bị săn)
    breath.js  foes.js  vision.js (bóng đêm, đèn pin)  companion.js  props.js (thùng, cầu dao, phòng bí mật, màn rượt đuổi)
  ui/
    menus.js  scenes.js (cuộc gọi, cảnh chết)  notebook.js (sổ tay, túi, câu đố)  minimap.js  hotbar.js  touch.js
    icons.js              biểu tượng pixel; setText() đổi emoji trong chữ thành hình
    titlescene.js         cảnh động và logo ở trang chủ; số cửa sổ sáng = số đêm đã qua
  audio/audio.js          tiếng và nhạc
  data/balance.json       mọi số cân bằng
  story/  story.js puzzles.js
  world/
    campus.js             mặt bằng trường: chín khu, lối đi, lối tắt, chỗ trốn, đồ nền (xem bên dưới)
    sprites.js            hình nhân vật, đồ vật; ghép nền các khu thành một ảnh
    outside.js            phần ngoài các phòng: sông Hàn, hai con đường, mái nhà, khung cửa có biển tên, cổng phụ
    brush.js              cọ điểm ảnh: khối tròn, chi, mảng tự tính sáng về 6 nấc màu
    people.js             nhân vật 60 x 60, tám khung bước, món đồ riêng của từng người
    monsters.js           ba loại quái, ba mức khó
    furniture.js          đồ rời, đồ nhặt được, chỗ nấp
    rooms.js              tường, bảng đen, bàn ghế, kệ, giường... nướng vào nền
    detail.js foliage.js  cây, xe, vũng nước, vết bẩn, bóng chân tường
    lights.js             đèn từng phòng, nướng sẵn thành bản đồ sáng
```

### Mặt bằng trường (`campus.js`)

```text
          đường Hoa Phượng ─────────── [cổng trường] ───────────────
 sông  Bến   Phòng y tế   │  Sân trước  │  Vườn trường     phía trước
 Hàn   Sông  Lớp học      │  Hành lang  │  Thư viện        tòa nhà chính
     [cổng phụ] Nhà xe    │  Sân sau    │  Vệ sinh         dãy C, phía sau
```

- 66 x 41 ô: chín khu 20 x 13, thêm 2 hàng đường phía trên và 6 cột sông, đường bên trái.
- Trục chính thẳng một mạch: cổng, sân trước, sảnh, hành lang, sân sau. Lớp học còn cửa sau mở ra nhà xe.
- Ba lối tắt cài then một phía (`SHORTCUTS`), mỗi cái khép một vòng: thư viện và nhà vệ sinh, vườn và thư viện, phòng y tế và lớp học.
- `GATES.library` liệt kê mọi cửa vào thư viện, kể cả lối tắt. Thêm cửa mới vào thư viện thì phải thêm vào đây; `tests/unit/story.test.js` bắt được nếu quên.
- Cốt truyện chỉ dùng tọa độ trong từng khu kèm tên khu (`zone`), nên dời cả khu đi chỗ khác không phải sửa `story.js`.
- `AMBIENT` chỉ được thêm mục ở cuối: số thứ tự nằm trong bản lưu của người chơi.

### Cách các module nối với engine

- Mỗi module xuất một hàm tạo, ví dụ `createFoes(api)`, trả về các hàm engine cần.
- `api` là một đối tượng trong `engine.js` toàn getter (và setter cho biến có ghi): module đọc `api.player`, `api.stalker`… lúc chạy, nên luôn thấy đúng giá trị hiện tại, không bị lệch trạng thái.
- Mọi hàm tạo được gọi ở một khối trong `engine.js` (dòng có chú thích "Các module tách ra"), ngay trước `const E = {`, sau khi engine đã khai báo xong mọi thứ. Thêm module mới thì thêm dòng vào khối đó.
- Phần luật thuần nằm ở `logic/`; `systems/` và `ui/` gọi luật đó rồi lo vẽ, phát tiếng, hiện chữ.
- Móc `window.__dev` (chỉ khi bật debug) cho bộ thử trình duyệt gọi thẳng cảnh chết, nín thở, trời tối, bị đánh.

### Còn lại so với quy trình

| Quy tắc | Hiện trạng |
|---|---|
| Tách logic thuần khỏi phần vẽ | ✅ phần chính (C2). Di chuyển và cắt cảnh còn trong engine |
| Không viết cứng chỉ số | ✅ `balance.json` (B2) |
| Random có seed | ✅ `rng.js` (B1) |
| Mỗi việc sửa trong một hệ | ✅ phần lớn; `engine.js` còn ~2200 dòng lõi |
| Build và hosting tĩnh | ✅ Vite, Vercel (C1) |
| Không tạo object mới trong vòng lặp | Chưa làm: hiện đủ nhanh (khoảng 144 khung/giây trên máy thử), chưa cần |

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy game ở http://localhost:5179 |
| `npm run build` | Đóng gói ra `dist/` (JS nén còn khoảng 112 KB khi gửi) |
| `npm run preview` | Chạy thử bản đã đóng gói |
| `npm run test:unit` | Vitest, vài giây |
| `npm run test:story` | Chơi thử hơn 200 lượt bằng máy, vài phút |
| `npm run test:e2e` | Playwright trên Chrome có sẵn: máy tính và điện thoại |
| `BUILD=1` + `test:e2e` | Như trên nhưng thử bản đã đóng gói |
| `npm test` | Unit rồi story |
