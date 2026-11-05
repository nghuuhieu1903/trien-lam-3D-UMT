# Thiết kế: Tour tham quan UMT nhiều tầng

**Ngày:** 05/11/2026 · **Trạng thái:** bản nháp chờ duyệt
**Dự án nền:** `Trienlam test/` (Next.js 15 + three.js, đang chạy tầng trệt dạng mô hình 3D hoạt hình + ảnh 360°)
**Tài liệu liên quan:** `prompts/GEMINI_PROMPT_PHONG_TANG_1.md` (khuôn phòng cho Gemini), `DESIGN.md` (màu, chữ, thành phần giao diện), `design/tokens.json`

Ký hiệu: **[Bạn chốt]** = người đặt hàng đã quyết trong buổi trao đổi · **[Đề xuất]** = người viết tài liệu tự quyết, người đặt hàng chưa duyệt riêng · **[Chưa chốt]** = cần quyết trước khi làm phần liên quan.

---

## 1. Mục đích và lý do

Website cho người xem **tự do đi dạo các tầng của trường UMT** trong mô hình 3D hoạt hình và **ngắm ảnh trưng bày** giới thiệu trường treo trong các phòng và sảnh. Chỉ tham quan, không có câu hỏi, trò chơi hay biểu mẫu. **[Bạn chốt]**

Lý do làm bản mới thay cho bản hiện tại:
- Bản hiện tại chỉ có tầng trệt, các khối nhà được dựng bằng code theo sa bàn và **vị trí phòng chưa khớp thực tế**. Người đặt hàng muốn **tự sửa bố cục** cho đúng sa bàn. **[Bạn chốt]**
- Bản triển lãm cũ (`TrienLam_gop/index.html` + `admin.html`) lưu ảnh trong `localStorage` của trình duyệt, nên **máy khác mở ra thấy khung trống**. Bản mới phải lưu ảnh trên máy chủ để ai cũng thấy giống nhau.
- Website sẽ chạy **trên internet, trên hosting thuê**. **[Bạn chốt]**

## 2. Mục tiêu / Không làm / Thất bại nếu

**Mục tiêu**
1. Nhiều tầng, **chuyển tầng bằng thang máy**: đi tới thang máy, bước vào, chọn tầng, sang tầng mới. **[Bạn chốt]**
2. Mỗi tầng gồm **phần khung tầng** (sảnh, hành lang, thang máy, tường bao) và **các phòng**. Mỗi phòng do **Gemini dựng riêng thành một file code** theo khuôn chung, rồi được ghép vào. **[Bạn chốt]**
3. **Trang admin là trang cài đặt bình thường**, không cần đi trong mô hình 3D: **[Bạn chốt]**
   - tải ảnh lên và chọn khung treo ảnh trong từng phòng và ở sảnh;
   - **kéo thả cả căn phòng** trên sơ đồ mặt bằng để bố cục khớp sa bàn;
   - chọn phòng nào thuộc tầng nào.
4. Ai mở website cũng thấy **cùng một bố cục và cùng ảnh**.
5. Bắt đầu với **tầng 1** (tầng trệt trong sa bàn). Các tầng khác thêm sau khi có sơ đồ. **[Bạn chốt]**
6. **Tầng 2 = Tầng Vinh Danh:** một **phòng trưng bày duy nhất, rất lớn, rộng bằng cả tầng trệt gộp lại**, có dáng giống Phòng học lớn lầu 8 (sảnh chữ nhật rộng, trần cao, dãy cửa sổ). Phòng **chỉ trưng bày ảnh và standee về thành tích**. Bấm vào ảnh hoặc standee để xem thông tin thành tích. **[Bạn chốt]** Chi tiết ở 5.4.

**Không làm (lần này)**
- Câu hỏi, đố vui, biểu mẫu, đăng ký, bình luận cho người xem. **[Bạn chốt]**
- Đi trong mô hình 3D để treo ảnh hay sửa bố cục. **[Bạn chốt]**
- Admin tự tải file code phòng lên qua web. File phòng do người phát triển đưa lên (lý do bảo mật ở mục 7.4). **[Đề xuất]**
- Kéo giãn kích thước phòng trong trình sửa. Chỉ dời chỗ và xoay. Kích thước do file phòng quyết định. **[Đề xuất]**, dựa trên câu "chỉ cần đổi bố cục cho hợp lý với sa bàn".
- Chuyển ảnh từ bản triển lãm cũ (đang nằm trong `localStorage` của một trình duyệt). Kho ảnh bắt đầu trống và admin tải ảnh mới lên. **[Đề xuất]**, dựa trên "admin sẽ cung cấp ảnh mới". Nếu cần giữ ảnh cũ thì phải làm thêm một nút xuất dữ liệu trong trang admin cũ.
- Đa ngôn ngữ: giữ tiếng Việt. **[Đề xuất]**

