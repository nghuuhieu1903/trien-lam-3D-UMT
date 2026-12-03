# GEMINI.md — Quy tắc Điều phối Tổng (Master Orchestrator)

> File điều phối tổng cho dự án **UMT Virtual Tour** (`umt-virtual-tour`) — Tham quan Ảo 3D đa tầng, Panorama 360° và hệ thống quản trị CMS `/admin` của Trường Đại học Quản lý và Công nghệ TP.HCM (UMT).

---

## 1. Tổng quan Kiến trúc Dự án

- **Stack chính:** Next.js 15 + React 19 + **Vanilla Three.js (`^0.170.0`)** + Tailwind CSS + GSAP.
- **Lưu ý quan trọng:** Toàn bộ không gian 3D được xây dựng bằng **Vanilla Three.js thuần**, **tuyệt đối KHÔNG dùng React Three Fiber (`@react-three/fiber`) hay `@react-three/drei`**.
- **Bản đồ thư mục trọng yếu:**
  - `components/CampusWorld3D.jsx`: Mount WebGL renderer, camera/player controller, raycaster và lớp HUD 2D.
  - `components/VirtualTour.jsx`: Trình xem Panorama 360° (tích hợp GSAP & hotspot).
  - `components/world/`: Các panel HUD (`ExhibitPanel.jsx`, `ElevatorPanel.jsx`, `FloorMap.jsx`, `PerfOverlay.jsx`).
  - `components/admin/` & `app/admin/`: Hệ thống CMS `/admin` (`FrameAssigner.jsx`, `ImageLibrary.jsx`, `LayoutEditor.jsx`, `RoomEditor.jsx`, `RoomView3D.jsx`, `FloorSettings.jsx`, `BackupsPanel.jsx`).
  - `lib/world/`: Lắp ghép tầng (`assembleFloor.js`), mặt phẳng cắt (`cutaway.js`), quản lý tranh (`exhibits.js`), thang máy (`elevator.js`), ghế ngồi (`seats.js`), góc nhìn (`viewMode.js`), thống kê hiệu năng (`perfStats.js`).
  - `lib/rooms/`: Bộ nạp phòng (`loader.js`), hợp đồng kiểm định (`contract.js`), bề mặt (`surfaces.js`), text 3D (`text.js`), giải phóng bộ nhớ (`dispose.js`).
  - `public/floors/<id>/shell.js`: Vỏ kiến trúc các tầng (`1`, `2`, `3`, `9`) và `public/floors/_lib/building.js`.
  - `public/rooms/<id>.js`: 11 phòng triển lãm/học thuật (`admissions`, `atrium`, `auditorium`, `coffee1`, `imac`, `libhall`, `library`, `lobby1`, `onehub`, `studio`, `winlab`) dựng qua toolkit `public/rooms/_lib/umt-kit.js`.
  - `lib/data/schema.js` & `lib/server/store.js`: Schema dữ liệu, giới hạn trường (`TEXT_LIMITS`), lọc URL an toàn (`safeExternalUrl`) và lưu trữ JSON.
  - `design/tokens.json` -> `npm run tokens` -> `app/tokens.css` & `tailwind.config.js`: Hệ thống Design Tokens.

---

## 2. Năm Quy tắc Bất khả xâm phạm (Global Guardrails)

Mọi Agent và Subagent làm việc trên repo này **bắt buộc** tuân thủ 5 quy tắc sau:

1. **Cách ly Server Live & Dữ liệu thật:**
   - **CẤM** xoá, ghi đè hoặc build vào `.next/`, **CẤM** đụng vào thư mục `storage/` và **CẤM** can thiệp cổng `3011` (server đang chạy của người dùng).
   - Mọi kiểm thử API/E2E/Smoke trên trình duyệt bắt buộc chạy qua `npm run dev:test` (cổng `3130`, `NEXT_DIST_DIR=.next-test`, `STORAGE_DIR` tạm thời) và phải dọn dẹp tiến trình cổng `3130` cùng thư mục tạm sau khi xong.

2. **Kỷ luật Design Tokens (`DESIGN.md`):**
   - **CẤM** hardcode mã màu hex (`#...`) hoặc dùng màu mặc định Tailwind (`bg-black`, `bg-slate-*`, `bg-gray-*`) trong `app/` và `components/`.
   - Bắt buộc dùng semantic token (`bg-surface`, `bg-surface-muted`, `bg-surface-hover`, `bg-overlay`, `bg-primary`, `bg-primary-hover`, `bg-brand`, `bg-brand-subtle`, `text-fg`, `text-fg-secondary`, `text-fg-muted`, `text-on-overlay`, `text-primary-strong`, `text-brand`, `border-line`, `border-line-strong`, `rounded-card`, `rounded-panel`, `rounded-control`, `min-h-touch`). Nếu cần token mới, sửa `design/tokens.json` rồi chạy `npm run tokens`.

3. **Hợp đồng Phòng 3D & Kỷ luật VRAM (`lib/rooms/contract.js`, `lib/rooms/dispose.js`):**
   - Mỗi phòng phải đạt `0` lỗi và `0` cảnh báo; tổng tam giác `<= 40,000` triangles/phòng.
   - Cửa thông thoáng `>= 1.8m × 2.6m`; khung tranh (`frames`) đặt đúng pháp tuyến, không chồng lấn cửa.
   - Cột cao kịch trần phải gắn nắp `addColumnCap` tại `H - 0.255m` (nằm dưới mặt cắt `cutaway` ở `H - 0.25m`); `addOutline()` giữ ngưỡng góc `50°` (`EdgesGeometry(geo, 50)`).
   - Không mutate material dùng chung (clone trước khi đổi opacity/emissive); giải phóng đầy đủ geometry/material/texture qua `dispose()`.

