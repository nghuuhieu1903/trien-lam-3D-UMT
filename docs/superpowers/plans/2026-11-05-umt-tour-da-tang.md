# Tour UMT nhiều tầng – Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến tour tầng trệt hiện tại thành tour nhiều tầng. Mỗi tầng được ghép từ "khung tầng" và các phòng do Gemini dựng, vị trí phòng lấy từ cấu hình trên máy chủ. Có trang admin để treo ảnh, kéo thả phòng, quản lý tầng. Chuyển tầng bằng thang máy.

**Architecture:**
- **Mảnh 3D:** phòng và khung tầng là các ES module tĩnh (`public/rooms/*.js`, `public/floors/<n>/shell.js`), nạp lúc chạy bằng `import()`. Hàm `assembleFloor()` đặt các mảnh theo `layout.json`, sinh vật cản và danh sách khung ảnh cho `CampusWorld3D`.
- **Dữ liệu:** là các file JSON. Thư viện `lib/server/*` lo việc ghi an toàn (ghi tạm rồi đổi tên, sao lưu, kiểm tra `revision`) và đăng nhập. Route API của Next.js gọi thư viện này. Bản PHP làm theo cùng hợp đồng, kiểm bằng cùng bộ test.
- **Logic thuần:** hình học, kiểm tra khuôn phòng, kiểm tra bố cục, máy trạng thái thang máy đều tách thành module thuần, có unit test.

**Tech Stack:** Next.js 15 (App Router, JS), React 19, three.js 0.170, Tailwind 3 + design token (`design/tokens.json`), Vitest (mới), puppeteer-core (mới, dùng Chrome có sẵn trên máy). PHP 8 cho cách triển khai A.

**Spec:** `docs/superpowers/specs/2026-11-05-umt-tour-da-tang-design.md` (đã duyệt 05/11/2026). **Mục 10 của spec thay thế các chỗ mâu thuẫn ở trên nó.** Đọc kèm `prompts/GEMINI_PROMPT_PHONG_TANG_1.md` (khuôn phòng), `DESIGN.md` (giao diện) và `umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html` (12 phòng gốc do Gemini viết, dùng ở Task 3A).

**Tầng và phòng:**

| Tầng | Phòng |
|---|---|
| 1 | `atrium`, `lobby1`, `onehub`, `admissions`, `coffee1`, `library`, `sanh3` (phòng giữ chỗ) |
| 2 | Phòng Vinh Danh, nằm luôn trong khung tầng 2, dựng theo dáng `classroom8` nhưng không có bàn |
| 3 | `libhall`, `winlab`, `imac`, `studio` |
| 9 | `auditorium` |

Thang máy có các nút 1, 2, 3, 9.

## Global Constraints

- Phòng ≥ 7 × 7 m · cửa rộng ≥ 1,8 m, cao ≥ 2,6 m · lối đi ≥ 1,5 m · vùng 1,5 m trước cửa phải đi được · < 40.000 tam giác/phòng (cảnh báo nếu > 150 mesh).
- Gốc toạ độ của một mảnh: giữa sàn, đơn vị mét, −Z = Bắc, +X = Đông. Mesh khung ảnh đặt tên `frame:<id>`. `rot` của phòng tính bằng độ (0–359), **cùng chiều kim đồng hồ khi nhìn sơ đồ từ trên xuống**, nên `group.rotation.y = -rot·π/180`.
- Ảnh tải lên: cạnh dài tối đa 1600 px, kèm bản 512 px, định dạng WebP. Ảnh gốc ≤ 10 MB. Chỉ nhận WebP/JPEG/PNG (kiểm tra theo nội dung file, không theo đuôi).
- Mô tả ≤ 300 ký tự · thành tích ≤ 2.000 ký tự, giữ xuống dòng.
- Phiên admin 8 giờ · sai mật khẩu 5 lần thì khoá 15 phút · mật khẩu lưu dạng băm · mọi API ghi phải có cookie phiên và kiểm tra `Origin`.
- Giữ 10 bản sao lưu gần nhất cho mỗi file dữ liệu · ghi file kiểu ghi tạm rồi đổi tên · từ chối ghi khi `revision` lệch (HTTP 409).
- `GET /data/*.json` công khai có `Cache-Control: max-age=60`. Chỉ 4 file `site`, `layout`, `exhibits`, `images` được đọc công khai.
- Trình sửa bố cục: lưới 0,25 m · xoay bám bước 45° (giữ Alt để xoay tự do, phím R thêm 45°) · cửa tự hít khi cách nhau ≤ 0,3 m và quay ngược hướng nhau.
- `shellScale` mặc định của tầng 1 là 1,75.
- Không cho tải file code phòng qua trang admin. Giao diện chỉ tiếng Việt. Màu giao diện chỉ dùng class token (`bg-primary`, `text-fg`…), không viết mã hex trong component giao diện.
- Trang người xem và trang admin chỉ gọi các đường dẫn API trong bảng 7.2 của spec, cộng với 2 đường dẫn mà plan này thêm (`GET /api/session`, `POST /api/password`, xem Task 10).

## Review Focus

1. **Ảnh đã xoá nhưng vẫn được gán trong `exhibits.json`:** khung hiện như khung trống, không lỗi, không bấm được. Test nằm ở Task 8.
2. **`layout.json` nhắc tới phòng chưa có file trên máy chủ** (hoặc file bị xoá): tour hiện hộp giữ chỗ "Phòng đang cập nhật", trình sửa đánh dấu "thiếu file". Test ở Task 6 và Task 13.
3. **Đang trong thang máy thì tải tầng mới thất bại** (mạng chập chờn): cửa mở lại ở tầng cũ và báo "Không tải được tầng, thử lại". Người xem không bị kẹt. Test ở Task 15.
4. **Tiêu đề và thành tích tiếng Việt có dấu, emoji, xuống dòng, ký tự `<script>`:** lưu và hiện nguyên văn, hiện dưới dạng chữ thường (không chạy như HTML). Test ở Task 10 (API) và Task 8 (bảng hiển thị).
5. **File không phải ảnh nhưng đặt đuôi `.jpg`, hoặc ảnh lớn hơn 10 MB:** máy chủ trả 415/413 và trang admin báo lỗi rõ, kho ảnh không bị ghi. Test ở Task 10 và Task 11.

---

## Cấu trúc file

```
lib/geometry/rect.js           – hình chữ nhật xoay, đa giác, va chạm (thuần)
lib/rooms/contract.js          – hằng số khuôn, toạ độ cửa/khung, kiểm tra meta & kết quả build (thuần + three)
lib/rooms/ctx.js               – ctx truyền cho build(): palette, toon()
lib/rooms/placeholder.js       – phòng giữ chỗ
lib/rooms/loader.js            – nạp mảnh qua import(), dựng an toàn
lib/layout/validate.js         – kiểm tra bố cục tầng (thuần)
lib/layout/editor.js           – bám lưới, xoay, hít cửa, hoàn tác (thuần)
lib/world/assembleFloor.js     – ghép khung tầng + phòng → group, vật cản, khung ảnh, thang máy
lib/world/exhibits.js          – gắn ảnh lên khung, tải dần theo khoảng cách
lib/world/elevator.js          – cabin thang máy + máy trạng thái
lib/data/schema.js             – dạng dữ liệu, giá trị mặc định, chuẩn hoá
lib/data/client.js             – đọc dữ liệu công khai
lib/admin/api.js, lib/admin/resizeImage.js – gọi API admin, thu nhỏ ảnh trong trình duyệt
lib/server/store.js, auth.js, images.js, http.js – lưu file, đăng nhập, ảnh, tiện ích route
app/api/**/route.node.js, app/data/[name]/route.node.js, app/uploads/[name]/route.node.js – API Node
app/admin/page.js, app/admin/room-preview/page.js
components/CampusWorld3D.jsx   – (sửa) dùng assembleFloor, nhiều tầng, thang máy
components/world/ExhibitPanel.jsx, ElevatorPanel.jsx, FloorMap.jsx
components/admin/AdminApp.jsx, LoginForm.jsx, ImageLibrary.jsx, FrameAssigner.jsx, LayoutEditor.jsx, FloorSettings.jsx, BackupsPanel.jsx, RoomPreview.jsx
public/rooms/_sample.js        – phòng mẫu đúng khuôn (fixture test + mẫu tham khảo)
public/floors/1/shell.js       – khung tầng 1 (chuyển từ buildWorld hiện tại)
public/floors/2/shell.js       – khung tầng 2 – Tầng Vinh Danh
storage-seed/data/*.json       – dữ liệu khởi tạo
api-php/**                     – bản API PHP (Task 17)
tests/**                       – unit test; tests/contract/** – test hợp đồng API qua HTTP
scripts/smoke.mjs              – kiểm tra giao diện bằng Chrome headless
```