**Thất bại nếu (dù chạy được)**
- **Phòng chật, khó đi lại** (người đặt hàng nhấn mạnh). **[Bạn chốt]**
- Máy khác mở ra không thấy ảnh hoặc thấy bố cục khác máy admin.
- Admin phải hiểu code hoặc phải "đi trong 3D" mới làm được việc.
- Một file phòng Gemini viết lỗi làm sập cả tour.
- Tải trang quá lâu: tầng đầu tiên phải xem được trong khoảng 5 giây trên mạng 4G bình thường.

## 3. Ràng buộc

- **Nguồn phòng:** code three.js do Gemini sinh ra, nên chất lượng không đều. Hệ thống phải **kiểm tra và cô lập** từng phòng (mục 4.3).
- **Hosting:** đã quyết thuê hosting trên internet, nhưng **loại hosting [Chưa chốt]**. Thiết kế phải chạy được trên cả **hosting PHP/cPanel thông thường** lẫn **VPS/Node** (mục 7).
- **Giữ nền đang có:** Next.js + three.js, nhân vật linh vật robot (`public/models/mascot.glb`), điều khiển WASD/phím mũi tên/click, bản đồ MAP VIEW, bảng ảnh thật, trình xem 360° cho các điểm có ảnh 360°, design token UMT (`design/tokens.json`). **[Đề xuất]**: tiếp nối bản hiện tại, người đặt hàng chưa phản đối.
- **Thiết bị:** máy tính là chính, điện thoại là phụ (đã có cần điều khiển ảo). **[Đề xuất]**
- **Sa bàn:** mới có sa bàn tầng trệt (`public/panos/so-do.jpg`, tỉ lệ 1 m ≈ 23 px theo hệ toạ độ cũ). Sa bàn các tầng khác người đặt hàng sẽ tìm sau. **[Bạn chốt]**
- **Khi sa bàn thật chật hơn phòng:** **ưu tiên đi lại thoải mái hơn đúng tỉ lệ.** Sa bàn quyết định **hình dáng và thứ tự sắp xếp** (khu nào cạnh khu nào, hướng nào), không quyết định kích thước chính xác. Vì vậy: **[Đề xuất]**, dựa trên "đổi bố cục cho hợp lý với sa bàn, đừng để phòng quá nhỏ khó di chuyển"
  - **Phóng to khung tầng:** khung tầng được phóng to so với thực tế bằng hệ số `shellScale` trong cấu hình tầng. Mặc định của tầng 1 là 1,75, bằng mức bản hiện tại đã nới (40 → 23 px/m). Admin chỉnh được hệ số này ở màn hình 6.4.
  - **Phòng nằm ngoài sa bàn** (Tuyển sinh, UMT+ Shop đi vào từ tường Nam): khung tầng có thêm một **dải hành lang phụ** phía sau tường Nam để đặt các phòng này. Trên sơ đồ, dải này vẽ nét đứt và ghi "khu ngoài sa bàn".
  - **Cảnh báo chồng lấn và lối đi chật** (6.3) chỉ là gợi ý. Admin quyết định cuối cùng.

## 4. Cấu trúc nội dung 3D

### 4.1 Ba loại "mảnh"
| Mảnh | Ai làm | Chứa gì |
|---|---|---|
| **Phòng** (`public/rooms/<id>.js`) | Gemini, theo `prompts/GEMINI_PROMPT_PHONG_TANG_1.md` | Sàn, tường có lỗ cửa, đồ nội thất, khung trống treo ảnh, vật cản |
| **Khung tầng** (`public/floors/<n>/shell.js`) | Người phát triển (có thể nhờ Gemini theo khuôn tương tự) | Tường bao tầng, sảnh, hành lang, khán đài/quầy (tầng 1), **thang máy**, khung treo ảnh ở sảnh, vật cản |
| **Cấu hình** (JSON trên máy chủ) | Admin, qua trang admin | Phòng nào ở tầng nào, đặt ở đâu, xoay hướng nào. Khung nào treo ảnh nào |

Phòng được **đặt thật trong không gian của tầng**: người xem đi bộ qua cửa phòng là vào phòng, không có màn chuyển cảnh. Như vậy khi admin dời phòng trên sơ đồ, cả căn phòng dời theo trong 3D. **[Bạn chốt]**: "cả căn phòng dời đi".

