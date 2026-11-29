# GDD: Sông Hàn, Bảy Đêm

> Tài liệu thiết kế game. Không có đáp án câu đố, không có lời giải cốt truyện: repo này công khai.
> Số liệu cân bằng xem [DATA.md](DATA.md).

## 1. Ý tưởng

| | |
|---|---|
| Thể loại | Trinh thám, kinh dị, sinh tồn 2D nhìn từ trên xuống |
| Người chơi | Khoảng 18 tuổi, chơi một mình, trên máy tính hoặc điện thoại cầm ngang |
| Một câu | Huy mơ đi mơ lại đêm Nhiên mất tích. Mỗi đêm phải tìm manh mối, trốn thứ đang điểm danh trong bóng tối, để tỉnh dậy kịp cứu bạn. |
| Thời lượng | Khoảng 1 đến 2 giờ cho một lượt (chưa đo với người chơi thật) |
| Nền tảng | Trình duyệt, không cần cài. Mở web là chơi |
| Khác Nobihaza | Không có súng. Đối đầu bằng trốn, đèn pin, đánh lạc hướng. Nặng phần điều tra và trình chứng cứ |

## 2. Vòng lặp chính (core loop)

```
Đèn còn sáng: hỏi chuyện, nhặt manh mối, giải câu đố ban ngày
      ↓ đủ manh mối
Trời tối (tự lưu): phản diện thức dậy, đi tuần
      ↓
Trốn, chạy, rọi đèn, ném lon  ⇄  giải đố trong lúc bị săn
      ↓
Cao trào của đêm (điểm danh, cuộc gọi 23:17, đối chất...)
      ↓
Tỉnh dậy ở đêm sau, mang theo chứng cứ
```

Vòng lặp nhỏ trong lúc bị săn: **nghe tim đập, nhìn radar → chọn trốn hay chạy → nín thở khi bị lục → đi tiếp**.

## 3. Cơ chế

| Cơ chế | Mô tả ngắn |
|---|---|
| Di chuyển | Theo ô. Đi bộ, chạy (tốn thể lực), đi lùi (gặp Bóng trong gương) |
| Máu | 100. Mỗi đòn mất theo độ khó. Từ 40 trở xuống: đi chậm, viền đỏ |
| Thể lực | Chạy tốn, đứng yên hồi nhanh hơn đi |
| Đèn pin | Rọi làm phản diện choáng, tốn 25 pin. Phản diện có thể tắt đèn của bạn |
| Trốn | Đứng cạnh tủ, bàn, bụi cây rồi bấm E. Bị lục thì phải qua một trò nín thở |
| Nín thở | Ngẫu nhiên một trong ba: thanh lực, vòng củ hành, mũi tên |
| Lon | Ném ra để dụ phản diện đi chỗ khác |
| Radar | Chấm màu cho từng loại phản diện trong vòng 14 ô |
| Bạn đồng hành | Có kỹ năng riêng, có thể bị kéo đi; còn 25 giây để cứu lại |
| Điều tra | Sổ tay, hồ sơ chứng cứ, ghép đồ, trình chứng cứ khi đối chất, lòng tin 0 đến 10 |
| Câu đố | Đáp án đổi mỗi lượt chơi |
| Lưu | Máy tính trong phòng (tốn đĩa lưu), tự lưu khi trời tối và trước đoạn khó |

**Phản diện:** Kẻ Điểm Danh, Tiếng gõ, Bóng trong gương, một người đi tuần cầm đèn. Mỗi loại một cách đối phó (xem Hướng dẫn trong game).

## 4. Thắng, thua

| | Điều kiện |
|---|---|
| Thua một lần | Hết máu, chọn sai ở tình huống chết người, hết giờ ở đoạn tính giờ, bị người đi tuần thấy |
| Sau khi thua | Chơi lại từ điểm lưu gần nhất; số lần chết bị trừ điểm xếp hạng |
| Kết thúc | 4 kết. Kết thật cần làm đủ việc ở cả 7 đêm (trang sổ, đối chất, cứu người, không mất bạn) |
| Xếp hạng | S, A, B, C theo số lần chết, số lần lưu, tài liệu tìm được, thời gian, phòng bí mật |

## 5. Điều khiển

| Việc | Máy tính | Điện thoại |
|---|---|---|
| Đi | Mũi tên / WASD | Cần gạt nổi nửa trái |
| Chạy | Giữ Shift | Kéo cần gạt xa hết cỡ |
| Làm mọi việc | E / Space | Nút to góc phải |
| Dùng đồ | 1 đến 4 chọn, F dùng | Chạm ô đồ, nút Dùng |
| Túi, sổ, bản đồ | I, N, M | Thanh trên |
| Tạm dừng | Esc | ☰ |

## 6. Tiến trình

- 7 đêm, mỗi đêm một nơi chính trong trường và một kiểu đe dọa mới.
- Đêm càng về sau phản diện đi tuần càng nhanh; từ đêm 5 trò nín thở cần trúng thêm một lần (mức Vừa).
- 3 mức độ khó: Dễ, Vừa, Ác mộng (đổi hình phản diện, lực đánh, tốc độ, chiêu).
- Sau khi phá đảo: New Game+ (giữ trang sổ, tài liệu), thử thách Ác mộng không lưu, chọn đêm, phòng ảnh.

## 7. Tiêu chí nghiệm thu (đo được)

Mỗi dòng có bài test tự động ghi ở cột cuối. Dòng ghi "tay" là phải chơi thử.

| # | Tiêu chí | Test |
|---|---|---|
| AC1 | Trang chủ mở được, không lỗi trong console, trên máy tính và điện thoại | e2e |
| AC2 | Chơi mới: cuộc gọi mở đầu, bỏ qua được, vào Đêm 1, Esc mở bảng tạm dừng | e2e |
| AC3 | Đêm 1 đến 7 đều vào được qua lối nhảy đêm, không lỗi | e2e |
| AC4 | Đủ 4 kết thúc đạt được; mọi nhánh lựa chọn đi tới cuối | story |
| AC5 | Thua ở bất kỳ đêm nào thì chơi lại từ điểm lưu, không kẹt | story |
| AC6 | Mật mã mỗi lượt khác nhau và luôn giải được | unit, story |
| AC7 | Mức Vừa: gục sau 3 đòn (34 máu mỗi đòn) | unit (sau Phase B2) |
| AC8 | Đi bộ chậm hơn phản diện đang đuổi, chạy thì nhanh hơn, ở cả 3 mức | unit (sau Phase B2) |
| AC9 | Trung bình dưới 17 ms mỗi khung (60 fps) trên laptop tầm trung, kể cả đêm 6, 7 | e2e đo, tay xác nhận |
| AC10 | Điện thoại cầm ngang: khung kín bề ngang, có cần gạt và nút | e2e |
| AC11 | Người chơi mới không cần hỏi vẫn biết trốn và chạy ở Đêm 1 | tay (playtest) |
| AC12 | Ít nhất 3 trên 5 người chơi thử thấy sợ ở Đêm 1 | tay (playtest) |