---

## Giai đoạn 1 – Khuôn phòng

### Task 1: Khởi tạo kho git, Vitest và thư viện hình học

**Files:**
- Create: `.gitignore` (thêm `node_modules`, `.next`, `out`, `storage/`, `deploy/`), `vitest.config.mjs`, `lib/geometry/rect.js`, `tests/geometry/rect.test.js`
- Modify: `package.json` (devDeps `vitest@^2.1.9`, `puppeteer-core@^23`; scripts `"test": "vitest run"`, `"test:contract": "vitest run tests/contract"`, `"smoke": "node scripts/smoke.mjs"`)

**Interfaces – Produces:**
- `toWorld([lx, lz], {x, z, rot}) -> [wx, wz]`: `wx = x + lx·cosθ − lz·sinθ`, `wz = z + lx·sinθ + lz·cosθ`, với θ = rot độ.
- `rectCorners({x, z, w, d, rot}) -> [[x,z]×4]` · `rectEdges(rect) -> [[ax,az,bx,bz]×4]`
- `rectsOverlap(a, b) -> boolean` (SAT; chỉ chạm cạnh = `false`) · `rectGap(a, b) -> number` (0 nếu chồng)
- `pointInPolygon([x,z], poly) -> boolean` · `polygonContainsRect(poly, rect) -> boolean`

- [ ] **Step 1:** `git init`, tạo `.gitignore`, cài devDeps, tạo `vitest.config.mjs` (`environment: 'node'`, `include: ['tests/**/*.test.js']`, `exclude: ['tests/contract/**']`). Commit toàn bộ code hiện có: `git add -A && git commit -m "chore: snapshot dự án trước khi làm tour nhiều tầng"`.
- [ ] **Step 2: Viết test lỗi** `tests/geometry/rect.test.js`:
  - `toWorld([1,0],{x:0,z:0,rot:90})` ≈ `[0,1]`; `toWorld([0,-1],{x:5,z:5,rot:180})` ≈ `[5,6]`
  - hai phòng 10×10 tại `x:0` và `x:10`, `rot:0` → `rectsOverlap === false`, `rectGap === 0`; tại `x:9` → `true`; tại `x:11.5` → `rectGap ≈ 1.5`
  - phòng 10×10 `rot:45` tại `x:12` so với phòng `rot:0` tại `x:0` → `rectsOverlap === true` (góc chéo đâm vào, vì bán đường chéo ≈ 7,07)
  - `polygonContainsRect(hình vuông 20×20 quanh gốc, {x:0,z:0,w:10,d:10,rot:45}) === true`; đặt ở `x:6` → `false`
- [ ] **Step 3:** Chạy `npx vitest run tests/geometry`. Kỳ vọng: FAIL (module chưa có).
- [ ] **Step 4:** Viết `lib/geometry/rect.js` (SAT trên 2×2 trục; `rectGap` = khoảng cách nhỏ nhất giữa các cạnh khi không chồng).
- [ ] **Step 5:** Chạy `npm test`. Kỳ vọng: PASS. Commit `feat(geometry): hình chữ nhật xoay & đa giác`.

### Task 2: Khuôn phòng – kiểm tra meta và kết quả build

**Files:**
- Create: `lib/rooms/contract.js`, `lib/rooms/ctx.js`, `lib/rooms/placeholder.js`, `public/rooms/_sample.js`, `tests/rooms/contract.test.js`

**Interfaces:**
- Consumes: `rectEdges` (Task 1).
- Produces:
  - `LIMITS = { minRoomSize: 7, minDoorWidth: 1.8, minDoorHeight: 2.6, minWalkway: 1.5, maxTriangles: 40000, maxMeshes: 150 }`
  - `doorLocal(meta, door) -> { x, z, nx, nz, width }`: tâm cửa và pháp tuyến hướng ra ngoài. Quy ước offset dương = bên phải khi đứng trong phòng nhìn vào tường: N `(offset, −d/2)` pháp tuyến `(0,−1)` · E `(w/2, offset)` `(1,0)` · S `(−offset, d/2)` `(0,1)` · W `(−w/2, −offset)` `(−1,0)`.
  - `frameLocal(meta, frame) -> { x, y, z, rotY }`. `kind` mặc định là `'wall'`; standee là `{ id, kind: 'standee', x, z, rot, w, h }`.
  - `wallSegments(meta, openDoorIds = all) -> [[ax,az,bx,bz]]`: 4 tường trừ lỗ cửa, toạ độ trong phòng.
  - `validateMeta(meta, { expectedId, isShell = false }) -> { errors: string[], warnings: string[] }`. Khung tầng (`isShell`) bỏ qua kiểm tra kích thước tối thiểu, nhưng bắt buộc có `walkable` (≥ 3 điểm) và `elevators` (mảng).
  - `validateBuild(meta, result, THREE) -> { errors, warnings }`: `result.group` là Object3D; `colliders` là mảng `{x,z,w,d}` số hữu hạn; mỗi `meta.frames[i]` có mesh tên `frame:<id>`; số tam giác < 40.000; nhiều hơn 150 mesh chỉ là cảnh báo; nếu có `result.update` thì phải là hàm.
  - **Mở rộng khuôn, cho mọi phòng:**
    - **Điểm thông tin (tuỳ chọn):** `meta.points: [{ id, title, tag?, desc, specs?: [{label, value}], x, z, y = 1.6, standX?, standZ? }]` (toạ độ trong phòng). `pointLocal(meta, point) -> { x, y, z, standX, standZ }`, trong đó chỗ đứng mặc định là cách điểm 1,2 m về phía `spawn`.
    - **Chuyển động (tuỳ chọn):** `build()` có thể trả thêm `update(dt, t)` để chạy hoạt cảnh.
  - `checkWalkability(meta, colliders, radius = 0.42) -> { errors }`: tìm đường trên lưới 0,25 m bên trong phòng, coi tường (`wallSegments`) và `colliders` là chỗ chặn, có tính bán kính người chơi. Báo lỗi khi từ tâm cửa vào phòng không đi tới được: `spawn`, điểm cách 1 m trước mỗi khung tường, mỗi standee, và chỗ đứng của mỗi điểm thông tin. Ví dụ lỗi: `"Không đi tới được khung f3"`.
  - `countTriangles(object3d) -> number`
  - `createRoomCtx(THREE) -> { palette, toon(color) }`. `palette` dùng đúng các giá trị trong prompt Gemini, `toon` dùng MeshToonMaterial có cache.
  - `placeholderMeta(id, name = id) -> meta` (10 × 10 × 3,2 m, cửa `main` S rộng 2,0, khung f1–f4 trên tường N và E) · `buildPlaceholder(THREE, ctx, meta, message = 'Phòng đang cập nhật') -> { group, colliders }`
- `public/rooms/_sample.js`: phòng 9 × 8 × 3,2 m viết đúng khuôn trong prompt (2 cửa `main` S và `east` E, 6 khung, 2 bàn có collider). Dùng làm fixture test.

- [ ] **Step 1: Viết test lỗi:**
  - `validateMeta` của `_sample` → không lỗi; `size.w = 6` → lỗi chứa `"7"`; cửa `width: 1.2` → lỗi chứa `"1.8"`; `id` khác tên file → lỗi
  - `doorLocal` của cửa S offset 1 trên phòng 10×8 → `{x:-1, z:4, nx:0, nz:1}`
  - `wallSegments` của phòng 10×8 có một cửa S rộng 2 giữa tường → 5 đoạn, tổng chiều dài 34
  - `validateBuild(_sample.meta, _sample.build(THREE, createRoomCtx(THREE)), THREE)` → không lỗi; xoá một mesh `frame:f1` → lỗi chứa `frame:f1`
  - `buildPlaceholder` → qua `validateBuild` không lỗi
  - `checkWalkability(_sample)` → không lỗi; thêm một collider 9 × 1 m chắn ngang giữa phòng → có lỗi chứa `"Không đi tới được"`
  - `validateBuild` với `update: 'x'` (không phải hàm) → có lỗi
