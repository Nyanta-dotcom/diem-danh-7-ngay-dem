<p align="center">
  <a href="https://diem-danh-7-ngay-dem.vercel.app"><img src="readme/banner.svg" alt="Sông Hàn: Bảy Đêm" width="100%"></a>
</p>

<p align="center">
  <a href="https://diem-danh-7-ngay-dem.vercel.app"><img src="https://img.shields.io/badge/%E2%96%B6_CH%C6%A0I_NGAY-kh%C3%B4ng_c%E1%BA%A7n_c%C3%A0i-b3121a?style=for-the-badge" alt="Chơi ngay, không cần cài"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/m%C3%A1y_t%C3%ADnh_%2B_%C4%91i%E1%BB%87n_tho%E1%BA%A1i-22c55e" alt="Máy tính và điện thoại">
  <img src="https://img.shields.io/badge/ti%E1%BA%BFng_Vi%E1%BB%87t-100%25-f59e0b" alt="Tiếng Việt">
  <img src="https://img.shields.io/badge/JavaScript-thu%E1%BA%A7n-f7df1e?logo=javascript&logoColor=black" alt="JavaScript thuần">
  <img src="https://img.shields.io/badge/th%C6%B0_vi%E1%BB%87n-0-19233f" alt="Không dùng thư viện">
</p>

<p align="center">
  <a href="#cot-truyen">Cốt truyện</a> ·
  <a href="#vong-choi">Vòng chơi</a> ·
  <a href="#ke-di-san">Những kẻ đi săn</a> ·
  <a href="#co-gi">Có gì trong game</a> ·
  <a href="#dieu-khien">Điều khiển</a> ·
  <a href="#meo">Mẹo sống sót</a> ·
  <a href="#ky-thuat">Kỹ thuật</a>
</p>

<p align="center"><b>Game trinh thám kinh dị 2D pixel.</b> Lúc đèn còn sáng thì dò manh mối. Đèn tắt thì trốn thứ đang đi tìm người vắng mặt.</p>

<table>
  <tr>
    <td width="50%"><img src="readme/ngay.jpg" alt="Sân trường lúc đèn còn sáng, phía trên là cổng trường"><br><p align="center">💡 <b>Đèn còn sáng:</b> đi khắp trường, hỏi chuyện, tìm manh mối</p></td>
    <td width="50%"><img src="readme/dem.jpg" alt="Ban đêm, một bóng cao gầy đứng trong quầng đèn"><br><p align="center">🌙 <b>Trời tối:</b> chỉ thấy quanh mình, nhìn radar mà tránh</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="readme/nin-tho.jpg" alt="Trò nín thở vòng củ hành"><br><p align="center">😶 <b>Nín thở:</b> nó đang đứng ngay ngoài chỗ trốn</p></td>
    <td width="50%"><img src="readme/dien-thoai.jpg" alt="Chơi trên điện thoại với cần gạt và nút cảm ứng"><br><p align="center">📱 <b>Điện thoại:</b> cần gạt nổi, nút to, kín màn hình</p></td>
  </tr>
</table>

> 🎧 Nên đeo tai nghe. Mọi tình tiết đều là hư cấu, không phản ánh con người ngoài đời.

<a id="cot-truyen"></a>

## 📖 Cốt truyện

**Sông Hàn, 14/11.** 23:17, Nhiên gọi. Không ai bắt máy, chỉ còn một lời nhắn thoại đứt quãng.

Rồi Huy tỉnh dậy giữa lớp học và nhận ra đây là đêm Nhiên mất tích, đêm mà Huy vẫn mơ lại mãi. Trên bục giảng có một cuốn sổ điểm danh ghi năm **2010**. Dòng cuối còn một cái tên chưa ai đánh dấu.

Đêm nào cũng mưa. Đêm nào cũng có một người vắng mặt. Và **Kẻ Điểm Danh** chưa gọi xong tên.

Bạn có **bảy đêm**.

