# UMT Virtual Tour — Tham quan Ảo 3D Đa Tầng & Panorama 360°

Website triển lãm & tham quan ảo của Trường Đại học Quản lý và Công nghệ TP.HCM (UMT): đi lại tự do trong mô hình 3D của **Tầng 1, Tầng 2 – Phòng Vinh Danh, Lầu 3 – Thư viện & Phòng Lab, Lầu 9 – Hội trường**, xem tranh/ảnh trưng bày, chuyển sang ảnh 360° thật, kèm trang quản trị `/admin` để cập nhật nội dung không cần sửa code.

**Stack:** Next.js 15 (App Router) · React 19 · Vanilla Three.js `0.170` · Tailwind CSS 3 · GSAP · lucide-react · Vitest · puppeteer-core.

## Chạy nhanh

Yêu cầu: Node.js 18.18+ (khuyên dùng 20 LTS), Google Chrome (cho smoke test).

```powershell
npm install
# Mật khẩu admin lần đầu (chỉ dùng khi chưa có storage/data/auth.json)
Set-Content .env.local 'ADMIN_PASSWORD=doi-mat-khau-nay'

npm run dev      # Server dev: http://localhost:3011 (build vào .next-dev)
npm start        # Bản production cổng 3011 – tự `next build` khi chưa có bản build hoặc code đã đổi (.next)
```

| Đường dẫn | Nội dung |
|---|---|
| `/` | Tour 3D (`?floor=<1\|2\|3\|9>` mở đúng tầng, `?draft=1` xem bản nháp khi đã đăng nhập) |
| `/admin` | Trang quản trị CMS (đăng nhập bằng mật khẩu admin) |
| `/admin/room-preview` | Xem trước 3D một phòng khi chỉnh sửa |
| `/unity-bridge` | Xuất/nhập `.glb` giữa web và Unity |

### Biến môi trường

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `ADMIN_PASSWORD` | – | Mật khẩu admin khởi tạo (băm scrypt vào `storage/data/auth.json` ở lần đầu; sau đó đổi trong `/admin`). |
| `STORAGE_DIR` | `./storage` | Thư mục dữ liệu chạy thật (JSON, ảnh upload, sao lưu). Lần đầu được seed từ `storage-seed/`. |
| `PORT` | `3011` (`start`) · `3130` (`dev:test`) | Cổng server. |
| `TRUST_PROXY` | – | Đặt `1` khi chạy sau reverse proxy tin cậy để ưu tiên `X-Real-IP`; không đặt thì khoá giới hạn theo từng khách lấy mục cuối `X-Forwarded-For` (`next start` tự điền bằng địa chỉ socket), vắng header thì dùng chung khoá `direct`; thêm trần toàn cục (đăng nhập sai 50 lần/15 phút, like/bình luận/analytics 20 × giới hạn mỗi khoá). |
| `NEXT_DIST_DIR` | `.next` / `.next-dev` | Thư mục build (đặt sẵn trong script). |
| `BUILD_TARGET=static` | – | Xuất tĩnh (`output: 'export'`) cho hosting không có Node; bỏ toàn bộ API và `/admin` ghi dữ liệu. |

## Kiểm thử cô lập

Không đụng tới server đang chạy ở cổng `3011`, thư mục `.next`/`.next-dev` hay dữ liệu thật trong `storage/`.

```powershell
npm test                      # Toàn bộ unit + room contract test (Vitest, tests/**/*.test.js)
npm run test:contract         # Chỉ test hợp đồng API (tests/contract)

# Smoke test trên Chrome thật qua server thử cổng 3130 (.next-test) + dữ liệu tạm
$env:STORAGE_DIR = "$env:TEMP\umt-test-storage"; $env:ADMIN_PASSWORD = 'mat-khau-tam'
npm run dev:test              # chạy ở cửa sổ khác
$env:BASE_URL = 'http://localhost:3130'; node scripts/smoke.mjs <kịch-bản>   # bỏ trống tên để xem danh sách
```

> `scripts/smoke.mjs` mặc định gọi `http://localhost:3011` – luôn đặt `BASE_URL` sang cổng `3130`. Ảnh chụp lưu ở `smoke-out/`. Kiểm tra chữ vừa khung: `npx vite-node scripts/text-fit-check.mjs` (cùng `BASE_URL`).

