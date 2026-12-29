# Design System: UMT Virtual Tour (Tham quan Ảo 3D & 360°)

**Project ID:** Không có (dự án Next.js nội bộ, không dùng Stitch) · **Nguồn sự thật:** `design/tokens.json` → `npm run tokens` → `app/tokens.css` (+ `tailwind.config.js`) · **Bộ nhận diện:** *UMT Items guidelines Jul 2021* (`public/panos/logo-primary.png`, `logo-secondary.png`, `umt-logo.png`)

> Màu trong tài liệu này được đo trực tiếp trên file bộ nhận diện. Muốn đổi màu: sửa `design/brand-palette.cjs` / `design/tokens.json` rồi chạy `npm run tokens`. **Không viết mã hex hay màu mặc định Tailwind (`bg-black`, `bg-slate-*`, `bg-gray-*`) trong `app/` và `components/`** – chỉ dùng semantic token (mục 6). Trong Three.js đọc token qua `lib/tokens.js`.

## 1. Visual Theme & Atmosphere

Một chuyến dạo **tươi sáng, thân thiện** qua tòa nhà UMT (Tầng 1, Tầng 2 – Phòng Vinh Danh, Lầu 3 – Thư viện & Phòng Lab, Lầu 9 – Hội trường), khoác lên bộ nhận diện **nghiêm túc, đáng tin cậy** của trường.

Ba “tâm trạng” song song:
- **Mô hình 3D (`/`)** – không gian kiến trúc có vật liệu **PBR** (`MeshStandardMaterial`, texture CC0 dùng chung, uv theo mét), tone mapping **Neutral** + phản chiếu môi trường `RoomEnvironment` (`lib/world/renderLook.js`), bóng nắng mềm. Sàn gạch kem, tường ngà, gỗ mật ong ấm, cỏ non, nhân vật hoạt hình dễ thương. Trần/tường gần camera được **cắt (cutaway)** để luôn nhìn rõ người chơi. Máy vẽ bằng CPU (SwiftShader / llvmpipe) tự hạ xuống vật liệu Lambert, bỏ PMREM. Lớp HUD phủ lên **sáng, tối giản**: nút tròn trắng ở góc, nhãn viên thuốc, bảng thông tin trắng.
- **Ảnh 360° thật** – điện ảnh, tập trung vào ảnh; giao diện **kính mờ xanh đêm sẫm** (`bg-overlay/80–95` + blur) để chữ nổi trên mọi bức ảnh.
- **Trang quản trị (`/admin`)** – phong cách **kính lỏng Dashboard V7, màu nhận diện UMT**: thanh bên và thanh trên bằng kính xanh UMT, mục đang chọn màu đỏ UMT, nội dung là tấm nền xanh nhạt chứa các thẻ trắng. Mặc định **giao diện sáng** (có nút chuyển sáng/tối, lưu ở `localStorage: umt_admin_theme_v7`). Bảng màu ghi đè cục bộ trong `.admin-v7` / `.admin-v7.dark` (`app/globals.css`), **không ảnh hưởng tour 3D**. Ảnh nền: đặt file vào `public/admin/`, rồi đổi biến `--admin-backdrop-image` trong `.admin-v7`.

Tinh thần chung của tour: *“Ít nút, chữ to, một màu nhấn”* – Đỏ UMT chỉ dành cho hành động quan trọng nhất trên màn hình.

## 2. Color Palette & Roles

### Ba màu nhận diện (bất biến)
| Tên mô tả | Mã màu | Pantone | Token | Vai trò |
|---|---|---|---|---|
| **Xanh UMT sâu thẳm** (Deep Institutional Navy) | `#1E376C` (RGB 30 55 108) | 288C | `navy.500` → `brand` | Màu thương hiệu: nhãn khối nhà, viền chấm bản đồ, viền nhãn điểm tham quan, focus ring, chữ nhận diện trên nền sáng. |
| **Đỏ UMT rực rỡ** (Signal Crimson Red) | `#ED1B30` (RGB 237 27 48) | 185 CP | `red.500` → `primary` | Màu nhấn duy nhất: nút hành động chính, mục đang chọn, chấm “bạn ở đây”, nút chuyển trạm trong ảnh 360°. |
| **Cyan UMT trong trẻo** (Clear Sky Cyan) | `#53C8E9` (RGB 83 200 233) | 2198 CP | `cyan.500` → `accent` | Điểm xuyết: vòng sáng dưới chân điểm tham quan, nền “bầu trời” bản đồ. **Không dùng làm màu chữ** (1.9:1 trên nền trắng). |