4. **An toàn Dữ liệu & Bảo mật XSS (`lib/data/schema.js`):**
   - Chuỗi từ người dùng hoặc `/admin` chỉ render dưới dạng React text node thuần (không dùng `dangerouslySetInnerHTML`).
   - Mọi liên kết ngoài phải được lọc qua `safeExternalUrl()` (chỉ chấp nhận `http://` hoặc `https://`) và gắn `rel="noopener noreferrer"`.

5. **Tương thích Shell trên Windows (PowerShell 5.1):**
   - Khi chạy chuỗi lệnh bằng `run_command` trên Windows PowerShell 5.1, **KHÔNG** dùng `&&`. Hãy dùng xuống dòng hoặc `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }`.

---

## 3. Hệ sinh thái Subagents & Shared Skills

### Thư mục kỹ năng dùng chung (`.agents/skills/`)
- `3d-web-experience` (`.agents/skills/3d-web-experience/SKILL.md`): Chuẩn hoá bố cục không gian 3D, camera, asset budget, fallbacks và tối ưu trải nghiệm WebGL.
- `antigravity-design-expert` (`.agents/skills/antigravity-design-expert/SKILL.md`): Kỹ thuật HUD/UI tương tác mượt, chiều sâu lớp kính, chuyển động GSAP/CSS 3D (ưu tiên token của `DESIGN.md`).
- `antigravity-threejs-skills` (`.agents/skills/antigravity-threejs-skills/SKILL.md` & `references/detailed-guide.md`): Kiến trúc Vanilla Three.js, ánh sáng, vật liệu PBR, hiệu ứng và kiểm soát hiệu năng.

### Bảng Định tuyến Nhiệm vụ (Routing Matrix)

| Subagent | File định nghĩa | Kỹ năng / Tài liệu liên kết | `allowed_paths` & Phạm vi nhiệm vụ |
| :--- | :--- | :--- | :--- |
| **`3d-scene-architect`** | `.agents/subagents/3d-scene-architect.md` | `antigravity-threejs-skills`, `3d-web-experience` | `public/rooms/**`, `public/floors/**`, `public/models/**`, `lib/rooms/**`, `lib/world/**`, `tests/rooms/**`, `tests/world/**`. Hình học 3D, vỏ tầng, 11 phòng (`umt-kit.js`), GLTF/GLB, cutaway, va chạm & contract phòng. |
| **`ui-hud-developer`** | `.agents/subagents/ui-hud-developer.md` | `antigravity-design-expert`, `DESIGN.md`, `design/tokens.json` | `app/**`, `components/**`, `lib/admin/**`, `lib/data/**`, `lib/tokens.js`, `design/**`, `tailwind.config.js`, `tests/admin/**`, `tests/data/**`, `tests/world/exhibitPanel.test.js`. HUD 2D, `ExhibitPanel.jsx`, `CampusWorld3D.jsx`, `VirtualTour.jsx`, `/admin`, Design Tokens & a11y. |
| **`perf-auditor`** | `.agents/subagents/perf-auditor.md` | `3d-web-experience`, `antigravity-threejs-skills` | **Chỉ đọc & chạy test (không sửa code)** trên `app/**`, `components/**`, `lib/**`, `public/{rooms,floors,models}/**`, `tests/**`, `scripts/**`. Kiểm toán memory leak `dispose()`, FPS/draw calls, LOD texture streaming & chạy test cô lập cổng `3130`. |

---

## 4. Giao thức Điều phối Thực thi (Orchestration Protocol)

Khi nhận một yêu cầu từ người dùng, Orchestrator điều phối theo 4 bước:

1. **Phân tích & Lập kế hoạch:** Đọc tối thiểu các file liên quan, xác định nhiệm vụ thuộc `3d-scene-architect`, `ui-hud-developer`, `perf-auditor` hay cần phối hợp nhiều agent.
2. **Nạp & Gọi Subagent trong Antigravity:**
   - Đọc nội dung file định nghĩa trong `.agents/subagents/<ten-agent>.md`.
   - Đăng ký qua `define_subagent` (truyền phần thân Markdown sau frontmatter làm `SystemPrompt`, bật `EnableWriteTools: true` cho agent sửa code hoặc `false` cho `perf-auditor` chỉ đọc/chạy test).
   - Giao việc qua `invoke_subagent` với đề bài rõ ràng, **bắt buộc tuân thủ nghiêm ngặt `allowed_paths`** ghi trong frontmatter của từng subagent và điều kiện hoàn thành. **Không để 2 subagent cùng sửa một file tại cùng thời điểm.**
3. **Chuỗi phối hợp chuẩn cho tính năng liên ngành (Cross-domain):**
   `3d-scene-architect` (cung cấp scene / raycast / contract) -> `ui-hud-developer` (xây dựng HUD / modal / admin theo token) -> `perf-auditor` (kiểm toán hiệu năng, memory `dispose()` và chạy test cô lập).
4. **Cổng kiểm chứng cuối cùng (Final Gate):**
   - Trước khi báo cáo hoàn tất, chạy `npx vitest run` (và nếu có thay đổi API/E2E thì chạy thêm `npm run test:contract` / `smoke.mjs` qua cổng `3130`).
   - Chỉ báo cáo tên file, ký hiệu, số liệu và kết quả test đã trực tiếp quan sát từ đầu ra công cụ.