<a id="vong-choi"></a>

## 🔁 Vòng chơi

```mermaid
flowchart LR
  A["💡 Đèn còn sáng<br/>hỏi chuyện, tìm manh mối"] --> B["🌙 Trời tối<br/>quái thức, người đi trốn"]
  B --> C["🧩 Giải đố có giờ đếm<br/>vừa giải vừa nghe tiếng chân"]
  C --> D{"Đủ bảy đêm?"}
  D -- "Chưa" --> A
  D -- "Rồi" --> E["🏁 Một trong bốn kết thúc"]
```

<a id="ke-di-san"></a>

## 👁️ Những kẻ đi săn

<img src="readme/hu.jpg" alt="Gương mặt đeo mặt nạ nứt lao tới" align="right" width="300">

Mắt chúng **không sáng trong bóng tối**. Muốn biết chúng ở đâu, hãy nhìn radar.

| Radar | Kẻ | Nó tìm bạn bằng | Cách thoát |
| :---: | :--- | :--- | :--- |
| 🔴 | **Kẻ Điểm Danh** | mắt và tiếng chạy | trốn, rọi đèn |
| 🟣 | **Tiếng gõ** | tai, vì không có mắt | đừng chạy, đứng im |
| 🔵 | **Bóng trong gương** | lúc bạn quay lưng | nhìn thẳng, đi lùi |
| 🟧 | **Người đi tuần** | ánh đèn của ông ta | nghe chìa khóa leng keng thì nấp |

Vòng đỏ lan quanh chấm nghĩa là **nó đã thấy bạn**.

<br clear="right">

<a id="co-gi"></a>

## 🎮 Có gì trong game

| | |
| :--- | :--- |
| 🗺️ **Cả trường là một bản đồ** | đi liền mạch từ cổng qua sân, hành lang, ra sân sau; có lối tắt phải tự mở |
| 🫁 **Ba trò nín thở ngẫu nhiên** | thanh lực, vòng củ hành, bấm mũi tên |
| 🔦 **Sinh tồn** | máu, thể lực, pin đèn, thuốc, lon rỗng để ném dụ quái |
| 🔍 **Điều tra thật sự** | đồ lấp lánh, sổ tay, hồ sơ, ghép đồ, trình chứng cứ, lòng tin |
| 👥 **Bạn đồng hành** | mỗi người một kỹ năng, và bạn có thể mất họ |
| 🔄 **Đổi vai** | có đoạn không đèn, chỉ nhìn bằng tiếng động |
| 🎬 **Cắt cảnh và cảnh chết** | máy quay lia, sấm chớp; chết theo đúng tình huống |
| 🏆 **Chơi lại** | 4 kết thúc (1 bí mật), xếp hạng, New Game+, thử thách Ác mộng, phòng ảnh |
| ⚙️ **Tùy chỉnh** | ba độ khó, âm lượng, tốc độ chữ, nhiễu hạt |

<p align="center">
  <img src="readme/ban-do.jpg" alt="Bản đồ trường: sông Hàn và đường Bến Sông bên trái, đường Hoa Phượng phía trên, chín khu của trường" width="660">
</p>

<a id="dieu-khien"></a>

## 🕹️ Điều khiển

### 💻 Máy tính

| Phím | Chức năng |
| :--- | :--- |
| <kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd> hoặc <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> | Di chuyển (bấm chuột vào ô kề cũng được) |
| <kbd>Shift</kbd> | Chạy |
| <kbd>E</kbd> / <kbd>Space</kbd> | Một nút cho mọi việc: xem, nhặt, nói chuyện, trốn |
| <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> rồi <kbd>F</kbd> | Chọn đèn, thuốc, lon, bạn đồng hành rồi dùng |
| <kbd>I</kbd> | Túi đồ, sổ tay, bản đồ |
| <kbd>C</kbd> (giữ) | Đi lùi |
| <kbd>Esc</kbd> | Đóng bảng, tạm dừng |
| <kbd>V</kbd> | Bật / tắt âm thanh |

