# Kiến trúc

## Hiện tại

- **Canvas 2D thuần**, không dùng engine. Âm thanh tạo bằng Web Audio, không có file nhạc.
- **Vite đóng gói** (từ Phase C1). `index.html` nạp `src/main.js`; mỗi file là ES module, `import` lẫn nhau:

| File | Dòng | Việc |
|---|---|---|
| `src/world/sprites.js` | ~815 | Vẽ nhân vật, đồ vật, bản đồ bằng điểm ảnh |
| `src/world/campus.js` | ~376 | Ghép các phòng thành khuôn viên 60 x 39 ô, chỗ trốn, lối tắt |
| `src/story/story.js` | ~2040 | Cốt truyện 7 đêm, câu đố, kết thúc. Gọi bộ máy qua đối tượng `E` |
| `src/story/puzzles.js` | ~280 | Giao diện từng kiểu câu đố |
| `src/core/engine.js` | ~4570 | Mọi thứ còn lại, trong **một hàm bao lớn** dùng chung biến |
| `public/` | | Ảnh, biểu tượng, manifest, robots: chép nguyên vào `dist/` |

- Cốt truyện chỉ nói chuyện với bộ máy qua `E` (khoảng 60 hàm). Nhờ vậy `story.js` chạy được trong Node với một `E` giả: đó là bộ thử cốt truyện.
- Vòng lặp: `requestAnimationFrame`, thời gian thực (`dt`), không phải bước cố định. Hiệu ứng tính theo thời gian nên chạy đúng ở 60 Hz và 144 Hz.
- Trạng thái màn hình: Menu → Chơi → Tạm dừng → Thua / Kết thúc, điều khiển bằng `async/await` trong cốt truyện.
- Lưu: `localStorage` (xem [DATA.md](DATA.md)).
- Triển khai: GitHub → Vercel chạy `npm run build`, đưa thư mục `dist/` lên web. Tên file JS, CSS có mã băm nên trình duyệt luôn lấy bản mới.

### Điểm yếu so với quy trình

| Quy tắc trong quy trình | Hiện trạng |
|---|---|
| Tách logic thuần khỏi phần vẽ | Logic (máu, bước đi, nín thở, xếp hạng) nằm lẫn trong `engine.js`, không test riêng được |
| Không viết cứng chỉ số | Bảng độ khó, nín thở, tốc độ viết thẳng trong code |
| Random có seed | ✅ `src/logic/rng.js` (B1). Mật mã theo seed của lượt; phản diện, nín thở dùng dãy chạy đặt lại mỗi lần vào chơi. Mưa, nhiễu, âm thanh vẫn `Math.random` |
| Mỗi việc sửa trong một hệ | `engine.js` 4500 dòng, sửa chỗ này dễ đụng chỗ khác |
| Build và hosting tĩnh | ✅ Vite, Vercel build (C1) |

## Mục tiêu (sau Phase C)

```
index.html  →  src/main.js (module)
src/
  core/      vòng lặp, trạng thái chung, nhập phím, lưu game
  systems/   từng hệ một file: phản diện, nín thở, tầm nhìn, đồng hành, đồ nhanh, cắt cảnh...
  ui/        menu, sổ tay, bảng câu đố, hộp thoại, điều khiển cảm ứng
  audio/     âm thanh, nhạc
  logic/     hàm thuần, không đụng DOM hay canvas (test bằng Vitest)
  data/      balance.json và các bảng số khác
  story/     cốt truyện (giữ nguyên cách nói chuyện qua E)
  world/     sprites, campus
tests/
  unit/      Vitest: logic thuần, dữ liệu
  story/     chạy cả 7 đêm với E giả
  e2e/       Playwright: mở game thật trên Chrome, máy tính và điện thoại
```

- **Vite** đóng gói, thêm mã vào tên file nên trình duyệt luôn lấy bản mới; Vercel chạy `vite build`.
- **Seed:** một hàm random có seed dùng chung; thêm `?seed=123` vào địa chỉ là chơi lại đúng lượt đó.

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