## Tính năng chính

1. **Không gian 3D đa tầng (`/`)**
   - 4 vỏ tầng (`public/floors/{1,2,3,9}/shell.js`) + ngoại thất tòa nhà 9 tầng & cổng trường (`public/floors/_lib/umt-campus-exterior.js`) + 11 phòng dựng bằng `public/rooms/_lib/umt-kit.js`:
     - **Tầng 1:** Sảnh Chính & Cầu Thang Thư Viện (`atrium`), Sảnh Tầng 1 (`lobby1`), ONE UMT HUB (`onehub`), Phòng Tuyển Sinh (`admissions`), Coffee Tầng 1 (`coffee1`), Thư Viện UMT (`library`)
     - **Tầng 2:** Phòng Vinh Danh (vỏ tầng)
     - **Lầu 3:** Sảnh Thư Viện (`libhall`), Phòng Lab Windows (`winlab`), Phòng Thực Hành Apple iMac (`imac`), Phòng Studio (`studio`)
     - **Lầu 9:** Hội Trường Lớn (`auditorium`) – có ghế ngồi xem
   - Vật liệu PBR, tone mapping Neutral + phản chiếu môi trường; tự hạ chất lượng (Lambert) trên máy vẽ bằng CPU. Mặt cắt cutaway giữ tầm nhìn tới nhân vật.
   - Thang máy chuyển tầng, MAP VIEW theo tầng, hành trình tham quan tự động (trạm trước/tiếp), chọn nhân vật, nhạc nền bật/tắt, cần điều khiển ảo trên điện thoại.
   - **Phím tắt:** `W A S D` / mũi tên – đi lại · click sàn – đi tới · `E` / `Enter` – mở tranh, điểm thông tin, ngồi/đứng · `M` – MAP VIEW · `V` – đổi góc nhìn thứ ba/thứ nhất · `F` – bảng hiệu năng · `Esc` – đóng tất cả.
   - Bảng tranh: ảnh lớn, mô tả, liên kết ngoài an toàn, phóng to, **thích & bình luận** (lưu `engagement.json`); thống kê lượt truy cập (`analytics.json`).
2. **Trình xem Panorama 360° (`components/VirtualTour.jsx`):** chuyển mượt giữa 3D và ảnh cubemap thật (`public/panos/<trạm>/`) qua hotspot, sơ đồ mini có quạt hướng nhìn; trạm cấu hình được trong `/admin` (mặc định `data/tourData.js`).
3. **Trang quản trị CMS (`/admin`, giao diện Gentelella v4 sáng/tối):**
   - Dashboard (truy cập, tương tác) · Ảnh trưng bày (kho ảnh – upload tự resize WebP 1600px / 512px, treo ảnh vào khung có gợi ý) · Bố cục tầng (bản nháp → xuất bản) · Sửa phòng (cửa, tường, kích thước, bề mặt, vật thể với gizmo kéo/xoay, nội dung chữ & điểm thông tin, xem trước 3D) · Tầng & thang máy · Tour 360° · Giao diện & 3D (thương hiệu & âm thanh nền, ánh sáng/môi trường 3D, nhân vật & điểm xuất phát, hành trình tham quan tự động) · Sao lưu/khôi phục · Đổi mật khẩu.
   - Bảo mật: mật khẩu scrypt, phiên ký HMAC (8 giờ), khoá 15 phút sau 5 lần sai, kiểm giới hạn dữ liệu (vượt → `400`), cảnh báo rời trang khi chưa lưu.
4. **Unity Bridge 2 chiều (`/unity-bridge`, `unity/Editor/UmtRoomBridge.cs`):** xuất `.glb` từng phòng, vỏ tầng, ngoại thất sang Unity để sửa tay rồi đưa ngược về `public/models/{rooms,shells,exterior}/`. Quy ước tên `frame:<id>`, `collider_<tên>`, `collider_only_<tên>`; mỗi mảnh `< 40.000` tam giác. Chi tiết: [`unity/README.md`](unity/README.md).

## Hệ thống Design Tokens

Màu, bo góc, kích thước, thời lượng chuyển động tập trung tại `design/tokens.json` (primitive → semantic → component), bám bộ nhận diện UMT (Xanh `#1E376C`, Đỏ `#ED1B30`, Cyan `#53C8E9`).

