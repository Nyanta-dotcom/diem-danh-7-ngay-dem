# Kế hoạch áp dụng quy trình (mức C)

Game đã chơi hết 7 đêm, đang ở **Phase 4: Polish** của quy trình. Kế hoạch này không làm lại từ đầu mà dựng lưới an toàn trước, rồi sửa kiến trúc từng bước nhỏ, mỗi bước đều chơi được.

**Quy tắc chung cho mọi bước**
- Trước khi sửa: ba bộ test đang xanh. Sau khi sửa: vẫn xanh.
- Mỗi bước là một commit riêng, lùi lại được.
- Hết mỗi phase: bạn tự chơi thử (cổng playtest bắt buộc), rồi mới sang phase sau.
- Không đẩy lên GitHub khi chưa được bạn bảo.

## Phase 0: Lưới an toàn ✅ (đã làm)

| Việc | Kết quả |
|---|---|
| `package.json`, Vite, Vitest, Playwright | Cài trong `node_modules/`, không đưa lên GitHub |
| Bộ thử cốt truyện vào `tests/story/` | Trước đây nằm ở thư mục tạm, có thể mất |
| 9 test unit (bản đồ, mật mã, lượt mới, kết thúc) | `tests/unit/` |
| 19 test trình duyệt (trang chủ, chơi mới, điện thoại, 7 đêm, đo khung hình) | `tests/e2e/` |
| GDD, kiến trúc, dữ liệu, asset, phiếu playtest | `docs/` |

Đường dẫn file game, cách chơi và web chưa đổi gì.

## Phase C1: Chuyển sang module và Vite ✅ (đã lên web)

1. Mỗi file `src/*.js` thành ES module (`export` / `import`), thứ tự nạp do `import` quyết định.
2. `index.html` chỉ nạp `src/main.js`.
3. `assets/`, `manifest.webmanifest`, `robots.txt` chuyển vào `public/` (địa chỉ trên web giữ nguyên).
4. `npm run build` ra thư mục `dist/`; `vercel.json` khai báo build.
5. Bộ thử cốt truyện và unit đọc module trực tiếp, bỏ cách `new Function`.

**Đổi với bạn:** không bấm đúp `index.html` để chơi được nữa; chạy `npm run dev` rồi mở http://localhost:5179.
**Rủi ro:** lần đẩy đầu tiên Vercel đổi sang build. Đề xuất đẩy lên nhánh phụ trước để Vercel tạo bản xem thử, chơi được rồi mới gộp vào `main`.

## Phase B1: Random có seed ✅ (đã làm)

1. `src/logic/rng.js`: random có seed (mulberry32).
2. Mọi random ảnh hưởng lối chơi (mật mã, xáo thứ tự, phản diện chọn đường, nín thở) dùng hàm này. Mưa, nhiễu hình vẫn random thường.
3. `?seed=123` trên địa chỉ: chơi lại đúng một lượt. Bảng debug hiện seed đang dùng.
4. Test: cùng seed thì cùng mật mã; e2e chạy với seed cố định.

## Phase B2: Số liệu ra JSON ✅ (đã làm)

1. `src/data/balance.json`: độ khó, tốc độ, nín thở, lượt mới, trọng số xếp hạng (bảng ở [DATA.md](DATA.md)).
2. Test kiểm ràng buộc: số bước đuổi nằm giữa chạy và đi bộ; mức Vừa gục sau đúng 3 đòn; khó hơn thì không dễ hơn ở bất kỳ chỉ số nào.
3. Chỉnh độ khó sau playtest chỉ cần sửa JSON.

## Phase C2: Tách engine.js theo từng hệ ✅ (đã làm: engine 4570 → 2218 dòng, 6 module logic thuần, 11 module hệ và giao diện)

Mỗi lần tách một phần, theo thứ tự ít dính nhau trước:

| Bước | Tách ra | Logic thuần có test |
|---|---|---|
| 1 | `audio/` âm thanh, nhạc | |
| 2 | `ui/` menu, cài đặt, hướng dẫn, cuộc gọi mở đầu | |
| 3 | `systems/breath.js` nín thở | Chấm trúng trượt, độ khó tăng dần |
| 4 | `ui/touch.js` điều khiển cảm ứng | Hướng cần gạt |
| 5 | `core/save.js` lưu, xếp hạng | Điểm và hạng |
| 6 | `systems/vision.js` tầm nhìn, bóng tối | Tường chắn ánh sáng |
| 7 | `systems/foes.js` phản diện | Máu mất, tốc độ, nhìn thấy |
| 8 | `core/` phần còn lại: vòng lặp, nhập phím, cắt cảnh | |

Trạng thái dùng chung (người chơi, bản đồ, phản diện) gom vào một đối tượng `game` mà các hệ cùng đọc.

## Phase C3: Phát hành

- Vite thêm mã vào tên file: người chơi luôn nhận bản mới, hết cảnh dính bản cũ.
- Kiểm thêm trình duyệt: ✅ Edge (33 bài thử qua, `BROWSER=msedge`). Còn Firefox, Safari, một điện thoại Android và một iPhone thật: cần bạn thử tay.
- Bản chính thức khi phiếu playtest đạt AC11, AC12 trong [GDD](GDD.md).

## Ước lượng

| Phase | Công | Rủi ro hỏng game |
|---|---|---|
| C1 | vừa | vừa (đổi cách nạp file, đổi cách deploy) |
| B1 | nhỏ | thấp |
| B2 | nhỏ | thấp |
| C2 | lớn, chia 8 lần | vừa: test phủ cốt truyện và luồng chính, nhưng cảm giác chơi chỉ người chơi thử mới thấy |
| C3 | nhỏ | thấp |