- [ ] **Step 2:** Chạy `npx vitest run tests/rooms`. Kỳ vọng: FAIL.
- [ ] **Step 3:** Viết 3 module và `_sample.js`. Thông báo lỗi bằng tiếng Việt, có số liệu, ví dụ `"Cửa main rộng 1.2 m – tối thiểu 1.8 m"`.
- [ ] **Step 4:** `npm test` → PASS. Commit `feat(rooms): khuôn phòng, ctx, phòng giữ chỗ, phòng mẫu`.

### Task 3: Nạp mảnh an toàn

**Files:**
- Create: `lib/rooms/loader.js`, `tests/rooms/loader.test.js`, `tests/fixtures/rooms/broken-throws.js`, `tests/fixtures/rooms/broken-meta.js`

**Interfaces:**
- Consumes: Task 2.
- Produces:
  - `loadPiece(url, { expectedId, isShell }) -> Promise<{ ok, meta, build, errors, warnings }>`: dùng `import(/* webpackIgnore: true */ url)`. Lỗi mạng hoặc cú pháp → `ok:false`, `errors:['Không tải được …']`.
  - `roomUrl(id) = '/rooms/' + id + '.js'` · `shellUrl(floorId) = '/floors/' + floorId + '/shell.js'`
  - `instantiatePiece(THREE, ctx, piece, { id, name }) -> { group, colliders, meta, errors, warnings, isPlaceholder }`: gọi `build` trong try/catch rồi `validateBuild`. Có lỗi thì thay bằng `buildPlaceholder` (meta giữ chỗ nhưng giữ `id`/`name`) và trả `isPlaceholder: true` kèm lỗi.

- [ ] **Step 1: Viết test lỗi** (truyền URL dạng `file://` qua `pathToFileURL`):
  - `_sample` → `ok:true`, dựng ra `isPlaceholder:false`
  - `broken-throws.js` (`build` ném lỗi) → `isPlaceholder:true`, `errors[0]` chứa thông báo lỗi
  - `broken-meta.js` (thiếu `doors`) → `ok:false`
  - đường dẫn không tồn tại → `ok:false`, không ném lỗi ra ngoài
- [ ] **Step 2:** Chạy, kỳ vọng FAIL. **Step 3:** Viết `loader.js`. **Step 4:** `npm test` PASS. Commit `feat(rooms): nạp mảnh an toàn, tự thay phòng giữ chỗ`.

### Task 3A: Tách 11 phòng từ file HTML của Gemini thành file phòng theo khuôn

**Files:**
- Create: `public/rooms/_lib/umt-kit.js` (các hàm dùng chung tách từ HTML: `createStylizedBox`, các hàm `create*Texture`, `createLushPottedPlant`, `createCartoonPersonNPC`, `createDoorSignTexture`, `drawRoundedRect`…, đổi sang dạng `export function name(THREE, …)`, không dùng biến toàn cục).
- Create: `public/rooms/{atrium,lobby1,onehub,admissions,coffee1,library,libhall,winlab,imac,studio,auditorium}.js` (mỗi phòng `import * as kit from './_lib/umt-kit.js'`).
- Create: `tests/rooms/extracted.test.js`
- Đọc: `umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html`. Mỗi phòng nằm trong hàm `build<Tên>Scene()`, kích thước lấy từ `ROOM_CONFIG`, điểm thông tin lấy từ `ROOM_HOTSPOTS`. **Không sửa file HTML.**

**Interfaces:**
- Consumes: khuôn ở Task 2, gồm cả `points`, `update` và `checkWalkability`.
- Produces: 11 phòng, `id` khớp tên file.
  - **Từ `ROOM_CONFIG`:** `meta.size` lấy `width` → `w`, `length` → `d`, `height` → `h`; `meta.spawn` lấy từ `spawnPos`.
  - **`meta.points`:** chuyển từ `ROOM_HOTSPOTS[id]`, với `pos` → `x, y, z`, `standPos` → `standX, standZ`, giữ `title`, `tag`, `desc`, `specs`. Bỏ `actionFn`, `actionText`, `icon`.
  - **`meta.doors`:** ít nhất một cửa `main` rộng 2,0 m. Đặt ở tường mà file HTML vẽ bằng kính hoặc tường có lối vào; nếu không có thì dùng tường S. `lobby1` thêm cửa `hub` ở tường nối sang `onehub`.
  - **`meta.frames`:** 4–10 khung tường ở mảng tường trống, không đè lên đồ vật hay ảnh trang trí sẵn có.
  - **Tường:** bỏ các hộp tường liền khối gốc, dựng lại bằng `kit.buildWalls(THREE, ctx, meta, { color, glassWalls: ['N'] })` (hàm mới trong kit, có chừa lỗ cửa theo `wallSegments`).
  - **Vật cản:** thêm hộp vật cản cho mọi đồ vật cao trên 0,5 m.
  - **Bỏ khỏi code gốc:** các nút bật/tắt và biến trạng thái `is*On`, `*Mode`; các lệnh tạo đèn chiếu toàn cảnh, bầu trời, camera.
  - **`update(dt, t)`:** chỉ giữ chuyển động tự chạy.
  - **Màu:** `0x002D74` và `'#002D74'` thay bằng `ctx.palette.navy` (`#1E376C`).
  - **Tương thích three 0.170:** texture vẽ bằng canvas phải đặt `colorSpace = THREE.SRGBColorSpace`.

- [ ] **Step 1: Viết test lỗi** `tests/rooms/extracted.test.js`, chạy cùng một bộ kiểm tra cho cả 11 id:
  - `loadPiece` → `ok`
  - `validateMeta` và `validateBuild` (THREE 0.170, `createRoomCtx`) → không lỗi
  - `checkWalkability` → không lỗi
  - `meta.points.length` bằng đúng số điểm của phòng đó trong `ROOM_HOTSPOTS` (test đọc file HTML, đếm các `id:` trong khối của phòng)
  - mã nguồn file phòng không chứa `002D74` (không phân biệt hoa thường) và không chứa `document.getElementById`
- [ ] **Step 2:** Chạy `npx vitest run tests/rooms/extracted.test.js`. Kỳ vọng: FAIL.
- [ ] **Step 3:** Tách `umt-kit.js` trước, rồi lần lượt từng phòng. Phòng nào xong thì chạy test của phòng đó.
- [ ] **Step 4:** `npm test` PASS. Mở `/admin/room-preview?id=<id>` cho từng phòng sau khi làm xong Task 9 (ghi việc này vào báo cáo của task). Commit `feat(rooms): tách 11 phòng từ bản HTML của Gemini`.

---

## Giai đoạn 2 – Tầng 1 ghép từ cấu hình

### Task 4: Dạng dữ liệu, dữ liệu khởi tạo, đọc dữ liệu công khai

**Files:**
- Create: `lib/data/schema.js`, `lib/data/client.js`, `storage-seed/data/{site,layout,exhibits,images}.json`, `tests/data/schema.test.js`

**Interfaces – Produces:**
- `site = { revision, startFloor: '1', floors: [{ id, label, name, status: 'open'|'soon', shell: id }] }`. Dữ liệu khởi tạo:
  - `1`: "Tầng 1"
  - `2`: "Tầng 2 – Phòng Vinh Danh"
  - `3`: "Lầu 3 – Thư viện & Phòng Lab"
  - `9`: "Lầu 9 – Hội trường"
  - Cả 4 tầng đều `open`, `shell` trùng `id`.
- `layout = { revision, floors: { [id]: { shellScale, plan: { image, pxPerMeter, offsetX, offsetZ, rotation }, rooms: [{ id, x, z, rot }], connections: [{ a: 'roomId.doorId', b: 'roomId.doorId' }] } } }`.
  - **Tầng 1:** `shellScale: 1.75`, `plan.image: '/panos/so-do.jpg'`, 7 phòng theo bảng ở đầu plan. Vị trí ban đầu suy từ `blueprintCoord` trong `ROOM_CONFIG` của file HTML, đổi sang mét theo khung tầng 1. Có `connections` `lobby1.hub ↔ onehub.main`.
  - **Tầng 2:** `rooms: []`.
  - **Tầng 3:** 4 phòng theo bảng ở đầu plan, xếp hai bên hành lang.
  - **Tầng 9:** `auditorium`.
  - Tầng 2, 3, 9 có `shellScale: 1`, `plan.image: null`.
