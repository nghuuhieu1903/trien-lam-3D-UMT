# GEMINI.md — Quy tắc Điều phối Tổng (Master Orchestrator)

> File điều phối tổng cho dự án **UMT Virtual Tour** (`umt-virtual-tour`) — Tham quan Ảo 3D đa tầng, Panorama 360° và hệ thống quản trị CMS `/admin` của Trường Đại học Quản lý và Công nghệ TP.HCM (UMT). Ngôn ngữ giao tiếp & ghi chú code: **tiếng Việt**.

---

## 1. Tổng quan Kiến trúc Dự án

- **Stack chính:** Next.js `^15.3` (App Router) + React 19 + **Vanilla Three.js (`^0.170.0`)** + Tailwind CSS 3 + GSAP + `lucide-react`. Kiểm thử: Vitest 2 (`tests/**/*.test.js`, môi trường `node`) + `puppeteer-core` (smoke trên Chrome thật).
- **Lưu ý quan trọng:** Toàn bộ không gian 3D dựng bằng **Vanilla Three.js thuần**, **tuyệt đối KHÔNG dùng React Three Fiber (`@react-three/fiber`) hay `@react-three/drei`**. Component 3D nạp bằng `next/dynamic` với `ssr: false`.
- **Route API** đặt trong file `route.node.js` (`pageExtensions: ['node.js','jsx','js']`). `BUILD_TARGET=static` xuất tĩnh (`output: 'export'`) và bỏ qua toàn bộ API.
- **Thư mục build tách riêng** (`next.config.mjs`): `next build`/`npm start` → `.next` · `npm run dev` → `.next-dev` · `npm run dev:test` → `.next-test` (qua `NEXT_DIST_DIR`).

### Bản đồ thư mục trọng yếu
- **Trang (`app/`):** `page.js` (tour: chuyển `3d` ⇄ `360`, tham số `?floor=<id>`, `?draft=1`), `admin/page.js`, `admin/room-preview/page.js`, `unity-bridge/page.js`, `layout.js` (font Be Vietnam Pro), `globals.css`, `tokens.css` (sinh tự động – không sửa tay), `error.jsx`, `global-error.jsx`.
- **API (`app/api/**/route.node.js`):** `login`, `logout`, `session`, `password`, `upload`, `images/[id]`, `images/bulk-delete`, `assets`, `exhibits`, `rooms`, `layout/draft`, `layout/publish`, `backups`, `backups/[name]/restore`, `analytics/hit`, `engagement`, `admin/dashboard`, `unity-rooms`. Phục vụ dữ liệu: `app/data/[name]` (ETag/304), `app/uploads/[name]`, `app/uploads/assets/[name]` (Range/206).
- **Tour 3D:** `components/CampusWorld3D.jsx` (renderer, camera/player, raycaster, HUD 2D, phím tắt), `components/world/` (`ExhibitPanel.jsx`, `ElevatorPanel.jsx`, `FloorMap.jsx`, `PerfOverlay.jsx`).
- **Panorama 360°:** `components/VirtualTour.jsx` (GSAP + hotspot), dữ liệu mặc định `data/tourData.js`, ảnh cubemap `public/panos/<trạm>/pano_{f,b,l,r,u,d}.jpg`.
- **CMS `/admin`:** `components/admin/` — `AdminApp.jsx` (khung Gentelella v4, sidebar, sáng/tối), `AdminGate.jsx`, `LoginForm.jsx`, `PasswordForm.jsx`, `DashboardPanel.jsx`, `ImageLibrary.jsx`, `ImageConfigFields.jsx`, `FrameAssigner.jsx`, `LayoutEditor.jsx`, `RoomEditor.jsx`, `RoomContent.jsx`, `RoomPropsPanel.jsx`, `RoomPreview.jsx`, `RoomView3D.jsx`, `VisualRoomInspector.jsx` (gizmo), `FloorSettings.jsx`, `Tour360Editor.jsx`, `TourSettings.jsx`, `BackupsPanel.jsx`, `ConfirmDialog.jsx`, `ui.js` (lớp CSS dùng chung). Logic thuần: `lib/admin/` (`api`, `dirty`, `framePlan`, `frameRecommend`, `glbCheck`, `pieceLoad`, `resizeImage`, `roomEdit`, `usage`), `lib/layout/` (`editor`, `validate`), `lib/geometry/rect.js`.
- **Unity Bridge:** `components/UnityBridge.jsx` + `app/unity-bridge/`, `lib/rooms/unityGlb.js`, `lib/server/unityRooms.js`, script Editor `unity/Editor/UmtRoomBridge.cs` (hướng dẫn `unity/README.md`). `unity-export/` là đầu ra cục bộ (đã `.gitignore`).
- **Thế giới 3D (`lib/world/`):** `assembleFloor.js`, `cutaway.js` (`CUT_MARGIN = 0.25`, `CAMERA_FOV = 55`), `exhibits.js`, `elevator.js`, `seats.js`, `viewMode.js`, `player.js`, `characters.js`, `renderLook.js` (NeutralToneMapping + `RoomEnvironment`, fallback Lambert khi vẽ bằng CPU), `perfStats.js`.
- **Phòng (`lib/rooms/`):** `loader.js`, `contract.js`, `ctx.js`, `surfaces.js` (vật liệu PBR theo loại bề mặt), `worldUV.js`, `text.js` (`ctx.text` / `ctx.fitText`), `decals.js`, `props.js`, `sceneItems.js`, `placeholder.js`, `unityGlb.js`, `dispose.js`.
- **Vỏ tầng:** `public/floors/{1,2,3,9}/shell.js` (Tầng 1 · Tầng 2 – Phòng Vinh Danh · Lầu 3 – Thư viện & Phòng Lab · Lầu 9 – Hội trường), `public/floors/_lib/building.js`, ngoại thất `public/floors/_lib/umt-campus-exterior.js`.
- **11 phòng (`public/rooms/<id>.js`, toolkit `public/rooms/_lib/umt-kit.js`, mẫu `_sample.js`):**
  - Tầng 1: `atrium`, `lobby1`, `onehub`, `admissions`, `coffee1`, `library`
  - Lầu 3: `libhall`, `winlab`, `imac`, `studio`
  - Lầu 9: `auditorium` · (Tầng 2 chỉ có vỏ tầng – Phòng Vinh Danh)