> Guideline ghi HEX `#002D74` cho 288C – đó là mã quy đổi cho **in ấn**. Trên màn hình dùng đúng RGB của guideline và của file logo: `#1E376C`.

### Màu chữ & nền của tour (dẫn xuất từ guideline)
| Tên mô tả | Mã màu | Token semantic | Vai trò |
|---|---|---|---|
| **Mực xanh đêm** (Midnight Ink) | `#1D2456` | `fg` | Chữ chính, tiêu đề (14.6:1). |
| **Xám đá** | `#434344` | `fg-secondary` | Chữ phụ cần đậm. |
| **Xám than chì guideline** | `#59595B` | `fg-muted` | Mô tả, chú thích (7.0:1). |
| **Xám bạc** | `#ACACAD` | `fg-subtle` | Chỉ chữ trang trí / vô hiệu. |
| **Trắng tinh** | `#FFFFFF` | `surface`, `on-overlay`, `primary-foreground` | Bề mặt bảng, nút tròn, chữ trên nền tối/đỏ. |
| **Trắng sữa / Xám khói** | `#F8F8F8` / `#F2F2F2` | `surface-hover` / `surface-muted` | Nền hover, ô phụ. |
| **Đường kẻ nhẹ / đậm** | `#E4E4E5` / `#CDCDCE` | `line` / `line-strong` | Viền mảnh, viền ô nhập. |
| **Xanh sương** | `#E0E3EA` | `brand-subtle` | Nền nhạt mang sắc thương hiệu. |
| **Xanh đêm thẳm** (Abyss Navy) | `#091120` | `overlay` | Bảng kính mờ, nền modal tranh, lightbox (dùng `/75–/95`). |
| **Đen đêm** | `#03050A` | `canvas` | Nền trang, sau ảnh 360°, màn chờ tải. |

### Sắc độ phụ
- `primary-hover` / `primary-strong` **`#CC1729`** – hover nút đỏ và chữ đỏ cỡ nhỏ trên nền trắng (5.6:1); `primary-active` **`#AB1323`** – trạng thái nhấn; `primary-soft` **`#F25B6A`** – chữ đỏ trên nền tối.
- `sky` **`#ACE5F4`** → Cyan **`#53C8E9`** → **`#3C90A8`** – dải chuyển nền “bầu trời” của MAP VIEW.
- `warning` **`#F59E0B`** / `warning-soft` **`#FBBF24`** – chế độ đo hotspot, nút nguy hiểm trong admin.

### Bảng màu trang quản trị (Dashboard V7)
| Vai trò | Sáng (mặc định) | Tối | Token |
|---|---|---|---|
| Nhấn, biểu đồ | `navy-500` | `cyan-400` | `brand` (ghi đè) |
| Mục menu đang chọn | `red-600`, chữ trắng | như sáng | `.admin-nav-active` |
| Nút chính | `navy-ink`, chữ sáng | `navy-50`, chữ sẫm | `fg` / `surface` |
| Thanh bên, thanh trên | kính `navy-500` → `navy-700` | như sáng | `.admin-dark-glass`, `sidebar-fg`, `sidebar-muted` |
| Tấm nền nội dung | `navy-50` → `cyan-100` | `navy-800` → `navy-900` | `.admin-sheet-glass` |
| Thẻ | trắng, trong suốt một phần | `navy-700` | `surface` (ghi đè) |
| Thành công | `emerald-700` | `emerald-400` | `success` (ghi đè) |
| Cảnh báo / nguy hiểm | `ochre-600` / `red-700` | `amber-400` | `warning`, `warning-foreground` |

