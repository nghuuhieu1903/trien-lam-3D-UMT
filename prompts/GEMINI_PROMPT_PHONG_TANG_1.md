# Prompt cho Gemini – dựng từng phòng tầng 1 (UMT Virtual Tour)

## Cách dùng (đọc trước, không dán phần này)

1. Mở cuộc trò chuyện **mới** với Gemini cho **mỗi phòng**.
2. Đính kèm **4 ảnh chụp thật** của phòng đó (xem cột "Ảnh tham chiếu" ở bảng cuối file).
   Ảnh nằm trong `public/panos/<thư mục>/` – dùng `pano_f.jpg`, `pano_r.jpg`, `pano_b.jpg`, `pano_l.jpg`
   (4 hướng nhìn trước / phải / sau / trái từ giữa phòng).
3. Copy **toàn bộ khối "PROMPT"** bên dưới, thay phần `[THÔNG TIN PHÒNG]` bằng thông tin phòng đó trong bảng cuối file, rồi gửi.
4. Gemini trả về **một file `.js`** → lưu thành `rooms/<id>.js` (ví dụ `rooms/hub.js`) và gửi cho mình ghép.
5. Nếu Gemini trả về file HTML hoặc thiếu `meta` / `build`, nhắc: *"Chỉ trả về đúng 1 file ES module theo khuôn, không HTML."*

---

## PROMPT

````
Bạn là chuyên gia three.js. Hãy dựng MỘT căn phòng 3D phong cách low-poly hoạt hình (cartoon, toon shading,
màu tươi, ít chi tiết, giống game) dựa trên các ảnh chụp thật tôi đính kèm. Phòng này là một "mảnh ghép"
sẽ được ghép vào tour tham quan trường đại học UMT, nên PHẢI viết đúng khuôn dưới đây.

[THÔNG TIN PHÒNG]
- id: <id>
- Tên hiển thị: <tên phòng>
- Kích thước gợi ý (rộng W theo trục X × sâu D theo trục Z × cao H), đơn vị mét: <W> × <D> × <H>
- Cửa ra vào: <tường nào, ví dụ "tường Nam (S), giữa tường">
- Đặc điểm cần giữ theo ảnh: <mô tả>
- Số khung treo ảnh trưng bày: <số khung>

========== KHUÔN BẮT BUỘC ==========

1) Chỉ trả về MỘT file JavaScript dạng ES module, KHÔNG HTML, KHÔNG import thư viện nào.
   three.js được truyền vào qua tham số THREE. Không tạo scene, camera, renderer, đèn chiếu toàn cảnh,
   bầu trời, sương mù hay vòng lặp requestAnimationFrame – phần đó tour đã có.

2) File phải export đúng 2 thứ:

export const meta = {
  id: '<id>',
  name: '<tên phòng>',
  floor: 1,
  size: { w: <W>, d: <D>, h: <H> },          // mét
  doors: [                                    // lỗ cửa trên tường, tour dùng để nối với hành lang
    { id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 },
  ],
  frames: [                                   // khung trống để admin treo ảnh trưng bày
    // wall: 'N' | 'E' | 'S' | 'W'; offset: mét tính từ giữa tường (âm = sang trái khi đứng trong phòng nhìn vào tường)
    // y: độ cao tâm khung (m); w, h: kích thước khung (m)
    { id: 'f1', wall: 'N', offset: -2, y: 1.7, w: 1.6, h: 1.1 },
  ],
  spawn: { x: 0, z: 1.5, facing: 'N' },       // chỗ người xem đứng khi vừa bước vào phòng
};

export function build(THREE, ctx) {
  // ctx.palette: bảng màu UMT (dùng thay cho mã màu tự chọn khi có thể)
  // ctx.toon(color): hàm tạo vật liệu hoạt hình, LUÔN dùng hàm này cho vật liệu
  // ctx.createCanvas(w, h): tạo canvas để vẽ texture (thay cho document.createElement('canvas'))
  const group = new THREE.Group();
  const colliders = [];   // vật cản để người xem không đi xuyên: { x, z, w, d } hình chữ nhật, toạ độ trong phòng
  // ... dựng sàn, 4 tường (chừa lỗ cửa đúng meta.doors), trần (tuỳ chọn), đồ nội thất ...
  return { group, colliders };
}