### 4.2 Khuôn của một phòng
Đã định nghĩa đầy đủ trong `prompts/GEMINI_PROMPT_PHONG_TANG_1.md`. Tóm tắt:
- `export const meta = { id, name, floor, size:{w,d,h}, doors:[{id,wall,offset,width,height}], frames:[{id,wall,offset,y,w,h}], spawn }`
- `export function build(THREE, ctx) → { group, colliders:[{x,z,w,d}] }`
- Gốc toạ độ ở giữa sàn phòng, đơn vị mét, −Z = Bắc. Mesh tấm khung đặt tên `frame:<id>`.
- Giới hạn để dễ đi lại: phòng ≥ 7 × 7 m, cửa ≥ 1,8 m, lối đi ≥ 1,5 m.

Khung tầng dùng **cùng khuôn**, thêm các trường:
- `meta.walkable`: đa giác sàn đi được, cũng là hình tầng vẽ trên sơ đồ;
- `meta.elevators`: vị trí thang máy;
- `meta.planImage` (tuỳ chọn).

### 4.3 Nạp và kiểm tra phòng
- **Cách nạp:** mỗi phòng được tải bằng `import()` động từ `/rooms/<id>.js` lúc chạy. Thêm phòng mới chỉ cần đưa file lên hosting, không phải build lại website. **[Đề xuất]**
- **Kiểm tra khuôn khi nạp:** có `meta.id` khớp tên file; `size` ≥ 7 m; mỗi cửa rộng ≥ 1,8 m; số tam giác < 40.000; các mesh `frame:<id>` khớp `meta.frames`.
- **Cửa nối thẳng hai phòng** (ví dụ Hành lang ONE UMT Hub → Phòng ONE UMT Hub, Phòng sách ↔ Thư viện UMT): khi admin kéo cửa của phòng này áp sát cửa của phòng kia (cách nhau ≤ 0,3 m, cùng hướng ngược nhau), trình sửa **tự hít hai cửa vào nhau**. Trong 3D, hai bức tường thành một lỗ cửa chung. Cửa đã nối được miễn kiểm tra "1,5 m trước cửa", và khe giữa hai phòng đã nối được phép bằng 0. Cấu hình lưu `connections:[{a:"sanh1.east", b:"hub.main"}]`. Prompt Gemini không cần đổi, vì cửa nào là cửa nối do admin quyết khi xếp phòng. **[Đề xuất]**
- **Phòng sai khuôn hoặc lỗi khi chạy:** không làm sập tour. Phòng đó hiện thành **hộp giữ chỗ** có cửa và biển "Phòng đang cập nhật". Trang admin hiện lỗi cụ thể của phòng.
- **Trang xem thử phòng** (`/admin/room-preview?id=…`): mở một phòng riêng lẻ, đi lại thử, hiện kết quả kiểm tra khuôn. Dùng ngay sau khi nhận code từ Gemini.

## 5. Trải nghiệm người xem

Giữ nguyên như bản hiện tại: linh vật robot, WASD/phím mũi tên/click sàn, xoay camera bằng kéo chuột, điểm tham quan phát sáng, bảng ảnh thật, Xem ảnh 360°, MAP VIEW, menu ☰. Phần thêm và thay đổi:

### 5.1 Ảnh trưng bày trên tường
- Khung đã có ảnh: ảnh hiện trên tường. Bấm vào (hoặc đứng gần nhấn **E**) sẽ mở **bảng ảnh thật** dùng chung giao diện với bảng điểm tham quan: ảnh lớn, tiêu đề, mô tả.
- Khung chưa có ảnh: hiện tấm trống màu nhạt có logo UMT mờ, không bấm được. **[Đề xuất]**

### 5.2 Thang máy **[Bạn chốt]**: "bước lại gần thang máy và đi vào chọn tầng"
1. Mỗi tầng có ít nhất một thang máy (cabin có cửa đôi) ở vị trí khai báo trong `shell.js`. Thang máy ở các tầng nên **cùng vị trí trên mặt bằng**, giống thật.
   - **Tầng 1:** thang máy nằm **bên trái Phòng Tuyển sinh**. **[Bạn chốt]** Người viết tài liệu hiểu "bên trái" là phía Tây trên sa bàn, tức giữa Sảnh UMT+ Shop và Phòng Tuyển sinh, trong dải hành lang phụ sau tường Nam. Cách hiểu này khớp với sảnh thang máy cửa đen thấy trong ảnh 360° "Sảnh UMT+ Shop". **[Đề xuất – kiểm tra lại]**
   - Thang máy là **một phần của khung tầng**, không nằm trong file phòng. Vì vậy prompt phòng `sanh3` (Sảnh UMT+ Shop) không vẽ thang máy.
   - Khán đài UMT Library ở tầng 1 chỉ để trang trí và đi lên ngồi được. **Không còn cổng "Tầng Vinh Danh" trên đỉnh khán đài**: lên tầng 2 bằng thang máy. **[Đề xuất]**