### Màu cảnh 3D
Token `scene-floor` `#F1EBE1` (sàn gạch kem) · `scene-wall` `#F7F3EC` (tường ngà) · `scene-wood` `#D9A35E` (gỗ mật ong) · `scene-grass` `#9FD36B` (cỏ non). Vật liệu bề mặt cụ thể (`floorTile`, `floorPolished`, `floorWood`, `floorCarpet`, `wallPaint`, `wood`, `glass`, `metal`) do `lib/rooms/surfaces.js` quản lý; sàn/vật liệu có thể đổi từ `/admin`.

### Quy tắc phối
- Mỗi màn hình tour **chỉ một vùng đỏ nổi bật** (nút CTA hoặc mục đang chọn).
- Chữ trắng trên `#ED1B30` đạt 4.4:1 → chỉ cho chữ **đậm, viết hoa, ≥ 16px**; chữ đỏ cỡ nhỏ dùng `text-primary-strong`.
- Xanh UMT làm nền/khung, đỏ làm điểm – không đặt hai màu sát nhau ở diện tích lớn ngang nhau.
- Trong admin, nút chính màu mực sẫm, màu nhấn là xanh lục; Đỏ UMT chỉ dùng cho lỗi và điểm đang chọn trên sơ đồ.

## 3. Typography Rules

- **Font:** *Be Vietnam Pro* (`next/font/google`, subset `latin` + `vietnamese`, weight 400–800, biến `--font-be-vietnam`) – token `primitive.font.sans`, dự phòng Segoe UI, Arial.
- **Tiêu đề bảng thông tin:** cực đậm (800), 30–36px, `leading-tight`, `text-fg`.
- **Nhãn danh mục / nút:** đậm (700–800), **viết hoa toàn bộ**, `tracking-wider` – kiểu biển báo. Ví dụ: “TẦNG 1”, “XEM ẢNH 360°”, “MAP VIEW”.
- **Thân văn bản:** 400, 16–18px, `leading-relaxed`, `text-fg-muted`.
- **Chữ trong cảnh 3D** (tên khối nhà, bảng, băng rôn, biển, menu…): vẽ canvas qua `ctx.text` + `ctx.fitText` để vừa khung, không tràn/không xuống dòng ngoài ý muốn; nhãn UI 3D không chịu tone mapping. Nội dung sửa được từ `/admin` (Sửa phòng → Nội dung).
- **Admin:** nhãn nhóm thanh bên 12px, đậm vừa, viết thường, `text-sidebar-muted`; mục menu 14px.
- **Cỡ nhỏ nhất:** 10–11px chỉ cho nhãn sơ đồ / phụ đề admin; chữ đọc chính ≥ 14px.

## 4. Component Stylings

