# Design System: Tham quan UMT 360°
**Project ID:** Không có (dự án Next.js nội bộ, không dùng Stitch) · Nguồn sự thật: `design/tokens.json` · Bộ nhận diện: *UMT Items guidelines Jul 2021* (`public/panos/logo-primary.png`)

> Màu trong tài liệu này được đo trực tiếp trên file bộ nhận diện. Khi cần đổi màu, sửa `design/brand-palette.cjs` / `design/tokens.json` rồi chạy `npm run tokens` – không viết mã màu thẳng vào component.

## 1. Visual Theme & Atmosphere

Một chuyến dạo chơi **tươi sáng, thân thiện, kiểu trò chơi hoạt hình** trong khuôn viên trường, khoác lên bộ nhận diện **nghiêm túc và đáng tin cậy** của UMT. Cảnh 3D low-poly mang không khí ngày nắng: sàn gạch kem ấm, cỏ xanh non, cây tròn xanh – cam, bầu trời xanh lơ nhạt dần về chân trời, bóng đổ mềm. Lớp giao diện phủ lên trên thì **tối giản và gọn gàng**: những nút tròn trắng nổi nhẹ ở góc màn hình, nhãn hình viên thuốc, và một bảng thông tin trắng trượt vào như trang tạp chí.

Hai “tâm trạng” song song:
- **Mô hình 3D** – thoáng, vui, nhiều khoảng trống; giao diện sáng (trắng + xanh UMT) để không lấn át cảnh.
- **Ảnh 360° thật** – điện ảnh, tập trung vào ảnh; giao diện dạng kính mờ xanh đêm sẫm để chữ nổi trên mọi bức ảnh.

Tinh thần chung: *“Ít nút, chữ to, một màu nhấn”* – màu đỏ UMT chỉ dành cho hành động quan trọng nhất trên màn hình.

## 2. Color Palette & Roles

### Ba màu nhận diện (bất biến)
| Tên mô tả | Mã màu | Pantone | Vai trò |
|---|---|---|---|
| **Xanh UMT sâu thẳm** (Deep Institutional Navy) | `#1E376C` (RGB 30 55 108) | 288C | Màu thương hiệu chính: nhãn khối nhà, viền chấm bản đồ, viền nhãn điểm tham quan, chữ trên nền sáng có tính nhận diện. Nền mặc định của logo. |
| **Đỏ UMT rực rỡ** (Signal Crimson Red) | `#ED1B30` (RGB 237 27 48) | 185 CP | Màu nhấn duy nhất: nút hành động chính (“Xem ảnh 360°”), mục đang chọn, chấm vị trí của bạn, nút chuyển trạm trong ảnh 360°, viền đỏ chạy quanh khối nhà 3D. |
| **Cyan UMT trong trẻo** (Clear Sky Cyan) | `#53C8E9` (RGB 83 200 233) | 2198 CP | Màu điểm xuyết tươi vui: vòng sáng dưới chân điểm tham quan, nền bầu trời màn hình bản đồ. **Không dùng làm màu chữ** (tương phản chỉ 1.9:1 trên nền trắng). |

> Guideline ghi HEX `#002D74` cho xanh 288C – đó là mã quy đổi Pantone cho **in ấn**. Trên màn hình dùng đúng giá trị RGB của guideline và của chính file logo: `#1E376C`.

### Màu chữ & nền (dẫn xuất từ guideline)
| Tên mô tả | Mã màu | Vai trò |
|---|---|---|
| **Mực xanh đêm** (Midnight Ink) | `#1D2456` | Chữ chính, tiêu đề – đúng màu chữ tiêu đề trong guideline (14.6:1). |
| **Xám than chì guideline** (Graphite Gray) | `#59595B` | Chữ phụ, mô tả, chú thích (7.0:1). |
| **Xám đá** | `#434344` | Chữ phụ cần đậm hơn. |
| **Xám bạc** | `#ACACAD` | Chỉ cho chữ trang trí / trạng thái vô hiệu. |
| **Trắng tinh** | `#FFFFFF` | Bề mặt bảng, nút tròn, nhãn viên thuốc. |
| **Trắng sữa / Xám khói** | `#F8F8F8` / `#F2F2F2` | Nền hover, nền ô phụ. |
| **Đường kẻ nhẹ / đậm** | `#E4E4E5` / `#CDCDCE` | Viền mảnh, phím hướng dẫn. |
| **Xanh đêm thẳm** (Abyss Navy) | `#091120` | Nền bảng kính mờ trên ảnh 360° (dùng 80–95% độ đục + làm mờ nền). |
| **Đen đêm** | `#03050A` | Nền phía sau ảnh 360°, màn chờ tải. |