2. Người xem đi tới trước cửa: cửa tự mở.
3. Bước vào trong cabin: hiện **bảng chọn tầng** giống bảng nút thang máy. Nút tầng hiện tại sáng sẵn. Tầng chưa có dữ liệu hiện mờ, ghi "Sắp mở".
4. Bấm số tầng: cửa đóng, đèn số tầng chạy, có âm "ting" (tôn trọng nút tắt tiếng). Trong lúc đó tầng mới được tải.
5. Tải xong: cửa mở ra ở tầng mới, người xem đứng trong cabin và nhìn ra sảnh.
6. Bàn phím: đứng trong cabin có thể nhấn phím số `1`–`9` thay cho bấm nút. **[Đề xuất]**
7. **Lầu 8 trong lúc chưa dựng tầng:** hiện người xem đang vào được Phòng học lớn lầu 8 qua ảnh 360°. Nút "8" trên bảng thang máy vẫn **bấm được**, nhưng thay vì mở tầng 3D, nó mở thẳng **ảnh 360° Phòng học lớn** (ghi "Tầng 3D đang xây dựng"). Nút "← Về" đưa người xem về lại cabin thang máy ở tầng cũ. Quy tắc chung: tầng có ảnh 360° mà chưa có mô hình 3D thì xử lý như vậy, tầng không có gì thì ghi "Sắp mở". **[Đề xuất]**
8. Menu ☰ và MAP VIEW thêm **mục chọn tầng**, cho người không muốn đi bộ tới thang máy. Dịch chuyển kiểu này vẫn chạy hiệu ứng cửa thang máy cho nhất quán. **[Đề xuất]**

### 5.3 Bản đồ
MAP VIEW hiện sa bàn **của tầng đang đứng**. Các phòng vẽ đúng vị trí admin đã đặt, có chấm vị trí của người xem. Có các tab tầng ở trên để xem tầng khác (bấm tab là đi thang máy tới tầng đó).

### 5.4 Tầng 2 – Tầng Vinh Danh
- **Hình dạng:** một sảnh trưng bày lớn duy nhất, diện tích **xấp xỉ cả tầng trệt** (cỡ 60 × 60 m sau khi phóng to). Dáng giống Phòng học lớn lầu 8: tường trắng, dải đỏ chạy ngang chân tường, trần cao, dãy cửa sổ. Không có bàn ghế. **[Bạn chốt]**: "dạng của phòng lầu 8, siêu to bằng tầng trệt gộp lại".
- **Khung tầng:** tầng 2 không có phòng con. Toàn bộ nằm trong `floors/2/shell.js`: tường, cửa sổ, thang máy ở cùng vị trí với tầng 1, và rất nhiều chỗ trưng bày. Có thể nhờ Gemini dựng theo khuôn khung tầng.
- **Chỗ trưng bày:** có 2 loại, cùng nằm trong `meta.frames` với trường `kind`:
  - `kind: 'wall'`: khung ảnh treo tường, như các phòng.
  - `kind: 'standee'`: **standee đứng tự do** trên sàn (tấm bảng dựng đứng trên chân đế, tỉ lệ dọc khoảng 0,8 × 2 m). Đặt thành **dãy hoặc cụm có lối đi giữa**, cách nhau ≥ 1,5 m. Standee có vật cản.
  - Gợi ý số lượng: khoảng 40 khung tường và 30 standee. Con số cụ thể do người dựng quyết, miễn đi lại thoải mái.
- **Vị trí standee:** cố định trong file khung tầng 2. Admin **chỉ gán ảnh** cho từng standee, không kéo dời standee. **[Đề xuất]** Nếu sau này cần dời thì có thể thêm vào trình sửa bố cục giống như dời phòng.
- **Bấm vào ảnh hoặc standee:** mở bảng ảnh thật như 5.1, có thêm phần **"Thành tích"** (đoạn văn dài, xuống dòng được) lấy từ trường `achievement` của ảnh (7.1). Ảnh không có `achievement` thì chỉ hiện tiêu đề và mô tả.
- **Hiệu năng:** tầng rất lớn và nhiều ảnh, nên bắt buộc tải ảnh dần theo khoảng cách (5.5). Cũng có thể tách sảnh thành vài vùng nhìn, tuỳ người dựng.
- **MAP VIEW tầng 2:** tầng 2 chưa có sa bàn. Bản đồ dùng hình chữ nhật của sảnh kèm vị trí các cụm standee, vẽ tự động từ `meta`.