### Tour 3D (`components/CampusWorld3D.jsx`, `components/world/*`)
* **Nút tròn HUD:** tròn hoàn hảo 48px (`w-12 h-12`) / 56px trên máy tính (`md:w-14`, token `size.hud`), `bg-surface`, icon `lucide-react` nét mảnh màu mực, `shadow-lg`; hover phóng nhẹ. Logo trong ô trắng bo `rounded-control` ở góc trên trái.
* **Nút “MAP VIEW”:** nửa hình tròn trắng nhô lên từ đáy, ảnh sơ đồ thu nhỏ + chữ “MAP VIEW” (`text-xs font-extrabold tracking-wider`); hover nhấc lên 4px. Phím tắt `M`.
* **MAP VIEW (`FloorMap.jsx`):** tab chọn tầng theo `site.floors` (`role="tablist"`, bấm tab = đi thang máy), sơ đồ tầng đang đứng trên thẻ trắng `rounded-card` nổi trên nền bầu trời Cyan; chấm điểm trắng viền `brand` 3px, chấm “bạn ở đây” đỏ có mũi tên hướng.
* **Bảng thang máy (`ElevatorPanel.jsx`):** `bg-surface/95 rounded-card shadow-2xl`, danh sách tầng dạng nút; tầng hiện tại tô `primary`.
* **Bảng tranh triển lãm (`ExhibitPanel.jsx`):** modal giữa màn hình trên nền `bg-overlay/75 backdrop-blur-md`; trên máy tính chia **55% ảnh** (nền `overlay`, nút ảnh trước/tiếp, phóng to) và **45% thông tin** (nền `surface`: nhãn danh mục đỏ – tiêu đề lớn – mô tả – liên kết ngoài qua `safeExternalUrl` – khu **Tương tác** thích / bình luận). Trên điện thoại xếp dọc, ảnh ≤ 44vh. **Lightbox** toàn màn hình `bg-overlay/95`.
* **Bảng điểm thông tin / ảnh thật:** tấm trắng bên phải (toàn màn hình trên điện thoại), trượt vào (`slideIn`), ảnh 4:3 tràn viền, dải ảnh nhỏ bo 8px (ảnh đang xem viền đỏ), cặp nút CTA đỏ “XEM ẢNH 360°” + nút phụ.
* **Nút hành động chính (CTA):** bo `rounded-card` (24px), cao 56px (`component.button-cta.height`), `bg-primary`, chữ trắng đậm viết hoa, hover `bg-primary-hover`; đi cặp nút phụ `bg-surface border-2 border-line text-fg`.
* **Nhãn viên thuốc (pill):** `rounded-full`, `bg-surface`, chữ đậm viết hoa; đang chọn → `bg-primary text-primary-foreground`.
* **Thanh hành trình tự động:** nút “Trạm trước” / “Trạm tiếp theo” tròn trắng, tiêu đề trạm ở giữa.
* **Bảng chọn nhân vật:** `role="dialog"`, thẻ trắng nổi ở đáy, mỗi nhân vật một ô; lựa chọn lưu `localStorage: umt-tour-character`.
* **Ghế ngồi:** gợi ý “Nhấn E – Ngồi xuống”, đứng lên bằng `E` / `Esc` / phím di chuyển.
* **Bảng hiệu năng (`PerfOverlay.jsx`, phím `F`):** thẻ nhỏ ở góc, FPS / draw calls / tam giác / bộ nhớ (`lib/world/perfStats.js`).
* **Điểm tham quan (3D):** quả cầu trắng phát sáng viền xanh, nhấp nhô; vòng `accent` “thở” dưới chân; tên trên viên thuốc trắng viền `brand`.

### Trình xem 360° (`components/VirtualTour.jsx`)
* **Bảng kính mờ:** `bg-overlay/80–95` + blur, viền trắng 15%, `rounded-panel` (16px), chữ `text-on-overlay`; mục đang chọn là thanh `bg-primary`.
* **Nút chuyển trạm:** tròn `bg-primary` 44px, viền trắng 2px, `shadow-glow`, nảy nhẹ liên tục; nhãn viên thuốc tối phía trên.
* **Sơ đồ mini:** chấm đang chọn `shadow-glow-sm`, quạt hướng nhìn xoay theo camera.

### Trang quản trị (`components/admin/*`, lớp dùng chung `components/admin/ui.js`)
* **Sidebar:** `.admin-dark-glass`, chữ `text-sidebar-fg`, mục đang chọn `.admin-nav-active`; nhóm mục: Dashboard, Ảnh trưng bày (Kho ảnh / Treo ảnh), Bố cục tầng, Sửa phòng, Tầng & thang máy, Tour 360°, Giao diện & 3D, Sao lưu, Đổi mật khẩu. Trên điện thoại sidebar trượt ra với nền `bg-overlay/50`.
* **Nút:** `btnPrimary` (`bg-fg text-surface`), `btnSecondary` (`bg-surface border-line-strong`), `btnDanger` (viền `warning`); tất cả `min-h-touch rounded-full` + `focusRing`; nhóm chọn một dùng `segmentedCls` / `segmentCls`.
* **Ô nhập:** `inputCls` – `min-h-touch rounded-control border-line-strong bg-surface`, placeholder `text-fg-subtle`, focus outline 2px `brand`.
* **Hộp xác nhận (`ConfirmDialog.jsx`), cảnh báo rời trang khi chưa lưu** (`lib/admin/dirty.js`), xem trước 3D (`RoomView3D.jsx`, `/admin/room-preview`) và gizmo kéo/xoay vật thể (`VisualRoomInspector.jsx`).