- `exhibits = { revision, frames: { [pieceKey]: { [frameId]: { imageId, focusX: 0.5, focusY: 0.5 } } } }`, với `pieceKey = roomId | 'shell-' + floorId`.
- `images = { revision, items: { [imageId]: { title, caption, credit, achievement, w, h, createdAt } } }`. **Quyết định của plan:** bọc trong `items` để có chỗ cho `revision`. Spec 7.1 ghi `images.json` không có lớp bọc.
- `TEXT_LIMITS = { caption: 300, achievement: 2000 }`
- `normalizeSite(json)`, `normalizeLayout(json)`, `normalizeExhibits(json)`, `normalizeImages(json)`: điền giá trị mặc định, bỏ trường lạ, ép `rot` về khoảng 0–359.
- `fetchPublicData({ base = '' } = {}) -> Promise<{ site, layout, exhibits, images }>`: `fetch(base + '/data/<name>.json')`, thất bại thì dùng dữ liệu khởi tạo (import tĩnh).

- [ ] **Step 1: Viết test lỗi:** `normalizeLayout({floors:{'1':{rooms:[{id:'a',x:1,z:2,rot:-45}]}}})` → `rot === 315`, `shellScale === 1` (mặc định khi thiếu), `connections` là `[]`; các file `storage-seed` sau khi chuẩn hoá phải giữ nguyên (idempotent); `normalizeImages` cắt `caption` dài 400 ký tự còn 300.
- [ ] **Step 2–4:** FAIL → viết code → PASS. Commit `feat(data): dạng dữ liệu và dữ liệu khởi tạo`.

### Task 5: Kiểm tra bố cục tầng

**Files:**
- Create: `lib/layout/validate.js`, `tests/layout/validate.test.js`

**Interfaces:**
- Consumes: Task 1, `doorLocal`, `LIMITS`.
- Produces: `validateFloor({ walkable, shellObstacles: [{x,z,w,d,rot}], rooms: [{ id, meta, x, z, rot }], connections }) -> issues: [{ roomId, code, message }]`.
  - Mã lỗi: `OVERLAP` (chồng phòng khác hoặc chồng vật cản của khung tầng), `OUTSIDE` (không nằm trọn trong `walkable`), `DOOR_BLOCKED` (hình chữ nhật 1,5 m × bề rộng cửa trước cửa không nằm trọn trong `walkable`, hoặc chạm phòng hay vật cản), `TIGHT_GAP` (`0 < rectGap < 1.5`).
  - Hai phòng có nối cửa với nhau được miễn `DOOR_BLOCKED` cho cửa đó và miễn `TIGHT_GAP` giữa chúng.
  - `message` bằng tiếng Việt, ví dụ `"Cửa main của Phòng ONE UMT Hub bị chắn"`.

- [ ] **Step 1: Viết test lỗi** (walkable 40×40, phòng 10×10): đặt rời nhau thì không có lỗi; chồng nhau thì có `OVERLAP` cho cả hai; cách nhau 1 m thì có `TIGHT_GAP`; cửa S quay vào sát tường bao thì có `DOOR_BLOCKED`; hai phòng áp sát (`gap 0`) và có `connections` thì không lỗi; phòng `rot 45` vắt qua mép `walkable` thì có `OUTSIDE`.
- [ ] **Step 2–4:** FAIL → viết code → PASS. Commit `feat(layout): kiểm tra bố cục tầng`.

### Task 6: Ghép tầng

**Files:**
- Create: `lib/world/assembleFloor.js`, `tests/world/assembleFloor.test.js`

**Interfaces:**
- Consumes: Task 2, 3, 5.
- Produces: `assembleFloor(THREE, ctx, { floorId, shell: instantiatedPiece, rooms: { [id]: instantiatedPiece }, floorLayout }) -> { group, segments, frames, elevators, walkable, anchors, roomSpawns, issues, missingRooms }`
  - Khung tầng đặt ở gốc. `meta.walkable`, `meta.elevators`, `meta.anchors` và vị trí khung tầng được nhân với `floorLayout.shellScale`. Bản thân `shell.build` nhận `ctx.shellScale` để tự giãn vị trí đồ vật (xem Task 7).
  - Mỗi phòng: `group.position = (x, 0, z)`, `group.rotation.y = −rot·π/180`.
  - `segments`: tường phòng (`wallSegments`, chừa lỗ cho mọi cửa) đổi sang toạ độ thế giới, cộng với `rectEdges` của mọi collider (phòng và khung tầng).
  - `frames: [{ key: pieceKey, frameId, mesh, kind, world: { x, y, z } }]` lấy từ các mesh `frame:<id>`.
  - `roomSpawns[id] = toWorld(meta.spawn)`.
  - `points: [{ key, point, world: { x, y, z, standX, standZ } }]` lấy từ `meta.points` của khung tầng và mọi phòng.
  - `updaters: [(dt, t) => void]` gồm các hàm `update` của các mảnh. `CampusWorld3D` gọi chúng mỗi khung hình.
  - `missingRooms`: id có trong layout nhưng `rooms[id]` là phòng giữ chỗ do thiếu file.
  - `issues`: kết quả `validateFloor`.

- [ ] **Step 1: Viết test lỗi:**
  - Khung tầng mẫu 40×40 cộng `_sample` tại `{x:5, z:0, rot:90}`: số đoạn tường > 0; khung `f1` có toạ độ thế giới đúng theo `toWorld`.
  - Layout nhắc tới `ghost-room` mà không có file (truyền phòng giữ chỗ do Task 3 sinh) → `missingRooms` là `['ghost-room']`, không ném lỗi. **(Review Focus 2)**
  - `shellScale 2` → `walkable` của khung tầng mẫu giãn đúng gấp 2.
- [ ] **Step 2–4:** FAIL → viết code → PASS. Commit `feat(world): ghép khung tầng và phòng theo bố cục`.

### Task 7: Khung tầng 1 và đưa `CampusWorld3D` sang dùng `assembleFloor`

**Files:**
- Create: `public/floors/1/shell.js`, `tests/world/shell1.test.js`
- Modify: `components/CampusWorld3D.jsx` (bỏ `buildWorld` và các hằng `BLOCK_*`; giữ bầu trời, ánh sáng, cỏ, cây, mây, người chơi, camera, điểm tham quan, giao diện), `data/tourData.js` (thêm `roomId` theo bảng ở mục 10 của spec: `sanh2→atrium`, `coffee→coffee1`, `sanh1→lobby1`, `hub→onehub`, `thuvien→library`, `thuvien2→libhall`, `tuyensinh→admissions`, `sanh3→sanh3`; xoá node `phonghoc`)

**Interfaces:**
- Consumes: Task 3, 4, 6.
- Produces:
  - `public/floors/1/shell.js` theo khuôn khung tầng. Nội dung chuyển từ `buildWorld` hiện tại, **chỉ phần vỏ**: tường bao, vách kính, cột, lối vào, chữ "LỐI VÀO".
  - **Bỏ** khán đài, quầy Coffee, bục lightbox, sân khấu và 3 khối nhà NE, LIB, SE, vì đã nằm trong các phòng `atrium`, `coffee1`, `auditorium`… (spec mục 10). **Thêm dải hành lang phụ** sau tường Nam (sâu 12 m, hở nối với sảnh qua 2 lối rộng 3 m tại vị trí cửa cũ `x px 740` và `1035`). **Thang máy** đặt trong dải phụ, ở giữa 2 lối đó.
  - Toạ độ gốc theo sa bàn thật, 40 px = 1 m. `meta.walkable`, `meta.elevators`, `meta.anchors` (`entrance`, `hall` giữa sảnh, `elevator` ngay trước cửa thang máy) ở đơn vị mét thật. `build` nhân vị trí với `ctx.shellScale`, giữ nguyên kích thước đồ vật.
  - Khung ảnh ở sảnh: `meta.frames` gồm khoảng 12 khung trên tường bao (id `s1`…).
  - `CampusWorld3D` nhận prop `floorId` (mặc định `site.startFloor`). Khi khởi tạo: `fetchPublicData` → nạp khung tầng và các phòng của tầng → `assembleFloor` → va chạm dùng `segments`. Bỏ `circles`, vì collider tròn đã chuyển thành hộp trong khung tầng.
  - **Điểm thông tin trong phòng** (`assembly.points`): hiện bằng quả cầu phát sáng giống điểm tham quan hiện có. Bấm vào, hoặc đứng gần nhấn E, thì mở bảng gồm tag, tiêu đề, mô tả và bảng `specs`. Nếu phòng có node ảnh 360° (theo `roomId`) thì bảng có thêm nút "Xem ảnh 360°".
  - Vị trí điểm tham quan (node ảnh 360°): có `roomId` thì đặt ở `roomSpawns[roomId]`; có `anchor` thì đặt ở `anchors[anchor]` (đã được `assembleFloor` nhân sẵn `shellScale`, không nhân lại).