### 5.5 Tải dữ liệu
- Tầng đang đứng tải đầy đủ. Các tầng khác chỉ tải khi chọn thang máy.
- Ảnh trưng bày tải dần theo khoảng cách tới người xem: dùng bản thu nhỏ 512 px khi ở xa, bản 1600 px khi lại gần hoặc mở bảng.

## 6. Trang admin

Địa chỉ `/admin`. Giao diện theo `DESIGN.md` (nền sáng, chữ Mực xanh đêm, nút đỏ UMT). Ba màn hình chính, chuyển bằng thanh bên trái.

### 6.1 Đăng nhập
- Mật khẩu chung cho admin. Không có tài khoản riêng từng người.
- Phiên đăng nhập 8 giờ. Sai mật khẩu 5 lần thì khoá 15 phút.
- Mật khẩu lưu dạng băm trên máy chủ, đổi được trong trang admin.

**[Đề xuất]** Số người làm admin và việc có cần tài khoản riêng hay không **[Chưa chốt]**, xem mục 9.

### 6.2 Màn hình "Ảnh trưng bày"
- **Kho ảnh:**
  - **Tải ảnh lên:** kéo thả nhiều ảnh cùng lúc. Trình duyệt tự thu nhỏ trước khi gửi (cạnh dài tối đa 1600 px, kèm bản 512 px, định dạng WebP). Giới hạn 10 MB mỗi ảnh gốc.
  - **Thông tin mỗi ảnh:** tiêu đề, mô tả ngắn (tối đa 300 ký tự), tên người hoặc đơn vị cung cấp (tuỳ chọn), và **thành tích** (tuỳ chọn, tối đa 2.000 ký tự, xuống dòng được). Phần thành tích hiện khi bấm vào ảnh, nhất là ở Tầng Vinh Danh.
  - **Xoá ảnh:** ảnh đang treo ở đâu đó sẽ báo trước.
- **Treo ảnh:**
  - **Chọn chỗ:** chọn Tầng, rồi chọn "Sảnh" hoặc một phòng.
  - **Sơ đồ khung:** hiện sơ đồ phòng nhìn từ trên xuống, các khung là ô đánh số nằm trên đúng bức tường của nó. Standee là ô hình chữ nhật đứng giữa sàn. Tầng 2 có bộ lọc "Khung tường / Standee" và ô tìm theo số, vì có rất nhiều chỗ. Bên cạnh là danh sách khung, mỗi khung có ảnh thu nhỏ của ảnh đang treo.
  - **Gán ảnh:** bấm một khung rồi chọn ảnh từ kho, hoặc kéo ảnh từ kho thả vào khung. Có nút "Gỡ ảnh".
  - **Xem trước:** hiện ảnh trong khung đúng tỉ lệ khung. Ảnh khác tỉ lệ thì được cắt vừa khung (object-cover), admin chọn được điểm giữa để cắt. **[Đề xuất]**
- Thay đổi ảnh **có hiệu lực ngay** sau khi bấm Lưu (xem 6.5).

### 6.3 Màn hình "Bố cục tầng" (kéo thả phòng)
- **Chọn tầng:** chọn tầng ở trên. Màn hình hiện **sa bàn** của tầng làm nền, chồng lên là hình khung tầng (đa giác sàn đi được, thang máy, khán đài…) vẽ mảnh.
- **Hình phòng:** mỗi phòng của tầng là một **hình chữ nhật đúng kích thước** (`meta.size`), có tên, cửa vẽ thành vạch hở, khung ảnh vẽ thành chấm nhỏ trên tường.
- **Thao tác:**
  - **Dời và xoay:** kéo để dời. Xoay bằng tay nắm tròn trên phòng, **bám theo bước 45°** để khớp các khối chéo của toà nhà (khán đài, khối Thư viện chạy chéo). Giữ `Alt` để xoay tự do. Phím `R` xoay thêm 45°. `rot` lưu bằng độ, từ 0 đến 359. Vật cản và các phép kiểm tra chồng lấn tính theo **hình chữ nhật xoay**. **[Đề xuất]**
  - **Bám lưới:** vị trí bám lưới 0,25 m. Giữ `Alt` để bỏ bám lưới.
  - **Thêm và bỏ phòng:** danh sách "Phòng chưa đặt" ở cạnh phải liệt kê các file phòng đã có trên máy chủ nhưng chưa thuộc tầng nào. Kéo vào sơ đồ để thêm vào tầng. Kéo phòng ra ngoài sơ đồ để bỏ khỏi tầng.
  - **Hoàn tác:** Ctrl+Z / Ctrl+Y.
