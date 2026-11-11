# Tham quan UMT 360°

Tour ảnh 360° tầng trệt UMT (Next.js + Three.js), đặt trạm theo sơ đồ mặt bằng `public/panos/so-do.jpg`.

## Chạy

```bash
npm install
npm run dev        # mở http://localhost:3011
npm run build && npm start   # bản chạy thật
```

## Hai chế độ

1. **Mô hình 3D hoạt hình** (mở đầu): tầng trệt dựng theo sơ đồ, nhân vật áo đỏ UMT đi lại được.
   - W A S D / phím mũi tên: đi · Shift: chạy · kéo chuột: xoay camera · cuộn: zoom · click sàn: đi tới đó
   - Vòng tròn trắng phát sáng = điểm tham quan → bấm vào (hoặc đứng gần rồi nhấn **E**) để xem **ảnh thật**
   - **M** hoặc nút MAP VIEW: bản đồ, bấm tên khu để dịch chuyển tới · nút ☰: danh sách điểm
   - Điện thoại: cần điều khiển ảo góc dưới trái
2. **Ảnh 360°**: từ bảng ảnh thật bấm **Xem ảnh 360°**; nút **← Về mô hình 3D** để quay lại đúng chỗ đang đứng.

## Design system (màu, font, góc bo)

Mọi màu và kích thước giao diện lấy từ **một chỗ**: `design/tokens.json` (3 lớp: primitive → semantic → component).

```bash
npm run tokens     # sinh lại app/tokens.css sau khi sửa design/tokens.json
```

| Token (class Tailwind) | Dùng cho | Giá trị |
|---|---|---|
| `primary` (`bg-primary`, `text-primary`) | Nút hành động, mục đang chọn | Đỏ UMT #ED1B30 |
| `brand` | Nhãn, viền, chấm bản đồ | Xanh UMT #1E376C |
| `accent` | Vòng sáng điểm tham quan | Cyan UMT #53C8E9 |
| `overlay` (`bg-overlay/80`) | Bảng tối trên ảnh 360° | #0F172A |
| `surface`, `fg`, `fg-muted`, `line` | Bảng sáng, chữ, viền | |
| `rounded-control / panel / card` | Góc bo nút / bảng / thẻ lớn | 12 / 16 / 24px |
| `scene-floor / wall / wood / grass` | Màu sàn, tường, gỗ, cỏ của mô hình 3D | |

- Đổi màu thương hiệu: sửa `primitive.color.red/navy/cyan` → `npm run tokens` → toàn bộ giao diện **và mô hình 3D** đổi theo.
- Trong JavaScript (three.js, inline style) đọc token qua `lib/tokens.js` (`tokenHex`, `tokenRgb`, `MAP_BACKDROP`).
- Kiểm tra màu viết cứng: `node ~/.claude/skills/design-system/scripts/validate-tokens.cjs --dir components`
  (các màu còn lại trong CampusWorld3D là màu vẽ đồ vật 3D – cây, ghế, da nhân vật – không phải màu giao diện).

## Thêm nhân vật

Khách chọn nhân vật ở bảng hiện ra lần đầu vào tour, hoặc bấm nút hình người ở góc phải bất cứ lúc nào.

1. Chép file `.glb` hoặc `.fbx` (FBX phải nhúng sẵn texture, ví dụ tải từ Mixamo với *FBX Binary*) vào `public/models/`.
   File gốc cất trong `model/`; trang web chỉ đọc được file nằm trong `public/`.
2. Thêm một dòng vào `characters` trong `data/tourData.js`: `id`, `name`, `description`, `url`, `height` (chiều cao, m),
   `rotationDeg` (nếu đi giật lùi thì đặt 180). Nhân vật đầu danh sách là mặc định.
3. File `.glb` nén được cho nhẹ (file gốc 23 MB → ~0,3 MB):
   ```bash
   npx @gltf-transform/cli optimize "model/The Boy.glb" public/models/mascot.glb --compress meshopt --texture-compress webp --texture-size 1024 --simplify-error 0.001
   ```
   (Muốn giữ nguyên độ chi tiết thì bỏ `--simplify-error 0.001` và thêm `--simplify false`.)
4. Model **không có hoạt cảnh** (như The Boy.glb hiện tại) → trang tự cho nhún nhảy, lắc lư khi đi.
   Model **có hoạt cảnh** tên chứa `Idle`, `Walk`, `Run` → trang tự phát đúng hoạt cảnh đứng / đi / chạy.
   Tên khác (như `mixamo.com` của file Hip Hop, Slow Run) → phát hoạt cảnh đầu tiên cả lúc đứng lẫn lúc đi.
   Động tác Mixamo tự tiến về phía trước (không chọn *In Place*) được trang tự chuyển thành chạy tại chỗ.
   Cách có đủ hoạt cảnh: tải model lên mixamo.com → auto-rig → tải 3 động tác Idle, Walk, Run → gộp trong Blender
   (đặt tên action đúng như trên) → xuất GLB.

## Cấu trúc

```
app/page.js                 trang chính: chuyển giữa mô hình 3D và ảnh 360°
components/CampusWorld3D.jsx mô hình 3D hoạt hình (tường, khối nhà, khán đài, Coffee… theo toạ độ sơ đồ)
components/VirtualTour.jsx  trình xem 360° (từ gemini-code-1793844482532.js, đã sửa)
data/tourData.js            dữ liệu trạm (từ gemini-code-1793844477215.js, đã làm lại theo sơ đồ)
public/panos/<id>/          6 mặt cubemap pano_f/r/b/l/u/d.jpg + thumb.jpg của từng trạm
public/panos/so-do.jpg      sơ đồ mặt bằng (thu nhỏ từ "sơ đồ.jpg" 6360px → 1600px)
```

Tên thư mục ảnh đã đổi sang không dấu, không khoảng trắng (`Sảnh 1` → `sanh1`, `Phòng học lầu 8` → `phonghoc`…)
để đường dẫn URL không bị lỗi.

## Chỉnh hướng hotspot cho khớp thực tế

Hướng (`heading`) của từng ảnh và `yaw` của các nút trong phòng hiện là **ước lượng** từ ảnh và sơ đồ.

1. Bấm nút ⌖ (chế độ đo) ở thanh dưới.
2. Click vào cửa/lối đi trên ảnh 360° → hiện `yaw`, `pitch` → bấm **Chép**.
3. Dán vào `hotspots` của trạm đó trong `data/tourData.js`.

Trạm ở tầng trệt (`sanh2`, `coffee`) có `heading`: nút không ghi `yaw` sẽ tự tính hướng theo vị trí trạm đích
trên sơ đồ. Nếu cả loạt nút của một trạm cùng lệch một góc, chỉ cần sửa `heading` của trạm đó.
Cách đo `heading`: quay camera nhìn thẳng lên phía trên sơ đồ (hướng tường có COFFEE), click giữa màn hình,
lấy số yaw đổi dấu → đó là `heading`.

## Thêm trạm mới

1. Chép 6 mặt `pano_*.jpg` + `thumb.jpg` vào `public/panos/<id-moi>/`.
2. Thêm một mục vào `TOUR_DATA.nodes`: `id`, `name`, `category`, `folder`, `mapPos` (% trên sơ đồ),
   `heading`, `hotspots`.
3. Thêm hotspot từ trạm cũ sang trạm mới.
