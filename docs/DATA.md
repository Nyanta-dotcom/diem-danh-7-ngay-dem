# Dữ liệu game

> Mọi số dưới đây nằm trong [`src/data/balance.json`](../src/data/balance.json) (từ Phase B2). Sửa ở đó rồi chạy `npm test`: [tests/unit/balance.test.js](../tests/unit/balance.test.js) báo ngay nếu vi phạm ràng buộc. 

## Độ khó phản diện

Khóa: `tiers`. Thời gian tính bằng ms; "bước" là ms mỗi ô (nhỏ = nhanh).

| Khóa | Ý nghĩa | Dễ | Vừa | Ác mộng |
|---|---|---|---|---|
| dmg | Máu mất mỗi đòn | 25 | 34 | 50 |
| ke, blind, mirror | Bước khi đang đuổi | 140 | 135 | 128 |
| patrol | Bước khi đi tuần | 700 | 600 | 480 |
| sight | Tầm nhìn (ô) | 5 | 6 | 7 |
| memory | Đuổi dai bao lâu | 6000 | 8000 | 11000 |
| delay | Bao lâu sau khi tối thì xuất hiện | 7000 | 5500 | 3500 |
| snuff / snuffEvery | Tắt đèn bao lâu / bao lâu một lần | 2500 / 22000 | 3500 / 15000 | 4500 / 10000 |
| lunge | Hồi chiêu lao tới (0 = không có) | 0 | 9000 | 5500 |
| guard | Bước người đi tuần | 500 | 440 | 370 |
| eye | Tầm đèn người đi tuần (ô) | 4 | 5 | 6 |
| block | Có chặn đường | không | có | có |

Hệ số theo đêm (`nightSpeed`, chỉ nhân vào bước đi tuần, không nhân lúc đuổi): đêm 1–2 ×1, đêm 3–4 ×0,92, đêm 5–7 ×0,84.

**Ràng buộc:** mọi số bước đuổi phải nằm giữa `RUN_MS` (112) và `WALK_MS` (150): chạy thoát được, đi bộ thì không.

## Người chơi

| Ý nghĩa | Giá trị | Khóa |
|---|---|---|
| Đi bộ / chạy | 150 / 112 ms mỗi ô | `player.walkMs`, `player.runMs` |
| Máu yếu | ≤ 40: đi chậm ×1,2, chạy ×1,08 | `player.weakHp`, `weakWalk`, `weakRun` |
| Sau một đòn được miễn | 1500 ms | `player.hurtCooldownMs` |
| Tốn pin mỗi lần rọi | 25 | `player.flashCost` |
| Lon tối đa | 3 | `player.canMax` |
| Thể lực | chạy −4 mỗi bước; hồi 5/giây khi đi, 9/giây khi đứng; hết thì chờ tới 30 | `player.stamina*` |
| Giờ giải đố trong đêm | Dễ 120, Vừa 75, Ác mộng 50 giây | `puzzleSeconds` |
| Bắt đầu lượt | máu 100, pin 50, thuốc 1, lon 1, đĩa lưu 2, lòng tin 5 | `newRun` |

## Nín thở

Khóa: `breath` (cần trúng thêm 1 từ đêm ghi ở `breathHarderFromNight`; lục hụt rồi thì `recheckMs` = 30000 ms sau mới lục lại được chỗ đó). `half`: nửa bề rộng vùng xanh (vòng tròn tính theo cả vòng), đầu → cuối; `ms`: vạch chạy hết thanh, hoặc chấm chạy hết một vòng.

| | Dễ | Vừa | Ác mộng |
|---|---|---|---|
| Cần trúng / được sai | 3 / 2 | 3 / 1 (từ đêm 5 cần 4) | 4 / 1 |
| Chuẩn bị, giới hạn (ms) | 900, 30000 | 800, 22000 | 700, 20000 |
| Thanh lực half, ms | .15→.11, 1500→1200 | .13→.09, 1250→950 | .11→.07, 1000→800 |
| Vòng củ hành half, ms | .10→.07, 2100→1600 | .085→.06, 1750→1350 | .07→.05, 1500→1150 |
| Mũi tên: độ dài, ms mỗi mũi | 3,4,5 · 900 | 4,5,6,7 · 650 | 5,6,7,8 · 500 |

## Xếp hạng

Khóa: `rank`, công thức ở `src/logic/rank.js`.

```
điểm = 100 − 5 × chết − 3 × lần lưu + 4 × tài liệu + 10 (kết 1) + 10 (phòng bí mật)
       − (phút chơi quá 60) / 2   (+15 nếu Ác mộng)
S ≥ 100, A ≥ 85, B ≥ 70, còn lại C
```

## Bản lưu (localStorage)

| Khóa | Nội dung |
|---|---|
| `songhan-bay-dem` | `{ chapter: 0..6, stage: số điểm lưu trong đêm, state }` |
| `songhan-bay-dem-phadao` | Đã phá đảo: `{ endings: [1..4], pages, docs, best: 'S'..'C' }` |
| `songhan-bay-dem-cacdem` | Trạng thái đầu từng đêm, cho mục Chọn đêm |
| `songhan-cai-dat` | Cài đặt: âm thanh, âm lượng, tốc độ chữ, độ khó, tự toàn màn hình |
| `songhan-am-thanh` | `on` / `off` |
| `songhan-ios-help` | Đã xem hướng dẫn cài trên iPhone |
| `songhan-debug` | Bật tắt nút debug trên web |
| `songhan-jump` (sessionStorage) | Nhảy đêm bằng debug, xóa ngay sau khi dùng |

`state` (một lượt chơi), các trường chính:

| Trường | Kiểu | Ghi chú |
|---|---|---|
| seed | số 32 bit | Quyết định mật mã và các lựa chọn ngẫu nhiên. `?seed=số` trên địa chỉ để chơi lại đúng lượt; bảng debug hiện seed |
| codes | object | Mật mã của lượt này (sinh từ seed) |
| hp, battery | số | 0..100 |
| items | `{ med, can }` | Thuốc, lon |
| inv, box | mảng id | Túi đồ (giới hạn `BAG`), rương |
| clues, evidence, files, docs, pages, notes | mảng | Hồ sơ, chứng cứ, tài liệu, trang sổ 1..7, sổ tay |
| trust | 0..10 | Lòng tin |
| flags | object | Lựa chọn cốt truyện, kết thúc |
| saves, savesUsed, deaths, playMs | số | Đĩa còn lại và số liệu xếp hạng |
| lost | mảng tên | Bạn đồng hành đã mất |
| mode | `normal` / `nightmare` | |

**Quy tắc:** thêm trường mới thì phải có giá trị mặc định khi đọc bản lưu cũ (game đã làm vậy với `codes` và `clues`).