- **Cảnh báo ngay khi kéo** (phòng viền đỏ kèm lý do):
  - phòng chồng lên phòng khác hoặc lên vật cản của khung tầng;
  - phòng nằm ngoài sàn đi được;
  - **cửa bị chặn**: vùng 1,5 m trước cửa phải nằm trên sàn đi được và không bị vật cản;
  - **lối đi chật**: khe giữa hai phòng hoặc giữa phòng và tường nhỏ hơn 1,5 m.
  - Có cảnh báo vẫn lưu được, nhưng nút Xuất bản sẽ hỏi lại. **[Đề xuất]**
- **Chỉnh tỉ lệ sa bàn** (làm một lần cho mỗi tầng): bấm 2 điểm trên ảnh sa bàn rồi nhập khoảng cách thật (m). Có thêm nút xoay và căn ảnh sa bàn cho khớp với khung tầng.
- **Nút "Xem thử 3D":** mở tour ở tầng này với bố cục **đang sửa** (chưa xuất bản) trong tab mới.

### 6.4 Màn hình "Tầng & thang máy"
- **Danh sách tầng:** tên hiển thị ("Tầng 1", "Lầu 8"…), số trên nút thang máy, trạng thái **Mở / Sắp mở**.
- **Mỗi tầng:** tải ảnh sa bàn lên; chọn file khung tầng (`shell.js`) trong số file đã có trên máy chủ.
- **Phòng nào thuộc tầng nào:** đặt trong màn hình 6.3 (kéo từ danh sách "Phòng chưa đặt"). Màn hình này chỉ hiện tóm tắt số phòng của mỗi tầng.

### 6.5 Lưu, xuất bản, sao lưu
- **Ảnh trưng bày** (6.2): bấm Lưu là có hiệu lực ngay. **[Đề xuất]**, vì đây là việc làm thường xuyên.
- **Bố cục và tầng** (6.3, 6.4): lưu thành **bản nháp**, bấm **Xuất bản** mới hiện cho người xem. Như vậy người xem không thấy bố cục đang sửa dở. **[Đề xuất]**
- **Sao lưu:** mỗi lần lưu, máy chủ giữ bản sao cấu hình cũ (10 bản gần nhất). Trang admin có nút "Khôi phục bản trước".
- **Hai admin cùng sửa:** nếu cấu hình đã bị người khác lưu sau khi mình mở, máy chủ từ chối lưu và báo "Có người vừa sửa, tải lại để xem". Dùng số phiên bản `revision` trong file.

## 7. Lưu dữ liệu trên hosting

### 7.1 Dữ liệu gồm gì
```
/data/
  site.json          – danh sách tầng, tầng mở/sắp mở, tầng xuất phát
  layout.json        – bản đã xuất bản: { revision, floors: { "1": { shell, plan:{image,scale,offset,rotation}, rooms:[{id,x,z,rot}] } } }
  layout.draft.json  – bản nháp bố cục
  exhibits.json      – { revision, frames: { "<phòng hoặc shell-<tầng>>": { "<frameId>": { imageId, focusX, focusY } } } }
  images.json        – kho ảnh: { "<imageId>": { title, caption, credit, achievement, w, h, createdAt } }
  backups/           – bản sao các file trên (10 bản gần nhất mỗi loại)
  auth.json          – băm mật khẩu admin (KHÔNG truy cập được từ ngoài)
/uploads/
  <imageId>-1600.webp, <imageId>-512.webp
/rooms/<id>.js, /floors/<n>/shell.js – code 3D (đưa lên bằng FTP / git, không qua trang admin)
```
- Lưu bằng file JSON, không cần cơ sở dữ liệu. Dữ liệu nhỏ (vài trăm ảnh, vài chục phòng), hosting nào cũng chạy được, sao lưu chỉ là chép thư mục. **[Đề xuất]**
- `x, z` tính bằng mét trong hệ toạ độ của khung tầng. `rot` tính bằng độ (0–359). Mỗi tầng còn lưu `shellScale` và `connections` (mục 3 và 4.3).