### Độ sâu & chuyển động
* Giao diện gần như phẳng, **bóng mềm lan rộng, độ đậm thấp** (`shadow-lg` / `shadow-2xl`); chỉ phần tử đỏ có quầng sáng (`shadow-glow`, `shadow-glow-sm`).
* Thời lượng token: `duration-fast` 150ms · `duration-normal` 250ms · `duration-slow` 350ms; keyframe `slideIn`, `popIn` trong `app/globals.css`; GSAP cho chuyển cảnh 360°.
* Tôn trọng `prefers-reduced-motion` (đã đặt toàn cục trong `globals.css`).

## 5. Layout Principles

- **Toàn màn hình, cảnh là nhân vật chính:** canvas 3D / ảnh 360° tràn viền (`w-screen h-screen overflow-hidden`); HUD chỉ bám **bốn góc và mép đáy**, chừa trống trung tâm.
- **Vị trí cố định:** logo – trên trái; menu / chọn nhân vật / âm thanh – trên phải (nút tròn); MAP VIEW – giữa đáy; gợi ý “Nhấn E” – trên MAP VIEW; cần điều khiển ảo – dưới trái (điện thoại).
- **Lề an toàn:** 16px điện thoại, 24px máy tính; khoảng cách giữa nút tròn 12px.
- **Vùng bấm tối thiểu 44px** (`min-h-touch`, token `size.touch`).
- **Modal tranh:** chiếm gần trọn màn hình với padding 12 / 24 / 32px theo breakpoint; nhịp dọc bên trong 16 / 24 / 32px.
- **Lớp chồng (z-order):** cảnh → nhãn 3D → HUD → gợi ý → bản đồ / bảng thông tin / chọn nhân vật (`z-30`) → modal tranh (`z-40`) → lightbox (`z-50`).
- **Admin:** sidebar cố định bên trái (thu thành ngăn kéo trên điện thoại), thanh trên dạng viên thuốc, nội dung dạng thẻ `rounded-panel`.
- **Logo:** bản chữ trắng + dấu “+” đỏ – cyan trên nền Xanh UMT, hoặc bản chữ xanh trên nền trắng; không đổi màu dấu “+”, không đặt logo lên ảnh rối mà không có nền.

## 6. Token Cheat-sheet (Tailwind)

| Nhóm | Lớp dùng được |
|---|---|
| Nền | `bg-canvas`, `bg-surface`, `bg-surface-hover`, `bg-surface-muted`, `bg-overlay/…`, `bg-brand`, `bg-brand-subtle`, `bg-primary`, `bg-primary-hover`, `bg-primary-active`, `bg-accent`, `bg-sky`, `bg-success*`, `bg-warning*`, `bg-sidebar*` |
| Chữ | `text-fg`, `text-fg-secondary`, `text-fg-muted`, `text-fg-subtle`, `text-on-overlay`, `text-on-overlay-muted`, `text-brand`, `text-primary-strong`, `text-primary-soft`, `text-primary-foreground`, `text-success-foreground`, `text-warning-foreground`, `text-sidebar-fg`, `text-sidebar-muted` |
| Viền | `border-line`, `border-line-strong`, `border-brand`, `border-sidebar-line` |
| Bo góc | `rounded-control` (12px), `rounded-panel` (16px), `rounded-card` (24px), `rounded-full` |
| Kích thước | `min-h-touch` / `h-touch` (44px), `h-hud` / `w-hud` (56px) |
| Bóng | `shadow-glow`, `shadow-glow-sm` |
| Chuyển động | `duration-fast`, `duration-normal`, `duration-slow` |

Thiếu màu? Thêm vào `design/tokens.json` (primitive → semantic), bổ sung tên vào mảng `SEMANTIC_COLORS` của `tailwind.config.js`, rồi chạy `npm run tokens`.