- **Mô hình & texture:** `public/models/` (`mascot.glb`, `hiphop.fbx`, `slowrun.fbx`, `rooms/*.glb`, `shells/`, `exterior/`), `public/textures/` (CC0 dùng chung).
- **Dữ liệu & server (`lib/data/`, `lib/server/`):** `schema.js` (`TEXT_LIMITS`, `safeExternalUrl`, `safeAssetPath`, `ID_RE`, `OVERRIDE_LIMITS`, `normalize*`), `client.js`, `visitorClient.js`, `engagement.js`; `store.js` (ghi nguyên tử, cache theo `stat`, seed từ `storage-seed/`), `http.js` (`STORAGE_DIR`, mặc định `./storage`), `auth.js` (scrypt + phiên HMAC 8 giờ, khoá 15 phút sau 5 lần sai), `images.js`, `assets.js`, `pieces.js`, `publish.js`.
- **Design Tokens:** `design/tokens.json` (+ `design/brand-palette.cjs`) → `npm run tokens` (`design/generate-tokens.cjs`) → `app/tokens.css`; Tailwind ánh xạ qua `tailwind.config.js`; Three.js đọc qua `lib/tokens.js`. Quy chuẩn thị giác: `DESIGN.md`.
- **Scripts:** `scripts/start.mjs` (tự build lại khi code đổi, cổng 3011), `scripts/dev-test.mjs` (cổng 3130), `scripts/smoke.mjs` (puppeteer), `scripts/text-fit-check.mjs`.

---

## 2. Năm Quy tắc Bất khả xâm phạm (Global Guardrails)

Mọi Agent và Subagent làm việc trên repo này **bắt buộc** tuân thủ:

1. **Cách ly Server Live & Dữ liệu thật:**
   - **CẤM** xoá, ghi đè hoặc build vào `.next/` và `.next-dev/`; **CẤM** đụng vào `storage/` (dữ liệu thật, `auth.json`, `backups/`) và `.env.local`; **CẤM** can thiệp cổng `3011` (server đang chạy của người dùng). Không chạy `npm run build`, `npm start`, `npm run dev`.
   - Kiểm thử API/E2E/Smoke bắt buộc qua `npm run dev:test` (cổng `3130`, `NEXT_DIST_DIR=.next-test`) với `STORAGE_DIR` trỏ tới thư mục tạm và `ADMIN_PASSWORD` tạm. **`scripts/smoke.mjs` mặc định gọi `http://localhost:3011` → luôn đặt `BASE_URL=http://localhost:3130`.** Dọn tiến trình cổng `3130` và thư mục tạm sau khi xong.