3) Hệ toạ độ: đơn vị mét. Gốc (0,0,0) ở GIỮA sàn phòng. +X = Đông (phải), -Z = Bắc (trước), +Y = lên.
   Tường 'N' nằm ở z = -D/2, 'S' ở z = +D/2, 'E' ở x = +W/2, 'W' ở x = -W/2. Tường dày 0.2 m, tâm tường nằm đúng trên đường biên (mặt trong cách biên 0.1 m).

4) Khung treo ảnh (meta.frames): CHỈ vẽ viền khung + một tấm phẳng màu xám nhạt ở trong, đặt áp sát mặt
   trong của tường, quay mặt vào giữa phòng. Đặt tên mesh tấm phẳng là 'frame:<id khung>' (ví dụ 'frame:f1')
   để tour gắn ảnh thật vào. Không vẽ ảnh, chữ hay logo lên khung. Các khung không chồng lên cửa,
   cửa sổ hay đồ nội thất cao, cách nhau ít nhất 0.4 m.

5) Đi lại thoải mái (rất quan trọng):
   - Cửa rộng tối thiểu 1.8 m, cao 2.6 m.
   - Lối đi giữa các đồ vật rộng tối thiểu 1.5 m; từ cửa đến giữa phòng và đến từng khung ảnh phải đi tới được.
   - Phòng tối thiểu 7 × 7 m. Nếu ảnh thật chật hơn, hãy NỚI RỘNG phòng và bớt đồ, đừng nhồi.
   - Mọi đồ vật cao quá 0.5 m phải có collider tương ứng.

6) Phong cách: low-poly, góc cạnh rõ, dùng ctx.toon(color) cho mọi vật liệu, không dùng texture tải từ
   internet. Có thể vẽ texture đơn giản bằng canvas (kệ sách, sàn gỗ, chữ trên biển). Giữ đúng đặc điểm nhận
   diện trong ảnh (màu tường, vật liệu nổi bật, đồ nội thất chính, biển tên) nhưng đơn giản hoá.
   Tạo canvas bằng ctx.createCanvas(w, h), KHÔNG dùng document.createElement('canvas') hay bất kỳ document.* nào.
   Không sửa vật liệu trả về từ ctx.toon(color). Cần texture hoặc kính thì dùng ctx.toon(color, { map }) hoặc ctx.toon(color, { transparent: true, opacity: 0.4 }).

7) Màu: ưu tiên ctx.palette:
   ctx.palette = { navy: '#1E376C', red: '#ED1B30', cyan: '#53C8E9', ink: '#1D2456', gray: '#59595B',
                   floor: '#F1EBE1', wall: '#F7F3EC', wood: '#D9A35E', white: '#FFFFFF' }
   Màu riêng theo ảnh (tường hồng, thảm xanh, ghế màu…) được phép dùng mã hex.

8) Hiệu năng: tổng dưới 40.000 tam giác, dưới 150 mesh (gộp các vật giống nhau, dùng InstancedMesh cho
   ghế, sách, đèn lặp lại). Không thêm đèn nào ngoài tối đa 2 PointLight nhỏ trang trí.

9) Cuối file, ghi chú ngắn bằng tiếng Việt dạng comment: những đặc điểm trong ảnh đã giữ lại và những chỗ
   đã đơn giản hoá / nới rộng.

Chỉ trả về file code, không giải thích dài.
````

---

## Thông tin từng phòng tầng 1

> Kích thước là **gợi ý** để dễ đi lại; vị trí phòng trên sa bàn bạn sẽ chỉnh bằng kéo thả sau.
> Sảnh chung (lối vào, sân khấu, khán đài UMT Library, quầy Coffee, lightbox, thang máy – nằm bên trái Phòng Tuyển sinh) là **phần khung tầng**,
> không dựng bằng prompt này. **Tầng Vinh Danh** nằm ở tầng 2 (một sảnh trưng bày cực lớn) – sẽ có prompt riêng.