### 7.2 Giao tiếp giữa trang và máy chủ (API)
| Phương thức + đường dẫn | Ai gọi | Việc |
|---|---|---|
| `GET /data/site.json`, `layout.json`, `exhibits.json`, `images.json` | Người xem | Đọc file tĩnh, cho phép cache ngắn (60 giây) |
| `POST /api/login` · `POST /api/logout` | Admin | Đăng nhập, cookie phiên `HttpOnly` |
| `POST /api/upload` (multipart: 1600 px + 512 px) | Admin | Lưu ảnh, trả `imageId` |
| `PUT /api/images/<id>` · `DELETE /api/images/<id>` | Admin | Sửa thông tin hoặc xoá ảnh |
| `PUT /api/exhibits` (kèm `revision`) | Admin | Lưu gán ảnh – khung |
| `PUT /api/layout/draft` · `POST /api/layout/publish` | Admin | Lưu nháp, xuất bản bố cục |
| `GET /api/rooms` | Admin | Liệt kê file phòng và khung tầng có trên máy chủ (đọc thư mục `/rooms`, `/floors`) |
| `GET /api/backups` · `POST /api/backups/<tên>/restore` | Admin | Xem và khôi phục bản sao |

Cách ghi file: ghi ra file tạm rồi đổi tên, để file không bao giờ bị ghi dở. Trước khi ghi đè, chép bản cũ vào `backups/`.

### 7.3 Hai cách triển khai (chọn khi chốt hosting)
| | **A. Hosting PHP/cPanel** (phổ biến ở VN, rẻ) | **B. VPS hoặc hosting có Node.js** |
|---|---|---|
| Website người xem | Next.js **xuất tĩnh** (`output: 'export'`), chép thư mục `out/` lên `public_html` | `next start` như hiện tại |
| API admin | Thư mục `/api/` gồm vài file **PHP** nhỏ, cùng đường dẫn như bảng 7.2 | Route API của Next.js (`app/api/...`) |
| Thu nhỏ ảnh | Trình duyệt admin tự làm, máy chủ chỉ lưu | Như A (giữ giống nhau) |

Trang người xem và trang admin **chỉ gọi đúng các đường dẫn ở 7.2**, nên đổi A sang B (hoặc ngược lại) không phải sửa giao diện. **[Đề xuất]** Nếu tới lúc làm mà hosting vẫn chưa chốt, làm theo **A** trước, vì A chạy được trên loại hosting phổ biến nhất và chuyển sang B cũng dễ.

### 7.4 Bảo mật
- Thư mục `/data/` chỉ cho đọc 4 file công khai ở 7.2. Chặn `auth.json`, `backups/`, `*.draft.json` (bằng `.htaccess` với A, bằng cấu hình route với B).
- **Ảnh tải lên:** chỉ nhận ảnh. Máy chủ kiểm tra lại đúng là ảnh WebP/JPEG/PNG, đổi tên ngẫu nhiên, và không cho thực thi trong `/uploads/` (`.htaccess`: tắt PHP).
- **File code phòng** được chạy trực tiếp trong trình duyệt người xem. Vì vậy **không cho tải lên qua trang admin**: nếu mật khẩu admin bị lộ, kẻ xấu cũng không cài được code độc lên website.
- Mọi API ghi đều yêu cầu cookie phiên hợp lệ và kiểm tra nguồn gửi (header `Origin`) để chống CSRF.

## 8. Phần để người làm tự quyết
- Cách vẽ trình sửa sơ đồ (canvas 2D, SVG hay thư viện), miễn đủ các thao tác ở 6.3.
- Hiệu ứng và âm thanh thang máy, chi tiết đồ hoạ cabin.
- Cách gộp mesh và tối ưu hiệu năng khi ghép nhiều phòng.
- Cách viết file PHP hoặc Next API, miễn đúng hợp đồng ở 7.2.
- Thứ tự làm: nên làm **khuôn phòng → trang xem thử phòng → ghép tầng 1 → trang admin (ảnh) → trình sửa bố cục → thang máy → triển khai lên hosting**. Thang máy có giá trị khi đã có tầng thứ hai, trong lúc chờ có thể dùng một tầng thử.

## 9. Còn mở (cần người đặt hàng)
- **Loại hosting** (PHP/cPanel hay VPS/Node): quyết định cách triển khai ở 7.3. Có thể làm phần lớn trước khi chốt.
- **Số tầng và sa bàn từng tầng:** người đặt hàng sẽ tìm sau.
- **Danh sách phòng tầng 1:** đã có danh sách đề xuất trong `prompts/GEMINI_PROMPT_PHONG_TANG_1.md`, người đặt hàng nói "đủ rồi". Tầng Vinh Danh đã chuyển lên tầng 2.
- **Vị trí thang máy:** "bên trái Phòng Tuyển sinh" được hiểu là phía Tây trên sa bàn (5.2). Cần người đặt hàng xác nhận khi xem trang xem thử tầng 1.
- **Những điểm tham quan có ảnh 360° hiện nay** (Coffee, Hub, Thư viện…): giữ nút "Xem ảnh 360°" bên trong phòng tương ứng. **[Đề xuất]**