2. **Kỷ luật Design Tokens (`DESIGN.md`):**
   - **CẤM** hardcode mã hex (`#...`) hoặc màu mặc định Tailwind (`bg-black`, `bg-white`, `bg-slate-*`, `bg-gray-*`…) trong `app/` và `components/`.
   - Bắt buộc dùng semantic token: nền `bg-canvas`, `bg-surface`, `bg-surface-muted`, `bg-surface-hover`, `bg-overlay`, `bg-primary`, `bg-primary-hover`, `bg-brand`, `bg-brand-subtle`, `bg-accent`, `bg-success*`, `bg-warning*`, `bg-sidebar*`; chữ `text-fg`, `text-fg-secondary`, `text-fg-muted`, `text-fg-subtle`, `text-on-overlay`, `text-primary-strong`, `text-brand`; viền `border-line`, `border-line-strong`; bo góc `rounded-card`, `rounded-panel`, `rounded-control`; kích thước `min-h-touch`, `h-hud`.
   - Màu riêng của admin chỉ ghi đè trong `.admin-gentelella` / `.admin-gentelella.dark` (`app/globals.css`) bằng biến primitive. Cần token mới: sửa `design/tokens.json`, thêm tên vào `SEMANTIC_COLORS` trong `tailwind.config.js`, chạy `npm run tokens`.

3. **Hợp đồng Phòng 3D & Kỷ luật VRAM (`lib/rooms/contract.js`, `lib/rooms/dispose.js`):**
   - Mỗi phòng/vỏ tầng phải đạt `0` lỗi và `0` cảnh báo; `maxTriangles: 40000`/mảnh.
   - Cửa thông thoáng `>= 1.8m × 2.6m` (`minDoorWidth`, `minDoorHeight`); trần `>= MIN_CEILING_HEIGHT = 2.6m`; khung tranh (`frames`) đặt đúng pháp tuyến, không chồng lấn cửa, giữ khoảng cách tối thiểu giữa khung.
   - Cột cao kịch trần phải gắn nắp `kit.addColumnCap` tại `H - 0.255m` (dưới mặt cắt cutaway `H - CUT_MARGIN = H - 0.25m`); `addOutline()` giữ `EdgesGeometry(geo, 50)`.
   - Vật liệu qua `ctx.toon` / `ctx.mat(kind)` (PBR); không mutate material dùng chung (clone trước khi đổi opacity/emissive); giải phóng geometry/material/texture qua `dispose()`. Chữ vẽ trong phòng đi qua `ctx.text` + `ctx.fitText` và khai báo `texts` hợp lệ (`label`, `default`, `maxLength`).
   - GLB từ Unity: giữ tên `frame:<id>` / `frame_<id>`, `collider_<tên>`, `collider_only_<tên>`.

4. **An toàn Dữ liệu & Bảo mật (`lib/data/schema.js`, `lib/server/*`):**
   - Chuỗi từ người dùng hoặc `/admin` chỉ render dạng React text node (không `dangerouslySetInnerHTML`); bình luận/thích (`lib/data/engagement.js`) kiểm tra id bằng regex và chặn `__proto__`/`constructor`/`prototype`.
   - Liên kết ngoài lọc qua `safeExternalUrl()` (chỉ `http://`/`https://`) và gắn `rel="noopener noreferrer"`; đường dẫn tài nguyên lọc qua `safeAssetPath()`.
   - Mọi API ghi dữ liệu phải qua phiên admin (`lib/server/http.js`, `auth.js`) và tôn trọng `TEXT_LIMITS` / `OVERRIDE_LIMITS` (vượt giới hạn → `400`). Không ghi mật khẩu/secret vào code hay log.

5. **Tương thích Shell trên Windows (PowerShell 5.1):**
   - **KHÔNG** dùng `&&` / `||`. Dùng xuống dòng, `;` kèm `if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }`. Đặt biến môi trường bằng `$env:BASE_URL='http://localhost:3130'`.

---

## 3. Hệ sinh thái Subagents & Shared Skills

### Thư mục kỹ năng dùng chung (`.agents/skills/`)
- `floorplan-flow-360-builder` (+ `scripts/calc-tour-coords.mjs`, `scripts/slice-equirect-360.mjs`, `references/`): dựng mới hoặc cập nhật sa bàn, tầng, phòng 3D, lưu đồ di chuyển (cửa / tường mở / thang máy), trạm ảnh 360° cubemap và đồng bộ 2 chiều Unity `.glb`.
- `viet-tai-lieu-umt` (+ `scripts/build_umt_doc.py`, `assets/umt_logo.png`): soạn thảo và xuất tài liệu Word (`.docx`) đúng chuẩn văn bản hướng dẫn nội bộ của Trường Đại học UMT.
- `3d-web-experience`: bố cục không gian 3D, camera, asset budget, fallback và tối ưu WebGL.
- `antigravity-design-expert`: HUD/UI tương tác, lớp kính, chuyển động GSAP/CSS 3D (ưu tiên token của `DESIGN.md`).
- `antigravity-threejs-skills` (+ `references/detailed-guide.md`): kiến trúc Vanilla Three.js, ánh sáng, vật liệu PBR, hiệu năng.
- Bổ trợ khi cần: `ui-ux-pro-max`, `design-system`, `ui-styling`, `graphify` (đồ thị tri thức tại `graphify-out/`, quy tắc `.agents/rules/graphify.md`, workflow `.agents/workflows/graphify.md`).