| id | Tên phòng | Kích thước gợi ý W×D×H (m) | Cửa | Đặc điểm cần giữ theo ảnh | Số khung | Ảnh tham chiếu (`public/panos/…`) |
|---|---|---|---|---|---|---|
| `sanh1` | Hành lang ONE UMT Hub | 14 × 7 × 3.2 | S, giữa (cổng đỏ ONE UMT HUB) + E (sang Phòng ONE UMT Hub) | Trần gỗ màu cam đỏ, sàn đá sáng, các phòng kính nhỏ có bàn tư vấn, vách lam gỗ, tường gỗ cong, biển "Phòng tiếp đón phụ huynh – học sinh" | 8 | `sanh1/` |
| `hub` | Phòng ONE UMT Hub | 12 × 10 × 3.2 | W, lệch Nam | Tường xanh ngọc có chữ ONE UMT, dãy bàn tư vấn có vách ngăn xanh, ghế xanh lá nhạt, rèm sọc vàng nhạt, trụ gỗ, sàn đá xám | 8 | `hub/` |
| `thuvien` | Thư viện – Phòng sách | 10 × 10 × 3.2 | N, lệch Tây | Kệ sách gỗ sáng bao quanh 3 mặt tường, ghế sofa xanh ngọc, bàn tròn trắng, ghế trắng chân gỗ, quầy thủ thư, cửa kính | 6 | `thuvien/` |
| `thuvien2` | Thư viện UMT | 16 × 12 × 3.4 | N, giữa | Trần lam gỗ dày, thảm xanh dương hình tròn, cột tròn bê tông, quầy gỗ có chậu hoa đỏ, dãy bàn học dài, tường xanh chữ LIBRARY | 10 | `thuvien2/` |
| `tuyensinh` | Phòng Tuyển sinh | 12 × 10 × 3.2 | W, lệch Bắc (cửa kính có nơ đỏ) | Trần có dải cong ánh đồng, tường hồng, tường gỗ nâu đỏ, dãy bàn tư vấn dài có ghế xoay, ghế màu xanh – vàng chờ, cây xanh | 8 | `tuyensinh/` |
| `sanh3` | Sảnh UMT+ Shop | 14 × 8 × 3.4 | N, giữa | Mặt tiền cửa hàng kính UMT+ SHOP, tường ốp đá vân be, trần gỗ, cột tròn đá, chậu cây. **Không vẽ thang máy** (thang máy thuộc khung tầng, nằm cạnh phòng này) | 6 | `sanh3/` |
| `bookstore` | UMT Bookstore | 12 × 9 × 3.2 | N, lệch Tây (mặt tiền kính) | Kệ sách bao quanh, kệ trưng bày hình tam giác giữa phòng, quầy thu ngân, biển UMT BOOKSTORE, kho nhỏ phía sau | 6 | *(chưa có ảnh 360° – gửi ảnh chụp riêng)* |

### Ví dụ khối [THÔNG TIN PHÒNG] đã điền (Phòng ONE UMT Hub)

```
[THÔNG TIN PHÒNG]
- id: hub
- Tên hiển thị: Phòng ONE UMT Hub
- Kích thước gợi ý (rộng W theo trục X × sâu D theo trục Z × cao H), đơn vị mét: 12 × 10 × 3.2
- Cửa ra vào: tường Tây (W), lệch về phía Nam, offset -2.5 (đứng trong phòng nhìn vào tường Tây thì phía Nam nằm bên trái)
- Đặc điểm cần giữ theo ảnh: tường xanh ngọc có chữ ONE UMT, dãy bàn tư vấn có vách ngăn xanh,
  ghế xanh lá nhạt, rèm sọc vàng nhạt, trụ gỗ, sàn đá xám
- Số khung treo ảnh trưng bày: 8
```