### 📱 Điện thoại (cầm ngang)

| Thao tác | Chức năng |
| :--- | :--- |
| Đặt ngón ở nửa trái rồi kéo | Đi theo hướng kéo, kéo xa hết cỡ là chạy |
| **Nút to** góc phải dưới | Đổi chữ theo việc làm được: Xem, Nhặt, Trốn, Nói chuyện... |
| Chạm ô đồ rồi **Dùng** | Đèn, thuốc, lon, kỹ năng bạn |
| **☰** | Tạm dừng |
| Thanh trên | Túi đồ, sổ tay, bản đồ, âm thanh |

<details>
<summary><b>Chơi toàn màn hình trên Android và iPhone</b></summary>

<br>

- **Android:** chạm vào màn hình là vào toàn màn hình và tự khóa chiều ngang.
- **iPhone:** mở bằng Safari, bấm **Chia sẻ → Thêm vào MH chính**, rồi mở game từ biểu tượng chữ **7** đỏ.
- Bản lưu trong biểu tượng tách riêng với bản lưu trong Safari, nên cài **trước khi chơi**.
- Đang ở trong Zalo hay Messenger thì mở bằng trình duyệt trước.

</details>

<a id="meo"></a>

## 🩸 Mẹo sống sót

1. Chạy là gây tiếng động. Chỉ chạy khi thật sự cần.
2. Nghe chùm chìa leng keng thì nấp ngay.
3. **Phòng y tế** là chỗ quái không vào được.
4. Đang giải đố giữa đêm mà nghe tiếng chân thì đóng bảng, trốn trước.
5. Lưu game ở máy tính trong phòng, và tiết kiệm đĩa lưu.
6. Đọc kỹ giấy tờ. Lời đồn và lời dặn đều có ích.

<a id="ky-thuat"></a>

## 🛠️ Dành cho người tò mò

> ⚠️ Mã nguồn chứa toàn bộ cốt truyện và đáp án. Muốn chơi cho trọn thì đừng mở `src/story/` và `tests/story/` trước.

<details>
<summary><b>Điểm nhấn kỹ thuật</b></summary>

<br>

- **Không thư viện lúc chạy:** HTML, CSS và JavaScript thuần; Vite chỉ dùng để chạy thử và đóng gói.
- **Hình pixel vẽ bằng code:** nhân vật (tám khung bước), quái, đồ vật, bản đồ và cả trang chủ sinh trong `src/world/` và `src/ui/titlescene.js`; chỉ ảnh chân dung trong hội thoại là file ảnh.
- **Âm thanh tổng hợp bằng Web Audio API:** mưa, nhạc, tiếng gõ, tiếng thở, tiếng hét; không có file âm thanh nào.
- **Ánh sáng thật từng phòng:** mỗi bóng đèn một vệt sáng bị tường chắn, nướng sẵn nên không tốn máy; đèn chập chờn, mưa sáng lên khi qua đèn, sàn ướt phản chiếu.
- **Bóng đêm có tầm nhìn:** dò tia để tường chắn sáng, phòng bên kia tường vẫn tối; đèn pin làm bàn ghế đổ bóng.
- **Quái biết tìm đường** và phản ứng theo tầm nhìn, tiếng động.
- **Chạy theo thời gian thật:** hiệu ứng giống nhau trên màn 60 Hz và 144 Hz.
- **Điện thoại:** khung nới theo tỉ lệ từng máy, chừa tai thỏ, cài được lên màn hình chính.
- **Lưu game** ngay trong trình duyệt, không cần tài khoản.
- **Chơi lại đúng một lượt:** thêm `?seed=số` vào địa chỉ là ra cùng mật mã, cùng lựa chọn ngẫu nhiên.
- **Số cân bằng** nằm trong `src/data/balance.json`, có bài thử báo khi sửa sai luật.
- **Bộ thử tự động:** luật chơi, cả bảy đêm, và trình duyệt ở khung máy tính lẫn điện thoại.
- **Deploy:** Vercel, trang tĩnh.