### Bảng Định tuyến Nhiệm vụ (Routing Matrix)

| Subagent | File định nghĩa | Kỹ năng / Tài liệu | `allowed_paths` & Phạm vi |
| :--- | :--- | :--- | :--- |
| **`3d-scene-architect`** | `.agents/subagents/3d-scene-architect.md` | `antigravity-threejs-skills`, `3d-web-experience` | `public/rooms/**`, `public/floors/**`, `public/models/**`, `lib/rooms/**`, `lib/world/**`, `tests/rooms/**`, `tests/world/**`. Hình học, vỏ tầng, 11 phòng (`umt-kit.js`), vật liệu PBR, GLTF/GLB, cutaway, va chạm, nhân vật & contract phòng. |
| **`ui-hud-developer`** | `.agents/subagents/ui-hud-developer.md` | `antigravity-design-expert`, `DESIGN.md`, `design/tokens.json` | `app/**`, `components/**`, `lib/admin/**`, `lib/data/**`, `lib/tokens.js`, `design/**`, `tailwind.config.js`, `tests/admin/**`, `tests/data/**`, `tests/world/exhibitPanel.test.js`. HUD 2D, `ExhibitPanel.jsx`, `CampusWorld3D.jsx` (phần HUD), `VirtualTour.jsx`, `/admin`, API route, Design Tokens & a11y. |
| **`perf-auditor`** | `.agents/subagents/perf-auditor.md` | `3d-web-experience`, `antigravity-threejs-skills` | **Chỉ đọc & chạy test** trên `app/**`, `components/**`, `lib/**`, `public/{rooms,floors,models}/**`, `tests/**`, `scripts/**`. Kiểm toán `dispose()`, FPS/draw calls, texture & chạy test cô lập cổng `3130`. |

> Ngoài phạm vi của cả ba subagent (`lib/server/**`, `lib/layout/**`, `lib/geometry/**`, `tests/server/**`, `tests/contract/**`, `tests/layout/**`, `scripts/**`, `unity/**`, `storage-seed/**`, `data/**`): Orchestrator tự xử lý hoặc giao rõ ràng kèm phạm vi file cụ thể.

---

## 4. Giao thức Điều phối Thực thi (Orchestration Protocol)

1. **Phân tích & Lập kế hoạch:** Ưu tiên `graphify query "<câu hỏi>"` khi có `graphify-out/graph.json`; đọc tối thiểu các file liên quan; xác định nhiệm vụ thuộc subagent nào hay cần phối hợp.
2. **Nạp & Gọi Subagent trong Antigravity:**
   - Đọc `.agents/subagents/<ten-agent>.md`.
   - Đăng ký qua `define_subagent` (phần thân Markdown sau frontmatter làm `SystemPrompt`; `EnableWriteTools: true` cho agent sửa code, `false` cho `perf-auditor`).
   - Giao việc qua `invoke_subagent` với đề bài rõ ràng, **tuân thủ `allowed_paths`** và điều kiện hoàn thành. **Không để 2 subagent cùng sửa một file cùng lúc.**
3. **Chuỗi phối hợp liên ngành:** `3d-scene-architect` (scene / raycast / contract) → `ui-hud-developer` (HUD / modal / admin theo token) → `perf-auditor` (hiệu năng, `dispose()`, test cô lập).
4. **Cổng kiểm chứng cuối cùng (Final Gate):**
   - Luôn chạy `npx vitest run` (tương đương `npm test`).
   - Có thay đổi API/E2E: thêm `npm run test:contract` và smoke qua cổng `3130`:
     ```powershell
     $env:STORAGE_DIR = "$env:TEMP\umt-test-storage"; $env:ADMIN_PASSWORD = '<mật-khẩu-tạm>'
     npm run dev:test        # cửa sổ/tiến trình nền riêng
     $env:BASE_URL = 'http://localhost:3130'; node scripts/smoke.mjs <kịch-bản>
     ```
   - Sau khi sửa code: chạy `graphify update .` để cập nhật đồ thị.
   - Chỉ báo cáo tên file, ký hiệu, số liệu và kết quả test đã trực tiếp quan sát từ đầu ra công cụ.