### Sắc độ phụ
- **Đỏ đậm nhấn** `#CC1729` – chữ đỏ cỡ nhỏ trên nền trắng (5.6:1) và trạng thái hover của nút đỏ; **đỏ thẫm** `#AB1323` – trạng thái nhấn; **đỏ san hô** `#F25B6A` – chữ đỏ trên nền tối.
- **Xanh sương** `#E0E3EA` – nền nhạt mang sắc thương hiệu.
- **Cyan sương** `#ACE5F4` → **Cyan biển** `#3C90A8` – dải chuyển nền “bầu trời” của màn hình bản đồ.
- **Hổ phách** `#F59E0B` – riêng cho chế độ đo hotspot (công cụ nội bộ).

### Màu cảnh 3D
Sàn gạch kem `#F1EBE1` · tường ngà `#F7F3EC` · gỗ mật ong `#D9A35E` · cỏ non `#9FD36B` · mái vườn xanh `#8FCF6A` · tán cây xanh – cam (`#3FA34D`, `#F39C34`) cho cảm giác nhiệt đới, vui tươi.

### Quy tắc phối
- Mỗi màn hình **chỉ một vùng đỏ nổi bật** (nút CTA hoặc mục đang chọn).
- Chữ trắng trên nền đỏ `#ED1B30` đạt 4.4:1 → chỉ dùng cho chữ **đậm, viết hoa, ≥ 16px** (nút); chữ đỏ cỡ nhỏ dùng `#CC1729`.
- Xanh UMT và đỏ UMT không đặt sát nhau ở diện tích lớn ngang nhau – xanh làm nền/khung, đỏ làm điểm.

## 3. Typography Rules

- **Font:** *Be Vietnam Pro* (Google Fonts, đủ dấu tiếng Việt) – nét hình học, tròn trịa, gần với chữ trong guideline. Dự phòng: Segoe UI, Arial.
- **Tiêu đề bảng thông tin:** cực đậm (800), 30–36px, dòng sát (leading-tight), màu Mực xanh đêm.
- **Nhãn danh mục / nút:** đậm (700–800), **viết hoa toàn bộ**, giãn chữ rộng (tracking-wider) – tạo cảm giác biển báo, dứt khoát. Ví dụ: “TẦNG TRỆT”, “XEM ẢNH 360°”, “MAP VIEW”.
- **Thân văn bản:** thường (400), 16–18px, dòng thoáng (leading-relaxed), màu Xám than chì.
- **Chữ trong cảnh 3D** (tên khối nhà, tên điểm): cực đậm trên viên thuốc trắng viền xanh hoặc viên thuốc xanh UMT chữ trắng – luôn quay mặt về camera.
- **Cỡ nhỏ nhất:** 10–11px chỉ cho nhãn trên sơ đồ; mọi chữ đọc chính ≥ 14px.

## 4. Component Stylings