</details>

### 📂 Cấu trúc dự án

```text
diem-danh-7-ngay-dem/
├── index.html                # Khung trang: canvas game, thanh trên, hộp thoại
├── css/
│   └── style.css             # Toàn bộ giao diện: menu, bảng, nút cảm ứng
├── src/
│   ├── main.js               # Điểm vào, Vite đóng gói từ đây
│   ├── core/                 # engine.js (vòng lặp, phím, bản đồ, cắt cảnh), cài đặt, lưu game
│   ├── logic/                # Luật thuần có bài thử: seed, xếp hạng, nín thở, tầm nhìn, phản diện
│   ├── systems/              # Nín thở, phản diện, bóng đêm, bạn đồng hành, thùng và cầu dao
│   ├── ui/                   # Menu, mở đầu và cảnh chết, sổ tay, bản đồ, thanh đồ, cảm ứng
│   ├── audio/                # Nhạc và tiếng động
│   ├── data/
│   │   └── balance.json      # Mọi số cân bằng
│   ├── story/
│   │   ├── story.js          # Bảy đêm: lời thoại, câu đố, kết thúc
│   │   └── puzzles.js        # Thao tác từng câu đố: ổ khóa, bàn phím, đồng hồ
│   └── world/
│       ├── campus.js         # Ghép các khu thành bản đồ trường
│       ├── sprites.js        # Bảng nhân vật, ghép nền các phòng
│       ├── brush.js          # Cọ điểm ảnh tự đổ khối
│       ├── people.js, monsters.js      # Nhân vật và quái
│       ├── furniture.js, rooms.js      # Đồ vật, chỗ nấp, tường, bàn ghế
│       ├── detail.js, foliage.js       # Cây, xe, vũng nước, vết bẩn
│       ├── outside.js        # Sông Hàn, đường, mái nhà, khung cửa
│       └── lights.js         # Đèn từng phòng
├── public/                   # Chép nguyên lên web
│   ├── assets/anh/           # Ảnh chân dung trong hội thoại
│   ├── assets/icons/         # Biểu tượng cài lên màn hình chính
│   ├── manifest.webmanifest  # Cài game lên màn hình chính điện thoại
│   └── robots.txt            # Dặn máy tìm kiếm không lập chỉ mục
├── tests/                    # unit (Vitest), story (chơi thử bằng máy), e2e (Playwright)
├── docs/                     # GDD, kiến trúc, dữ liệu, asset, kế hoạch, phiếu playtest
├── readme/                   # Ảnh cho trang giới thiệu này
├── vite.config.js            # Đóng gói và chạy thử
└── vercel.json               # Cấu hình deploy trên Vercel
```

<details>
<summary><b>Chạy trên máy</b></summary>

<br>

Cần Node 22.12 trở lên (bản LTS 22 hoặc 24).

```bash
npm install
npm run dev        # chơi ở http://localhost:5179
npm test           # thử logic và cả 7 đêm
npm run test:e2e   # thử trên Chrome: máy tính và điện thoại
npm run build      # đóng gói ra dist/
```

Chi tiết trong [docs/](docs/README.md).

</details>

## 📷 Về ảnh trong game

Ảnh trong thư mục `public/assets/anh/` chỉ dùng cho game này. Không sao chép hay dùng vào việc khác. Ai có mặt trong game muốn gỡ ảnh hoặc tên, hãy báo chủ repo.

---

<p align="center">
  Thiết kế và phát triển bởi <a href="https://github.com/Nyanta-dotcom"><b>@Nyanta-dotcom</b></a><br><br>
  <a href="https://diem-danh-7-ngay-dem.vercel.app"><b>▶ Bắt đầu đêm thứ nhất</b></a>
</p>