- [ ] **Step 1: Viết test lỗi** `tests/world/shell1.test.js`: `loadPiece(shell1, {isShell:true})` → `ok`; `validateBuild` không lỗi; với `shellScale 1.75` và **chưa có phòng nào**, đi theo đường thẳng `entrance → hall → elevator` không cắt đoạn `segments` nào của khung tầng; `elevators.length === 1`; ghép đủ 7 phòng theo layout khởi tạo thì `validateFloor` không có lỗi `OUTSIDE` hay `OVERLAP`.
- [ ] **Step 2–4:** FAIL → viết code → PASS (`npm test`).
- [ ] **Step 5: Kiểm tra giao diện:** tạo `scripts/smoke.mjs` (puppeteer-core, `CHROME_PATH` mặc định là `C:/Program Files/Google/Chrome/Application/chrome.exe`, `BASE_URL` mặc định là `http://localhost:3011`). Kịch bản `floor1`: tải trang, chờ canvas, không có `pageerror`, đi phím W 2 giây, mở MAP VIEW, chụp `smoke-out/floor1-*.png`. Chạy `npm run build && npm start` (chạy nền) rồi `npm run smoke -- floor1`. Kỳ vọng: in ra `OK floor1`. Các phòng chưa có file Gemini hiện thành hộp giữ chỗ có biển "Phòng đang cập nhật".
- [ ] **Step 6:** Commit `feat(world): khung tầng 1 + tour ghép từ layout.json`.

### Task 8: Ảnh trưng bày trên tường và bảng thành tích

**Files:**
- Create: `lib/world/exhibits.js`, `components/world/ExhibitPanel.jsx`, `tests/world/exhibits.test.js`
- Modify: `components/CampusWorld3D.jsx` (bấm vào khung, hoặc đứng trong 3 m rồi nhấn E, thì mở `ExhibitPanel`; bảng điểm tham quan hiện tại dùng chung phần khung)

**Interfaces:**
- Consumes: `frames` (Task 6), `exhibits`, `images` (Task 4).
- Produces:
  - `resolveExhibit(exhibits, images, key, frameId) -> { imageId, image, focusX, focusY } | null`: trả `null` nếu chưa gán **hoặc ảnh đã bị xoá khỏi `images.items`**.
  - `createExhibitManager(THREE, { frames, exhibits, images, uploadsBase = '/uploads' }) -> { update(px, pz), pick(object3d) -> frameRecord|null, dispose() }`. Dưới 12 m dùng bản `-1600.webp`, dưới 40 m dùng `-512.webp`, xa hơn thì không tải. Ảnh được cắt vừa khung theo `focusX` và `focusY`. Khung trống: tấm màu `surface-muted` kèm logo UMT mờ, `pick` trả `null`.
  - `ExhibitPanel` props `{ image, onClose }`: hiện tiêu đề, mô tả, người cung cấp, và mục **"Thành tích"** khi có `achievement`. Chữ hiện bằng text node, xuống dòng dùng `whitespace-pre-line`.

- [ ] **Step 1: Viết test lỗi:** `resolveExhibit` với `imageId` không còn trong `images.items` → `null` **(Review Focus 1)**; chọn bản ảnh theo khoảng cách 5 m → 1600, 20 m → 512, 50 m → không tải.
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5: Kiểm tra giao diện:** thêm vào `storage-seed` một ảnh mẫu có `title` là `"Giải Nhất 🏆 <script>x</script>"` và `achievement` có 2 dòng, gán vào khung `s1`. Kịch bản smoke `exhibit` mở bảng của khung đó, kiểm tra `innerText` chứa nguyên chuỗi `<script>x</script>`, không có thẻ `script` mới trong DOM, có xuống dòng. **(Review Focus 4)** Chạy `npm run smoke -- exhibit`, kỳ vọng `OK exhibit`.
- [ ] **Step 6:** Commit `feat(world): ảnh trưng bày và bảng thành tích`.

### Task 9: Trang xem thử phòng

**Files:**
- Create: `app/admin/room-preview/page.js`, `components/admin/RoomPreview.jsx`
- Modify: `components/CampusWorld3D.jsx` (prop `previewRoomId`: dựng tầng gồm một khung tầng giả, sàn 40 × 40 m có tường bao, và đúng một phòng tại gốc; không dùng dữ liệu máy chủ)

**Interfaces:**
- Consumes: Task 3, 6, 7.
- Produces: `/admin/room-preview?id=<id>`. Nửa trái là tour đi thử phòng `id`. Nửa phải là báo cáo: `errors` (đỏ), `warnings` (vàng), số tam giác, số mesh, kích thước, danh sách cửa và khung. Trang này chưa cần đăng nhập ở task này. Task 11 sẽ đặt nó sau cổng đăng nhập.

- [ ] **Step 1:** Kịch bản smoke `preview`: mở `?id=_sample` → báo cáo "0 lỗi", canvas có hình; mở `?id=khong-co` → báo cáo có lỗi "Không tải được", tour vẫn hiện phòng giữ chỗ.
- [ ] **Step 2:** Viết trang. **Step 3:** `npm run smoke -- preview`, kỳ vọng `OK preview`. Commit `feat(admin): trang xem thử phòng`.

---

## Giai đoạn 3 – Máy chủ và trang admin

### Task 10: Lưu dữ liệu, đăng nhập, ảnh, API Node

**Files:**
- Create: `lib/server/store.js`, `lib/server/auth.js`, `lib/server/images.js`, `lib/server/http.js`, `app/api/{login,logout,session,password,upload,exhibits,rooms,backups}/route.node.js`, `app/api/images/[id]/route.node.js`, `app/api/layout/{draft,publish}/route.node.js`, `app/api/backups/[name]/restore/route.node.js`, `app/data/[name]/route.node.js`, `app/uploads/[name]/route.node.js`, `next.config.mjs`, `tests/server/{store,auth,images}.test.js`, `tests/contract/api.test.js`

**Interfaces – Produces:**
- `createStore(rootDir) -> { readJson(name), writeJson(name, data, { expectedRevision }) -> { revision }, listBackups(name?), restoreBackup(fileName), dataDir, uploadsDir }`
  - `name ∈ { site, layout, layout.draft, exhibits, images, auth }`.
  - Khi `storage/` trống thì chép từ `storage-seed/`.
  - Ghi vào file `.tmp` rồi `rename`. Trước khi ghi, chép bản cũ sang `backups/<name>-<yyyyMMddHHmmss>.json` và chỉ giữ 10 bản mới nhất mỗi loại.
  - `revision` lệch thì ném `ConflictError` (`status 409`).
- `hashPassword(pw) -> 'scrypt$<salt>$<hash>'` · `verifyPassword(pw, stored)`
- `signSession(secret, now) -> token` · `verifySession(token, secret, now)`: TTL 8 giờ, ký HMAC-SHA256, cookie `umt_admin` có `HttpOnly; SameSite=Lax; Path=/`.
- `createLimiter()`: sai 5 lần thì khoá 15 phút theo IP.
- `auth.json = { hash, secret }`: lần chạy đầu tạo từ biến môi trường `ADMIN_PASSWORD`. Thiếu biến này thì API admin trả 503 kèm thông báo "Chưa đặt ADMIN_PASSWORD".
- `sniffImageType(buf) -> 'webp'|'jpeg'|'png'|null` (kiểm tra magic bytes) · `newImageId()` (12 ký tự hex ngẫu nhiên) · `saveImagePair(dir, id, largeBuf, smallBuf)`.
- `lib/server/http.js`: `requireAdmin(request) -> Response|null` (kiểm cookie và `Origin` khớp `Host`), `json(data, status)`, `readJsonBody(request, maxBytes)`.
- Các route theo bảng 7.2 của spec. Thêm 2 route: **`GET /api/session` → `{ loggedIn }`** và **`POST /api/password` `{ current, next }`** (đổi mật khẩu theo spec 6.1).
  - `PUT /api/layout/draft` nhận `{ revision, site, layout }`.
  - `POST /api/layout/publish` ghi `site.json` và `layout.json` từ bản nháp.
  - `GET /api/layout/draft` (chỉ admin) trả bản nháp, hoặc bản đã xuất bản nếu chưa có nháp.
  - `POST /api/upload` dạng multipart với các trường `large`, `small`, `title`, `caption`, `credit`, `achievement`. Trả 413 nếu `large` lớn hơn 10 MB; 415 nếu `sniffImageType` trả `null`.
  - `GET /api/rooms` → `{ rooms: [{ id, file }], shells: ['1', '2'] }`: đọc thư mục `public/rooms` (bỏ file bắt đầu bằng `_`) và `public/floors`.
  - `/data/[name]` chỉ phục vụ 4 tên công khai, kèm `Cache-Control: public, max-age=60`; tên khác trả 404.