* **Nút hành động chính (CTA):** khối chữ nhật **bo tròn rộng rãi** (24px), cao ~56px, nền Đỏ UMT, chữ trắng đậm viết hoa, đổ bóng đỏ mờ lan nhẹ bên dưới; hover chuyển Đỏ đậm nhấn. Luôn đi cặp với **nút phụ** cùng kích thước: nền trắng, viền xám nhạt 2px, chữ Mực xanh đêm (“QUAY LẠI”).
* **Nút tròn góc màn hình (HUD):** hình tròn hoàn hảo 48–56px, nền trắng, biểu tượng nét mảnh màu mực, bóng đổ mềm lan rộng; hover phóng nhẹ 5%. Logo đặt trong ô trắng bo góc vừa (12px) ở góc trên trái.
* **Nút “MAP VIEW”:** nửa hình tròn trắng nhô lên từ đáy màn hình, bên trong là ảnh sơ đồ thu nhỏ + chữ “MAP VIEW”; hover nhấc lên 4px.
* **Nhãn viên thuốc (pill):** bo tròn hoàn toàn, nền trắng, chữ đậm viết hoa, bóng mờ nhẹ; trạng thái đang chọn đổi nền Đỏ UMT chữ trắng.
* **Bảng thông tin ảnh thật:** tấm trắng phẳng chiếm ~46% bên phải (toàn màn hình trên điện thoại), **trượt vào từ phải**; ảnh thật tràn viền phía trên tỉ lệ 4:3, dải ảnh nhỏ bo góc 8px (ảnh đang xem có viền đỏ), rồi nhãn danh mục đỏ – tiêu đề lớn – đoạn mô tả – cặp nút. Phần cảnh 3D bên trái được **làm mờ** như kính đục.
* **Bảng kính mờ (trên ảnh 360°):** nền Xanh đêm thẳm 80–95% độ đục + làm mờ hậu cảnh, viền trắng mảnh 15%, bo góc mềm (16px), chữ trắng; mục đang chọn là thanh Đỏ UMT.
* **Thẻ bản đồ:** tấm trắng bo góc lớn (24px), nổi trên nền “bầu trời” chuyển Cyan sương → Cyan → Cyan biển với các đám mây trắng tròn; chấm điểm là vòng tròn trắng viền Xanh UMT 3px, chấm “bạn ở đây” đỏ có mũi tên chỉ hướng.
* **Điểm tham quan (3D):** quả cầu trắng phát sáng có viền xanh mờ, lơ lửng và nhấp nhô nhẹ; dưới chân là vòng Cyan lan tỏa theo nhịp thở; tên điểm trên viên thuốc trắng viền xanh.
* **Nút chuyển trạm (ảnh 360°):** hình tròn Đỏ UMT 44px, viền trắng 2px, quầng sáng đỏ, nảy nhẹ liên tục; nhãn viên thuốc tối phía trên.
* **Ô nhập / biểu mẫu:** hiện chưa có. Nếu thêm: bo góc 12px, nền trắng, viền `#CDCDCE` 1px, viền focus Xanh UMT 2px.
* **Độ sâu & đổ bóng:** giao diện gần như phẳng, dùng **bóng mềm lan rộng, độ đậm thấp** để tách lớp nổi khỏi cảnh; chỉ phần tử màu đỏ có **quầng sáng đỏ** (glow) để hút mắt. Cảnh 3D dùng bóng đổ mềm từ mặt trời chếch Tây Bắc.
* **Chuyển động:** nhanh và nhẹ (150 / 250 / 350ms); bảng trượt vào, nút phóng nhẹ khi hover, điểm sáng “thở”. Tôn trọng chế độ giảm chuyển động của hệ điều hành.

## 5. Layout Principles

- **Toàn màn hình, cảnh là nhân vật chính:** canvas 3D / ảnh 360° tràn viền; giao diện chỉ bám **bốn góc và mép đáy**, chừa trống trung tâm.
- **Vị trí cố định:** logo – góc trên trái; menu / âm thanh – góc trên phải (nút tròn); MAP VIEW – giữa đáy; gợi ý “Nhấn E” – trên MAP VIEW; cần điều khiển ảo – góc dưới trái (điện thoại).
- **Lề an toàn:** 16px trên điện thoại, 24px trên máy tính; khoảng cách giữa các nút tròn 12px.
- **Vùng bấm tối thiểu 44px** cho mọi nút trên thiết bị cảm ứng.
- **Bảng thông tin:** chiều rộng ~46% (tối thiểu 520px) trên máy tính, toàn màn hình trên điện thoại; lề trong 24–40px, nhịp dọc 16 / 24 / 32px.
- **Lớp chồng (z-order):** cảnh → nhãn 3D → HUD → gợi ý → bản đồ / bảng thông tin → ảnh phóng to.
- **Logo:** dùng bản chữ trắng + dấu “+” đỏ – cyan trên nền Xanh UMT, hoặc bản chữ xanh trên nền trắng như guideline; không đổi màu dấu “+”, không đặt logo lên ảnh rối mà không có nền.
