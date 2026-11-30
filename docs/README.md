# Tài liệu phát triển

Theo quy trình làm web game: GDD → kiến trúc → dữ liệu → asset → kế hoạch → code → test → playtest.

| File | Nội dung |
|---|---|
| [GDD.md](GDD.md) | Ý tưởng, vòng lặp chơi, cơ chế, thắng thua, điều khiển, tiêu chí nghiệm thu |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Cấu trúc code hiện tại và mục tiêu, các lệnh |
| [DATA.md](DATA.md) | Bảng cân bằng, cấu trúc bản lưu |
| [ASSETS.md](ASSETS.md) | Ảnh, biểu tượng, ngân sách dung lượng |
| [PLAN.md](PLAN.md) | Kế hoạch từng phase |
| [PLAYTEST.md](PLAYTEST.md) | Phiếu cho người chơi thử |

Repo này công khai: không đưa đáp án câu đố, lời giải cốt truyện, ảnh hay tên thật của thầy cô vào đây.

## Chạy và test

Cần Node 22.12 trở lên (bản LTS 22 hoặc 24). Lần đầu: `npm install`.

```
npm run dev          # chơi ở http://localhost:5179
npm test             # unit + cốt truyện
npm run test:e2e     # mở Chrome thật, thử máy tính và điện thoại
```
