# Asset

## Ngân sách

| Loại | Giới hạn | Hiện tại |
|---|---|---|
| Tổng tải lần đầu (nén) | < 5 MB | khoảng 2,7 MB |
| Mỗi ảnh chân dung | < 300 KB | lớn nhất 245 KB |
| Mã JS sau đóng gói | < 400 KB | 296 KB (gửi đi nén còn 112 KB) |
| Âm thanh | 0 file | tạo bằng Web Audio |
| Phông chữ | 0 file | dùng phông có sẵn trong máy |

## Danh sách

| Thư mục | File | Kích thước, định dạng | Ghi chú |
|---|---|---|---|
| `public/assets/anh/` | 16 ảnh chân dung bạn bè (`an`, `dung`, `duyanh`, `hung`, `huy`, `loc`, `long`, `namphuc`, `nguyen`, `nhien`, `phat`, `phu`, `sy`, `tdung`, `triet`, `vyan`) | PNG, 40–245 KB | Bạn bè đã đồng ý. **Không thêm ảnh hay tên thật của thầy cô** |
| `public/assets/icons/` | `icon-180`, `icon-192`, `icon-512` | PNG vuông | Biểu tượng màn hình chính, chữ 7 đỏ |
| `readme/` | banner.svg, 5 ảnh chụp game | SVG, JPG | Chỉ cho README, game không tải |
| (trong code) | Nhân vật, đồ vật, bản đồ | Vẽ bằng cọ ở `src/world/brush.js`: người ở `people.js`, quái ở `monsters.js`, đồ ở `furniture.js`, phòng ở `rooms.js`, đường, sông, mái nhà ở `outside.js` | Không có file ảnh. Ngoại hình từng người khai báo ở `CAST` trong `sprites.js` |
| (trong code) | Trang chủ | 480 x 312 phóng gấp đôi, `src/ui/titlescene.js` | Dãy trường là hư cấu, không ghi tên trường thật |
| (trong code) | Biểu tượng giao diện | Lưới chữ 12 x 12 trong `src/ui/icons.js` | Emoji mới trong chữ thì vẽ thêm hình vào `ART`, chưa vẽ thì hiện emoji của máy |

## Quy ước

- Tên file: chữ thường, không dấu, không khoảng trắng (`duyanh.png`).
- Ảnh có hai người thì ghép một file, cắt bằng `background-position` (`namphuc`, `vyan`).
- Thêm ảnh chân dung: thêm vào `PHOTOS` trong engine và `SPEAKERS` trong story.
- Ảnh mới phải nén dưới 300 KB trước khi thêm.