- `next.config.mjs`: `BUILD_TARGET=static` thì dùng `output: 'export'` và `pageExtensions: ['jsx','js']`; ngược lại dùng `pageExtensions: ['node.js','jsx','js']` để các file `route.node.js` chỉ tồn tại ở bản Node. Cả hai đều đặt `images: { unoptimized: true }`. Thư mục lưu trữ là `process.env.STORAGE_DIR ?? './storage'`.

- [ ] **Step 1: Viết test lỗi** (thư mục tạm dùng `fs.mkdtemp`):
  - **store:** ghi 12 lần thì còn đúng 10 bản sao lưu; `expectedRevision` cũ thì ném `ConflictError`; ghi xong đọc lại khớp; `restoreBackup` đưa nội dung cũ về.
  - **auth:** mật khẩu đúng và sai; token hết hạn sau 8 giờ 1 giây; sai lần thứ 5 thì `locked: true`, sau 15 phút thì mở.
  - **images:** byte đầu của JPEG, PNG, WebP nhận đúng loại; file văn bản đổi đuôi `.jpg` → `null` **(Review Focus 5)**.
- [ ] **Step 2–4:** FAIL → viết code → PASS (`npm test`).
- [ ] **Step 5: Test hợp đồng** `tests/contract/api.test.js` (`describe.skipIf(!process.env.API_BASE)`, đọc `ADMIN_PASSWORD` từ biến môi trường):
  - chưa đăng nhập mà `PUT /api/exhibits` → 401; sai mật khẩu 5 lần → lần thứ 6 nhận 429
  - đăng nhập xong `GET /api/session` → `loggedIn: true`
  - upload ảnh PNG 1×1 với `title` là `"Thành tích 🏆\n<script>"` → `GET /data/images.json` trả lại nguyên văn **(Review Focus 4)**
  - upload file văn bản → 415, kho ảnh không đổi; upload 11 MB → 413 **(Review Focus 5)**
  - `PUT /api/exhibits` với `revision` cũ → 409
  - `PUT /api/layout/draft` rồi `POST /api/layout/publish` → `/data/layout.json` đổi theo
  - `GET /data/auth.json` → 404
  - Chạy: `ADMIN_PASSWORD=test123 npm run dev`, sau đó `API_BASE=http://localhost:3011 ADMIN_PASSWORD=test123 npm run test:contract`. Kỳ vọng: PASS.
- [ ] **Step 6:** Commit `feat(server): lưu dữ liệu, đăng nhập, ảnh và API Node`.

### Task 11: Trang admin – khung, đăng nhập, kho ảnh

**Files:**
- Create: `app/admin/page.js`, `components/admin/{AdminApp,LoginForm,ImageLibrary}.jsx`, `lib/admin/api.js`, `lib/admin/resizeImage.js`, `tests/admin/resizeImage.test.js`
- Modify: `app/admin/room-preview/page.js` (bọc trong cổng đăng nhập)

**Interfaces:**
- Consumes: API của Task 10.
- Produces:
  - `lib/admin/api.js`: `getSession`, `login(pw)`, `logout`, `changePassword(current, next)`, `uploadImage({ large, small, meta })`, `updateImage(id, patch)`, `deleteImage(id)`, `getPublic()`, `saveExhibits(data)`, `getDraft()`, `saveDraft({ revision, site, layout })`, `publish()`, `listPieces()`, `listBackups()`, `restoreBackup(name)`. Lỗi được ném dưới dạng `ApiError { status, message }`, với thông báo tiếng Việt cho 401, 409, 413, 415, 429.
  - `planResize(w, h, maxEdge) -> { w, h }` (thuần, có test) · `resizeToWebp(file, maxEdge) -> Promise<Blob>` (canvas, `toBlob('image/webp', 0.85)`).
  - `AdminApp`: thanh bên trái gồm "Ảnh trưng bày", "Bố cục tầng", "Tầng & thang máy", "Sao lưu", "Đổi mật khẩu", "Đăng xuất". Màn hình mặc định là Ảnh trưng bày.
  - `ImageLibrary`: kéo thả nhiều file; file trên 10 MB bị từ chối ngay trong trình duyệt. Hiện thanh tiến độ cho từng file. Lưới ảnh dạng ô, bấm vào thì sửa tiêu đề, mô tả (đếm 300 ký tự), người cung cấp, thành tích (đếm 2.000 ký tự, ô nhiều dòng). Xoá ảnh đang được treo thì hỏi xác nhận, liệt kê nơi đang treo.

- [ ] **Step 1: Viết test lỗi** cho `planResize`: `(4000, 3000, 1600)` → `(1600, 1200)`; `(800, 600, 1600)` → giữ nguyên; `(1000, 5000, 512)` → `(102, 512)`.
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Kịch bản smoke `admin-images` (cần `ADMIN_PASSWORD`):
  - đăng nhập sai báo lỗi; đăng nhập đúng thì hiện kho ảnh
  - tải `tests/fixtures/img/sample.jpg` lên, sửa tiêu đề rồi tải lại trang thì tiêu đề còn đó
  - tải `tests/fixtures/img/not-image.jpg` thì hiện thông báo 415 **(Review Focus 5)**
  - Chạy `npm run smoke -- admin-images`, kỳ vọng `OK admin-images`.
- [ ] **Step 6:** Commit `feat(admin): đăng nhập và kho ảnh`.

### Task 12: Treo ảnh vào khung

**Files:**
- Create: `components/admin/FrameAssigner.jsx`, `lib/admin/framePlan.js`, `tests/admin/framePlan.test.js`

**Interfaces:**
- Consumes: Task 2 (`doorLocal`, `frameLocal`), Task 3 (`loadPiece`), Task 11 (`api`).
- Produces:
  - `framePlanShapes(meta) -> { outline: { w, d }, doors: [{ x, z, width, wall }], frames: [{ id, kind, x, z, w, wall? }] }`: dữ liệu để vẽ sơ đồ SVG nhìn từ trên xuống.
  - `FrameAssigner`:
    - **Chọn chỗ:** chọn Tầng, rồi chọn "Sảnh" (`shell-<id>`) hoặc một phòng.
    - **Sơ đồ:** SVG vẽ khung trên tường thành ô đánh số, standee thành ô đứng giữa sàn. Bên cạnh là danh sách khung kèm ảnh thu nhỏ.
    - **Gán ảnh:** bấm khung rồi chọn ảnh trong kho, hoặc kéo ảnh từ kho thả vào. Có nút "Gỡ ảnh".
    - **Xem trước:** khung xem trước đúng tỉ lệ, bấm vào ảnh xem trước để đặt `focusX` và `focusY`.
    - **Tầng 2:** có bộ lọc "Khung tường / Standee" và ô tìm theo số.
    - **Lưu:** bấm Lưu thì gọi `saveExhibits` (có hiệu lực ngay). Nhận 409 thì báo "Có người vừa sửa, tải lại để xem".

- [ ] **Step 1: Viết test lỗi:** với `_sample`, `framePlanShapes` có 6 khung; khung trên tường N nằm ở `z === −d/2`; số khung standee bằng số phần tử `kind:'standee'`.
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Kịch bản smoke `assign`: treo ảnh mẫu vào `s1` rồi lưu; mở tour và đi tới khung `s1` (dùng `anchors`) thì ảnh hiện trên tường. Chạy `npm run smoke -- assign`, kỳ vọng `OK assign`.
- [ ] **Step 6:** Commit `feat(admin): treo ảnh vào khung`.