---

## 10. Cập nhật 05/11/2026 (sau khi có file HTML 12 phòng) – mục này thay thế các chỗ mâu thuẫn ở trên

**Nguồn phòng.** Người đặt hàng đã có file `umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html` (Gemini viết, three.js r128). File này có 12 phòng dựng sẵn và khoảng 60 điểm thông tin. Các phòng được **tách từ file này** thành file phòng theo khuôn (mục 4.2), thay cho việc nhờ Gemini dựng lại từng phòng. Prompt `GEMINI_PROMPT_PHONG_TANG_1.md` chỉ còn dùng cho các phòng chưa có trong file HTML. **[Bạn chốt]**: "Tôi có cập nhật thông tin bản html của từng phòng".

**Tầng và phòng [Bạn chốt]:**

| Tầng | Phòng (id lấy theo file HTML) |
|---|---|
| 1 | `atrium` Sảnh chính & cầu thang · `lobby1` Sảnh tầng 1 – tiếp đón ONE UMT Hub · `onehub` ONE UMT Hub · `admissions` Tuyển sinh · `coffee1` Coffee · `library` Book Store / Thư viện |
| 2 | **Phòng Vinh Danh**: lấy từ `classroom8` (Phòng học lầu 8), **bỏ hết bàn học**, thành phòng tranh trưng bày ảnh vinh danh và standee (giữ nguyên mục 5.4: dáng phòng lầu 8, rộng cỡ cả tầng trệt). |
| 3 | `libhall` Sảnh Thư viện · `winlab` Lab Windows · `imac` Lab iMac · `studio` Studio |
| 9 | `auditorium` Hội trường & sân khấu chính |

**Những thay đổi kéo theo [Đề xuất]:**
- **Bỏ Lầu 8:** Lầu 8 không còn trong tour, vì phòng học lầu 8 đã trở thành Phòng Vinh Danh. Thang máy có các nút **1, 2, 3, 9**. Bỏ chế độ "tầng chỉ có ảnh 360°" (5.2 mục 7). Ảnh 360° `phonghoc` không còn dùng.
- **Khung tầng mỏng đi:** sảnh chính, quầy Coffee, khán đài đã thành phòng kéo thả được. Khung tầng 1 chỉ còn tường bao, vách kính, lối vào, dải hành lang phía Nam và thang máy.
- **Tầng 3 và 9 chưa có sa bàn:** khung tầng là một sảnh chữ nhật có hành lang, rộng vừa đủ các phòng, thang máy đặt cùng vị trí với tầng 1. Admin vẫn kéo thả phòng như thường. Khi có sa bàn thật thì tải lên ở màn hình 6.4.
- **Sảnh UMT+ Shop** (`sanh3`) không có trong file HTML: giữ trong tầng 1 dưới dạng phòng giữ chỗ, chờ dựng bằng prompt Gemini.
- **Bổ sung cho các phòng tách ra:**
  - **Cửa:** thêm cửa ở tường hướng ra hành lang.
  - **Khung treo ảnh:** thêm ở các mảng tường trống.
  - **Vật cản:** thêm cho đồ vật cao trên 0,5 m.
  - **Điểm thông tin:** chuyển từ `ROOM_HOTSPOTS` (tiêu đề, nhãn, mô tả, thông số) thành `meta.points` và hiện bằng điểm phát sáng như hiện tại. Các nút "đi tới phòng khác" trong điểm thông tin bị bỏ, vì người xem đi bộ qua cửa.
- **Bỏ các nút bật/tắt hiệu ứng** (đèn, vòng quay may mắn, đổi màn hình…). Giữ chuyển động tự chạy: quạt, nhân vật, đèn nhấp nháy. Lý do: trang chỉ để tham quan.
- **Màu:** đổi xanh `#002D74` trong file HTML (mã HEX dành cho in) thành `#1E376C`, theo `DESIGN.md`.
- **Gắn ảnh 360° vào phòng mới:**

  | Điểm ảnh 360° cũ | Phòng mới |
  |---|---|
  | `sanh2` | `atrium` |
  | `coffee` | `coffee1` |
  | `sanh1` | `lobby1` |
  | `hub` | `onehub` |
  | `thuvien` | `library` |
  | `thuvien2` | `libhall` (tầng 3) |
  | `tuyensinh` | `admissions` |
  | `sanh3` | `sanh3` |