```powershell
npm run tokens   # Sinh lại app/tokens.css sau khi chỉnh design/tokens.json
```

- Tailwind dùng lớp semantic (`bg-surface`, `text-fg`, `bg-primary`, `rounded-card`, `min-h-touch`…) – **không** viết mã hex hay `bg-slate-*` trong `app/`, `components/`.
- Three.js đọc token qua `lib/tokens.js`.
- Quy chuẩn thị giác đầy đủ: [`DESIGN.md`](DESIGN.md).

## Cấu trúc thư mục

```
app/                 Trang Next.js + API (route.node.js) + tokens.css/globals.css
components/          CampusWorld3D, VirtualTour, UnityBridge, world/ (HUD), admin/ (CMS)
lib/world/           Lắp tầng, cutaway, thang máy, ghế, góc nhìn, nhân vật, render look, perf
lib/rooms/           Loader, contract, ctx, surfaces PBR, text, props, decals, Unity GLB, dispose
lib/admin|layout|geometry/  Logic thuần cho trang quản trị
lib/data/            Schema, giới hạn, lọc URL, client dữ liệu, engagement
lib/server/          Store JSON, auth, upload ảnh, assets, publish, Unity rooms
public/floors|rooms|models|panos|textures/   Mô hình & tài nguyên tĩnh
design/              tokens.json, brand-palette.cjs, generate-tokens.cjs
data/tourData.js     Dữ liệu tour 360° mặc định
storage-seed/data/   Dữ liệu khởi tạo (exhibits, images, layout, site)
tests/               Vitest: admin, contract, data, geometry, layout, rooms, server, world
scripts/             start, dev-test, smoke, text-fit-check
unity/               Script Editor Unity + hướng dẫn
```

## Dữ liệu & tối ưu vận hành

- **JSON (`storage/data/`, seed `storage-seed/data/`):** ghi nguyên tử (`lib/server/store.js`), cache theo `stat` (`mtime`/`size`), sao lưu tự động tối đa 10 bản (`storage/data/backups`), dữ liệu truy cập/tương tác ghi dạng JSON gọn.
- **Truyền tải:**
  - `/data/*.json`: `ETag` + `304 Not Modified` (`Cache-Control: public, max-age=60`); client gộp request trùng và có timeout dự phòng (`lib/data/client.js`).
  - `/uploads/assets/*`: stream + `206 Partial Content` (`Range`), `Cache-Control: immutable`.
  - `/textures/*` (immutable 1 năm), `/panos/*` (7 ngày), `/models/*` (1 ngày) cấu hình trong `next.config.mjs`; `/` và `/admin` không cache.

## Dành cho AI agent

Quy tắc điều phối, guardrail và phân vai subagent nằm trong [`GEMINI.md`](GEMINI.md) và `.agents/` (skills, subagents, rules). Đồ thị tri thức mã nguồn: `graphify-out/`.

## Bản quyền & giấy phép

© 2026 Trường Đại học Quản lý và Công nghệ TP.HCM (UMT). Bảo lưu mọi quyền — giấy phép độc quyền `LicenseRef-UMT-Proprietary`, xem [`LICENSE`](LICENSE).

- Website hiển thị dòng bản quyền trên tour 3D và tour 360°, liên kết tới trang `/license` (chủ sở hữu, điều khoản tóm tắt, thành phần bên thứ ba). Thông tin hiển thị lấy từ `lib/license.js`; sửa `LICENSE` thì sửa cả file này (`tests/data/license.test.js` kiểm tra hai bên khớp nhau và khớp giấy phép thư viện trong `node_modules`).
- Logo dùng trên website: `public/panos/umt-logo.png` (logo UMT nền trong suốt). Favicon `app/icon.png` và `app/apple-icon.png` dựng từ logo này. `public/panos/logo-primary.png` là trang hướng dẫn nhận diện thương hiệu, không dùng làm logo.
- Thành phần bên thứ ba giữ giấy phép gốc: thư viện npm (MIT / ISC / Apache-2.0 / GSAP Standard), texture ambientCG (CC0, `public/textures/LICENSE.md`), hoạt ảnh nhân vật Adobe Mixamo (`public/models/hiphop.fbx`, `slowrun.fbx`).
