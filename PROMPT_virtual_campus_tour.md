# PROMPT: Build "Virtual Campus Tour 3D" cho trường [TÊN TRƯỜNG]

> Cách dùng: điền các chỗ `[...]` ở mục 0, đính kèm 5 ảnh chụp màn hình trang SIT
> (https://www.singaporetech.edu.sg/virtual-campus-tour/) làm ảnh tham chiếu, rồi copy toàn bộ phần
> từ "BẮT ĐẦU PROMPT" đến "KẾT THÚC PROMPT" dán vào Claude Code / Cursor.

---

## BẮT ĐẦU PROMPT

Bạn là senior creative developer chuyên WebGL / Three.js. Hãy build cho tôi một trang web
**Virtual Campus Tour dạng thế giới 3D low-poly có thể đi lại được** (giống một game nhỏ chạy trên
trình duyệt) cho trường đại học của tôi. Tham chiếu trải nghiệm: Virtual Campus Tour của Singapore
Institute of Technology (SIT) — xem ảnh tôi đính kèm. Học theo cách chơi, bố cục UI và phong cách;
**không** dùng logo, linh vật, hình ảnh hay nội dung chữ của SIT.

### 0. Thông tin trường (tôi điền)

- Tên trường: `[Tên đầy đủ]` — viết tắt: `[VD: UMT]`
- Logo (SVG/PNG nền trong): `[đường dẫn]`
- Màu thương hiệu: chính `[#HEX – dùng cho nút CTA, chấm phân trang]`, phụ `[#HEX]`
- Font: `[VD: Be Vietnam Pro]` (phải hỗ trợ tiếng Việt có dấu)
- Linh vật / nhân vật người chơi: `[mô tả: con vật gì, màu áo theo màu trường…]`
- Các khu vực trên bản đồ (5–8 khu): `[Toà A, Thư viện, Sảnh chính, Nhà thi đấu, Căng tin, Ký túc xá, Cổng trường/Trạm xe buýt…]`
- Mỗi khu: tên, ảnh chụp thật, đoạn giới thiệu 3–5 câu, link "Tìm hiểu thêm" `[URL]`
- Nhân vật phụ (NPC) và lời thoại: `[VD: sinh viên điều khiển drone ở khu Lab – 2–3 đoạn thoại về ngành Kỹ thuật]`
- Mô hình 3D: `[đã có file .glb từ Blender / chưa có → dùng khối hình đơn giản làm placeholder]`
- Nhạc nền: `[file mp3 hoặc "dùng nhạc miễn phí bản quyền"]`

### 1. Công nghệ

- **Vite + React + TypeScript**
- **React Three Fiber (`@react-three/fiber`) + `@react-three/drei`** cho cảnh 3D
- **`@react-three/rapier`** cho vật lý/va chạm (nhân vật không đi xuyên tường, leo được bậc thang/dốc)
- Điều khiển nhân vật góc nhìn thứ ba: tự viết hoặc dùng `ecctrl`
- **Zustand** quản lý trạng thái (khu vực hiện tại, popup đang mở, âm thanh, đã xem những điểm nào)
- **Tailwind CSS** cho lớp UI 2D phủ trên canvas; **Framer Motion** cho animation UI
- Mô hình: định dạng **GLB nén Draco**, texture **KTX2**; nhân vật có rig + animation `Idle`, `Walk`, `Run`
  (có thể rig bằng Mixamo)
- Âm thanh: `howler`

### 2. Thế giới 3D

- Phong cách **low-poly, flat shading, màu tươi**: cây tròn xanh/cam, cỏ dạng chóp nhọn, toà nhà có
  ban công phủ cây xanh, sàn gỗ trong nhà; ánh sáng ban ngày ấm, bóng đổ mềm, trời xanh nhạt.
- Chia thành các **khu vực (zone)** trùng với danh sách ở mục 0, có cả ngoài trời lẫn trong nhà
  (VD: tầng thư viện với bàn ghế nhiều màu).
- **Biển chỉ đường bằng gỗ** ở các ngã rẽ, ghi tên khu kế tiếp.
- **Mũi tên chevron mờ nhấp nháy trên mặt đất** chỉ hướng đi gợi ý tới điểm tiếp theo.
- Đặt **mô hình chữ/logo trường cỡ lớn** (kiểu "I ❤ [Tên trường]") làm điểm chụp ảnh check-in.
- Có thêm chi tiết sống động: drone bay lơ lửng, NPC đứng nói chuyện, chim/lá rơi nhẹ.

### 3. Nhân vật & điều khiển

- Camera **góc nhìn thứ ba** đặt sau lưng linh vật, đi theo mượt (lerp), không xuyên tường
  (raycast kéo camera lại gần khi bị che).
- Bàn phím: **W A S D** hoặc **phím mũi tên** để đi; giữ **Shift** để chạy; **E / Enter** để tương tác;
  **M** mở bản đồ; **Esc** đóng popup.
- Chuột: kéo để xoay camera, cuộn để zoom trong giới hạn; **click lên mặt đất để đi tới điểm đó**
  (click-to-move).
- Mobile/tablet: **joystick ảo** góc dưới trái, vuốt màn hình để xoay camera, chạm vào hotspot để tương tác.
- Animation chuyển mượt giữa Idle ↔ Walk ↔ Run theo tốc độ.
- Lần đầu vào trang: hiện hướng dẫn ngắn (icon phím WASD/mũi tên + "Kéo để nhìn xung quanh") rồi tự ẩn.

### 4. Các kiểu tương tác (bám theo ảnh tham chiếu)

**4.1 Hotspot thông tin (vòng tròn trắng phát sáng)**
- Vòng tròn trắng lơ lửng, có vòng sóng mờ lan ra (pulse) liên tục; luôn quay mặt về camera (billboard).
- Khi click hoặc khi người chơi lại gần rồi bấm E → mở **panel thông tin**:
  - Cảnh 3D bên trái bị **làm mờ (blur)**, panel trắng trượt từ phải vào chiếm ~45% chiều rộng
    (mobile: trượt từ dưới lên, full màn hình).
  - Trên cùng: **ảnh chụp thật** của khu vực (full chiều ngang panel), nút **✕ tròn trắng** góc trên phải.
  - Dưới ảnh: **tiêu đề lớn đậm** (VD "Toà A – Khu học thuật") + đoạn mô tả.
  - Có thể kèm nút "Tìm hiểu thêm" và gallery nhiều ảnh nếu khu đó có nhiều ảnh.

**4.2 NPC có bong bóng thoại**
- NPC có bong bóng nhỏ "…" trên đầu. Lại gần / click → camera zoom nhẹ vào NPC.
- **Hộp thoại**: thẻ trắng bo góc giữa phía dưới màn hình, chữ căn giữa, **chấm phân trang** (chấm đang
  đọc dùng màu chính) và 2 nút tròn ‹ › để chuyển đoạn thoại.
- Bên dưới hộp thoại: 2 nút lớn bo góc — **"QUAY LẠI"** (nền trắng, chữ đen) và **"TÌM HIỂU THÊM"**
  (nền màu chính, chữ trắng, mở link ngành học liên quan).

**4.3 Bản đồ (Map View)**
- Nút **"MAP VIEW"** ở giữa đáy màn hình: một **ảnh thu nhỏ của mô hình campus 3D** đặt trên nửa hình
  tròn trắng, hover thì nhấc lên nhẹ.
- Click → mở **màn hình bản đồ toàn màn hình**: nền xanh ngọc gradient, **mô hình campus 3D thu nhỏ
  kiểu isometric** lơ lửng giữa, có **mây trắng 3D** trôi chậm xung quanh, có thể xoay nhẹ bằng chuột.
- Mỗi khu có **nhãn hình viên thuốc (pill)** nền trắng, chữ in hoa đậm. Hover → nhãn phóng to + khu đó
  được highlight. Click → đóng bản đồ và **dịch chuyển (teleport)** nhân vật tới khu đó với hiệu ứng
  fade trắng.
- Đánh dấu vị trí hiện tại của người chơi trên bản đồ; khu đã ghé có dấu ✓.

### 5. Lớp UI cố định (HUD)

- **Góc trên trái**: logo trường (nền trắng, có viền/nét nhấn màu chính).
- **Góc trên phải**: 2 nút **tròn trắng có bóng**: 🔇/🔊 bật tắt âm thanh và ☰ menu.
- **Menu ☰**: panel trượt ra với danh sách các khu (click để teleport), "Hướng dẫn điều khiển",
  đổi ngôn ngữ VI/EN, link "Đăng ký xét tuyển", "Về trang chủ trường".
- **Màn hình loading**: logo + thanh tiến trình theo % tải model (`useProgress`), nút "BẮT ĐẦU KHÁM PHÁ"
  hiện khi tải xong (nút này cũng là thao tác để trình duyệt cho phép phát nhạc).
- Font không chân, đậm cho tiêu đề; nút in hoa đậm; bo góc lớn (12–16px); UI trắng sạch trên nền 3D.

### 6. Dữ liệu (tách riêng để tôi tự sửa)

Tất cả nội dung để trong `src/data/campus.ts`, không viết cứng trong component:

```ts
export type Zone = {
  id: string;                                  // "thu-vien"
  name: { vi: string; en: string };
  spawn: [number, number, number];             // vị trí xuất hiện khi teleport
  mapLabelPosition: [number, number, number];  // vị trí nhãn trên bản đồ
};

export type InfoSpot = {
  id: string;
  zoneId: string;
  position: [number, number, number];
  title: { vi: string; en: string };
  description: { vi: string; en: string };
  images: string[];
  learnMoreUrl?: string;
};

export type Npc = {
  id: string;
  zoneId: string;
  model: string;                               // .glb
  position: [number, number, number];
  rotationY: number;
  animation?: string;                          // "Talking", "Drone"...
  dialogue: { vi: string; en: string }[];      // mỗi phần tử = 1 trang thoại
  learnMoreUrl?: string;
};
```

### 7. Hiệu năng & chất lượng

- Chạy **≥ 50 FPS** trên laptop văn phòng, **≥ 30 FPS** trên điện thoại tầm trung.
- Dùng `InstancedMesh` cho cây, cỏ, đèn, ghế; gộp mesh tĩnh; bake ánh sáng/bóng vào texture nếu được.
- Tổng dung lượng model ban đầu ≤ 15MB; tải trước khu đầu tiên, các khu khác tải dần.
- Tự giảm chất lượng (DPR, bóng đổ) trên máy yếu (`PerformanceMonitor` của drei).
- Nếu trình duyệt không hỗ trợ WebGL → hiện bản dự phòng: danh sách các khu dạng thẻ ảnh + mô tả.
- Accessibility: điều khiển hoàn toàn bằng bàn phím, popup có focus trap, nút icon có `aria-label`,
  tôn trọng `prefers-reduced-motion` (tắt mây trôi, giảm chuyển động camera).
- Đa ngôn ngữ VI/EN; SEO cơ bản (title, meta, ảnh Open Graph).

### 8. Cấu trúc code gợi ý

```
src/
  components/3d/   World, Player, CameraRig, Zone*, InfoSpot, Npc, Signpost, GroundArrows, MapScene
  components/ui/   Header, SoundButton, MenuDrawer, InfoPanel, DialogueBox, MapViewButton,
                   MapOverlay, LoadingScreen, ControlsHint, VirtualJoystick
  data/            campus.ts, i18n/
  store/           useTourStore.ts
public/models/     campus.glb, mascot.glb, npc-*.glb
public/audio/      bgm.mp3, click.mp3, footstep.mp3
```

### 9. Cách làm việc

1. Trước khi code, tóm tắt lại kế hoạch và hỏi tôi những gì còn thiếu ở mục 0.
2. **Bước 1 – chạy được với placeholder**: dựng campus bằng khối hộp/trụ đơn giản và một nhân vật
   dạng viên nang, đi lại bằng WASD/mũi tên, có va chạm và camera bám theo.
3. **Bước 2**: hotspot + panel thông tin, NPC + hộp thoại.
4. **Bước 3**: Map View + teleport, menu, âm thanh, màn hình loading.
5. **Bước 4**: thay placeholder bằng model GLB thật, trang trí, tối ưu hiệu năng, mobile joystick.
6. Sau mỗi bước, chạy thử và cho tôi xem rồi mới làm tiếp.
7. Viết `README.md`: cài đặt, chạy, build, deploy; **cách xuất model từ Blender sang GLB** (thang đo,
   đặt tên mesh va chạm `*_collider`, nén Draco); cách thêm khu vực/hotspot/NPC mới trong `campus.ts`.

## KẾT THÚC PROMPT

---

## Ghi chú cho bạn (không dán vào AI)

- **Phần khó nhất là mô hình 3D**, không phải code. AI viết được toàn bộ code tương tác, nhưng mô hình
  campus và linh vật cần được dựng trong **Blender**: tự làm, thuê người dựng, hoặc mua bộ asset
  low-poly (Synty, Kenney – miễn phí, Quaternius – miễn phí) rồi lắp ghép theo sơ đồ trường.
- Có thể làm theo kiểu SIT: model đơn giản hoá, không cần giống thật 100%. Chỉ cần giữ hình khối đặc
  trưng của từng toà nhà và màu sắc nhận diện của trường.
- Làm xong bước 1–3 với placeholder là đã có sản phẩm demo được; sau đó thay dần model thật.
