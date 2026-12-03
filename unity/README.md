# Cầu nối Unity <-> UMT Virtual Tour

Thư mục này giúp bạn đưa **toàn bộ mô hình UMT (4 tầng + 11 phòng + nhân vật)** sang **Unity** để chỉnh sửa tay (kéo thả bàn ghế, đục cửa, đổi vật liệu, sửa mesh) rồi xuất ngược lại `.glb` để chạy trên web.

## Dựng toàn bộ tòa nhà vào Unity chỉ với 1 nút bấm

1. Đảm bảo Unity đã cài `com.unity.cloud.gltfast` (+ `com.unity.probuilder` nếu muốn sửa tường/cửa) và đã thêm **`GLTFAST_KEEP_MESH_DATA`** trong `Project Settings > Player > Scripting Define Symbols`.
2. Kéo/chép file [UmtRoomBridge.cs](Editor/UmtRoomBridge.cs) vào thư mục `Assets/Editor/` trong project Unity của bạn.
3. Trên thanh menu trên cùng của Unity, bấm:
   **`UMT Bridge > 0. Dựng TOÀN BỘ Tòa Nhà UMT Thực Tế (9 Tầng + Mặt Đứng + Cổng UMT)`**
   - Script sẽ tự động chép vỏ ngoại thất 9 tầng & cổng trường (`Exterior`), toàn bộ 4 vỏ tầng, 11 phòng (giữ nguyên phòng `coffee1` bạn vừa sửa), 3 nhân vật vào `Assets/UMT_Campus/`, tự bật `Textures Readable` cho mọi file `.glb`, tự dọn vật thể thừa `SampleScene` HDRP và dựng tòa nhà hoàn chỉnh ở góc nhìn cổng trường UMT.
   - Khi muốn sửa nội thất từng phòng bên trong: bấm **`UMT Bridge > 5. Ẩn - Hiện Vỏ Ngoài & Tách Tầng (Chế độ sửa nội thất)`** để tạm ẩn mặt đứng ngoài và giãn 4 tầng ra cho dễ thao tác, xong bấm lại lần nữa để khôi phục tòa nhà nguyên khối.
   - Bấm **`UMT Bridge > 4A / 4B / 4C`** để nhảy nhanh tới 3 góc nhìn khớp ảnh chụp thực tế (4A: Cổng trường & toàn tòa nhà; 4B: Bậc tam cấp & góc kính cong sảnh chính; 4C: Lối xuống hầm xe & bờ kè đá giật cấp).

## Xuất ngược lại Web sau khi sửa tay

- **Sửa 1 phòng (ví dụ `atrium`, `studio`, `library`...):** Chọn đúng object phòng đó trong Hierarchy (cứ để nguyên vị trí/góc xoay đang nằm trên tầng, **không cần reset về 0**) -> **`GameObject > Export glTF > glTF-Binary (.glb)...`** -> lưu vào `public/models/rooms/<mã-phòng>.glb`.
- **Sửa vỏ sảnh tầng (ví dụ `Shell_Floor_2`):** Chọn `Shell_Floor_<tầng>` -> xuất thành `public/models/shells/<số-tầng>.glb` (ví dụ `public/models/shells/2.glb`).
- **Quy ước giữ tính năng Web:**
  - Giữ nguyên tên các tấm tranh **`frame:<id>`** (hoặc **`frame_<id>`**) để web vẫn gắn được ảnh từ `/admin`.
  - Đặt tên tiền tố **`collider_<ten>`** cho khối vật thể muốn tính va chạm theo bounding box mới, hoặc **`collider_only_<ten>`** cho hộp chặn đi lại vô hình.
  - Tổng tam giác mỗi mảnh `< 40.000`. Có thể kiểm tra nhanh bằng menu **`UMT Bridge > 2. Kiểm tra hợp đồng phòng trước khi xuất .glb`**.