### Task 13: Trình sửa bố cục tầng (kéo thả phòng)

**Files:**
- Create: `lib/layout/editor.js`, `components/admin/LayoutEditor.jsx`, `tests/layout/editor.test.js`
- Modify: `components/CampusWorld3D.jsx` (`?draft=1` và đã đăng nhập thì dùng `getDraft()` thay cho dữ liệu công khai, kèm dải băng "BẢN NHÁP")

**Interfaces:**
- Consumes: Task 1, 2, 5, 6, 11.
- Produces:
  - `snapPosition(v, grid = 0.25) -> number`
  - `snapRotation(deg, free = false) -> number`: không giữ Alt thì làm tròn về bội 45; kết quả luôn trong khoảng 0–359.
  - `findDoorSnap(moving: {id, meta, x, z, rot}, others, threshold = 0.3) -> { dx, dz, connection: { a, b } } | null`: hai cửa có pháp tuyến thế giới ngược nhau (tích vô hướng ≈ −1) và tâm cách nhau ≤ 0,3 m.
  - `createHistory(initial) -> { state, push(s), undo(), redo(), canUndo, canRedo }` (tối đa 100 bước).
  - `planToWorld([px, py], plan) -> [x, z]` và `calibratePlan(p1px, p2px, meters) -> pxPerMeter`.
  - `LayoutEditor`, vẽ bằng SVG:
    - **Nền:** sa bàn (theo `plan`), đa giác `walkable`, thang máy, vật cản của khung tầng.
    - **Phòng:** hình chữ nhật đúng kích thước `meta.size`, cửa vẽ thành vạch hở, khung ảnh vẽ thành chấm.
    - **Thao tác:** kéo để dời (bám lưới 0,25 m, giữ Alt để bỏ bám); tay nắm xoay và phím R; Ctrl+Z / Ctrl+Y.
    - **Danh sách bên phải:** "Phòng chưa đặt" lấy từ `listPieces()`. Kéo vào sơ đồ để thêm vào tầng, kéo ra ngoài để bỏ. Phòng có trong layout mà thiếu file thì gắn nhãn "thiếu file" **(Review Focus 2)**. Phòng có file nhưng sai khuôn (`isPlaceholder` vì lỗi) thì gắn nhãn "lỗi khuôn"; bấm vào nhãn hiện danh sách `errors` và liên kết sang `/admin/room-preview?id=…` (spec 4.3).
    - **Cảnh báo:** chạy `validateFloor` ngay khi kéo; phòng có vấn đề viền đỏ, rê chuột vào hiện lý do.
    - **Chỉnh tỉ lệ sa bàn:** chọn 2 điểm rồi nhập số mét.
    - **Nút:** "Lưu nháp" (`saveDraft`), "Xuất bản" (có cảnh báo thì hỏi lại), "Xem thử 3D" (mở `/?draft=1&floor=<id>` ở tab mới).

- [ ] **Step 1: Viết test lỗi:**
  - `snapRotation(30) === 45`, `snapRotation(-10) === 0`, `snapRotation(200, true) === 200`, `snapRotation(370) === 0`
  - `findDoorSnap`: cửa E của phòng A và cửa W của phòng B cách 0,2 m → trả về `connection`; cách 0,5 m → `null`; cùng hướng → `null`
  - `history`: push 3 lần, undo 2 lần, redo 1 lần → về đúng trạng thái thứ 2
  - `calibratePlan([0,0], [230,0], 10) === 23`
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Kịch bản smoke `layout`:
  - kéo `hub` sang 5 m, lưu nháp → tour `?draft=1` thấy Phòng Hub đã dời, tour thường thì chưa đổi
  - bấm Xuất bản → tour thường đổi theo
  - kéo phòng chồng lên phòng khác → hiện viền đỏ
  - Chạy `npm run smoke -- layout`, kỳ vọng `OK layout`.
- [ ] **Step 6:** Commit `feat(admin): trình sửa bố cục tầng`.

### Task 14: Màn hình Tầng & thang máy, Sao lưu, Đổi mật khẩu

**Files:**
- Create: `components/admin/FloorSettings.jsx`, `components/admin/BackupsPanel.jsx`

**Interfaces:**
- Consumes: Task 11, 13 (cùng bản nháp `{ site, layout }`).
- Produces:
  - **`FloorSettings`:**
    - sửa danh sách `site.floors`: tên, số trên nút, trạng thái Mở / Sắp mở; thêm tầng mới (khung tầng mặc định là sảnh chữ nhật kiểu tầng 3)
    - chọn `shell` từ `listPieces().shells`; nhập `shellScale` (0,5–3, bước 0,05); tải ảnh sa bàn lên (đi qua `uploadImage`, lưu id ảnh vào `plan.image`)
    - hiện tóm tắt số phòng của mỗi tầng
    - lưu qua `saveDraft`, xuất bản qua `publish`
  - **`BackupsPanel`:** liệt kê bản sao lưu theo loại và thời gian; nút "Khôi phục" có hỏi xác nhận.
  - **Đổi mật khẩu:** form nằm trong `AdminApp`.

- [ ] **Step 1:** Kịch bản smoke `floors`:
  - đổi tầng 2 sang "Sắp mở" rồi xuất bản → `/data/site.json` có `status: 'soon'`
  - khôi phục bản sao lưu trước → `status` về lại `'open'`
  - Chạy `npm run smoke -- floors`, kỳ vọng `OK floors`.
- [ ] **Step 2:** Viết các component. **Step 3:** Chạy smoke và `npm test`. Commit `feat(admin): tầng, sao lưu, đổi mật khẩu`.

---

## Giai đoạn 4 – Nhiều tầng

### Task 15: Thang máy và chuyển tầng

**Files:**
- Create: `lib/world/elevator.js`, `components/world/ElevatorPanel.jsx`, `components/world/FloorMap.jsx`, `tests/world/elevator.test.js`
- Modify: `components/CampusWorld3D.jsx` (quản lý nhiều tầng; MAP VIEW thay bằng `FloorMap` có tab tầng; menu ☰ thêm mục chọn tầng), `app/page.js` (khi quay về từ ảnh 360° thì quay về đúng tầng và đúng chỗ đang đứng)

**Interfaces:**
- Consumes: Task 6 (`elevators`), Task 4 (`site.floors`).
- Produces:
  - `buildElevatorCabin(THREE, ctx, { x, z, rot }) -> { group, setDoors(t: 0..1), insideRect, frontRect, colliders }`: cabin 2,4 × 2,4 m, cửa đôi rộng 1,8 m, bảng số tầng phía trên cửa (canvas texture).
  - `createElevatorMachine({ doorTime = 0.8, minTravel = 1.5 }) -> { state, doorT, update(dt, { inside, near }), select(floorId), arrived(), failed(), events }`.
    - Các trạng thái: `closed → opening → open → closing → travelling → arriving → open`. Đứng gần cửa thì mở; ra xa khỏi cabin thì đóng.
    - `select` chỉ có tác dụng khi `inside`.
    - `travelling` chỉ chuyển sang `arriving` khi đã có `arrived()` và đã đủ `minTravel` giây.
    - `failed()` trong lúc `travelling` → mở cửa lại ở tầng cũ, `events` phát `'loadFailed'` **(Review Focus 3)**.
  - `ElevatorPanel` props `{ floors, currentId, onSelect }`:
    - nút tròn ghi `label`; tầng hiện tại sáng sẵn
    - trạng thái `soon` thì mờ, có chữ "Sắp mở", không bấm được
    - đứng trong cabin thì phím `1`–`9` bấm thay nút
    - có âm "ting" (tắt khi đang tắt tiếng)
  - **Chuyển tầng trong `CampusWorld3D`:** nạp tầng mới song song. Xong thì huỷ (dispose) tầng cũ và đặt người chơi vào cabin tầng mới, quay mặt ra cửa. `playerStateRef` lưu thêm `floorId`.
  - **`FloorMap`:** có tab theo `site.floors`. Bấm tab là chạy hiệu ứng thang máy tới tầng đó. Tầng có `plan.image` thì vẽ ảnh sa bàn cùng các phòng; tầng không có thì tự vẽ `walkable` và vị trí standee.

