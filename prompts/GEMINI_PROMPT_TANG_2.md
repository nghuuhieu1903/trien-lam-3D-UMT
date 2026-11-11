# Prompt cho Gemini – dựng lại phần hình tầng 2 (Phòng Vinh Danh, UMT Virtual Tour)

## Cách dùng (đọc trước, không dán phần này)

1. Mở cuộc trò chuyện **mới** với Gemini.
2. Đính kèm **3 file**:
   - `public/panos/lau_2.jpg` – bản vẽ mặt bằng lầu 2 (có kích thước mm);
   - `public/floors/2/shell.js` – khung tầng 2 hiện tại (đúng hình học, đúng va chạm, hình còn đơn giản);
   - `public/floors/_lib/building.js` – phần dùng chung của toà nhà (đường bao, cột, lõi, thang máy).
3. Copy **toàn bộ khối "PROMPT"** bên dưới rồi gửi.
4. Gemini trả về **một file `.js`** → lưu đè `public/floors/2/shell.js` rồi chạy `npm test` (các bài `tests/world/shell2.test.js`,
   `tests/world/elevator.test.js` phải xanh) và `npm run smoke -- floor2`. Nếu đỏ, gửi lại lỗi cho Gemini.
5. Nếu Gemini đổi `meta` (thêm / bớt / dời khung, đổi thang máy), nhắc: *"Giữ nguyên export meta, chỉ sửa build()."*

---

## PROMPT

````
Bạn là chuyên gia three.js. Tôi gửi kèm khung tầng 2 "Phòng Vinh Danh" của tour 3D trường đại học UMT
(shell.js), file dùng chung building.js và bản vẽ mặt bằng lau_2.jpg. Hãy dựng lại PHẦN HÌNH của tầng này đẹp
hơn theo phong cách low-poly hoạt hình (toon shading, màu tươi, ít chi tiết, giống game), giữ đúng mặt bằng.

[THÔNG TIN TẦNG]
- id: floor2 – Tên hiển thị: Tầng 2 – Phòng Vinh Danh
- Một sảnh lớn trưng bày (đã bỏ hết vách giữa 8 phòng đa năng), cao 4,5 m, tỉ lệ thật (1 đơn vị = 1 m).
- Dáng "Phòng học lớn lầu 8": tường trắng, dải màu chân tường xanh navy, cửa sổ trên cao ở tường Bắc và Nam,
  trần sáng có đèn panel, tường đầu phòng (tường Tây) có màn chiếu, hai bảng trắng và chữ nổi "VINH DANH".
- Giữ: tường bao kính / lan can hai dải "hành lang thông thoáng tự nhiên" Bắc và Nam, lưới cột vuông 0,85 m,
  lõi thang bộ Tây Bắc, lõi kỹ thuật phía Đông (WC, kỹ thuật, thang máy, thang bộ) là khối đặc.
- 40 khung ảnh treo tường (w1…w40) và 30 standee (t1…t30) xếp thành 6 cụm tròn.

========== KHUÔN BẮT BUỘC ==========

1) GIỮ NGUYÊN `export const meta` (copy y hệt từ shell.js gửi kèm, kể cả cách tính bằng import từ
   '../_lib/building.js'): walkable, elevators, anchors, frames – không thêm, bớt, đổi id hay dời khung nào.
   Tour, trang quản trị và ảnh đã gán đều tìm khung theo id (w1…w40, t1…t30). Không đổi meta.elevators:
   thang máy phải trùng vị trí với các tầng khác.

2) Chỉ trả về MỘT file JavaScript dạng ES module, KHÔNG HTML. Được import từ '../_lib/building.js'
   (như file hiện tại), KHÔNG import thư viện nào khác. three.js đến qua tham số THREE. Không tạo scene, camera,
   renderer, đèn chiếu toàn cảnh, bầu trời, sương mù hay vòng lặp requestAnimationFrame.

3) `export function build(THREE, ctx)` trả về `{ group, colliders }`:
   - colliders: { x, z, w, d, rot? } (mét, rot độ theo chiều kim đồng hồ nhìn từ trên xuống). Phải giữ đủ
     vật cản của bản hiện tại: tường bao khối phòng (kể cả đoạn vát), 14 cột, 30 standee (tâm collider trùng
     x, z của standee). Không thêm vật cản chắn lối đi: lối đi mọi nơi ≥ 1,5 m.
   - Mọi vị trí nhân ctx.shellScale (hiện là 1) như file hiện tại.

4) Khung ảnh: mỗi khung là một mesh phẳng tên 'frame:<id>' (ví dụ 'frame:w1', 'frame:t1') đúng vị trí, hướng
   (rot), kích thước w × h trong meta, mặt phẳng quay về phía người xem. Chỉ vẽ viền + tấm phẳng trắng / xám
   nhạt, không vẽ ảnh, chữ hay logo lên tấm. Standee: chân đế, tấm lưng, tấm ảnh 0,8 × 2 m.

5) TUYỆT ĐỐI KHÔNG có bàn, ghế, bục, kệ hay đồ nội thất nào. KHÔNG vẽ thang máy (cabin do tour tự dựng tại
   meta.elevators). Không đặt gì trong khoảng 2,2 m trước cửa thang máy.

6) Camera đứng cao hơn 3,2 m thì tour cắt bỏ mọi thứ phía trên 3,2 m: khung ảnh, chữ "VINH DANH", màn chiếu
   phải nằm dưới 3,2 m. Trần (4,5 m) chỉ thấy khi đứng trong sảnh.

7) Phong cách: dùng ctx.toon(color) hoặc ctx.toon(color, { map, transparent, opacity, emissive… }) cho mọi vật
   liệu, không sửa vật liệu ctx.toon trả về. Texture vẽ bằng ctx.createCanvas(w, h), KHÔNG dùng document.*.
   Màu ưu tiên ctx.palette = { navy: '#1E376C', red: '#ED1B30', cyan: '#53C8E9', ink: '#1D2456',
   gray: '#59595B', floor: '#F1EBE1', wall: '#F7F3EC', wood: '#D9A35E', white: '#FFFFFF' }.

8) Hiệu năng: dưới 40.000 tam giác, dưới 150 mesh (gộp vật lặp lại bằng InstancedMesh như file hiện tại).
   Không thêm đèn nào ngoài tối đa 2 PointLight nhỏ.

9) Cuối file, ghi chú ngắn bằng tiếng Việt dạng comment: những gì đã làm đẹp hơn so với bản cũ.

Chỉ trả về file code, không giải thích dài.
````
