# Tiếp tục dự án Tour UMT nhiều tầng

## Cách tiếp tục

Mở Claude Code trong thư mục `Trienlam test`, rồi dán câu sau:

> Đọc `docs/superpowers/TIEP-TUC.md` rồi làm tiếp kế hoạch tour UMT từ task chưa xong.

## Đang dừng ở đâu

**Đã xong và được duyệt:** Task 1, 2, 3, 3A, 4–16. **Làm tiếp từ Task 17** (bản tĩnh và API PHP cho cPanel), rồi review toàn bộ nhánh.

**Việc phải nhớ khi làm tiếp** (chi tiết trong sổ theo dõi):
- **Task 17:** cần người dùng chọn hosting (PHP/cPanel hay VPS/Node) trước khi làm.
- **Task 16 làm theo sơ đồ thật** `public/panos/lau_2.jpg`, `lau_9.jpg` và ý người dùng; xem `.superpowers/sdd/…/task-16-amendments.md` (nếu mất thì xem các dòng `Task 16:` trong sổ). Lầu 2 là một sảnh lớn Vinh Danh; lầu 3 dùng cùng vỏ nhà; lầu 9 giữ phòng `auditorium`, khách ngồi ghế xem màn hình được.
- **Làm thêm ngoài kế hoạch (11–12/11):** cắt trần theo chiều cao từng phòng, camera không bị tường che, góc nhìn thứ nhất (nút cạnh nút loa, phím V), trần tự động tầng 1, trần lầu 3, bịt khe sảnh thang máy lầu 2/3/9. Xem các dòng `Fix cutaway`, `First-person` trong sổ.
- **Làm thêm ngoài kế hoạch (12/11):** bảng thông số khung hình (phím F, `?fps=1`); trình "Sửa phòng" trong admin (cửa, khung ảnh, tường kín/kính, màu tường, standee sảnh) lưu ở `layout.roomOverrides` / `layout.shellOverrides`. Yêu cầu chi tiết: `.superpowers/sdd/…/room-editor-brief.md` (nếu mất, xem các dòng `Room editor` trong sổ).
- **Chạy server:** `npm start` (tự build, cổng 3011), `npm run dev` (thư mục `.next-dev`). Agent chạy thử chỉ dùng `npm run dev:test` (cổng 3130, `.next-test`), không được ghi vào `.next`. Mật khẩu admin khi dev nằm trong `.env.local`.
- **Dữ liệu thật ở cổng 3011** (`storage/`) vẫn còn vị trí phòng cũ của lầu 2, 3, 9: vào admin khôi phục các tầng này từ dữ liệu khởi tạo.

## Dành cho Claude: đọc theo thứ tự này

1. **Sổ theo dõi:** `docs/superpowers/plans/2026-11-05-umt-tour-da-tang.progress.md`. Sổ ghi task nào đã xong, các phán quyết (`Ruling:`) và việc nhỏ còn nợ (`minor (deferred)`).
   Task có dòng `Task <N>: complete` là đã xong, **không làm lại**.
2. **Kế hoạch:** `docs/superpowers/plans/2026-11-05-umt-tour-da-tang.md`.
3. **Thiết kế:** `docs/superpowers/specs/2026-11-05-umt-tour-da-tang-design.md`. **Mục 10 thay thế các chỗ mâu thuẫn ở trên nó.**
4. **Giao diện:** `DESIGN.md`.

**Cách làm tiếp:**
- Đang làm theo skill `superpowers:subagent-driven-development`: mỗi task một agent mới, một agent khác kiểm tra, rồi mới sang task sau.
- Nhánh git: `feat/tour-da-tang`. Nhánh `main` chỉ có bản chụp code cũ.
- Thư mục làm việc của skill là `.superpowers/sdd/2026-11-05-umt-tour-da-tang/`, git không theo dõi. Nếu thư mục này còn, sổ `progress.md` trong đó là bản chính. Nếu mất, chép bản trong `docs/` vào đó và chạy tiếp.
- Trước khi làm, chạy `git status`, `git log --oneline -5` và `npm test` để biết trạng thái thật. Sau một tháng có thể code đã được sửa tay.
- Chạy thử trên cổng 3130. Cổng 3011 để người dùng dùng.

## Lưu ý cho người dùng

- **Không chạy `git clean -fdx`:** lệnh này xoá thư mục làm việc của skill và `node_modules`.
- **Sao lưu:** code chỉ nằm trên máy này, chưa đẩy lên GitHub. Nếu cài lại máy thì sao lưu cả thư mục `Trienlam test`.
- **Nếu `node_modules` bị mất:** chạy `npm install`.
- **Việc cần chuẩn bị trong thời gian nghỉ:**
  - Sa bàn của lầu 3 và lầu 9, nếu muốn thay khung tạm.
  - Quyết định loại hosting (PHP/cPanel hay VPS/Node).
  - Model cho Sảnh UMT+ Shop, nếu muốn có phòng thật thay hộp giữ chỗ.
  - Kiểm tra vị trí thang máy tầng 1 ("bên trái Phòng Tuyển sinh" đang hiểu là phía Tây trên sa bàn).