- [ ] **Step 1: Viết test lỗi** cho máy trạng thái:
  - đứng gần cửa → sau 0,8 giây ở trạng thái `open`
  - `select('2')` khi đang đứng ngoài cabin → không có tác dụng
  - `select('2')` khi đang trong cabin → `closing`, rồi `travelling`; gọi `arrived()` ở giây 0,5 thì vẫn `travelling` tới giây 1,5 mới sang `arriving`, rồi `open`
  - gọi `failed()` khi đang `travelling` → trạng thái `open`, `events` có `'loadFailed'`
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Kịch bản smoke `elevator`:
  - teleport tới thang máy tầng 1 (`anchors` của thang máy), bước vào, nhấn phím `2` → sau vài giây đang ở tầng 2, đứng trong cabin
  - nhấn `3` → tới lầu 3, ra khỏi cabin thấy các phòng `libhall`, `winlab`, `imac`, `studio`; nhấn `9` → thấy `auditorium`
  - giả lập `shell.js` tầng 2 lỗi 404 (chặn request bằng `page.setRequestInterception`) rồi nhấn `2` → hiện "Không tải được tầng, thử lại", vẫn ở tầng 1 **(Review Focus 3)**
  - Chạy `npm run smoke -- elevator`, kỳ vọng `OK elevator`.
- [ ] **Step 6:** Commit `feat(world): thang máy và chuyển tầng`.

### Task 16: Tầng 2 – Phòng Vinh Danh, khung tầng 3 và tầng 9

**Files:**
- Create: `public/floors/2/shell.js`, `public/floors/3/shell.js`, `public/floors/9/shell.js`, `prompts/GEMINI_PROMPT_TANG_2.md`, `tests/world/shell2.test.js`, `tests/world/shellHall.test.js`
- Đọc: hàm `buildClassroom8Scene()` trong `umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html` để lấy dáng phòng: tường, dải màu, cửa sổ, trần, máy chiếu và bảng. **Không lấy bàn ghế.**
- **Khung tầng 3 và 9:** sảnh chữ nhật có hành lang giữa rộng 4 m, tường bao, cửa sổ hai đầu. Thang máy đặt ở cùng vị trí trên mặt bằng với tầng 1 (sau khi nhân `shellScale` 1,75). Kích thước `walkable`: tầng 3 vừa đủ 4 phòng xếp hai bên hành lang, mỗi khe ≥ 1,5 m; tầng 9 vừa đủ `auditorium` kèm sảnh chờ trước cửa. Test `shellHall.test.js`: `validateMeta(isShell)` không lỗi; xếp đúng các phòng của tầng theo layout khởi tạo (Task 4) thì `validateFloor` không có lỗi; vị trí thang máy trùng tầng 1, sai số ≤ 0,01 m.

**Interfaces:**
- Consumes: Task 2, 6, 15.
- Produces:
  - **`shell.js` tầng 2:** một sảnh chữ nhật 60 × 60 m ở tỉ lệ chơi (tầng 2 dùng `shellScale: 1`), cao 4,5 m, theo dáng Phòng học lớn lầu 8 trong file HTML (tường, dải màu chân tường, cửa sổ, trần, giữ bảng và màn chiếu làm "tường đầu phòng"), **không có bàn ghế**. Trên tường đầu phòng có chữ nổi "VINH DANH".
    - `meta.elevators[0]` đặt **cùng vị trí trên mặt bằng** với thang máy tầng 1 sau khi nhân `shellScale` 1,75.
    - `meta.frames`: 40 khung tường (id `w1`…`w40`) và 30 standee (`kind: 'standee'`, `w: 0.8`, `h: 2`, id `t1`…`t30`), xếp thành cụm, có collider.
    - `meta.anchors.center`.
  - **`GEMINI_PROMPT_TANG_2.md`:** prompt cùng khuôn với prompt phòng, dặn giữ nguyên `meta.elevators` và id của các khung để Gemini có thể dựng lại phần hình đẹp hơn.

- [ ] **Step 1: Viết test lỗi:**
  - `validateMeta(isShell)` và `validateBuild` không lỗi
  - có đúng 70 khung (40 `wall` và 30 `standee`)
  - hai standee bất kỳ có `rectGap ≥ 1.5`, và mọi standee nằm trọn trong `walkable`
  - vị trí thang máy tầng 2 cách vị trí thang máy tầng 1 (đã nhân 1,75) không quá 0,01 m
- [ ] **Step 2–4:** FAIL → viết code → PASS.
- [ ] **Step 5:** Kịch bản smoke `floor2`: lên tầng 2, gán ảnh mẫu vào `t1`, đi tới standee `t1`, nhấn E → bảng hiện mục "Thành tích". Chạy `npm run smoke -- floor2`, kỳ vọng `OK floor2`. Commit `feat(world): tầng 2 – Phòng Vinh Danh, khung tầng 3 và 9`.

---

## Giai đoạn 5 – Triển khai

### Task 17: Bản tĩnh và API PHP cho hosting cPanel

**Files:**
- Create: `api-php/index.php` (bộ định tuyến), `api-php/lib/{store,auth,images,http}.php`, `deploy/htaccess-root.txt`, `deploy/htaccess-uploads.txt`, `scripts/package-php.mjs`, `docs/DEPLOY.md`
- Modify: `package.json` (thêm `"build:static": "BUILD_TARGET=static next build"`, dùng `cross-env` để chạy được trên Windows; thêm `"package:php": "node scripts/package-php.mjs"`)

**Interfaces:**
- Consumes: hợp đồng API của Task 10 (đường dẫn, mã lỗi, dạng JSON, cookie `umt_admin`, sao lưu 10 bản, 409, 413, 415, 429).
- Produces:
  - **Bản PHP:** làm đúng hợp đồng đó. `.htaccess` gốc:
    - chuyển `/api/*` về `api-php/index.php`
    - chặn `data/auth.json`, `data/backups/`, `data/*.draft.json`
    - đặt `Cache-Control` cho `data/*.json`
  - **`.htaccess` của `uploads/`:** tắt PHP và chỉ cho phép đuôi `.webp`.
  - **`package-php.mjs`:** gom `out/`, `api-php/`, `storage-seed/data`, `public/rooms`, `public/floors` và 2 file `.htaccess` vào `deploy/public_html/`.
  - **`docs/DEPLOY.md`:** hướng dẫn bằng tiếng Việt: tải `public_html` lên bằng FTP, cấp quyền ghi cho `data/` và `uploads/`, đặt mật khẩu admin lần đầu (`api-php/setup.php` chạy một lần rồi tự xoá), cách đưa file phòng mới lên, và cách triển khai kiểu B (`npm run build && npm start` trên VPS, có `STORAGE_DIR` và `ADMIN_PASSWORD`).

- [ ] **Step 1:** `npm run build:static`. Kỳ vọng: build thành công, trong `out/` không có thư mục `api`.
- [ ] **Step 2:** Viết bản PHP và các script.
- [ ] **Step 3: Chạy test hợp đồng với bản PHP:**
  - **Cách 1, trên máy có PHP 8:** `php -S localhost:8080 -t deploy/public_html deploy/public_html/api-php/router-dev.php`, sau đó `API_BASE=http://localhost:8080 ADMIN_PASSWORD=… npm run test:contract`.
  - **Cách 2, máy không có PHP** (như máy hiện tại): chạy cùng lệnh test với `API_BASE` trỏ lên hosting thử nghiệm.
  - Kỳ vọng: toàn bộ bộ test của Task 10 PASS.
- [ ] **Step 4:** Commit `feat(deploy): bản tĩnh + API PHP cho hosting cPanel`.

---

## Kiểm tra cuối

- [ ] `npm test` PASS · `npm run build` và `npm run build:static` thành công · `npm run smoke -- floor1 exhibit preview admin-images assign layout floors elevator floor2` in ra `OK` cho từng kịch bản.
- [ ] Chạy `node ~/.claude/skills/design-system/scripts/validate-tokens.cjs --dir components/admin` và `--dir components/world`: không có mã hex trong component giao diện.
- [ ] Mở `/admin/room-preview?id=<phòng Gemini đầu tiên>` cùng người đặt hàng, xác nhận khuôn ổn. Đồng thời xác nhận vị trí thang máy tầng 1 ("bên trái Phòng Tuyển sinh", mục 9 của spec).
